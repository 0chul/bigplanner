// Exercise the browser handoff on a local production preview. Every write is mocked.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';
import { readBrief } from '../scripts/fire-safety-global/quote-request.js';

const base = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname) && ['http:', 'https:'].includes(base.protocol));
assert.equal(fireSafetyLanguages.length, 17);
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--disable-background-networking', '--no-sandbox'],
});
const posts = [];
const violations = [];
const draftKey = 'bp:facility-quote:v1';

try {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.setViewport({width:320, height:820});
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('pageerror', e => violations.push(e.message));
  page.on('request', req => {
    const url = new URL(req.url());
    if (req.method() === 'GET' && url.origin === base.origin) return req.continue();
    if (url.hostname.endsWith('.supabase.co') &&
        ['/rest/v1/inquiries', '/rest/v1/fire_safety_demo_requests'].includes(url.pathname)) {
      const headers = {
        'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': req.headers()['access-control-request-headers'] || '*',
        'content-type': 'application/json',
      };
      if (req.method() === 'OPTIONS') return req.respond({status:204, headers});
      if (req.method() === 'POST') {
        posts.push({path:url.pathname, data:JSON.parse(req.postData())});
        return req.respond({status:201, headers, body:''});
      }
    }
    if (req.method() === 'POST') violations.push(url.pathname);
    return req.abort();
  });

  const visible = selector => page.waitForSelector(selector, {visible:true});
  const checked = selector => page.$eval(selector, el => el.checked);
  const value = selector => page.$eval(selector, el => el.value);
  const draft = () => page.evaluate(key => sessionStorage.getItem(key), draftKey);
  const fit = async code => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth + 1), code + ' horizontal overflow');
  async function reviewDemo() {
    const site = 'button[name=role][value=site]';
    await visible(site);
    await page.click(site);
    await visible('#fa-demo-company');
    await page.type('#fa-demo-company','TransferQA');
    await page.click('.fa-form-next');
    await visible('#fa-demo-email');
    await page.type('#fa-demo-name','SampleQA');
    await page.type('#fa-demo-email','qa@example.invalid');
    await page.click('.fa-form-next');
    await visible('#fa-demo-consent');
  }

  for (const {code, quotePath, path: productPath, requestPath} of fireSafetyLanguages) {
    const ko = code === 'ko';
    const prior = posts.length;
    const copy = readBrief(code);
    const link = ko ? '#q-call' : '#q-demo';
    if (!ko) {
      await page.goto(base.origin + productPath + '#cost-inquiry',{waitUntil:'load'});
      await visible('#cost-inquiry .fa-price-demo');
      const action = new URL(await page.$eval('#cost-inquiry .fa-price-demo', a => a.href));
      assert.equal(action.pathname,requestPath,code);
      assert.equal(action.searchParams.get('topic'),'cost',code);
      await fit(code);
    }
    await page.goto(base.origin + quotePath, {waitUntil:'load'});
    await visible('#q-carry');
    assert.equal(await checked('#q-carry'), false, code);
    const target = await page.$eval(link, a => a.href);
    await page.type('#q-sites', '３');
    await page.type('#q-monthly', '٤٤٠');
    await page.$$eval('.editor fieldset input[type=checkbox]', boxes => {
      for (const box of boxes) if (!box.checked) box.click();
    });
    await page.select('#q-log',copy.systems[1]);
    await page.click('#q-carry');
    assert.ok(await checked('#q-carry'),code);
    assert.equal(await draft(),null,code+' stored before navigation');
    await fit(code);
    if (ko) {
      await page.type('#q-monthly','x');
      await page.click(link);
      assert.equal(page.url(),base.origin + quotePath);
      assert.equal(await draft(),null);
      await page.focus('#q-monthly');
      await page.keyboard.press('End');
      await page.keyboard.press('Backspace');
      assert.equal(await value('#q-monthly'),'٤٤٠');
    }
    await Promise.all([page.waitForNavigation({waitUntil:'load'}), page.click(link)]);
    assert.equal(page.url(),target,code+' draft leaked into URL');
    assert.doesNotMatch(decodeURIComponent(target), /440|٤٤٠|３|sites=|monthly=|tasks=|records=/);
    const consent = ko ? '.fa-callback [name=permission]' : '#fa-demo-consent';
    const submit = ko ? '.fa-callback button[type=submit]' : '.fa-form-submit';
    let summary;
    if (ko) {
      await visible('#callback-request[open] #fa-call-brief');
      assert.ok(await checked('#fa-call-brief'));
      summary = await page.$eval('.fa-call-brief', el => el.textContent);
      assert.ok(summary.includes(copy.sites) && summary.includes('3'));
      await page.type('#fa-call-name','SampleQA');
      await page.type('#fa-call-phone','01000000000');
    } else {
      await reviewDemo();
      await visible('.fa-form-extras[open] #fa-demo-interests');
      assert.equal(await value('#fa-demo-buildingCount'),'3',code);
      summary = await value('#fa-demo-interests');
      assert.equal(summary.trim().split('\n').length,3,code);
      assert.ok(summary.length <= 1000,code);
    }
    assert.equal(await draft(), null, code+' draft not consumed');
    assert.match(summary,/440|٤٤٠/);
    for (const text of [copy.monthly,copy.tasks,copy.records,...copy.choices,copy.systems[1]]) {
      assert.ok(summary.includes(text),code+' missing '+text);
    }
    await fit(code);
    assert.equal(await checked(consent),false,code);
    assert.equal(posts.length,prior,code+' premature submission');

    if (ko || code === 'en') {
      await page.click(submit);
      if (!ko) await page.waitForSelector('#fa-demo-consent[aria-invalid=true]');
      assert.equal(posts.length,prior,'submitted without consent');
      await page.click(consent);
      assert.equal(await checked(consent),true);
      await page.click(submit);
      await visible(ko ? '.fa-call-success' : '.fa-form-success');
      assert.equal(posts.length,prior+1);
      const {path,data} = posts.at(-1);
      if (ko) {
        assert.equal(path,'/rest/v1/inquiries');
        assert.equal(data.phone,'010-0000-0000');
        assert.equal(data.name,'SampleQA');
        assert.match(data.message,/^\[방재실 AI 전화 상담\]/);
        for (const text of [copy.sites,'3',copy.monthly,'440',...copy.choices,copy.systems[1]]) {
          assert.ok(data.message.includes(text),'callback missing '+text);
        }
      } else {
        assert.equal(path,'/rest/v1/fire_safety_demo_requests');
        assert.equal(data.building_count,3);
        assert.equal(data.interests,summary.trim());
        assert.equal(data.consent_granted,true);
        assert.equal(data.email,'qa@example.invalid');
      }
      // A same-document link to the current hash keeps the receipt. Revisit with a new document.
      await page.reload({waitUntil:'load'});
      if (ko) {
        await visible('#callback-request[open] #fa-call-phone');
        assert.equal(await page.$('#fa-call-brief'),null);
      } else {
        await reviewDemo();
        assert.equal(await value('#fa-demo-interests'),'');
        assert.equal(await value('#fa-demo-buildingCount'),'');
      }
      assert.equal(await checked(consent),false);
    }
    console.log('PASS',code,'320px, explicit quote transfer, localized fields and consent');
  }
  // Even after opt-in, the visitor can exclude the fields on the final phone form.
  const koPath = base.origin + fireSafetyLanguages.find(l=>l.code==='ko').quotePath;
  await page.goto(koPath);
  await visible('#q-carry');
  await page.type('#q-monthly','9601');
  await page.click('#q-carry');
  await page.$eval('#q-call', link => link.referrerPolicy = 'no-referrer');
  await Promise.all([page.waitForNavigation(),page.click('#q-call')]);
  assert.equal(await page.evaluate(() => document.referrer), '');
  await visible('#fa-call-brief');
  await page.click('#fa-call-brief');
  await page.type('#fa-call-name','SampleQA');
  await page.type('#fa-call-phone','01000000000');
  await page.click('.fa-callback [name=permission]');
  await page.click('.fa-callback button[type=submit]');
  await visible('.fa-call-success');
  assert.equal(posts.length,3);
  assert.doesNotMatch(posts.at(-1).data.message,/9601|월평균|건물 수/);
  // A direct link without the opt-in must still start with a clean form.
  await page.goto(koPath);
  await visible('#q-carry');
  await page.type('#q-monthly','9601');
  await Promise.all([page.waitForNavigation(),page.click('#q-call')]);
  await visible('#callback-request[open] #fa-call-phone');
  assert.equal(await page.$('#fa-call-brief'),null);
  // The worksheet is the source even when opened by its full filename.
  await page.goto(koPath + 'index.html');
  await visible('#q-carry');
  await page.click('#q-carry');
  await Promise.all([page.waitForNavigation(),page.click('#q-call')]);
  await visible('#fa-call-brief');
  assert.equal(await draft(),null);
  assert.equal(posts.length,3);
  assert.deepEqual(violations,[]);
} finally {
  await browser.close();
}
