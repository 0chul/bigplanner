import assert from 'node:assert/strict';
import {preview} from 'vite';
import {existsSync} from 'node:fs';
import puppeteer from 'puppeteer';
import {readFileSync} from 'node:fs';
import {fireSafetyLanguages as langs} from '../src/utils/fireSafetyLocales.js';
const web=await preview({preview:{host:'127.0.0.1',port:0}});
const origin='http://127.0.0.1:'+web.httpServer.address().port;
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),headless:true,args:['--disable-background-networking']});
try{
const page=await browser.newPage();
page.setDefaultTimeout(7000);
await page.setCacheEnabled(false);
await page.setBypassServiceWorker(true);await page.setRequestInterception(true);
const problems=[];page.on('pageerror',e=>problems.push(e.message));
page.on('request', r => {
  if (r.method() !== 'GET') problems.push(r.method());
  return r.url().startsWith(origin + '/') && r.method() === 'GET' ? r.continue() : r.abort();
});
const mobile = { width: 390, height: 844 };
const prices = JSON.parse(readFileSync(new URL('../src/data/fireSafetyPriceFirst.json',import.meta.url),'utf8'));
const price = '#fa-price-first';
const hotelWords = { ko: /호텔|객실/, en: /hotel|guest room/i, ja: /客室/, 'zh-Hant': /客房/,
  de: /Hotelzimmer/i, fr: /chambre/, it: /camera/, es: /habitación/, pt: /quarto/, nl: /hotelkamer/,
  he: /חדר המלון/, ar: /الغرفة/, nb: /hotellrom/i, da: /hotelværel/i, sv: /hotellrum/i,
  fi: /hotellihuone/i, is: /hótelherbergi/i };
const links = () => page.$$eval('a', anchors => anchors.map(a => a.href));
async function openLocal(href) {
  assert.equal(new URL(href).origin, origin);
  assert.equal((await page.goto(href, { waitUntil: 'load' })).status(), 200);
}
await page.evaluateOnNewDocument(()=>{
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async note=>{window.fakeNote=note;}}});
 window.print=()=>{window.requestPrint=true};
});
for (const {code,path,feedPath,direction='ltr'} of langs){
 const hotel=path+'hotel-maintenance-handover/';
 const c=JSON.parse(readFileSync('scripts/fire-safety-global/hotel-desk/'+code.toLowerCase()+'.json','utf8'));
 assert.ok(readFileSync('dist'+feedPath,'utf8').includes(hotel));
 await page.setViewport(mobile);
 await openLocal(origin + hotel + '?probe=PrivateQA&topic=parking');
 await page.waitForSelector('button#copy:enabled');
 const before = await links();
 assert.ok(before.every(href => !/PrivateQA|topic=parking/.test(href)));
 const sample = await page.$eval('.lead .guide-actions a[data-guide-case]', a => a.href);
 const demo = await page.$eval('.lead .guide-actions a[data-guide-demo]', async a => {
   await document.fonts.ready;
   const rect = a.getBoundingClientRect();
   return rect.top >= 0 && rect.bottom <= innerHeight && rect.height > 0 &&
     getComputedStyle(a).visibility === 'visible' && a.textContent.trim() ? a.href : null;
 });
 assert.ok(demo, code + ' hotel demo must be visible without scrolling');
 assert.equal(await page.$eval('html', el => el.dir), direction);
 await page.click('header summary');
 const choices = await page.$$eval('nav a', els=>els.map(a=>[a.hreflang, a.pathname, a.offsetHeight>0]));
 assert.deepEqual(choices, langs.map(l=>[l.code, l.path+'hotel-maintenance-handover/', true]));
 await page.keyboard.press('Escape');
 assert.equal(await page.$eval('details', el => el.open), false);
 assert.equal(demo, await page.$eval('.business .primary', a => a.href));
 const callbacks = await page.$$eval('a[href$="#callback-request"]', els => els.map(a => a.href));
 assert.deepEqual(callbacks, code === 'ko' ? [callbacks[0], callbacks[0]] : []);
 assert.equal(await page.$$eval('.follow li:not([hidden])',els=>els.length),3);
 await page.click('#sample');
 if (direction === 'rtl') {
   assert.equal(await page.$eval('#desk-3', el=>el.dir), 'ltr');
   assert.equal(await page.$$eval('#note dd', els=>els[3].dir), 'ltr');
 }
 assert.deepEqual(await page.$$eval('.follow li:not([hidden])',els=>els.map(el=>el.textContent)),[c.flags[0],c.flags[3],c.recheck]);
 await page.click('#copy');
 const note=await page.evaluate(()=>window.fakeNote);
 for(const part of [c.example,c.options[1][4],c.options[3][3],c.flags[3],c.recheck])assert.ok(note.includes(part));
 assert.ok(!/PrivateQA|bigplanner0799/.test(note));assert.equal(await page.$eval('.notice',n=>n.textContent),c.copied);
 for (const width of [320,390,1200]){
   await page.setViewport({width,height:980});
   await page.click('header summary');
   const size=await page.evaluate(()=>({wide:document.documentElement.scrollWidth>innerWidth,cut:[...document.querySelectorAll('a,button,select')].some(x=>x.getBoundingClientRect().right>innerWidth+1||x.getBoundingClientRect().left< -1||!x.offsetHeight)}));
   assert.deepEqual(size,{wide:false,cut:false},code+' '+width);
   await page.keyboard.press('Escape');

 }
 const count=await page.evaluate(()=>{
   const sel=[...document.querySelectorAll('select')],changed=new Event('change',{bubbles:true});let count=0;
   for(let a=0;a<5;a++) for(let b=0;b<3;b++) for(let c=0;c<5;c++) for(let repeat of [false,true]){
      sel[1].selectedIndex=a;sel[2].selectedIndex=b;sel[3].selectedIndex=c;document.getElementById('repeat').checked=repeat;
      sel[3].dispatchEvent(changed);
      const [access,time,slot,diff,same,reported]=[...document.querySelectorAll('.follow li')].map(x=>!x.hidden);
      if(access!==(b===0)||time!==(a===0)||slot!==(c===0)||diff!==(!!a&&!!c&&a!==c)||same!==(a===c&&a!==0&&b!==0)||reported!==repeat)throw Error([a,b,c,repeat].join(' '));
      count++;
   }
   return count;
 });
 assert.equal(count,150);
 assert.deepEqual(await links(), before, 'Worksheet choices must stay local');
 await page.click('#sample');await page.click('#print');
 assert.equal(await page.evaluate(()=>window.requestPrint),true);
 await page.emulateMediaType('print');
 assert.equal(await page.evaluate(()=>['.choices','.lead','.business','.privacy','.actions','.notice'].every(x=>!document.querySelector(x).offsetHeight)&&document.querySelector('.blanks').offsetHeight>0&&document.querySelector('#note').offsetHeight>0),true);
 const pdf=await page.pdf({format:'A4',preferCSSPageSize:true});assert.equal((Buffer.from(pdf).toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1);
 await page.emulateMediaType('screen');await page.click('#reset');
 assert.deepEqual(await page.$$eval('select',els=>els.map(el=>el.selectedIndex)),[0,0,0,0,0]);assert.equal(await page.$eval('#repeat',el=>el.checked),false);
 assert.equal(await page.$eval('#sample-caption',el=>el.hidden),true);
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:undefined});});
 await page.click('#copy');assert.equal(await page.$eval('.notice',n=>n.textContent),c.copyFailed);
 await page.setViewport(mobile);
 await openLocal(sample);
 await page.waitForSelector('#fa-scenario-1[aria-current="step"]', { visible: true });
 assert.equal(new URL(page.url()).hash, '#sample-cooling');
 await openLocal(demo);
 await page.waitForSelector(price, { visible: true });
 assert.equal(await page.$eval(price, el => el.checked), false);
 await page.locator('button[name="role"][value="site"]').click();
 await page.waitForFunction(() => window.dataLayer?.some(e =>
   e[1] === 'fire_safety_demo_form_start' && e[2]?.source === 'hotel_desk'));
 await page.locator('#fa-demo-company').fill('QA');
 await page.locator('.fa-form-next').click();
 await page.locator('#fa-demo-name').fill('QA');
 await page.locator('#fa-demo-email').fill('qa@example.invalid');
 await page.locator('.fa-form-next').click();
 const suggestion = '.fa-topic-suggestion [data-topic="cooling"]';
 await page.waitForSelector(suggestion, { visible: true });
 assert.equal(await page.$eval(price, el => el.checked), false);
 assert.equal(await page.$eval('#fa-demo-consent', el => el.checked), false);
 assert.match(await page.$eval(suggestion, el => el.textContent), hotelWords[code]);
 assert.equal(await page.$eval('#fa-demo-interests', el => el.value), '');
 await page.click(suggestion);
 const chosen = await page.$eval('#fa-demo-interests', el => el.value);
 assert.match(chosen, hotelWords[code]);
 assert.equal(chosen, await page.$eval(suggestion, el => el.getAttribute('aria-label')));
 await page.locator(price).click();
 assert.equal(await page.$eval('#fa-demo-interests', el => el.value), prices[code].preference + '\n' + chosen);
 assert.equal(await page.$eval('#fa-demo-consent', el => el.checked), false);
 await page.locator(price).click();
 assert.equal(await page.$eval('#fa-demo-interests', el => el.value), chosen);
 assert.equal(await page.$eval('#fa-demo-consent', el => el.checked), false);
 if (code === 'ko') {
   await openLocal(callbacks[0]);
   await page.waitForSelector('#callback-request[open]', { visible: true });
   await page.waitForFunction(() => window.dataLayer?.some(e =>
     e[1] === 'fire_safety_callback_open' && e[2]?.source === 'hotel_desk'));
 }
 console.log(code,'150 combinations, A4, copy, reset, mobile hotel demo OK');
}
assert.deepEqual(problems,[]);console.log('PASS');
}finally{await browser.close();await web.close()}
