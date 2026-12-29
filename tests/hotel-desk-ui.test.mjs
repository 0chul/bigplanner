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
await page.setBypassServiceWorker(true);await page.setRequestInterception(true);
const problems=[];page.on('pageerror',e=>problems.push(e.message));
page.on('request',r=>r.url().startsWith(origin+'/')&&r.method()==='GET'?r.continue():r.abort());
await page.evaluateOnNewDocument(()=>{
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async note=>{window.fakeNote=note;}}});
 window.print=()=>{window.requestPrint=true};
});
for (const {code,path,feedPath,resourcesPath} of langs.filter(x=>['ko','en','ja','zh-Hant'].includes(x.code))){
 const hotel=path+'hotel-maintenance-handover/';
 const c=JSON.parse(readFileSync('scripts/fire-safety-global/hotel-desk/'+code.toLowerCase()+'.json','utf8'));
 assert.ok(readFileSync('dist'+feedPath,'utf8').includes(hotel));
 const current=await page.goto(origin+hotel+'?probe=PrivateQA',{waitUntil:'domcontentloaded'});
 assert.equal(current.status(),200);
 await page.waitForSelector('button#copy:enabled');
 assert.equal(await page.$$eval('.follow li:not([hidden])',els=>els.length),3);
 await page.click('#sample');
 assert.deepEqual(await page.$$eval('.follow li:not([hidden])',els=>els.map(el=>el.textContent)),[c.flags[0],c.flags[3],c.recheck]);
 await page.click('#copy');
 const note=await page.evaluate(()=>window.fakeNote);
 for(const part of [c.example,c.options[1][4],c.options[3][3],c.flags[3],c.recheck])assert.ok(note.includes(part));
 assert.ok(!/PrivateQA|bigplanner0799/.test(note));assert.equal(await page.$eval('.notice',n=>n.textContent),c.copied);
 for (const width of [320,390,1200]){
   await page.setViewport({width,height:980});
   const size=await page.evaluate(()=>({wide:document.documentElement.scrollWidth>innerWidth,cut:[...document.querySelectorAll('a,button,select')].some(x=>x.getBoundingClientRect().right>innerWidth+1||x.getBoundingClientRect().left< -1||!x.offsetHeight)}));
   assert.deepEqual(size,{wide:false,cut:false},code+' '+width);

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
 console.log(code,'150 combinations, A4, copy, reset OK');
}
assert.deepEqual(problems,[]);console.log('PASS');
}finally{await browser.close();await web.close()}
