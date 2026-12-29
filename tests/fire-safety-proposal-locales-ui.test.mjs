// Run against a local Vite preview. No submission leaves the browser.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const copy = JSON.parse(readFileSync(new URL('../src/data/fireSafetyProposal.json', import.meta.url), 'utf8'));
const base = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname) && /^https?:$/.test(base.protocol), 'Local previews only');
assert.equal(fireSafetyLanguages.length, 17);
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--disable-background-networking'],
});

async function check({ code, path, direction = 'ltr' }) {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.setViewport({ width: 360, height: 700 });
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  const posts = [];
  const replies = [[400, 'invalid'], [429, 'rate_limited'], [202, 'pending']];
  page.on('request', request => {
    const url = new URL(request.url());
    const method = request.method();
    if (method === 'GET' && url.origin === base.origin) return request.continue();
    if (!url.hostname.endsWith('.supabase.co')) return request.abort();
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': request.headers()['access-control-request-headers'] || '*',
      'content-type': 'application/json',
    };
    if (method === 'OPTIONS') return request.respond({ status: 204, headers });
    if (url.pathname !== '/functions/v1/fire-safety-proposal') return request.respond({ status: 200, headers, body: '[]' });
    if (method === 'GET') return request.respond({ status: 200, headers, body: '{"status":"configured"}' });
    if (method !== 'POST') return request.abort();
    posts.push(request.postData());
    const [status, result] = replies[posts.length - 1] || [500, 'failed'];
    return request.respond({ status, headers, body: JSON.stringify({ status: result }) });
  });

  const expected = copy[code];
  const trigger = '.fa-proposal-open';
  const modal = '#fa-proposal[open]:modal';
  const field = name => modal + ' input[name="' + name + '"]';
  const submit = () => page.locator(modal + ' button[type="submit"]').click();
  const inspect = async selector => {
    const info = await page.$eval(selector, node => {
      const rect = node.getBoundingClientRect();
      return {
        lang: node.closest('[lang]')?.lang,
        direction: getComputedStyle(node).direction,
        fits: rect.left >= -1 && rect.right <= innerWidth + 1 && node.scrollWidth <= node.clientWidth + 1,
        text: node.textContent.trim(),
        labels: [...node.querySelectorAll('[aria-label]')].map(el => el.getAttribute('aria-label')).join(' '),
      };
    });
    assert.equal(info.lang, code, path + ' ' + selector);
    assert.equal(info.direction, direction, path + ' ' + selector);
    assert.ok(info.fits, path + ' horizontal overflow in ' + selector);
    if (code !== 'ko') assert.doesNotMatch(info.text + info.labels, /\p{Script=Hangul}/u, path);
    return info.text;
  };

  const query = '?utm_source=naver_blog&utm_medium=organic_social&utm_campaign=fire_safety_launch&utm_content=blog_integration_pdf&topic=cost';
  const landing = base.origin + path + query;
  await page.goto(landing + '#proposal-request', { waitUntil: 'domcontentloaded' });
  // The prerendered landing HTML is visible before React attaches its handlers.
  await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
  await page.waitForSelector(modal);
  assert.equal(posts.length, 0);
  assert.equal(await page.$$('dialog[open]').then(items => items.length), 1);
  await inspect(modal);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !location.hash && !document.querySelector('dialog[open]'));
  assert.equal(page.url(), landing);
  await page.waitForSelector(trigger, { visible: true });
  assert.equal(await page.$$eval(trigger, nodes => nodes.length), 1, path);
  assert.equal(await inspect(trigger), expected.cta, path);
  await page.locator(trigger).click();
  await page.waitForSelector(modal);
  const form = await inspect(modal);
  for (const key of ['company', 'person', 'privacy', 'consent', 'submit']) {
    assert.ok(form.includes(expected[key]), path + ' missing localized ' + key);
  }
  await page.type(field('company_name'), 'QA Building');
  await page.type(field('contact_name'), 'QA');
  await page.type(field('email'), 'QA@EXAMPLE.INVALID');
  const consent = field('consent_granted');
  assert.ok(await page.$eval(consent, input => input.required && !input.checked && !input.validity.valid), path);
  await submit();
  assert.equal(posts.length, 0, path + ' submission without consent');
  await page.locator(consent).click();
  for (const key of ['invalid', 'rate_limited']) {
    await submit();
    await page.waitForFunction(text => document.querySelector('#fa-proposal [role="alert"]')?.textContent.trim() === text, {}, expected[key]);
    assert.ok(await page.$eval(consent, input => input.checked), path);
    await inspect(modal);
  }
  await submit();
  await page.waitForSelector(modal + ' [role="status"]', { visible: true });
  const receipt = await inspect(modal);
  assert.ok(receipt.includes(expected.receipt) && receipt.includes(expected.pending), path + ' localized receipt');
  assert.equal(posts.length, replies.length, path);
  for (const body of posts) {
    const payload = JSON.parse(body);
    assert.equal(payload.locale, code, path);
    assert.equal(payload.consent_granted, true, path);
    assert.equal(payload.email, 'qa@example.invalid', path);
  }
  assert.equal(page.url(), landing);
  await page.locator(modal + ' .fa-proposal-demo').click();
  await page.waitForSelector('#fa-demo-dialog[open]:modal');
  assert.equal(await page.$(modal), null);
  assert.equal(page.url(), landing + '#demo-request');
  assert.equal(await page.$$eval('#fa-demo-dialog input', fields => fields.some(field =>
    field.checked || /QA Building|qa@example/i.test(field.value))), false);
  assert.equal(posts.length, replies.length);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !location.hash && !document.querySelector('dialog[open]'));
  assert.equal(page.url(), landing);
  await page.close();
  console.log('PASS', code, direction, path);
}

try {
  for (const language of fireSafetyLanguages) await check(language);
} finally {
  await browser.close();
}
