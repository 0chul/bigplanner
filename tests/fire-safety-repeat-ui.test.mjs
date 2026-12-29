// Run against a Vite preview of dist only. No remote traffic or form submissions.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';
import { intakeDemoUrl, commonAreaCopy } from '../scripts/fire-safety-global/common-area.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';

const { origin, hostname } = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['127.0.0.1', 'localhost'].includes(hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--disable-background-networking'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.method() !== 'GET') errors.push('Unexpected ' + req.method());
    return req.method() === 'GET' && new URL(req.url()).origin === origin ? req.continue() : req.abort();
  });
  page.setDefaultTimeout(7000);
  for (const language of fireSafetyLanguages) {
    const { code, path } = language;
    const pair = { fr: 'nl', nl: 'fr', nb: 'en', en: 'ar', ar: 'en', he: 'en', ko: 'zh-Hant', 'zh-Hant': 'en', it: 'he' }[code] || 'ko';
    const second = fireSafetyLanguages.find(l => l.code === pair);
    const sample = JSON.parse(readFileSync(new URL('../scripts/fire-safety-global/maintenance-intake/' + pair.toLowerCase() + '.json', import.meta.url), 'utf8'));
    const url = origin + path + 'maintenance-request-form/';
    for (const repeat of [true, false]) {
      const query = new URL(intakeDemoUrl(language,repeat),origin).searchParams;
      assert.equal(publishedCampaign(query)?.utm_content, code.toLowerCase() + (repeat ? '_repeat' : ''));
      query.append('utm_content', 'unknown');
      assert.equal(publishedCampaign(query), undefined);
    }
    for (const width of [320, 1280]) {
      await page.setViewport({ width, height: 820 });
      // Changing the language fragment alone preserves the previous details state.
      if (width === 320) await page.goto(url + '#with=' + pair.toLowerCase(), { waitUntil: 'load' });
      else await page.reload({ waitUntil:'load' });
      await page.waitForSelector('.intake-repeat summary', { visible:true });
      await page.click('.intake-jump');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'example-title');
      assert.equal(page.url(), url + '#with=' + pair.toLowerCase());
      const translated = await page.$$eval('.intake-example .intake-translation', els =>
        els.map(el => [el.textContent, el.lang, el.dir]));
      assert.deepEqual(translated, [sample.exampleTitle, sample.exampleNote, ...sample.fields.flat()]
        .map(text => [text, pair, second.direction || 'ltr']));
      assert.equal(await page.$eval('[data-cooling-link]', a => a.href), origin + intakeDemoUrl(second));
      assert.equal(await page.$$eval('.intake-blank dd', els => els.map(el => el.textContent).join('')), '');
      await page.click('.intake-repeat summary');
      const state = await page.evaluate(() => {
        const box = document.querySelector('.intake-repeat');
        return {
          open: box.open,
          overflow: document.documentElement.scrollWidth - innerWidth,
          primary: box.querySelector('[data-repeat="record"]').firstChild.textContent,
          secondary: box.querySelector('[data-repeat="record"] span').textContent,
          links: Array.from(box.querySelectorAll('a'), a => a.href),
          translated: Array.from(box.querySelectorAll('.intake-translation'), n => [n.lang,n.dir]),
          output: document.querySelector('[data-fs-share-url]').value,
        };
      });
      assert.ok(state.open && state.overflow <= 1, code + '/' + width + ' ' + state.overflow);
      assert.equal(state.primary, commonAreaCopy(language).record);
      assert.equal(state.secondary, commonAreaCopy(second).record);
      assert.match(state.primary, /E-17/);
      assert.equal(state.translated.length, 5);
      assert.ok(state.translated.every(([k,d]) => k === pair && d === (second.direction || 'ltr')));
      assert.deepEqual(state.links, [language,second].map(l => origin + intakeDemoUrl(l,true)));
      assert.equal(state.output, url.replace(origin,'https://bigplanner.co.kr') + '#with=' + pair.toLowerCase());
      await page.emulateMediaType('print');
      assert.equal(await page.$eval('.intake-example', e => e.getClientRects().length), 0);
      assert.equal(await page.$eval('.intake-repeat', e => e.getClientRects().length), 0);
      assert.equal(await page.$$eval('.intake-blank dt', els => els.filter(e => e.offsetHeight).length), 8);
      await page.emulateMediaType('screen');
      await page.select('#second-language','');
      assert.equal(await page.$$eval('.intake-example .intake-translation, .intake-jump span, [data-cooling-link]', els => els.length), 0);
      assert.equal(await page.$$eval('.intake-repeat .intake-translation, [data-repeat-link]', els => els.length), 0);
      assert.equal(await page.$eval('.intake-form a[download]', a => a.href), url + 'maintenance-request-form.txt');
      await page.select('#second-language', pair.toLowerCase());
      assert.equal(await page.$$eval('.intake-example .intake-translation', els => els.length), 18);
      assert.equal(await page.$$eval('.intake-repeat a', links => links.length), 2);
    }
    await page.goto(await page.$eval('.intake-repeat a.button', a => a.href), {waitUntil:'load'});
    await page.locator('button[name="role"][value="site"]').click();
    await page.locator('#fa-demo-company').fill('QA');
    await page.locator('.fa-form-next').click();
    await page.locator('#fa-demo-name').fill('QA');
    await page.locator('#fa-demo-email').fill('qa@example.invalid');
    await page.locator('.fa-form-next').click();
    const choice = '.fa-topic-suggestion [data-topic="repeat"]';
    await page.waitForSelector(choice, { visible: true });
    assert.equal(await page.$eval('#fa-demo-interests', e => e.value), '');
    await page.locator(choice).click();
    assert.equal(await page.$eval('#fa-demo-consent', e => e.checked), false);
    assert.ok((await page.$eval('#fa-demo-interests', e => e.value)).length > 5);
    assert.equal(await page.$eval(choice, e => e.disabled), true);
    console.log('PASS', code, pair);
  }
  const referral = 'utm_source=naver_blog&utm_medium=organic_social&utm_campaign=fire_safety_launch&utm_content=bilingual_form';
  await page.goto(origin + '/fire-safety-ai/maintenance-request-form/?' + referral + '&discard=test#with=nl');
  for (const code of ['nl', 'fr']) {
    await page.select('#second-language', code);
    assert.equal(await page.$eval('[data-cooling-link]', a => a.href), origin + '/fire-safety-ai/' + code + '/request/?' + referral);
    const links = await page.$$eval('.intake-repeat a', list => list.map(link => link.href));
    assert.deepEqual(links, [
      origin + '/fire-safety-ai/?' + referral + '&topic=repeat#demo-request',
      origin + '/fire-safety-ai/' + code + '/request/?' + referral + '&topic=repeat',
    ]);
  }
  const siteCases = {
    ko: ['S-12','스터디카페'], ja: ['O-19','シェアオフィス'], 'zh-Hant': ['P-08','走道照明'],
    en: ['R-12','terminal shop'], de: ['R-12','Flughafen'],
  };
  for (const {code, path} of fireSafetyLanguages) {
    const url = origin + path + 'maintenance-request-form/';
    if (!siteCases[code]) {
      await page.goto(url);
      assert.equal(await page.$('#site-handover'), null);
      continue;
    }
    const [ticket,topic] = siteCases[code];
    for (const width of [320,1280]) {
      await page.setViewport({width, height:820});
      await page.goto(url + '?note=PrivateQA#site-handover');
      await page.waitForSelector('.site-handover[open] .button', {visible:true});
      const state = await page.$eval('#site-handover',el=>({
        text:el.innerText, overflow:document.documentElement.scrollWidth-innerWidth,
        demo:el.querySelector('.button').href, links:el.querySelectorAll('a').length,
      }));
      assert.ok(state.text.includes(ticket) && state.overflow <= 1, code);
      assert.equal(state.links,code === 'ko' ? 2 : 1);
      const dest = new URL(state.demo);
      assert.equal(dest.origin + dest.pathname,origin + path + (code==='ko'?'':'request/'));
      assert.equal(dest.searchParams.get('topic'),'repeat');
      assert.equal(publishedCampaign(dest.searchParams)?.utm_source,'site_handover');
      assert.ok(!state.demo.includes('PrivateQA'));
      if (process.env.CAPTURE_HANDOVER) await (await page.$('.site-handover')).screenshot({path:`coverage/field-${code}-${width}.png`});
      await page.emulateMediaType('print');
      assert.equal(await page.$eval('#site-handover',el=>el.getClientRects().length),0);
      await page.emulateMediaType('screen');
      if (width===320) {
        await page.goto(state.demo);
        await page.locator('button[name=role][value=site]').click();
        await page.locator('#fa-demo-company').fill('QA');
        await page.locator('.fa-form-next').click();
        await page.locator('#fa-demo-name').fill('QA');
        await page.locator('#fa-demo-email').fill('qa@example.invalid');
        await page.locator('.fa-form-next').click();
        const suggestion = '.fa-topic-suggestion [data-topic=repeat]';
        await page.waitForSelector(suggestion,{visible:true});
        assert.equal(await page.$eval('#fa-demo-interests', el=>el.value),'');
        await page.locator(suggestion).click();
        assert.ok((await page.$eval('#fa-demo-interests', el=>el.value)).includes(topic));
        assert.equal(await page.$eval('#fa-demo-consent', el=>el.checked),false);
      }
    }
    console.log('PASS site handover',code);
  }
  await page.goto(origin + '/fire-safety-ai/maintenance-request-form/?' + referral + '&discard=test#site-handover');
  assert.equal(await page.$eval('#site-handover .button', a=>a.href),origin + '/fire-safety-ai/?' + referral + '&topic=repeat#demo-request');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
