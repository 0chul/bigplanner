// Check published Naver journeys against a local production preview with external traffic blocked.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';

const origin = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173').origin;
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--disable-background-networking'],
});
const posts = [];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.method() === 'GET' && new URL(r.url()).origin === origin) return r.continue();
    if (r.method() === 'POST') posts.push(new URL(r.url()).pathname);
    return r.abort();
  });
  const base = origin + '/fire-safety-ai/';
  const tags = (content, medium = 'organic_social') =>
    '?utm_source=naver_blog&utm_medium=' + medium + '&utm_campaign=fire_safety_launch&utm_content=' + content;
  const callback = '#callback-request';
  const link = 'a[href$="#callback-request"]';
  const form = 'dialog[open]';
  const clear = async () => {
    await page.waitForSelector('#callback-request[open] #fa-call-phone', {visible:true});
    assert.equal(new URL(page.url()).hash, callback);
    assert.ok(!page.url().includes('SampleQA'));
    assert.deepEqual(await page.evaluate(() => [
      !!document.querySelector('dialog[open]'),
      document.querySelector('#fa-call-name').value,
      document.querySelector('#fa-call-phone').value,
      document.querySelector('.fa-callback input[type=checkbox]').checked,
      document.documentElement.scrollWidth <= innerWidth + 1,
    ]), [false, '', '', false, true]);
    await page.waitForFunction(() => {
      const top = document.querySelector('#callback-request summary').getBoundingClientRect().top;
      return top >= 0 && top < innerHeight/2;
    });
  };
  for (const width of [320,1280]) {
    await page.setViewport({width, height:830});
    console.log('Checking Naver quote link',width);
    await page.goto(base + 'adoption-guide/' + tags('quote_mobile','referral') + '&email=SampleQA#compare-costs');
    const quote = '#compare-costs ' + link;
    await page.waitForSelector('#compare-costs .quote-comparison input', {visible:true});
    const href = new URL(await page.$eval(quote, a => a.href));
    assert.equal(href.origin + href.pathname, base);
    assert.deepEqual(Object.fromEntries(href.searchParams),
      {...Object.fromEntries(new URLSearchParams(tags('quote_mobile','referral'))),topic:'cost'});
    assert.equal(await page.$$eval('#compare-costs .quote-comparison input', els => els.length),6);
    assert.ok(await page.$eval(quote,a => a.getBoundingClientRect().bottom <
      document.querySelector('#compare-costs input').getBoundingClientRect().top));
    if (process.env.CAPTURE_CALLBACK) await page.screenshot({path:'coverage/naver-quote-' + width + '.png'});
    await Promise.all([page.waitForNavigation(),page.locator(quote).click()]);
    await clear();
    await page.evaluate(() => { window.events=[]; window.gtag=(...args)=>window.events.push(args); });
    await page.type('#fa-call-name','SampleQA');
    const start = await page.evaluate(() => window.events);
    assert.ok(start.some(([,name,args]) => name === 'fire_safety_callback_start' && args.source === 'naver_quote'));
    assert.ok(!JSON.stringify(start).includes('SampleQA'));
    await page.$eval('#fa-call-name', field => { field.value = ''; });
    await page.focus(callback + ' summary');
    if (process.env.CAPTURE_CALLBACK) await page.screenshot({path:'coverage/naver-phone-' + width + '.png'});
    await page.click(callback + ' summary');
    await page.waitForFunction(() => location.hash === '#cost-inquiry');
    if (width < 500) {
      await page.locator('.fa-menu-toggle').click();
      await page.locator('#fa-mobile-menu ' + link).click();
      await clear();
    }
    console.log('Checking Naver demo and back navigation',width);
    await page.goto(base + tags('blog_header_request') + '#demo-request');
    const site = form + ' button[name=role][value=site]';
    await page.waitForSelector(site, {visible:true});
    assert.equal(await page.$eval(form + ' [data-source=demo_role] ' + link,a => a.getAttribute('href')),callback);
    await page.evaluate(() => { window.events=[]; window.gtag=(...args)=>window.events.push(args); });
    await page.locator(site).click();
    await page.type('#fa-demo-company','SampleQA');
    const company = form + ' [data-source=demo_company] ' + link;
    await page.locator(company).click();
    await clear();
    const events = await page.evaluate(() => window.events);
    assert.ok(!JSON.stringify(events).includes('SampleQA'));
    assert.ok(events.some(([,key,v]) => key === 'fire_safety_callback_link' && v.source === 'demo_company'));
    await page.goBack();
    await page.waitForSelector(form + ' #fa-demo-company',{visible:true});
    assert.equal(await page.$eval('#fa-demo-company',el => el.value),'SampleQA');
    console.log('Checking Naver video',width);
    await page.goto(base + 'demo-video/' + tags('blog_header_video') + '&extra=SampleQA');
    await page.waitForSelector('.fa-reference-links ' + link);
    assert.equal(await page.$eval('.fa-reference-links ' + link,a => a.href),base + tags('blog_header_video') + callback);
    await page.locator('.fa-video-transcript .fa-button[aria-controls="fa-demo-dialog"]').click();
    await page.waitForSelector(site, {visible:true});
    assert.deepEqual(await page.$eval(form + ' ' + link,a => [a.href,a.target,a.rel]),
      [base + tags('blog_header_video') + callback,'_blank','noopener']);
  }
  assert.deepEqual(posts,[]);
  console.log('PASS: callback routes, consent, return to demo, no form submissions.');
} finally {
  await browser.close();
}
