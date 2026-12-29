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
    assert.ok(events.some(([,key,v]) => key === 'fire_safety_demo_form_start' && v.source === 'naver_blog'));
    assert.ok(events.some(([,key,v]) => key === 'fire_safety_callback_link' && v.source === 'demo_company'));
    await page.goBack();
    await page.waitForSelector(form + ' #fa-demo-company',{visible:true});
    assert.equal(await page.$eval('#fa-demo-company',el => el.value),'SampleQA');
    await page.locator(form + ' .fa-form-next').click();
    await page.waitForSelector('#fa-demo-email', { visible: true });
    await page.type('#fa-demo-name', 'SampleQA');
    await page.type('#fa-demo-email', 'SampleQA@example.org');
    const contact = form + ' [data-source=demo_contact] ' + link;
    assert.equal(await page.$eval(contact, a => a.getAttribute('href')), callback);
    assert.ok(await page.$eval(contact, a => a.scrollWidth <= a.clientWidth + 1));
    await page.locator(contact).click();
    await clear();
    assert.equal(await page.$eval('#fa-call-topic', el => el.value), '현장 맞춤 시연 일정과 준비 사항');
    await page.select('#fa-call-topic', '기존 관리대장 연동 범위와 비용');
    await page.goBack();
    await page.waitForSelector(form + ' #fa-demo-email', {visible:true});
    assert.equal(await page.$eval('#fa-demo-email', el => el.value), 'SampleQA@example.org');
    await page.locator(contact).click();
    await clear();
    assert.equal(await page.$eval('#fa-call-topic', el => el.value), '기존 관리대장 연동 범위와 비용');
    const actions = await page.evaluate(() => window.events);
    assert.ok(actions.some(([,key,v]) => key === 'fire_safety_callback_link' && v.source === 'demo_contact'));
    assert.ok(actions.some(([,key,v]) => key === 'fire_safety_callback_start' && v.source === 'naver_demo'));
    assert.doesNotMatch(JSON.stringify(actions), /SampleQA|example.org|기존 관리대장/);
    console.log('Checking direct resource library callback',width);
    await page.goto(base + 'resources/?note=SampleQA');
    const library = '.library-lead ' + link;
    assert.equal(await page.$eval(library, a => a.href),
      base + '?utm_source=resource_library&utm_medium=referral&utm_campaign=fire_safety_launch&utm_content=ko' + callback);
    if (process.env.CAPTURE_CALLBACK) await (await page.$('.library-lead')).screenshot({path:'coverage/library-call-' + width + '.png'});
    await Promise.all([page.waitForNavigation(),page.locator(library).click()]);
    await clear();
    assert.equal(await page.$eval('#fa-call-topic', el => el.value), '현장 맞춤 시연 일정과 준비 사항');
    await page.evaluate(() => { window.events=[]; window.gtag=(...args)=>window.events.push(args); });
    await page.type('#fa-call-name','SampleQA');
    const libraryEvents = await page.evaluate(() => window.events);
    assert.ok(libraryEvents.some(([,key,v]) => key === 'fire_safety_callback_start' && v.source === 'resource_library'));
    assert.ok(!JSON.stringify(libraryEvents).includes('SampleQA'));
    console.log('Checking Naver video',width);
    await page.goto(base + 'demo-video/' + tags('blog_header_video') + '&extra=SampleQA');
    await page.waitForSelector('.fa-reference-links ' + link);
    assert.equal(await page.$eval('.fa-reference-links ' + link,a => a.href),base + tags('blog_header_video') + callback);
    await page.locator('.fa-video-transcript .fa-button[aria-controls="fa-demo-dialog"]').click();
    await page.waitForSelector(site, {visible:true});
    assert.deepEqual(await page.$eval(form + ' ' + link,a => [a.href,a.target,a.rel]),
      [base + tags('blog_header_video') + callback,'_blank','noopener']);
  }
  await page.setViewport({width:320, height:760});
  for (const lang of ['ko','en']) {
    const root = base + (lang === 'ko' ? '' : 'en/');
    await page.goto(root + 'after-hours-hvac-request/?private=PrivateQA');
    await page.click('a[href="#compare-hvac"]');
    await page.waitForSelector('#compare-hvac:target');
    assert.equal(await page.$eval('#compare-hvac a[href*="facilities-handover-workshop.pdf"]', a => a.href),
      base + 'facilities-handover-workshop.pdf' + (lang === 'en' ? '#page=3' : ''));
    const cases = await page.$$('.hvac-cases details');
    assert.equal(cases.length, 2);
    for (const item of cases) {
      await item.$eval('summary', button => button.click());
      assert.ok(await item.evaluate(el => el.open && el.querySelectorAll('p').length === 2));
    }
    const email = new URL(await page.$eval('.hvac-contact a', a => a.href));
    assert.equal(email.protocol, 'mailto:');
    assert.equal(email.pathname, 'bigplanner0799@gmail.com');
    assert.ok(!email.href.includes('PrivateQA'));
    assert.match(email.searchParams.get('subject'), lang === 'ko' ? /냉난방/ : /HVAC/);
    assert.match(email.searchParams.get('body'), lang === 'ko' ? /연동/ : /compatibility/);
    assert.equal(await page.$(link), null);
    const demos = await page.$$eval('a[href*="topic=cooling"]', links => links.map(a => a.href));
    assert.equal(demos.length,2);
    assert.equal(demos[0],demos[1]);
    assert.ok(!demos[0].includes('PrivateQA'));
    assert.ok(demos[0].startsWith(lang === 'ko' ? root + '?' : root + 'request/?'));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),true);
    const pdf = await page.pdf({format:'A4',preferCSSPageSize:true});
    assert.equal((Buffer.from(pdf).toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1);
    if (lang === 'ko') {
      assert.equal(await page.$eval('#compare-hvac a[href^="tel:"]', a => a.href), 'tel:+8227900799');
      // Older shared callback URLs should still open the right topic.
      const saved = new URL(demos[0]);
      saved.searchParams.delete('topic');
      saved.hash = callback;
      await page.goto(saved.href);
      await clear();
      assert.equal(await page.$eval('#fa-call-topic', el => el.value), '냉난방 연장 신청과 고장 접수');
    }
    await page.goto(demos[0]);
    await page.locator('button[name=role][value=site]').click();
    await page.locator('#fa-demo-company').fill('SampleQA');
    await page.locator('.fa-form-next').click();
    await page.locator('#fa-demo-name').fill('QA');
    await page.locator('#fa-demo-email').fill('qa@example.invalid');
    assert.equal(!!(await page.$('[data-source=demo_contact]')),lang === 'ko');
    await page.locator('.fa-form-next').click();
    const suggestion = '.fa-topic-suggestion [data-topic=cooling]';
    await page.waitForSelector(suggestion, { visible: true });
    const label = lang === 'ko' ? '냉난방 연장 신청과 고장 접수를 구분하는 방법'
      : 'Distinguishing after-hours HVAC requests from equipment faults';
    assert.ok((await page.$eval(suggestion, el => el.getAttribute('aria-label'))).endsWith(label));
    assert.equal(await page.$eval('#fa-demo-interests', el => el.value),'');
    await page.click(suggestion);
    assert.equal(await page.$eval(suggestion, el => el.getAttribute('aria-pressed')), 'true');
    assert.equal(await page.$eval('#fa-demo-interests', el => el.value),label);
    assert.equal(await page.$eval('#fa-demo-consent', el => el.checked),false);
  }
  const campaign = source => '?utm_source=' + source + '&utm_medium=referral&utm_campaign=fire_safety_launch&utm_content=ko';
  for (const [search, topic] of [
    [campaign('visitor_parking'), '방문차량 등록과 장애 접수'],
    [campaign('hotel_desk'), '호텔 객실 점검 인계'],
    [campaign('maintenance_request_form'), '시설보수 접수와 재점검 인계'],
    [campaign('site_handover'), '스터디카페 좌석 이동 후 조명 재점검 인계'],
    [campaign('workload_calculator'), '반복 문의 업무량 검토'],
    [campaign('workload_xlsx'), '반복 문의 업무량 검토'],
    [tags('faq_manual'), '건물 안내 자료로 챗봇 만들기'],
    [tags('quote_mobile','referral'), '초기 구축비와 월 운영비'],
    [campaign('visitor_parking') + '&utm_source=hotel_desk', '초기 구축비와 월 운영비'],
    ['?utm_source=hotel_desk&question=untrusted', '초기 구축비와 월 운영비'],
  ]) {
    await page.goto(base + search + callback);
    await clear();
    const values = await page.$eval('#fa-call-topic', el => [el.value, ...Array.from(el.options, item => item.text)]);
    assert.equal(values[0],topic,search);
    assert.equal(values[1],topic,search);
    assert.equal(new Set(values.slice(1)).size,values.length-1);
    assert.ok(!values.join(' ').includes('untrusted'));
  }
  assert.deepEqual(posts,[]);
  console.log('PASS: callback routes, consent, return to demo, no form submissions.');
} finally {
  await browser.close();
}
