// Exercise the published ToolsBot link on a local preview. No external requests.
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
const entry = origin + '/fire-safety-ai/ja/?utm_source=toolsbot-com';
const tags = '?utm_source=toolsbot-com&utm_medium=referral&utm_campaign=fire_safety_global&utm_content=ja';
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
  for (const width of [320,1280]) {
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
      const dest = origin + path + tags;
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
        await page.screenshot({path:'coverage/dirlang-'+code+'.png'});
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
          assert.equal(page.url(),origin+'/fire-safety-ai/ja/'+tags);
          assert.equal(await page.$(bar),null);
        }
      } else if(locale==='en_US'){
        await Promise.all([page.waitForNavigation(),page.locator(bar+' a:first-child').click()]);
        assert.equal(page.url(),dest);
        assert.equal(await page.$eval('html',h=>h.lang),'en');
      }
      await page.removeScriptToEvaluateOnNewDocument(emulate.identifier);
      console.log(locale,width,'passed');
    }
  }
  for(const link of [origin+'/fire-safety-ai/ja/',entry+'&utm_source=other',entry+'&utm_medium=bad']){
    await page.goto(link,{waitUntil:'load'});
    await page.waitForSelector('.fa-header .fa-language-toggle');
    assert.equal(await page.$(bar),null);
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(posts,[]);
  console.log('Passed: 17 languages, English fallback, pricing jump, manual choice, no private tags or external posts.');
}finally{
  await browser.close();
}
