// Run against the local production preview. All external requests are intercepted.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { integrationCopy } from '../scripts/fire-safety-global/integration.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';

const base = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--disable-background-networking', '--no-sandbox'],
});
const load = file => readFileSync(new URL('../dist' + file, import.meta.url), 'utf8');
const errors = [];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.method() === 'GET' && new URL(req.url()).origin === base.origin) return req.continue();
    if (req.method() === 'POST' && req.url().includes('supabase.co')) errors.push('Unexpected submission');
    return req.abort();
  });
  // Do not touch the system clipboard.
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text=>{ window.copiedText = text; }}});
  });
  assert.equal(fireSafetyLanguages.length, 17);
  for (const lang of fireSafetyLanguages) {
    const {code, path, handoverPath, resourcesPath, feedPath, adoptionPath} = lang;
    const copy = integrationCopy[code];
    const section = resourcesPath + '#integration-review';
    for (const source of [handoverPath, path + 'faq-manual/', path + 'maintenance-request-form/']) {
      assert.ok(load(source + 'index.html').includes('href="' + section + '"'), source);
    }
    assert.ok(load(adoptionPath + 'index.html').includes('href="' + path + '#proposal-request"'), adoptionPath);
    const feed = load(feedPath).split('</item>')[0];
    assert.ok(feed.includes('<link>' + siteOrigin + section + '</link>'));
    const urls = [...feed.matchAll(/href="([^"]+)"/g)].map(x=> new URL(x[1].replaceAll('&amp;', '&'))).filter(url=>url.hash.endsWith('-request'));
    assert.deepEqual(urls.map(u => u.hash), ['#demo-request','#proposal-request']);
    for (const url of urls) {
      assert.equal(url.origin + url.pathname, siteOrigin + path);
      assert.equal(url.searchParams.get('topic'), 'cost');
      assert.equal(publishedCampaign(url.searchParams)?.utm_content, 'integration_' + code.toLowerCase());
    }
    for (const width of [320, 1280]) {
      await page.setViewport({width, height: 812});
      await page.goto(base.origin + resourcesPath + urls[0].search + '&price=555&email=private#integration-review', { waitUntil: 'load' });
      await page.waitForSelector('[data-copy-request]', {visible:true});
      const view = await page.evaluate(async () => {
        const section = document.getElementById('integration-review');
        section.querySelector('button').click();
        return {text:window.copiedText, questions:section.querySelectorAll('li').length,
          overflow:document.documentElement.scrollWidth - innerWidth,
          links:[...section.querySelectorAll('a')].map(a => a.href)};
      });
      assert.equal(view.text, copy.request, code);
      assert.equal(view.questions, 3);
      assert.ok(view.overflow <= 1, code + ' overflow ' + view.overflow);
      assert.deepEqual(view.links, urls.map(u=>base.origin + u.pathname + u.search + u.hash));
      if (process.env.CAPTURE_INTEGRATION && ['ko','ar','zh-Hant','en'].includes(code)) {
        await page.screenshot({path:'coverage/lead-' + code + '-' + width + '.png'});
      }
    }
    console.log('PASS',code, 'guides, feed, request links, clipboard and mobile layout');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
