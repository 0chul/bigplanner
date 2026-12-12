// Run after npm run build with node tests/fire-safety-pilot.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { preview } from 'vite';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const host = '127.0.0.1';
const port = 4218;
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
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.setViewport({ width: 320, height: 860 });
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin === origin && request.method() === 'GET' && !url.search) return request.continue();
    failures.push('Blocked request ' + request.method() + ' ' + url.origin + url.pathname);
    return request.abort();
  });

  assert.equal(fireSafetyLanguages.length, 17);
  for (const { code, adoptionPath } of fireSafetyLanguages) {
    await page.goto(origin + adoptionPath + '#pilot-results', { waitUntil: 'load' });
    await page.waitForSelector('#pilot-results', { visible: true, timeout: 5000 });
    const file = '/fire-safety-ai/pilot-sheets/' + code.toLowerCase() + '.pdf';
    assert.ok(existsSync('dist' + file), code + ' missing pilot PDF');
    assert.equal(await page.$eval('a[download][href*="/pilot-sheets/"]', a => a.pathname), file);
    await page.$eval('#pilot-results', async (sheet, lang) => {
      await document.fonts.ready;
      const check = (ok, reason) => { if (!ok) throw new Error(lang + ' pilot worksheet: ' + reason); };
      const fits = () => document.documentElement.scrollWidth <= 320 && sheet.scrollWidth <= sheet.clientWidth + 1;
      const inputs = [...sheet.querySelectorAll('input')];
      const rates = [...sheet.querySelectorAll('.pr-rate')];
      const changes = [...sheet.querySelectorAll('.pr-delta bdi')];
      const [sample, reset] = sheet.querySelectorAll('.pr-buttons button');
      const labels = window.facilitiesPilotLabels[lang];
      check(document.documentElement.lang === lang && sheet.querySelector('h3').textContent === labels.title, 'locale');
      check(inputs.length === 8 && rates.length === 4 && changes.length === 2, 'field count');
      const percent = new Intl.NumberFormat(lang, { style: 'percent' });
      const signed = new Intl.NumberFormat(lang, { signDisplay: 'exceptZero' });
      const confirms = [];
      let accept = false;
      window.confirm = message => { confirms.push(message); return accept; };
      sample.click();
      check(!sheet.querySelector('.pr-demo').hidden && fits(), 'sample disclosure or overflow');
      [0.75, 0.9, 0.75, 0.7].forEach((value, i) =>
        check(rates[i].textContent === percent.format(value), 'rate ' + i));
      [15, -5].forEach((value, i) =>
        check(changes[i].textContent === signed.format(value) + ' ' + labels.pp, 'change ' + i));

      reset.click();
      check(confirms[0] === labels.clearConfirm && inputs.every(input => input.value), 'cancel reset');
      accept = true;
      reset.click();
      check(confirms.length === 2 && inputs.every(input => !input.value) && sheet.querySelector('.pr-demo').hidden, 'reset');

      function pair(met, total, offset = 0) {
        inputs[offset].value = met;
        inputs[offset + 1].value = total;
        inputs[offset + 1].dispatchEvent(new Event('input', { bubbles: true }));
      }
      pair('９', '１０', 2);
      pair('٣', '٤');
      check(rates[0].textContent === percent.format(.75) && rates[1].textContent === percent.format(.9), 'localized digits');
      for (const [met, total] of [['4', '3'], ['-1', '3'], ['1.5', '3'], ['1', '1000000']]) {
        pair(met, total);
        check(rates[0].textContent === labels.error && changes[0].textContent === '—' && fits(), 'invalid ' + met + '/' + total);
      }
      pair('0', '0');
      check(rates[0].textContent === labels.empty && changes[0].textContent === '—', 'zero denominator');
      pair('0', '3');
      check(rates[0].textContent === percent.format(0), 'valid zero rate');
    }, code);
  }
  assert.deepEqual(failures, []);
  console.log('PASS pilot worksheet in 17 languages at 320px');
} finally {
  await browser?.close();
  await server.close();
}
