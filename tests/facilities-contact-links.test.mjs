// Local production preview. Never issue real requests, analytics events, or enquiries.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { preview } from 'vite';

const host = '127.0.0.1';
const port = 4233;
const origin = 'http://' + host + ':' + port;
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const server = await preview({configFile:false,preview:{host,port,strictPort:true}});
const capture = process.env.CAPTURE_CONTACT === '1';
if (capture) mkdirSync('coverage', {recursive:true});
let browser;
try {
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
    args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion', value:'reduce'}]);
  await page.setBypassServiceWorker(true);
  const failures = [];
  page.on('pageerror', e=>failures.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', req=>{
    if (req.method() !== 'GET' || req.url().includes('EnteredQA')) failures.push(req.method()+' '+new URL(req.url()).pathname);
    if (new URL(req.url()).origin === origin && req.method() === 'GET') return req.continue();
    return req.abort();
  });
  for (const [route,placement] of [['/','home'],['/service/?tab=management','service'],['/contact','contact']]) {
    const html = await (await fetch(origin + (placement==='contact'?'/contact/':route))).text();
    assert.ok(html.includes('data-facilities-contact="'+placement+'"'),placement+' static contact section');
    assert.ok(html.includes('href="/fire-safety-ai/quote-request/"')&&html.includes('href="/fire-safety-ai/#callback-request"'));
    for (const tag of ['<title>', 'rel="canonical"', 'name="description"', 'name="keywords"']) {
      assert.equal(html.split(tag).length-1,1,placement+' static '+tag);
    }
    if (placement==='contact') {
      assert.match(html,/<link [^>]*rel="canonical"[^>]*href="https:\/\/bigplanner\.co\.kr\/contact\/"/);
      assert.match(html,/<input [^>]*id="phone"[^>]*disabled/);
      assert.match(html,/<button [^>]*type="submit"[^>]*disabled/);
    }
    for (const lang of ['ko','en']) {
      const setup = await page.evaluateOnNewDocument(value=>localStorage.setItem('language',value),lang);
      const section = '[data-facilities-contact="'+placement+'"]';
      const p = lang==='ko'?'/fire-safety-ai/':'/fire-safety-ai/en/';
      const direct = p+(lang==='ko'?'#callback-request':'request/?topic=cost');
      for (const width of [320,390,1280]) {
        const name = [placement,lang,width].join(' ');
        await page.setViewport({width,height:850});
        await page.goto(origin+route+(route.includes('?')?'&':'?')+'email=DiscardQA',{waitUntil:'load'});
        await page.waitForSelector(section,{visible:true});
        await page.waitForFunction((selector,code)=>document.querySelector(selector)?.getAttribute('aria-label')===
          (code==='ko'?'방재실 AI 챗봇':'Facilities AI chatbot'),{},section,lang);
        assert.deepEqual(await page.evaluate(()=>['title','link[rel=canonical]','meta[name=description]','meta[name=keywords]'].map(selector=>document.head.querySelectorAll(selector).length)),[1,1,1,1],name+' rendered metadata');
        if (placement==='contact') {
          await page.waitForSelector('form #name:enabled');
          await page.type('form #name','EnteredQA');
          assert.equal(await page.$$('form button[type=submit]').then(x=>x.length),1);
        } else {
          assert.ok(await page.$eval(section,e=>!!e.closest('section').querySelector('a[href="/contact"]')));
        }
        await page.$eval(section,el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await page.waitForFunction(selector=> {
          let e=document.querySelector(selector);
          while(e) {if (+getComputedStyle(e).opacity < .99) return false; e=e.parentElement;}
          return true;
        },{},section);
        const links = await page.$eval(section,el=>{
          window.linkEvents=[];
          window.gtag=(...args)=>window.linkEvents.push(args);
          el.addEventListener('click',e=>e.preventDefault(),{capture:true});
          return [...el.querySelectorAll('a')].map(a=>{
            const r=a.getBoundingClientRect();
            return [a.getAttribute('href'), r.x>=-1 && r.right<=innerWidth+1 && r.height>=43, a.closest('form')===null];
          });
        });
        assert.deepEqual(links,[[direct,true,true],[p+'quote-request/',true,true]],name);
        if (capture && width!==390 && placement!=='service') {
          await page.screenshot({path:'coverage/entry-'+placement+'-'+lang+'-'+width+'.png'});
        }
        await page.click(section+' a:first-of-type');
        await page.click(section+' a:last-of-type');
        const events=await page.evaluate(()=>window.linkEvents.filter(([,k])=>k?.startsWith?.('fire_safety_corporate_')));
        const urlPath=placement==='home'?'/':'/'+placement;
        assert.deepEqual(events,[lang==='ko'?'callback':'demo','quote'].map(action=>
          ['event','fire_safety_corporate_'+action+'_click',{source:placement,page_path:urlPath}]),name);
        if (placement==='contact') assert.equal(await page.$eval('form #name',e=>e.value),'EnteredQA');
        console.log('PASS',name);
      }
      await page.removeScriptToEvaluateOnNewDocument(setup.identifier);
      if (placement==='home') {
        for (const [target,selector] of [[direct,lang==='ko'?'#callback-request[open] #fa-call-phone':'.fa-form-roles'],[p+'quote-request/','#q-copy']]) {
          await page.goto(origin+target, {waitUntil:'load'});
          await page.waitForSelector(selector,{visible:true});
        }
      }
    }
  }
  assert.deepEqual(failures,[]);
} finally {
  await browser?.close();
  await server.close();
}
