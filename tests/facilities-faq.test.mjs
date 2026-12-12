// Run with node tests/facilities-faq.test.mjs after npm run build.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { preview } from 'vite';

const host = '127.0.0.1';
const port = 4221;
const origin = 'http://' + host + ':' + port;
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const server = await preview({ configFile: false, preview: { host, port, strictPort: true } });
let browser;
try {
  browser = await puppeteer.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
    args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(6200);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', req => {
    const url = new URL(req.url());
    if (url.pathname === '/api/faqs') errors.push('Unexpected FAQ API request');
    if (url.origin === origin && req.method() === 'GET') return req.continue();
    return req.abort();
  });

  for (const route of ['/', '/service/?tab=management']) {
    const raw = await (await fetch(origin + route)).text();
    const saved = await page.evaluate(html => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const schemas = [...doc.querySelectorAll('script[type="application/ld+json"]')]
        .filter(s => s.textContent.includes('"FAQPage"')).map(s => JSON.parse(s.textContent));
      const rows = doc.querySelectorAll('#faq [data-faq-question]');
      return [schemas.length, schemas[0]?.mainEntity?.length, rows.length,
        doc.querySelectorAll('#faq [id^="faq-panel-facilities-"] a[href]').length];
    }, raw);
    assert.deepEqual(saved, [1, 13, 13, 3], route + ' pre-rendered FAQ');

    for (const lang of ['ko', 'en']) {
      await page.setViewport({ width: lang === 'ko' ? 320 : 1280, height: 900 });
      const setup = await page.evaluateOnNewDocument(code => localStorage.setItem('language', code), lang);
      await page.goto(origin + route, { waitUntil: 'load' });
      await page.removeScriptToEvaluateOnNewDocument(setup.identifier);
      await page.waitForSelector('#faq[lang="' + lang + '"] #faq-trigger-facilities-intake');
      const triggers = await page.$eval('#faq', async (faq, language) => {
        const check = (ok, reason) => { if (!ok) throw new Error(language + ' FAQ: ' + reason); };
        const search = faq.querySelector('#faq-search-input');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
        const ids = () => [...faq.querySelectorAll('button[id^="faq-trigger-"]')].map(b => b.id);
        async function filter(text) {
          setter.call(search, text);
          search.dispatchEvent(new Event('input', { bubbles: true }));
          await frame();
          return ids();
        }
        const cases = language === 'ko'
          ? [['AI 시설 견적 검토', 'pilot'], ['시설관리 AI', 'pilot'], ['비용', 'pilot'], ['방재실', 'intake'],
            ['민원', 'intake'], ['교대', 'handover'], ['챗봇', 'intake']]
          : [['AI facilities quote review', 'pilot'], ['tenant parking', 'intake'], ['shift handover', 'handover']];
        for (const [query, id] of cases) check((await filter(query)).includes('faq-trigger-facilities-' + id), query);
        const ai = await filter('ai');
        check(ai.length === 3 && ai.every(id => id.startsWith('faq-trigger-facilities-')), 'AI substring match');
        await filter('');
        const category = [...faq.querySelectorAll('[role="group"] button')].find(b => b.textContent.endsWith(' AI'));
        category.click();
        await frame();
        return ids();
      }, lang);
      assert.equal(triggers.length, 3);
      for (const id of triggers) {
        await page.focus('#' + id);
        await page.keyboard.press('Enter');
        await page.waitForSelector('#' + id.replace('trigger', 'panel') + ' a', { visible: true });
      }
      const base = '/fire-safety-ai/' + (lang === 'en' ? 'en/' : '');
      const hrefs = await page.$$eval('#faq a[href]', anchors => anchors.map(a => a.getAttribute('href')));
      assert.deepEqual(hrefs, [
        base + 'demo-video/', base + 'adoption-guide/#compare-costs',
        base + (lang === 'ko' ? '?topic=cooling#demo-request' : 'request/?topic=cooling'),
        base + (lang === 'ko' ? 'handoff-checklist/' : 'shift-handover/'), base + 'adoption-guide/#pilot-results',
      ]);
      assert.ok(await page.$eval('#faq', el => el.scrollWidth <= el.clientWidth + 1), lang + ' FAQ overflow');
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'load' }),
        page.click('#faq-panel-facilities-pilot a'),
      ]);
      await page.waitForSelector('#pilot-results', { visible: true });
      assert.equal(page.url(), origin + base + 'adoption-guide/#pilot-results');
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS corporate FAQ on home and management pages in Korean and English');
} finally {
  await browser?.close();
  await server.close();
}
