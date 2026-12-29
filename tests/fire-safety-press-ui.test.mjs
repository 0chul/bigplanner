// Test referral handoff on an isolated preview. No site data, analytics or form submissions leave the browser.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';

const base = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath:process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args:['--disable-background-networking'],
});
const root = base.origin + '/fire-safety-ai/';
const article = 'https://newsmeter.co.kr/article/1010146?private=ignored';
const page = await browser.newPage();
const errors = [];
try {
  page.setDefaultTimeout(8000);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.method() !== 'GET') errors.push('Unexpected ' + r.method());
    if (r.method() === 'GET' && new URL(r.url()).origin === base.origin) return r.continue();
    return r.abort();
  });
  page.on('pageerror', err => errors.push(err.message));
  for (const [referrer, path, source, content] of [
    ['https://newsmeter.co.kr.attacker.invalid/', 'workload-calculator/', 'workload_calculator','ko'],
    [article, 'en/workload-calculator/', 'workload_calculator','en'],
    [article, 'workload-calculator/?utm_source=naver_blog&utm_medium=referral&utm_campaign=fire_safety_launch&utm_content=quote_mobile&private=ignored','naver_blog','quote_mobile'],
    [article, 'workload-calculator/', 'newsmeter','workload_ko'],
  ]) {
    await page.setViewport({width:390,height:844});
    // Model the cross-origin HTTPS referral on a local HTTP preview.
    await page.goto(root + path, { referer:referrer, referrerPolicy:'origin', waitUntil:'load' });
    assert.equal(await page.evaluate(() => document.referrer), new URL(referrer).origin + '/');
    await page.waitForSelector('.calculator-quick [data-quick="contact"]');
    const actions = await page.$$eval('.calculator-quick a:not([href^="#"])', links =>
      links.map(a => [a.href, a.getBoundingClientRect().bottom]));
    assert.equal(actions.length,2);
    for (const [href, bottom] of actions) {
      const params = new URL(href).searchParams;
      const campaign = publishedCampaign(params);
      assert.ok(bottom < 844, path);
      assert.equal(campaign?.utm_source,source);
      assert.equal(campaign?.utm_content,content);
      assert.equal(params.size,4);
      assert.ok(!href.includes('ignored'));
    }
    if (source !== 'newsmeter') continue;
    const [demo, callback] = actions.map(a => a[0]);
    assert.ok(demo.endsWith('#demo-request') && callback.endsWith('#callback-request'));
    await page.goto(demo);
    await page.waitForSelector('button[name="role"][value="site"]',{visible:true});
    await page.goto(callback);
    await page.waitForSelector('#callback-request[open] #fa-call-phone',{visible:true});
    assert.equal(await page.$eval('#fa-call-phone', e => e.value),'');
    assert.equal(await page.$eval('#fa-call-name', e => e.value),'');
    await page.waitForFunction(() => window.dataLayer?.some(item =>
      item[1] === 'fire_safety_callback_open' && item[2]?.source === 'newsmeter_workload'));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS press handoff, mobile actions, campaign isolation, demo and callback paths');
} finally {
  await browser.close();
}
