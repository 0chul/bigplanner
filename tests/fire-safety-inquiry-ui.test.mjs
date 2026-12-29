import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const readCopy = suffix => JSON.parse(readFileSync(new URL('../src/data/fireSafetyInquiry' + suffix + '.json', import.meta.url)));
const copy = { ...readCopy(''), ...readCopy('Europe') };
const base = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname) && /^https?:$/.test(base.protocol));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--disable-background-networking'],
});
mkdirSync('coverage', { recursive: true });

async function check({ code, path, adoptionPath }, width) {
  const page = await browser.newPage();
  page.setDefaultTimeout(9000);
  await page.setViewport({ width, height: 780 });
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  const posts = [];
  page.on('request', req => {
    if (req.method() === 'POST') posts.push(req.url());
    if (req.method() === 'GET' && new URL(req.url()).origin === base.origin) return req.continue();
    return req.abort();
  });
  await page.evaluateOnNewDocument(() => {
    window.writes = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => { window.writes.push(text); },
    } });
    document.addEventListener('click', e => {
      if (e.target.closest('a[href^="mailto:"],a[href^="tel:"]')) e.preventDefault();
    }, true);
  });
  try {
    await page.goto(new URL(adoptionPath, base), { waitUntil: 'domcontentloaded' });
    const destination = await page.$eval('#compare-costs a[href$="#cost-inquiry"]', a => a.href);
    const url = new URL(destination);
    assert.equal(url.origin, base.origin);
    assert.equal(url.pathname, path);
    assert.equal(url.hash, '#cost-inquiry');
    url.searchParams.set('utm_term', 'private_test_marker');
    const start = new URL(url);
    start.hash = '';
    await page.goto(start, { waitUntil: 'load' });
    const jump = '.fa-intro-enquiries .fa-intro-pricing';
    await page.waitForSelector(jump, {visible:true});
    assert.ok(await page.$eval(jump, el => {
      const a=el.getBoundingClientRect(), b=document.querySelector('.fa-proposal-open').getBoundingClientRect();
      return el.textContent.trim() && a.left >= -1 && a.right <= innerWidth+1 && a.height >= 43 &&
        (a.bottom <= b.top+1 || a.right <= b.left+1 || a.left >= b.right-1);
    }), code);
    await page.click(jump);
    assert.equal(page.url(),url.toString());
    await page.waitForFunction(() => {
      const top = document.querySelector('#cost-inquiry')?.getBoundingClientRect().top;
      return top >= -2 && top < 210;
    });
    await page.evaluate(() => {
      window.testEvents = [];
      window.gtag = (...args) => window.testEvents.push(args);
    });
    const text = copy[code];
    const email = 'bigplanner0799@gmail.com';
    const expected = 'mailto:' + email + '?subject=' + encodeURIComponent(text.subject) + '&body=' + encodeURIComponent(text.body);
    const verify = async location => {
      const root = '.fa-inquiry[data-source="' + location + '"]';
      await page.waitForSelector(root, { visible: true });
      const actual = await page.$eval(root, el => [
        el.querySelector('a').getAttribute('href'), el.querySelector('a').textContent,
        el.querySelector('button').getAttribute('aria-label'), el.querySelector('a[href^="tel:"]')?.href || null,
        el.scrollWidth <= el.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1,
      ]);
      assert.deepEqual(actual, [expected, text.compose, text.copy, code === 'ko' ? 'tel:027900799' : null, true]);
    };
    await verify('pricing');
    if (code === 'ko') await verify('demo_section');
    assert.equal(await page.$('dialog[open]'), null);
    assert.deepEqual(await page.evaluate(() => window.writes), []);
    const pricing = '#cost-inquiry .fa-inquiry';
    if (['ko', 'ar'].includes(code)) await page.screenshot({ path: 'coverage/inquiry-' + code + width + '.png' });
    await page.click(pricing + ' button');
    await page.waitForFunction(value => document.querySelector('#cost-inquiry [role=status]').textContent === value, {}, text.copied);
    await page.click(pricing + ' .fa-copy-draft');
    assert.deepEqual(await page.evaluate(() => window.writes), [email, text.body]);
    await page.click(pricing + ' a');
    if (code === 'ko') await page.click(pricing + ' a[href^="tel:"]');
    await page.evaluate(() => document.querySelector('.fa-intro-actions [aria-controls="fa-demo-dialog"]').click());
    await verify('demo_role');
    if (code === 'ko') await page.screenshot({ path: 'coverage/inquiry-form-' + width + '.png' });
    await page.click('dialog[open] button[name=role][value=site]');
    await verify('demo_company');
    await page.type('#fa-demo-company', 'ConfidentialQA');
    await verify('demo_company');
    const btn = '[data-source=demo_company] button';
    await page.click(btn);
    assert.equal(await page.$eval('#fa-demo-company', el => el.value), 'ConfidentialQA');
    assert.deepEqual(await page.evaluate(() => window.writes), [email, text.body, email]);
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
    await page.click('[data-source=demo_company] .fa-copy-draft');
    await page.waitForFunction(value => {
      const el = document.activeElement;
      return el.tagName === 'TEXTAREA' && el.readOnly && el.value === value &&
        el.selectionStart === 0 && el.selectionEnd === value.length;
    }, {}, text.body);
    assert.equal(await page.$eval('#fa-demo-company', el => el.value), 'ConfidentialQA');
    await page.click(btn);
    await page.waitForFunction(value => getSelection().toString() === value, {}, email);
    const events = await page.evaluate(() => window.testEvents);
    assert.ok(events.some(([, name, args]) => name === 'fire_safety_contact_email_click' && args.source === 'pricing'));
    assert.ok(events.some(([, name, args]) => name === 'fire_safety_contact_email_copy' && args.source === 'demo_company'));
    assert.ok(events.some(([, name, args]) => name === 'fire_safety_contact_draft_copy' && args.source === 'pricing'));
    assert.doesNotMatch(JSON.stringify(events), /ConfidentialQA|private_test_marker|request_success|@/);
    await page.goto(new URL(path + 'maintenance-request-form/?utm_term=private_test_marker#intake-cost', base), {waitUntil:'load'});
    const panel = '#intake-cost ';
    await page.waitForSelector(panel + '[data-copy-request]', { visible: true });
    const draft = await page.$eval(panel + 'a[href^="mailto:"]', a => new URL(a.href).searchParams.get('body'));
    await page.click(panel + '[data-copy-address]');
    await page.click(panel + '[data-copy-request]');
    assert.deepEqual(await page.evaluate(() => window.writes), [email, draft]);
    assert.doesNotMatch(draft, /private_test_marker|ConfidentialQA/);
    assert.equal(await page.$eval(panel + '.intake-contact', el => el.scrollWidth <= el.clientWidth + 1), true);
    await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw Error('denied'); }; });
    await page.click(panel + '[data-copy-request]');
    await page.waitForFunction(expected => getSelection().toString().replace(/\s+/g, ' ').trim() === expected.replace(/\s+/g, ' ').trim(), {}, draft);
    await page.click(panel + '[data-copy-address]');
    assert.equal(await page.evaluate(() => getSelection().toString()), email);
    assert.deepEqual(posts, []);
    console.log(code, width, 'OK');
  } catch (err) {
    console.error(code, width, await page.evaluate(() => [location.href, document.querySelector('#cost-inquiry')?.getBoundingClientRect().top]));
    throw err;
  } finally {
    await page.close();
  }
}
try {
  assert.equal(fireSafetyLanguages.length, 17);
  for (const width of [320, 1280]) {
    for (let i = 0; i < fireSafetyLanguages.length; i += 3) {
      await Promise.all(fireSafetyLanguages.slice(i, i + 3).map(lang => check(lang, width)));
    }
  }
} finally {
  await browser.close();
}
