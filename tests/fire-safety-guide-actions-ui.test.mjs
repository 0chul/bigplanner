// Local production preview only. Never submit forms or request an external URL.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';
import { readBrief } from '../scripts/fire-safety-global/quote-request.js';

const { origin, hostname } = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['127.0.0.1', 'localhost'].includes(hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const guides = [
  ['faq-manual/', 'faq_manual_guide', 'parking', 'building-faq-worksheet.xlsx'],
  ['maintenance-request-form/', 'maintenance_request_form', 'cooling', 'maintenance-request-form.txt'],
  ['shift-handover/', 'handover_template', 'cooling', 'facilities-shift-handover-log.xlsx'],
];
const referral = {
  utm_source: 'naver_blog', utm_medium: 'organic_social',
  utm_campaign: 'fire_safety_launch', utm_content: 'faq_manual',
};
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--disable-background-networking'],
});

try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setBypassServiceWorker(true);
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (request.method() !== 'GET') errors.push('Unexpected ' + request.method());
    return request.method() === 'GET' && new URL(request.url()).origin === origin
      ? request.continue() : request.abort();
  });
  page.setDefaultTimeout(10000);

  async function openLocal(url) {
    assert.equal(new URL(url).origin, origin);
    const response = await page.goto(url, { waitUntil: 'load' });
    assert.equal(response?.status(), 200, url);
  }

  const samples = [];
  const requests = [];
  const callbacks = [];
  let count = 0;
  for (const { code, path, requestPath, quotePath } of fireSafetyLanguages) {
    const quoteLabel = readBrief(code).open;
    for (const [directory, source, topic, file] of guides) {
      if (code === 'ko' && directory === 'shift-handover/') continue;
      const url = origin + path + directory;
      const demoTarget = new URL(requestPath, origin);
      await openLocal(url);
      for (const width of [320, 1280]) {
        await page.setViewport({ width, height: 820 });
        const state = await page.evaluate(async () => {
          await document.fonts.ready;
          const visible = element => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && rect.left >= -1 && rect.right <= innerWidth + 1 &&
              getComputedStyle(element).visibility === 'visible' && element.textContent.trim() !== '';
          };
          const action = type => {
            const nodes = document.querySelectorAll('.guide-actions a[data-guide-' + type + ']');
            return nodes.length === 1 && visible(nodes[0]) ? nodes[0].href : null;
          };
          const callback = document.querySelector('.guide-actions a[href$="#callback-request"]');
          return {
            overflow: document.documentElement.scrollWidth - innerWidth,
            sample: action('case'),
            demo: action('demo'),
            quote: action('quote'),
            quoteLabel: document.querySelector('.guide-actions a[data-guide-quote]')?.textContent.trim(),
            callback: callback ? visible(callback) && callback.href : undefined,
            downloads: [...document.querySelectorAll('a[download]')].filter(visible).map(a => a.href),
          };
        });
        const context = url + ' at ' + width;
        assert.ok(state.overflow <= 1, context + ' overflow ' + state.overflow);
        assert.ok(state.downloads.includes(url + file), context + ' missing download');
        assert.ok(state.sample && state.demo, context + ' missing or clipped action');
        assert.equal(state.quote, origin + quotePath, context + ' missing, clipped or incorrect quote link');
        assert.equal(state.quoteLabel, quoteLabel, context + ' quote label');
        const sample = new URL(state.sample);
        const demo = new URL(state.demo);
        assert.equal(sample.origin + sample.pathname + sample.hash, origin + path + '#sample-' + topic, context);
        assert.equal(demo.origin + demo.pathname + demo.hash, demoTarget.href, context);
        const content = demo.searchParams.get('utm_content');
        assert.ok([code, code.toLowerCase()].includes(content), context);
        const tags = {
          utm_source: source, utm_medium: 'referral',
          utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global',
          utm_content: content,
        };
        assert.equal(sample.searchParams.size, 4, context);
        assert.deepEqual(Object.fromEntries(sample.searchParams), tags, context);
        assert.deepEqual(publishedCampaign(sample.searchParams), tags, context);
        const extra = new URLSearchParams(sample.searchParams);
        extra.append('utm_content', 'unsupported');
        assert.equal(publishedCampaign(extra), undefined);
        assert.equal(demo.searchParams.size, 5, context);
        assert.deepEqual(Object.fromEntries(demo.searchParams), { ...tags, topic }, context);
        if (code === 'ko') {
          assert.ok(state.callback, context + ' missing or clipped callback');
          const callback = new URL(state.callback);
          assert.equal(callback.origin + callback.pathname + callback.hash, origin + path + '#callback-request');
          assert.deepEqual(Object.fromEntries(callback.searchParams), tags);
          if (width === 320) callbacks.push([callback.href, source]);
        } else assert.equal(state.callback, undefined);
        await page.emulateMediaType('print');
        assert.equal(await page.$$eval('.guide-actions a', links =>
          links.filter(link => link.getClientRects().length > 0).length), 0, context + ' actions printed');
        await page.emulateMediaType('screen');
        if (width === 320 && ['ko', 'zh-Hant', 'ar'].includes(code)) {
          samples.push([sample.href, topic]);
          requests.push([demo.href, topic]);
        }
      }
      count++;
    }
    console.log('PASS', code, 'guide actions, downloads, screen and print');
  }
  assert.equal(count, 50);
  assert.equal(samples.length, 8);

  // Only the published referral survives. A visitor-supplied topic cannot override the guide.
  for (const [directory, , topic, file] of guides) {
    const path = directory === 'shift-handover/' ? '/fire-safety-ai/zh-hant/' : '/fire-safety-ai/';
    const url = origin + path + directory;
    await openLocal(url + '?' + new URLSearchParams(referral) + '&discard=private&topic=cost');
    if (topic === 'parking') {
      const callback = await page.$eval('.guide-actions a[href$="#callback-request"]', a => a.href);
      assert.deepEqual(Object.fromEntries(new URL(callback).searchParams), referral);
      callbacks.push([callback,'naver_faq']);
    }
    for (const kind of ['case', 'demo', 'quote']) {
      const href = await page.$eval('.guide-actions a[data-guide-' + kind + ']', a => a.href);
      const target = new URL(href);
      const expected = kind === 'demo' ? { ...referral, topic } : referral;
      assert.equal(target.searchParams.size, Object.keys(expected).length, url);
      assert.deepEqual(Object.fromEntries(target.searchParams), expected, url);
      if (kind === 'case') assert.equal(target.hash, '#sample-' + topic, url);
      if (kind === 'quote') assert.equal(target.pathname + target.hash, path + 'quote-request/', url);
    }
    assert.ok((await page.$$eval('a[download]', links => links.map(link => link.href))).includes(url + file));
  }

  // Verify the actual selected scene, not just its hash or the default first tab.
  await page.setViewport({ width: 320, height: 820 });
  for (const [href, topic] of samples) {
    await openLocal(href);
    await page.waitForFunction(index => {
      const tab = document.querySelector('#fa-scenario-' + index + '[aria-current="step"]');
      const scene = tab && document.getElementById(tab.getAttribute('aria-controls'));
      const rect = scene?.getBoundingClientRect();
      return rect && rect.height > 0 && rect.top < innerHeight && rect.bottom > 0;
    }, {}, topic === 'parking' ? 0 : 1);
    assert.equal(new URL(page.url()).hash, '#sample-' + topic);
  }
  for (const [href, topic] of requests) {
    await openLocal(href);
    await page.locator('button[name="role"][value="site"]').click();
    await page.locator('#fa-demo-company').fill('QA');
    await page.locator('.fa-form-next').click();
    await page.locator('#fa-demo-name').fill('QA');
    await page.locator('#fa-demo-email').fill('qa@example.invalid');
    await page.locator('.fa-form-next').click();
    await page.waitForSelector('.fa-topic-suggestion [data-topic="' + topic + '"]', { visible:true });
    assert.equal(await page.$eval('#fa-demo-interests', el => el.value), '');
    assert.equal(await page.$eval('#fa-demo-consent', el => el.checked), false);
  }
  assert.equal(callbacks.length, 3);
  for (const [href, source] of callbacks) {
    await openLocal(href);
    await page.waitForSelector('#callback-request[open]', { visible:true });
    await page.waitForFunction(value => window.dataLayer?.some(event =>
      event[1] === 'fire_safety_callback_open' && event[2]?.source === value), {}, source);
  }
  assert.deepEqual(errors, []);
  console.log('PASS', count, 'guides, Naver referral preservation and', samples.length, 'live local scenes');
} finally {
  await browser.close();
}
