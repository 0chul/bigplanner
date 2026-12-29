// Local production preview only. Every request except a same-origin GET is mocked or blocked.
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
const demoPath = '/rest/v1/fire_safety_demo_requests';
const posts = [];
const violations = [];

try {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.setViewport({width:320,height:820});
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('pageerror', error => violations.push(error.message));
  page.on('request', req => {
    const url = new URL(req.url());
    if (req.method() === 'GET' && url.origin === base.origin) return req.continue();
    if (url.hostname.endsWith('.supabase.co') && url.pathname === demoPath) {
      const headers = {
        'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': req.headers()['access-control-request-headers'] || '*',
        'content-type': 'application/json',
      };
      if (req.method() === 'OPTIONS') return req.respond({status:204, headers});
      if (req.method() === 'POST') {
        posts.push(JSON.parse(req.postData()));
        return req.respond({status:201, headers, body:''});
      }
    }
    if (!['GET', 'OPTIONS'].includes(req.method())) violations.push(req.method() + ' ' + url.pathname);
    return req.abort();
  });
  const visible = selector => page.waitForSelector(selector, {visible:true});
  const click = selector => page.locator(selector).click();
  const checked = selector => page.$eval(selector, el => el.checked);
  const value = selector => page.$eval(selector, el => el.value);
  const price = '#fa-price-first';
  const consent = '#fa-demo-consent';
  const submit = '.fa-form-submit';
  const site = 'button[name=role][value=site]';
  const fit = async stage => {
    const clipped = await page.evaluate(() => [
      document.documentElement, ...document.querySelectorAll('.fa-request-form, .fa-form-body, .fa-form-fields'),
    ].filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1).map(el => el.className || el.tagName));
    assert.deepEqual(clipped, [], stage + ' horizontal overflow');
  };
  const readChoice = () => page.$eval(price, el => {
    const label = el.labels[0];
    const rect = label.getBoundingClientRect();
    return {
      text:label.innerText.trim(), optional:el.type === 'checkbox' && !el.required,
      fits:rect.width > 0 && rect.left >= -1 && rect.right <= innerWidth + 1,
    };
  });

  async function reviewAndSend(code, brief) {
    const before = posts.length;
    const context = code + (brief ? ' worksheet' : ' landing');
    await visible((code === 'ko' ? '#fa-demo-dialog[open] ' : '#demo-request ') + price);
    await visible(site);
    const choice = await readChoice();
    assert.ok(choice.text && choice.optional && choice.fits, context + ' price option');
    assert.equal(await checked(price), false, context + ' preselected price option');
    await fit(context + ' role');
    if (process.env.CAPTURE_PRICING && ['ko','ar','en'].includes(code) && !brief)
      await page.screenshot({path:'coverage/price-first-' + code + '.png'});
    await click(price);
    assert.equal(await checked(price), true, context);
    await click(site);
    await visible('#fa-demo-company');
    await page.type('#fa-demo-company','PricingQA');
    await fit(context + ' company');
    await click('.fa-form-next');
    await visible('#fa-demo-email');
    await page.type('#fa-demo-name','ContactQA');
    await page.type('#fa-demo-email','price-qa@example.invalid');
    await fit(context + ' contact');
    await click('.fa-form-next');
    await visible(consent);
    await visible(price);
    await visible('.fa-form-extras[open] #fa-demo-interests');
    assert.equal((await value('#fa-demo-interests')).split('\n')[0], choice.text);
    assert.equal(await page.$('.fa-topic-suggestion [data-topic="cost"]'),null);
    assert.deepEqual(await readChoice(), choice, context + ' review price label');
    assert.equal(await checked(price), true, context + ' option lost');
    await click(price);
    assert.equal(await checked(price), false, context);
    await visible('.fa-topic-suggestion [data-topic="cost"]');
    const original = (await value('#fa-demo-interests')).trim();
    assert.ok(!original.includes(choice.text),context + ' preference removed on opt-out');
    assert.equal(await checked(consent), false, context);
    await click(price);
    assert.equal(await checked(price), true, context);
    assert.equal(await checked(consent), false, context + ' price option is not consent');
    const text = (await value('#fa-demo-interests')).trim();
    assert.equal(text,choice.text + (original ? '\n' + original : ''),context + ' changes must be visible in the editable message');
    if (brief) {
      await visible('.fa-form-extras[open] #fa-demo-buildingCount');
      assert.equal(await value('#fa-demo-buildingCount'), '3');
      for (const item of [brief.monthly, '440', brief.tasks, ...brief.choices, brief.records, brief.systems[1]]) {
        assert.ok(text.includes(item), context + ' missing ' + item);
      }
    } else {
      assert.equal(await value('#fa-demo-buildingCount'), '', context);
      assert.equal(text, choice.text, context + ' unsolicited additional interests');
    }
    await fit(context + ' review');
    assert.equal(posts.length, before, context + ' early POST');
    await click(submit);
    await visible('#fa-demo-consent[aria-invalid=true]');
    assert.equal(posts.length, before, context + ' posted without consent');
    await click(consent);
    assert.equal(await checked(consent), true, context);
    await click(submit);
    await visible('.fa-form-success');
    await fit(context + ' receipt');
    assert.equal(posts.length, before + 1, context + ' expected a single demo POST');
    const body = posts.at(-1);
    assert.match(body.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    assert.ok(body.interests.startsWith(choice.text), context + ' visible price preference must come first');
    assert.equal(body.interests, text, context + ' added tags or lost details');
    assert.deepEqual(body, {
      id:body.id, company_name:'PricingQA', contact_name:'ContactQA', email:'price-qa@example.invalid',
      role:'site', building_count:brief ? 3 : null, interests:body.interests, consent_granted:true,
      consent_version:'fire-safety-demo-v1-2026-11-17', source_path:'/fire-safety-ai',
    }, context + ' demo schema or values changed');
    assert.deepEqual(violations, [], context);
    console.log('PASS', context, '320px cost topic, optional reply preference, independent consent, mocked demo');
  }

  for (const {code, path, requestPath} of fireSafetyLanguages) {
    await page.goto(base.origin + path + '#cost-inquiry', {waitUntil:'load'});
    const action = '#cost-inquiry .fa-price-demo';
    await visible(action);
    await fit(code + ' pricing');
    if (code === 'ko') {
      await click(action);
    } else {
      await Promise.all([page.waitForNavigation({waitUntil:'load'}), click(action)]);
      const url = new URL(page.url());
      assert.equal(url.pathname, requestPath, code);
      assert.equal(url.searchParams.get('topic'), 'cost', code);
    }
    await reviewAndSend(code);
  }

  const ko = fireSafetyLanguages.find(language => language.code === 'ko');
  const brief = readBrief('ko');
  await page.goto(base.origin + ko.quotePath, {waitUntil:'load'});
  await visible('#q-carry');
  await visible('#q-demo');
  assert.equal(await checked('#q-carry'), false);
  await page.type('#q-sites', '３');
  await page.type('#q-monthly', '٤٤٠');
  await page.$$eval('.editor fieldset input[type=checkbox]', boxes => {
    for (const box of boxes) if (!box.checked) box.click();
  });
  await page.select('#q-log', brief.systems[1]);
  await click('#q-carry');
  assert.equal(await checked('#q-carry'), true);
  await fit('ko worksheet');
  const target = await page.$eval('#q-demo', a => a.href);
  await Promise.all([page.waitForNavigation({waitUntil:'load'}), click('#q-demo')]);
  assert.equal(page.url(), target, 'same-tab handoff kept choices out of URL');
  const endpoint = new URL(page.url());
  assert.equal(endpoint.pathname, ko.path);
  assert.equal(endpoint.hash, '#demo-request');
  assert.doesNotMatch(decodeURIComponent(target), /440|٤٤٠|３|sites=|monthly=|tasks=|records=/);
  await reviewAndSend('ko', brief);
  assert.equal(await page.evaluate(() => sessionStorage.getItem('bp:facility-quote:ko-demo:v1')), null);
  assert.equal(await page.evaluate(() => sessionStorage.getItem('bp:facility-quote:v1')), null);
  assert.equal(posts.length, 18);
  assert.equal(new Set(posts.map(item => item.id)).size, posts.length);
  assert.deepEqual(violations, []);
} finally {
  await browser.close();
}
