// After build, run against a local preview. Block external traffic. Never submit a request.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import puppeteer from 'puppeteer';
import { parkingLanguages } from '../scripts/fire-safety-global/visitor-parking.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';
import { siteOrigin } from '../src/utils/fireSafetyLocales.js';
const {origin, hostname} = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['127.0.0.1', 'localhost'].includes(hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined), args:['--disable-background-networking'] });
const dist = file => readFileSync(new URL('../dist'+file, import.meta.url), 'utf8');
const prices = JSON.parse(readFileSync(new URL('../src/data/fireSafetyPriceFirst.json',import.meta.url),'utf8'));
const price = '#fa-price-first';
const barriers = {ko:/차단기/, en:/barrier/i, fr:/barrière/i, de:/Schranke/i, ja:/ゲート/, 'zh-Hant':/閘/};
const errors = [];
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(8500);
  p.on('pageerror', e => errors.push(e.message));
  await p.setBypassServiceWorker(true);
  await p.setCacheEnabled(false);
  await p.setRequestInterception(true);
  p.on('request', req => {
    if (req.method() !== 'GET') errors.push(req.method());
    return req.method() === 'GET' && new URL(req.url()).origin === origin ? req.continue() : req.abort();
  });
  await p.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText: async s => {window.testCopy = s;}}});
  });
  const open = async url => {
    assert.equal(new URL(url).origin, origin);
    assert.equal((await p.goto(url, {waitUntil:'load'})).status(), 200);
  };
  const codes = parkingLanguages.map(l=>l.code);
  assert.deepEqual([...codes].sort(), ['de','en','fr','ja','ko','zh-Hant']);
  let pairs = 0;
  for (const {code,parkingPath,copy:c,resourcesPath,feedPath,quotePath} of parkingLanguages) {
    const url = siteOrigin + parkingPath;
    assert.ok(dist('/sitemap.xml').includes('<loc>'+url+'</loc>'));
    assert.ok(dist(resourcesPath+'index.html').includes('href="'+parkingPath+'"'));
    assert.ok(dist(feedPath).includes('<link>'+url+'</link>'), feedPath);
    await open(origin+parkingPath+'?private=test');
    assert.equal(await p.$eval('link[rel=canonical]',l=>l.href),url);
    const langs = await p.$$eval('link[hreflang]', ls => ls.map(l=>l.hreflang));
    assert.deepEqual(langs.sort(),[...codes,'x-default'].sort());
    assert.equal(await p.$eval('.sales .request',a=>a.pathname),quotePath);
    const links = () => p.$$eval('a', as=>as.map(a=>a.href));
    const before = await links();
    assert.ok(!before.some(a=>a.includes('private=')));
    const demo = await p.$eval('[data-guide-demo]',a=>a.href);
    const sample = await p.$eval('[data-guide-case]',a=>a.href);
    const callback = await p.$eval('.guide-actions', d=>d.querySelector('[href$="#callback-request"]')?.href);
    assert.equal(new URL(demo).searchParams.get('topic'),'parking');
    assert.equal(publishedCampaign(new URL(demo).searchParams)?.utm_source,'visitor_parking');
    assert.equal(new URL(sample).hash,'#sample-parking');
    for (const width of [320,390,1280]) {
      await p.setViewport({width,height:886});
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow<=1, code+' @ '+width+' overflow '+overflow);
    }
    for(const [i,s] of c.guidance.entries()){
      await p.select('#rule',String(i));
      assert.equal(await p.$eval('#reply',e=>e.textContent),s+' '+c.reply[0]);
    }
    for(const other of parkingLanguages.filter(l=>l.code!==code)){
      await p.select('#pair',other.code);
      for(const i of [0,1,2]){
        await p.select('#scenario',String(i));
        const expected = lang => (i===0 ? lang.guidance[3]+' ' : '')+lang.reply[i];
        assert.equal(await p.$eval('#reply',e=>e.textContent),expected(c));
        assert.equal(await p.$eval('#second p',e=>e.textContent),expected(other.copy));
        assert.equal(await p.$eval('#rule-block',e=>e.hidden),i!==0);
        assert.equal(await p.$eval('#memo',e=>e.textContent),c.notes[i]);
        await p.click('#copy');
        const msg = await p.evaluate(()=>window.testCopy);
        assert.ok(msg.includes(expected(c)) && msg.includes(expected(other.copy)) && !msg.includes(c.notes[i]));
        await p.click('#copy-staff');
        assert.equal(await p.evaluate(()=>window.testCopy),c.cases[i]+'\n'+c.notes[i]);
        pairs++;
      }
    }
    assert.deepEqual(await links(),before);
    await p.emulateMediaType('print');
    const print = await p.evaluate(()=>document.body.innerText);
    assert.ok(print.includes(c.reply[2]) && !print.includes(c.notes[2]) && !print.includes(c.demo) && !print.includes(c.limit));
    await p.emulateMediaType('screen');
    await p.select('#pair','');
    assert.equal(await p.$eval('#second',e=>e.hidden),true);
    await open(sample);
    await p.waitForSelector('#fa-scenario-0[aria-current="step"]');
    await open(demo);
    await p.waitForSelector(price,{visible:true});
    assert.equal(await p.$eval(price,e=>e.checked),false);
    await p.locator('button[name="role"][value="site"]').click();
    await p.waitForFunction(()=>window.dataLayer?.some(e=>e[1]==='fire_safety_demo_form_start' && e[2]?.source==='visitor_parking'));
    await p.locator('#fa-demo-company').fill('QA');
    await p.locator('.fa-form-next').click();
    await p.locator('#fa-demo-name').fill('QA');
    await p.locator('#fa-demo-email').fill('qa@example.invalid');
    await p.locator('.fa-form-next').click();
    const suggestion = '.fa-topic-suggestion [data-topic="parking"]';
    await p.waitForSelector(suggestion,{visible:true});
    assert.equal(await p.$eval(price,e=>e.checked),false);
    assert.equal(await p.$eval('#fa-demo-consent',e=>e.checked),false);
    assert.equal(await p.$eval('#fa-demo-interests',e=>e.value),'');
    await p.locator(suggestion).click();
    const chosen = await p.$eval('#fa-demo-interests',e=>e.value);
    assert.match(chosen,barriers[code]);
    assert.equal(chosen,await p.$eval(suggestion,e=>e.getAttribute('aria-label')));
    await p.locator(price).click();
    assert.equal(await p.$eval('#fa-demo-interests',e=>e.value),prices[code].preference+'\n'+chosen);
    assert.equal(await p.$eval('#fa-demo-consent',e=>e.checked),false);
    await p.locator(price).click();
    assert.equal(await p.$eval('#fa-demo-interests',e=>e.value),chosen);
    assert.equal(await p.$eval('#fa-demo-consent',e=>e.checked),false);
    if (code==='ko') {
      await open(callback);
      await p.waitForSelector('#callback-request[open]',{visible:true});
      await p.waitForFunction(()=>window.dataLayer?.some(e=>e[1]==='fire_safety_callback_open' && e[2]?.source==='visitor_parking'));
    } else assert.equal(callback,undefined);
    console.log('PASS',code,parkingPath);
  }
  assert.deepEqual(errors,[]);
  assert.equal(pairs,90);
  console.log('PASS',pairs,'paired replies, internal notes, print isolation and local demo journeys');
} finally { await browser.close(); }
