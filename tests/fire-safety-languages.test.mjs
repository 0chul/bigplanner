import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';

const origin = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173').origin;
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  headless: true,
  args: ['--disable-background-networking', '--no-sandbox'],
});

// Allow only local page reads. Handle the form, including its CORS preflight, in memory.
let posts = 0;
const headers = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*, authorization, apikey, x-client-info, content-type, prefer, content-profile',
  'access-control-allow-methods': 'POST, OPTIONS',
};
function intercept(request) {
  const url = new URL(request.url());
  if (url.pathname.endsWith('/rest/v1/fire_safety_demo_requests')) {
    if (request.method() === 'OPTIONS') return request.respond({ status: 204, headers });
    if (request.method() === 'POST') {
      posts++;
      return request.respond({ status: 201, headers, body: '' });
    }
  }
  return url.origin === origin && request.method() === 'GET' ? request.continue() : request.abort();
}

async function visit(page, language, pathKey, selector) {
  const { code, direction = 'ltr', [pathKey]: route } = language;
  await page.goto(origin + route, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('[data-static-seo]'));
  await page.waitForSelector(selector, { visible: true });
  assert.equal(await page.$$eval('meta[name="description"]', tags => tags.length), 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const metadata = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
    locale: document.querySelector('meta[property="og:locale"]')?.content,
    title: document.title.trim(),
    description: document.querySelector('meta[name="description"]')?.content.trim(),
    canonical: document.querySelector('link[rel="canonical"]')?.href,
  }));
  assert.equal(metadata.lang, code);
  assert.equal(metadata.dir, direction);
  assert.equal(metadata.locale, language.locale);
  assert.equal(metadata.canonical, siteOrigin + route);
  assert.ok(metadata.title && metadata.description, 'Missing page metadata');
  assert.doesNotMatch(metadata.title + metadata.description, /[가-힣]/);
  assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /[가-힣]/);

  if (pathKey === 'requestPath') {
    assert.match(await page.$eval('meta[name="robots"]', meta => meta.content), /noindex/);
    return;
  }
  const alternates = await page.$$eval('link[rel="alternate"][hreflang]', links =>
    links.map(link => [link.hreflang, link.href]));
  assert.equal(alternates.length, 18);
  const destinations = new Map(alternates);
  for (const item of fireSafetyLanguages) assert.equal(destinations.get(item.code), siteOrigin + item[pathKey]);
  assert.equal(destinations.get('x-default'), destinations.get('en'));
}

async function checkLanding(page, language) {
  await visit(page, language, 'path', '.fa-intro h1');
  await page.waitForSelector('.fa-intro-dialog', { visible: true });
  assert.equal(await page.$$eval('.fa-story-nav button', buttons => buttons.length), 4);
  assert.equal(await page.$$eval('.fa-product-scene', scenes => scenes.length), 3);
  assert.equal(await page.$eval('.fa-video-link', a => a.pathname), language.videoPath);
  assert.ok(await page.$('.fa-demo-options button[aria-haspopup="dialog"]'));
  assert.ok(await page.$('.fa-demo-options a[href^="mailto:"]'));
  assert.equal(await page.$('dialog[open]'), null);
  await page.click('.fa-intro-actions button[aria-haspopup="dialog"]');
  await page.waitForSelector('#fa-demo-dialog[open] .fa-form-roles', { visible: true });
  await checkConversation(page);
  await page.click('button[name="role"][value="site"]');
  assert.ok(await page.$('#fa-demo-company[aria-describedby~="fa-demo-company-hint"]'));
  await checkConversation(page);
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog[open]', { hidden: true });
  const formLanguage = { ja: '申込フォームは日本語', 'zh-Hant': '申請表以繁體中文', da: 'er på dansk' }[language.code];
  if (formLanguage) assert.ok((await page.$eval('.fa-faq-list details p', p => p.textContent)).includes(formLanguage));
  const faq = '.fa-faq-list details';
  const wasOpen = await page.$eval(faq, item => item.open);
  await page.$eval(faq + ' summary', summary => summary.click());
  assert.equal(await page.$eval(faq, item => item.open), !wasOpen);

  await page.click('.fa-language-toggle');
  await page.waitForSelector('.fa-language-list a', { visible: true });
  const paths = await page.$$eval('.fa-language-list a', links => links.map(link => link.pathname));
  assert.deepEqual(paths.sort(), fireSafetyLanguages.map(item => item.path).sort());
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement.matches('.fa-language-toggle[aria-expanded="false"]'));
}

async function checkConversation(page) {
  assert.doesNotMatch(await page.$eval('.fa-request-form', form => form.innerText), /[가-힣]/);
  assert.ok(await page.$eval('.fa-form-body', body => body.scrollWidth <= body.clientWidth));
  assert.ok(await page.$eval('#fa-form-question', prompt => prompt.innerText.trim().length > 0));
}

async function checkRequest(page, language) {
  await visit(page, language, 'requestPath', '.fa-form-roles');
  const before = posts;
  async function invalid(button, firstField, count) {
    await page.click(button);
    await page.waitForSelector(`#fa-demo-${firstField}[aria-invalid=true]:focus`);
    const errors = await page.$$eval('.fa-form-error', fields => fields.map(field => field.innerText));
    assert.equal(errors.length, count);
    assert.ok(errors.every(message => message.trim() && !/[가-힣]/.test(message)));
    assert.equal(posts, before, 'Invalid form was submitted');
    await checkConversation(page);
  }
  assert.equal(await page.$$eval('button[name="role"]', items => items.length), 3);
  await page.click('button[name="role"][value="site"]');
  await invalid('.fa-form-next', 'company', 1);
  await page.type('#fa-demo-company', 'QA Building');
  await page.click('.fa-form-next');
  await invalid('.fa-form-next', 'name', 2);
  await page.type('#fa-demo-name', 'QA Contact');
  await page.type('#fa-demo-email', 'qa@example.invalid');
  await page.click('.fa-form-next');
  await invalid('.fa-form-submit', 'consent', 1);
  await page.click('#fa-demo-consent');
  await page.click('.fa-form-submit');
  await page.waitForSelector('.fa-form-success', { visible: true });
  assert.equal(posts, before + 1, 'Expected exactly one mocked POST');
  assert.doesNotMatch(await page.$eval('.fa-form-success', item => item.innerText), /[가-힣]/);
}

async function checkVideo(page, language) {
  await visit(page, language, 'videoPath', 'video[controls]');
  const selector = `video track[srclang="${language.code}"]`;
  const path = await page.$eval(selector, element => {
    element.track.mode = 'hidden'; // Load captions without starting playback.
    return new URL(element.src).pathname;
  });
  assert.equal(path, language.captions);
  await page.waitForFunction(s => document.querySelector(s).readyState >= 2, {}, selector);
  const captions = await page.$eval(selector, element => Array.from(element.track.cues, cue => cue.text));
  assert.equal(captions.length, 5);
  assert.deepEqual(captions, await page.$$eval('.fa-video-transcript li span', spans => spans.map(span => span.textContent)));
  await page.waitForFunction(() => document.querySelector('video').videoWidth > 0);
  assert.ok(await page.$eval('video', video =>
    Math.abs(video.clientWidth / video.clientHeight - video.videoWidth / video.videoHeight) < 0.01));
  await page.click('.fa-video-transcript button[aria-haspopup="dialog"]');
  await page.waitForSelector('dialog[open] .fa-form-roles', { visible: true });
  await checkConversation(page);
}

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  page.setDefaultTimeout(10000);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', intercept);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const locales = fireSafetyLanguages.filter(({ code }) => code !== 'ko');
  assert.equal(locales.length, 16);
  for (const language of locales) {
    console.log(`Checking ${language.code} at 390px`);
    await checkLanding(page, language);
    await checkRequest(page, language);
    await checkVideo(page, language);
    assert.deepEqual(errors, []);
  }
  console.log(`PASS ${locales.length} languages, ${posts} mocked submissions`);
} finally {
  await browser.close();
}
