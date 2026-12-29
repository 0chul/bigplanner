// Run with node tests/fire-safety-proposal-ui.test.mjs against a local Vite preview.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';

const origin = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname), 'Local previews only');
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--disable-background-networking'],
});

async function check(path, width, height, delivery) {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  await page.setViewport({ width, height });
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  const posts = [];
  const responses = [[400, 'invalid'], [429, 'rate_limited'], [503, 'unavailable'], [502, 'failed'], delivery];
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin === origin && request.method() === 'GET') return request.continue();
    if (!url.hostname.endsWith('.supabase.co')) return request.abort();
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': request.headers()['access-control-request-headers'] || '*',
      'content-type': 'application/json',
    };
    if (request.method() === 'OPTIONS') return request.respond({ status: 204, headers });
    if (request.method() === 'GET' && url.pathname === '/functions/v1/fire-safety-proposal') {
      const status = delivery[1] === 'pending' ? 'pending' : 'configured';
      return request.respond({ status: 200, headers, body: JSON.stringify({ status }) });
    }
    if (request.method() === 'POST' && url.pathname === '/functions/v1/fire-safety-proposal') {
      posts.push(JSON.parse(request.postData()));
      const [status, result] = responses.shift() || [500, 'failed'];
      return request.respond({ status, headers, body: JSON.stringify({ status: result }) });
    }
    return request.respond({ status: 200, headers, body: '[]' });
  });

  await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
  const trigger = '.fa-proposal-open';
  const modal = '#fa-proposal[open]:modal';
  const submit = '#fa-proposal button[type=submit]';
  await page.waitForSelector(trigger);
  if (path !== '/') await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
  assert.equal(await page.$eval(trigger, node => node.innerText.trim()), '이메일로 PDF 제안서 받기');
  assert.equal(await page.$('#fa-proposal form'), null);
  await page.locator(trigger).click();
  await page.waitForSelector(modal);
  if (delivery[1] === 'pending') {
    await page.waitForFunction(() => document.querySelector('#fa-proposal form')?.innerText.includes('신청을 먼저 접수'));
  }
  assert.ok(await page.$eval(modal, node => node.contains(document.activeElement)
    && node.scrollWidth <= node.clientWidth && node.offsetHeight < innerHeight));
  await page.keyboard.press('Escape');
  await page.waitForSelector(trigger + ':focus');
  await page.locator(trigger).click();
  await page.waitForSelector(modal);
  const field = name => '#fa-proposal input[name=' + name + ']';
  await page.type(field('company_name'), '  QA Building  ');
  await page.type(field('contact_name'), '  QA  ');
  await page.type(field('email'), 'QA@EXAMPLE');
  await page.locator(submit).click();
  assert.ok(await page.$(field('email') + ':invalid'));
  await page.type(field('email'), '.INVALID');
  await page.locator(submit).click();
  assert.ok(await page.$(field('consent_granted') + ':invalid'));
  assert.equal(posts.length, 0);
  await page.locator(field('consent_granted')).click();
  for (const text of ['이메일 주소를 확인', '신청이 많아', '지금은 제안서', '발송 여부']) {
    await page.locator(submit).click();
    await page.waitForFunction(fragment => document.querySelector('#fa-proposal [role=alert]')?.innerText.includes(fragment), {}, text);
    assert.ok(await page.$(field('consent_granted') + ':checked'));
  }
  await page.locator(submit).click();
  await page.waitForSelector('#fa-proposal [role=status]');
  const receipt = await page.$eval('#fa-proposal [role=status]', node => node.innerText);
  assert.match(receipt, delivery[1] === 'sent' ? /보냈습니다.*스팸/s : /접수되었습니다/);
  assert.equal(posts.length, 5);
  for (const post of posts) {
    assert.equal(post.company_name, 'QA Building');
    assert.equal(post.contact_name, 'QA');
    assert.equal(post.email, 'qa@example.invalid');
    assert.equal(post.consent_granted, true);
    assert.equal(post.consent_version, 'proposal-v1');
    assert.equal(post.website, '');
    assert.equal(post.source_path, path === '/' ? '/' : '/fire-safety-ai');
  }
  assert.equal(page.url(), origin + path);
  await page.locator('#fa-proposal .fa-proposal-confirm').click();
  await page.waitForSelector(trigger + ':focus');
  assert.equal(await page.$('#fa-proposal form'), null);
  if (path !== '/') {
    await page.locator('.fa-intro-actions [aria-controls="fa-demo-dialog"]').click();
    await page.waitForSelector('#fa-demo-dialog[open]:modal');
  }
  await page.close();
  console.log('PASS', path, width, delivery[1]);
}

try {
  await check('/', 390, 844, [202, 'pending']);
  await check('/fire-safety-ai/', 320, 612, [200, 'sent']);
  await check('/fire-safety-ai/', 1440, 900, [200, 'sent']);
} finally {
  await browser.close();
}
