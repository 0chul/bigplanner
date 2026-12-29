// Run against the generated worker. Query strings miss precache, just as new links do after a release.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { preview } from 'vite';
import puppeteer from 'puppeteer';
import { parkingLanguages } from '../scripts/fire-safety-global/visitor-parking.js';
const pages = [
  ...parkingLanguages.map(({parkingPath}) => parkingPath),
  '/fire-safety-ai/maintenance-request-form/',
  '/fire-safety-ai/hotel-maintenance-handover/',
  '/fire-safety-ai/faq-manual/',
  '/fire-safety-ai/resources/',
  '/fire-safety-ai/quote-request/',
  '/fire-safety-ai/workload-calculator/',
];
const server = await preview({
  configFile:false, logLevel:'error',
  preview:{host:'127.0.0.1',port:0},
  plugins:[{name:'worker-test', configurePreviewServer(server){
    server.middlewares.use((req,res,next)=>{
      if(req.url!=='/worker-test') return next();
      res.setHeader('Content-Type','text/html');
      res.end('<main>Test</main>');
    });
  }}]
});
const origin='http://127.0.0.1:'+server.httpServer.address().port;
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
let browser;
try{
  browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH || (existsSync(chrome)?chrome:undefined),args:['--disable-background-networking']});
  const p=await browser.newPage();
  p.setDefaultTimeout(15000);
  await p.setRequestInterception(true);
  p.on('request',r=>r.method()==='GET' && new URL(r.url()).origin===origin?r.continue():r.abort());
  await p.goto(origin+'/worker-test');
  await p.evaluate(()=>navigator.serviceWorker.register('/sw.js').then(()=>true));
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const wrong=[];
  for(const path of pages){
    const page=readFileSync(new URL('../dist'+path+'index.html',import.meta.url),'utf8');
    const title=page.match(/<title>(.*?)<\/title>/s)[1];
    for(const suffix of ['?ref=building-desk','']){
      const response=await p.goto(origin+path+suffix,{waitUntil:'load'});
      // Chromium may omit the network response for a worker cache hit.
      if(response) assert.equal(response.status(), 200);
      assert.equal(p.url(),origin+path+suffix);
      const state=await p.evaluate(()=>({
        controlled:!!navigator.serviceWorker.controller,canonical:document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
        title:document.querySelector('title')?.innerHTML, parking:document.querySelector('#scenario')?.disabled===false
      }));
      assert.ok(state.controlled,path);
      if(state.canonical!=='https://bigplanner.co.kr'+path || state.title!==title ||
        (path.includes('visitor-parking/') && !state.parking)) wrong.push([path+suffix,state.title]);
    }
  }
  assert.deepEqual(wrong,[]);
  console.log('PASS',pages.length*2,'service worker navigations with and without query strings');
} finally {await browser?.close();await server.close()}
