// Run against the production preview. Real requests never leave the browser.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const origin = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173').origin;
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const copy = JSON.parse(readFileSync(new URL('../src/data/fireSafetyProposal.json', import.meta.url)));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--disable-background-networking'],
});
const posts = [];
const other = [];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', r => {
    const url = new URL(r.url());
    if (r.method() === 'GET' && url.origin === origin) return r.continue();
    if (url.hostname.endsWith('.supabase.co') && url.pathname === '/rest/v1/inquiries') {
      const headers = {
        'access-control-allow-origin':'*', 'access-control-allow-methods':'POST, OPTIONS',
        'access-control-allow-headers': r.headers()['access-control-request-headers'] || '*',
        'content-type':'application/json',
      };
      if (r.method() === 'OPTIONS') return r.respond({status:204, headers});
      if (r.method() === 'POST') {
        posts.push(JSON.parse(r.postData()));
        if (posts.length === 1) return r.respond({status:503, headers, body:'{"message":"try again"}'});
        if (posts.length === 2) return r.respond({status:409, headers, body:'{"code":"23505","message":"duplicate key inquiries_pkey"}'});
        return r.respond({status:201, headers, body:''});
      }
    }
    if (r.method() === 'POST') other.push(url.pathname);
    return r.abort();
  });
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(window.crypto, 'randomUUID', {value:undefined});
  });
  for (const {code,path} of fireSafetyLanguages) {
    await page.setViewport({width:320,height:780});
    await page.goto(origin + path, {waitUntil:'load'});
    await page.waitForSelector('.fa-proposal-open');
    const result = await page.$eval('.fa-proposal-open', button => ({
      text: button.innerText.trim(), overflow:button.scrollWidth-button.clientWidth,
      callback:!!document.querySelector('#cost-inquiry .fa-callback'),
    }));
    assert.equal(result.text, copy[code].cta, code);
    assert.equal(result.callback, code === 'ko', code);
    assert.ok(result.overflow <= 1, code + ' clipped CTA');
  }
  const handoff = origin + '/fire-safety-ai/handoff-checklist/';
  const naver = '?utm_source=naver_blog&utm_medium=organic_social&utm_campaign=fire_safety_launch&utm_content=handover_checklist';
  const general = '교대 시 미처리 민원 인계';
  const cost = '초기 구축비와 월 운영비';
  const expectSuggestion = expected => page.waitForFunction(value =>
    document.querySelector('#callback-request[open] #fa-call-topic')?.value === value, {}, expected);
  for (const [entry, expectedSource] of [[handoff, 'handoff_checklist'], [handoff + naver, 'naver_blog']]) {
    await page.goto(entry + (entry === handoff ? '?' : '&') + 'comment=PrivateQA', {waitUntil:'load'});
    const callback = new URL(await page.$eval('a[href$="#callback-request"]', a => a.href));
    assert.equal(callback.searchParams.get('utm_source'), expectedSource);
    assert.equal(callback.searchParams.has('comment'), false);
    assert.equal(callback.origin, origin);
    await page.goto(callback.href, {waitUntil:'load'});
    await expectSuggestion(general);
    assert.ok(await page.$eval('#callback-request', el => el.scrollWidth <= el.clientWidth + 1));
  }
  for (const [query, expected] of [
    [naver + '&topic=cost', cost],
    [naver + '&topic=cleaning', '미화 후 설비 점검과 교대 인계'],
    [naver + '&utm_content=PrivateQA', cost],
    ['?utm_source=handover_time&utm_medium=referral&utm_campaign=fire_safety_launch&utm_content=ko', '미화 후 설비 점검과 교대 인계'],
  ]) {
    await page.goto(origin + '/fire-safety-ai/' + query + '#callback-request', {waitUntil:'load'});
    await expectSuggestion(expected);
  }
  assert.equal(posts.length, 0);
  for (const width of [320,1280]) {
    const prior = posts.length;
    console.log('Checking callback',width);
    await page.setViewport({width, height:830});
    await page.goto(origin + '/fire-safety-ai/?topic=cost&utm_term=unused' + width + '#cost-inquiry', {waitUntil:'load'});
    const root='.fa-callback';
    const send=root + ' button[type=submit]';
    await page.waitForSelector(root + ' summary',{visible:true});
    await page.waitForFunction(() => {
      const top = document.getElementById('cost-inquiry').getBoundingClientRect().top;
      return top >= -2 && top < 210;
    });
    await page.evaluate(() => {
      window.events = [];
      window.gtag = (...args) => window.events.push(args);
    });
    await page.locator(root + ' summary').click();
    await page.waitForSelector(send,{visible:true});
    await page.waitForSelector('.fa-mobile-cta',{hidden:true});
    assert.equal(await page.$eval(send,btn=>getComputedStyle(btn).backgroundColor),'rgb(32, 86, 199)');
    assert.equal(await page.$eval(root + ' input[type=checkbox]',box=>box.checked),false);
    assert.equal(await page.$eval(root + ' a',a=>a.pathname),'/privacy/');
    assert.ok(await page.$eval(root,el=>el.scrollWidth<=el.clientWidth+1));
    if (process.env.CAPTURE_CALLBACK) await (await page.$('#cost-inquiry')).screenshot({path:'coverage/callback-'+width+'.png'});
    await page.type('#fa-call-name','SampleQA');
    const sample = width === 320 ? '01000000000' : '0200000000';
    await page.type('#fa-call-phone','02');
    await page.select('#fa-call-topic','기존 관리대장 연동 범위와 비용');
    await page.click(send);
    assert.equal(posts.length, prior);
    await page.click(root + ' input[type=checkbox]');
    await page.click(send);
    await page.waitForSelector(root + ' [role=alert]');
    assert.equal(posts.length,prior);
    await page.focus('#fa-call-phone');
    await page.keyboard.press('Home');
    await page.keyboard.down('Shift');
    await page.keyboard.press('End');
    await page.keyboard.up('Shift');
    await page.keyboard.type(sample);
    await page.$eval(send,btn=>{btn.click();btn.click()});
    if (prior === 0) {
      await page.waitForSelector(root+' [role=alert]');
      assert.equal(posts.length,1);
      assert.equal(await page.$eval('#fa-call-name',x=>x.value),'SampleQA');
      await page.click(send);
    }
    await page.waitForSelector(root+' [role=status]', {visible:true});
    assert.equal(await page.$(root+' form'),null);
    assert.equal(posts.length,prior?3:2);
    const row=posts.at(-1);
    assert.match(row.id,/^[a-f0-9-]{36}$/);
    assert.deepEqual(row,{id:row.id,name:'SampleQA',phone:prior?'02-0000-0000':'010-0000-0000',
      message:'[방재실 AI 전화 상담] 기존 관리대장 연동 범위와 비용에 대해 전화로 안내해 주세요.'});
    const analytics = await page.evaluate(()=>window.events);
    assert.equal(analytics.filter(([,event])=>event==='fire_safety_callback_success').length,1);
    assert.doesNotMatch(JSON.stringify(analytics),/SampleQA|0000-0000|관리대장|generate_lead|demo_request_success/);
  }
  assert.deepEqual(posts[0],posts[1]);
  assert.notEqual(posts[1].id, posts[2].id);
  assert.deepEqual(other,[]);
  console.log('PASS: 17 localised CTAs, Korean only, consent, mobile and landline, duplicate protection, retry, analytics isolation');
} finally {
  await browser.close();
}
