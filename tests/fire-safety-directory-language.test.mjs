// Exercise the published ToolsBot and OpenDirs links on a local preview. No external requests.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const origin = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173').origin;
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--disable-background-networking'],
});
const root = origin + '/fire-safety-ai/';
const entries = {
  'toolsbot-com': root + 'ja/?utm_source=toolsbot-com',
  opendirs: root + 'ja/?ref=opendirs',
};
const tags = (source,code) => '?utm_source=' + source + '&utm_medium=referral&utm_campaign=fire_safety_global&utm_content=' +
  (source === 'opendirs' ? code.toLowerCase() : 'ja');
const errors = [];
const posts = [];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(13000);
  page.on('pageerror',e => errors.push(e.message));
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request',r => {
    if (r.method() === 'GET' && new URL(r.url()).origin === origin) return r.continue();
    if (r.method() === 'POST') posts.push(new URL(r.url()).pathname);
    return r.abort();
  });
  const bar = '.fa-directory-language';
  assert.equal(fireSafetyLanguages.length,17);
  const screens = process.env.DIRECTORY_REFERRER_ONLY ? [] : Object.entries(entries).flatMap(([source,entry]) => [320,1280].map(width => ({source,entry,width})));
  for (const {source,entry,width} of screens) {
    await page.setViewport({width,height:850});
    for (const language of [...fireSafetyLanguages,{code:'en',locale:'vi_VN',path:'/fire-safety-ai/en/'}]) {
      const {code,locale,path} = language;
      const emulate = await page.evaluateOnNewDocument(lang => {
        Object.defineProperty(navigator,'language',{get:()=>lang});
      }, locale.replace('_','-'));
      const visit = entry + '&email=PrivateQA&phone=PrivateQA';
      await page.goto(visit,{waitUntil:'load'});
      await page.waitForSelector('.fa-header .fa-language-toggle');
      assert.equal(page.url(),visit);
      assert.equal(await page.$eval('html',h=>h.lang),'ja');
      if(code === 'ja'){
        assert.equal(await page.$(bar), null);
        await page.removeScriptToEvaluateOnNewDocument(emulate.identifier);
        continue;
      }
      await page.waitForSelector(bar + ' a',{visible:true});
      const dest = origin + path + tags(source,code);
      const result = await page.$eval(bar,el=>({
        lang:el.lang, dir:el.dir, links:[...el.querySelectorAll('a')].map(a=>a.href),
        fits:[...el.querySelectorAll('a')].every(a => {
          const r = a.getBoundingClientRect();
          return r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<innerHeight &&
            r.height>=43 && a.scrollWidth<=a.clientWidth+1 && a.textContent.trim();
        })
      }));
      assert.deepEqual(result,{lang:code,dir:language.direction || 'ltr',links:[dest,dest+'#cost-inquiry'],fits:true},locale);
      if(width===320 && process.env.CAPTURE_CALLBACK && ['ko_KR','fr_FR','ar_QA'].includes(locale)) {
        await page.screenshot({path:'coverage/dirlang-'+(source==='opendirs'?'opendirs-':'')+code+'.png'});
      }
      if (width === 320 || ['ko','fr','ar'].includes(code)) {
        await Promise.all([page.waitForNavigation(),page.locator(bar + ' a:last-child').click()]);
        assert.equal(page.url(),dest+'#cost-inquiry');
        await page.waitForSelector('#cost-inquiry a[href^="mailto:"]',{visible:true});
        await page.waitForFunction(() => {
          const y=document.getElementById('cost-inquiry').getBoundingClientRect().top;
          return y>=-1 && y<innerHeight/2;
        });
        assert.equal(await page.$eval('html',h=>h.lang),code);
        assert.equal(await page.$(bar),null);
        const href = await page.$eval('#cost-inquiry a[href^="mailto:"]',a=>a.href);
        assert.ok(href.startsWith('mailto:bigplanner0799@gmail.com'));
        assert.ok(!href.includes('PrivateQA'));
        if(code==='ko')assert.ok(await page.$('#fa-call-phone'));
        if(locale==='fr_FR') {
          await page.locator('.fa-language-toggle').click();
          await Promise.all([page.waitForNavigation(),page.locator('#fa-languages a[lang="ja"]').click()]);
          assert.equal(page.url(),root+'ja/'+tags(source,'ja'));
          await page.waitForSelector('.fa-header .fa-language-toggle');
          assert.equal(await page.$(bar),null);
        }
      } else if(locale==='en_US'){
        await Promise.all([page.waitForNavigation(),page.locator(bar+' a:first-child').click()]);
        assert.equal(page.url(),dest);
        assert.equal(await page.$eval('html',h=>h.lang),'en');
      }
      await page.removeScriptToEvaluateOnNewDocument(emulate.identifier);
      console.log(source,locale,width,'passed');
    }
  }
  await page.setViewport({width:320,height:760});
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator,'language',{get:()=>'fr-FR'});
  });
  for(const link of [
    root+'ja/',entries['toolsbot-com']+'&utm_source=other',entries['toolsbot-com']+'&utm_medium=bad',
    entries.opendirs+'&ref=extra',entries.opendirs+'&utm_source=other',entries.opendirs+'&utm_medium=x',
    root+'ja/'+tags('opendirs','ja'),root+'ja/'+tags('toolsbot-com','ja'),
  ]){
    await page.goto(link,{waitUntil:'load'});
    await page.waitForSelector('.fa-header .fa-language-toggle');
    assert.equal(await page.$(bar),null);
  }
  // Both the product and request language menus should honour an explicit choice,
  // even when the browser suggested a different language on entry.
  const openDirs = entries.opendirs + '&email=PrivateQA&phone=PrivateQA';
  async function choose(code,expected,modal=false) {
    const picker = '#fa-demo-dialog[open] .fa-request-language-picker';
    const button = modal ? picker + ' > summary' : '.fa-language-toggle';
    const nav = modal ? picker + '[open] nav' : '#fa-languages';
    await page.locator(button).click();
    await Promise.all([
      page.waitForNavigation({waitUntil:'load'}),
      page.locator(nav+' a[hreflang="'+code+'"]').click(),
    ]);
    assert.equal(page.url(),expected);
    await page.waitForSelector('.fa-header .fa-language-toggle');
    assert.equal(await page.$eval('html',h=>h.lang),code);
  }
  await page.goto(openDirs,{waitUntil:'load'});
  await choose('ko',root+tags('opendirs','ko'));
  await page.goto(openDirs+'&topic=cooling#demo-request',{waitUntil:'load'});
  await choose('ar',root+'ar/request/'+tags('opendirs','ar')+'&topic=cooling',true);
  await choose('ko',root+tags('opendirs','ko')+'&topic=cooling#demo-request');
  await page.waitForSelector('#fa-demo-dialog[open]',{visible:true});
  // Simulate a documented incoming site, without loading the third-party page.
  for(const [host,source] of [['linkai.kr','linkai'],['aifinder.im','aifinder'],['aisotools.com','aiso_tools']]){
    const ko = source !== 'aiso_tools';
    const destination = root + (ko ? '' : 'en/');
    // HTTPS referrers otherwise disappear on the local HTTP test server.
    await page.goto(destination,{waitUntil:'load',referer:'https://'+host+'/listing?PrivateQA=discard',referrerPolicy:'origin'});
    assert.equal(await page.evaluate(()=>document.referrer),'https://'+host+'/');
    await page.waitForSelector('.fa-quote-link',{visible:true});
    const quote = await page.$eval('.fa-quote-link',a=>a.href);
    assert.equal(new URL(quote).searchParams.get('utm_source'),source,
      JSON.stringify(await page.evaluate(()=>[document.referrer,location.href,document.querySelector('.fa-quote-link').href])));
    assert.doesNotMatch(quote,/PrivateQA|discard|listing/);
    if(!ko) continue;
    await page.evaluate(() => {
      window.testEvents=[];
      window.gtag=(...args)=>window.testEvents.push(args);
    });
    await page.locator('.fa-intro-pricing').click();
    await page.locator('#callback-request summary').click();
    await page.waitForFunction(s=>window.testEvents.some(([,name,data])=>
      name==='fire_safety_callback_open' && data.source===s),{},source);
    assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(window.testEvents)),/PrivateQA|discard|listing/);
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(posts,[]);
  console.log(process.env.DIRECTORY_REFERRER_ONLY ? 'Passed: referrer paths' :
    'Passed: ToolsBot and OpenDirs, 17 languages, English fallback, pricing jump, manual choice, demo topic, no private tags or external posts.');
}finally{
  await browser.close();
}
