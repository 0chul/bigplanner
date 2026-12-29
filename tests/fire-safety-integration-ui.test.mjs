// Run against the local production preview. All external requests are intercepted.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { integrationCopy } from '../scripts/fire-safety-global/integration.js';
import { hotelDesks } from '../scripts/fire-safety-global/hotel-desk.js';
import { parkingLanguages } from '../scripts/fire-safety-global/visitor-parking.js';
import { publicationDate } from '../scripts/fire-safety-global/publication-dates.js';
import { scorecardFile, scorecardText } from '../scripts/fire-safety-global/demo-scorecard.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';

const base = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--disable-background-networking', '--no-sandbox'],
});
const load = file => readFileSync(new URL('../dist' + file, import.meta.url), 'utf8');
const errors = [];
const inquiry = Object.assign({}, ...['fireSafetyInquiry', 'fireSafetyInquiryEurope'].map(name =>
  JSON.parse(readFileSync(new URL('../src/data/' + name + '.json', import.meta.url), 'utf8'))));
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.method() === 'GET' && new URL(req.url()).origin === base.origin) return req.continue();
    if (req.method() === 'POST' && req.url().includes('supabase.co')) errors.push('Unexpected submission');
    return req.abort();
  });
  // Do not touch the system clipboard.
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText:async text=>{ window.copiedText = text; }}});
  });
  assert.equal(fireSafetyLanguages.length, 17);
  for (const lang of fireSafetyLanguages) {
    const {code, path, handoverPath, resourcesPath, feedPath, adoptionPath} = lang;
    const copy = integrationCopy[code];
    const section = resourcesPath + '#integration-review';
    for (const source of [handoverPath, path + 'faq-manual/', path + 'maintenance-request-form/']) {
      assert.ok(load(source + 'index.html').includes('href="' + section + '"'), source);
    }
    assert.ok(load(adoptionPath + 'index.html').includes('href="' + path + '#proposal-request"'), adoptionPath);
    const entries = load(feedPath).split('<item>').slice(1).map(item => item.split('</item>')[0]);
    const feed = entries.find(item => item.includes('<link>' + siteOrigin + section + '</link>'));
    assert.ok(feed, code + ' missing review article');
    const scorecard = entries.filter(item => item.includes('<link>' + siteOrigin + resourcesPath + '#demo-scorecard</link>'));
    assert.equal(scorecard.length, scorecardText[code] ? 1 : 0);
    const hotel = hotelDesks.find(item => item.code === code);
    const parking = parkingLanguages.find(item => item.code === code);
    const hasPlan = ['sv','da'].includes(code);
    const libraryLinks = [...load(resourcesPath + 'index.html').matchAll(/href="([^"]+\?utm_source=resource_library[^"]+)"/g)]
      .map(match => new URL(match[1].replaceAll('&amp;', '&'), base))
      .filter(url => url.hash === '#demo-request' || url.pathname.endsWith('/request/'));
    const expectedCodes = hasPlan ? [] : [code.toLowerCase()];
    if (['ko','en'].includes(code)) {
      expectedCodes.push(...fireSafetyLanguages.map(lang => code + '_list_' + lang.code.toLowerCase()));
    }
    assert.deepEqual(libraryLinks.map(url => publishedCampaign(url.searchParams)?.utm_content).sort(), expectedCodes.sort(), code);
    const planPath = resourcesPath + '#plan-example';
    const planEntries = entries.filter(item => item.includes('<link>' + siteOrigin + planPath + '</link>'));
    assert.equal(planEntries.length, hasPlan ? 1 : 0);
    if (hasPlan) {
      assert.ok(planEntries[0].includes('EX-018'));
      assert.ok(planEntries[0].includes(siteOrigin + path + 'request/?utm_source=maintenance_plan'));
    }
    const exercisePath = path + 'maintenance-request-form/#repeat-check';
    const hasExercise = ['ko','en','sv','fi','nl'].includes(code);
    const exerciseEntries = entries.filter(item => item.includes('<link>' + siteOrigin + exercisePath + '</link>'));
    assert.equal(exerciseEntries.length, hasExercise ? 1 : 0, code);
    if (hasExercise) {
      assert.ok(exerciseEntries[0].includes('href="' + siteOrigin + exercisePath + '"'));
      assert.ok(exerciseEntries[0].includes('<div lang="' + code + '"'));
      assert.match(exerciseEntries[0], /<title>[^<]*12[^<]*<\/title>/);
      assert.ok(load(path + 'maintenance-request-form/index.html').includes('id="repeat-check"'));
    }
    const staffing = ['ko','en'].includes(code) && lang.workloadPath + '#maintenance-staffing';
    const latest = [hotel.hotelPath, parking?.parkingPath, hasPlan && planPath, staffing, hasExercise && exercisePath].filter(Boolean)
      .sort((a,b) => publicationDate(siteOrigin + b) - publicationDate(siteOrigin + a));
    latest.forEach((route,i) => assert.ok(entries[i].includes('<link>' + siteOrigin + route + '</link>')));
    const quoteIndex = latest.length;
    assert.ok(entries[quoteIndex].includes('<link>' + siteOrigin + lang.quotePath + '</link>'));
    if (scorecard.length) {
      assert.equal(scorecard[0], entries[quoteIndex + 1]);
      assert.ok(scorecard[0].includes(siteOrigin + scorecardFile));
      const questions = [...scorecard[0].matchAll(/href="([^"]+)"/g)].map(x => new URL(x[1].replaceAll('&amp;', '&'))).filter(u => u.hash);
      assert.deepEqual(questions.map(u => u.hash), ['#sample-parking','#sample-cooling','#sample-schedule','#cost-inquiry']);
      for (const url of questions) {
        assert.equal(url.origin + url.pathname, siteOrigin + path);
        assert.equal(publishedCampaign(url.searchParams)?.utm_content, 'scorecard_' + code);
      }
    }
    assert.ok(feed.includes('<link>' + siteOrigin + section + '</link>'));
    const urls = [...feed.matchAll(/href="([^"]+)"/g)].map(x=> new URL(x[1].replaceAll('&amp;', '&'))).filter(url=>url.hash.endsWith('-request'));
    assert.deepEqual(urls.map(u => u.hash), ['#demo-request','#proposal-request']);
    for (const url of urls) {
      assert.equal(url.origin + url.pathname, siteOrigin + path);
      assert.equal(url.searchParams.get('topic'), 'cost');
      assert.equal(publishedCampaign(url.searchParams)?.utm_content, 'integration_' + code.toLowerCase());
    }
    for (const width of [320, 1280]) {
      await page.setViewport({width, height: 812});
      await page.goto(base.origin + resourcesPath + urls[0].search + '&price=555&email=private#integration-review', { waitUntil: 'load' });
      await page.waitForSelector('[data-copy-request]', {visible:true});
      const view = await page.evaluate(async () => {
        const section = document.getElementById('integration-review');
        section.querySelector('[data-copy-request]').click();
        const text = window.copiedText;
        section.querySelector('[data-copy-address]').click();
        const contact = section.querySelector('a[href^="mailto:"]');
        const callback = section.querySelector('a[href$="#callback-request"]');
        const tapTargets = [...section.querySelectorAll('button,a')].every(el => {
          const rect = el.getBoundingClientRect();
          return rect.height >= 43 && rect.left >= -1 && rect.right <= innerWidth + 1;
        });
        return {text, address:window.copiedText, mail:contact.href, label:contact.textContent, tapTargets,
          callback:callback?.href, questions:section.querySelectorAll('li').length,
          overflow:document.documentElement.scrollWidth - innerWidth,
          links:[...section.querySelectorAll('a')].filter(a => a !== contact && a !== callback).map(a => a.href)};
      });
      assert.equal(view.text, copy.request, code);
      assert.equal(view.address, 'bigplanner0799@gmail.com', code);
      const email = new URL(view.mail);
      assert.equal(email.protocol, 'mailto:');
      assert.equal(email.pathname, view.address);
      assert.ok(view.label.trim() && !view.label.includes('undefined'));
      assert.deepEqual([...email.searchParams], [['subject',inquiry[code].subject],['body',copy.request]]);
      assert.ok(view.tapTargets, code + ' tap targets ' + width);
      if (code === 'ko') {
        const phone = new URL(view.callback);
        assert.equal(phone.origin + phone.pathname,base.origin + path);
        assert.equal(phone.hash,'#callback-request');
        assert.equal(phone.search,urls[0].search);
      } else {
        assert.equal(view.callback,undefined);
      }
      assert.equal(view.questions, 3);
      assert.ok(view.overflow <= 1, code + ' overflow ' + view.overflow);
      assert.ok(await page.$eval('#integration-review .links bdi', el => el.getClientRects().length === 1), code + ' PDF label split');
      assert.deepEqual(view.links, urls.map(u=>base.origin + u.pathname + u.search + u.hash));
      if (scorecard.length) {
        if (process.env.CAPTURE_CARD) await (await page.$('#demo-scorecard')).screenshot({path:'coverage/card-'+code+width+'.png'});
        const download = await page.$eval('#demo-scorecard a[download]', a => a.href);
        assert.equal(download, base.origin + scorecardFile);
        const panel = await page.$$eval('#demo-scorecard a:not([download])', links => links.map(a => a.href));
        const expected = ['#cost-inquiry','#sample-parking','#sample-cooling','#sample-schedule'];
        assert.deepEqual(panel.map(link=>new URL(link).hash), expected);
        for (const url of panel.map(link=>new URL(link))) {
          assert.equal(url.origin + url.pathname, base.origin + path);
          assert.equal(url.searchParams.get('utm_content'), 'integration_' + code);
          assert.equal(url.searchParams.has('price') || url.searchParams.has('email'), false);
        }
      }
      if (process.env.CAPTURE_INTEGRATION && ['ko','ar','zh-Hant','en'].includes(code)) {
        await (await page.$('.integration-sample')).screenshot({path:'coverage/directmail-' + code + '-' + width + '.png'});
      }
    }
    if (hasPlan) {
      for (const width of [320,390,768,1280]) {
        await page.setViewport({width,height:844});
        await page.goto(base.origin + resourcesPath + '?note=PrivateData#plan-example');
        const preview = await page.$eval('#plan-example', el => ({
          cases:[...el.querySelectorAll('thead th')].map(n => n.firstChild.textContent),
          costs:[...el.querySelectorAll('tbody tr:last-child td')].map(n => n.textContent),
          width:document.documentElement.scrollWidth,
          jump:el.querySelector('a').hash
        }));
        assert.deepEqual(preview.cases,['EX-017','EX-018']);
        assert.deepEqual(preview.costs,code === 'sv' ? ['585 SEK','Ej angivet'] : ['385 DKK','Ikke oplyst']);
        assert.ok(preview.width <= width + 1);
        assert.equal(preview.jump,'#maintenance-plan');
        const file = await page.$eval('#maintenance-plan a[download]',a => a.pathname);
        assert.ok(load(file).startsWith('PK') && planEntries[0].includes(siteOrigin + file));
        const links = await page.$$eval('a[data-guide-demo=cooling]', list => list.map(a=>a.href));
        assert.equal(links.length,2);
        assert.equal(links[0],links[1]);
        const url = new URL(links[0]);
        assert.equal(url.pathname,path+'request/');
        assert.equal(publishedCampaign(url.searchParams)?.utm_content, code);
        assert.equal(url.searchParams.get('topic'),'cooling');
        assert.ok(!links[0].includes('PrivateData'));
        if (process.env.CAPTURE_PLAN) await (await page.$('.library-lead')).screenshot({path:'coverage/plan-'+code+width+'.png'});
      }
      await page.click('.plan-shift a');
      await page.locator('button[name=role][value=site]').click();
      await page.locator('#fa-demo-company').fill('Example');
      await page.locator('.fa-form-next').click();
      await page.locator('#fa-demo-name').fill('Test');
      await page.locator('#fa-demo-email').fill('example@example.invalid');
      await page.locator('.fa-form-next').click();
      const choice = '.fa-topic-suggestion [data-topic=cooling]';
      await page.waitForSelector(choice,{visible:true});
      assert.equal(await page.$eval('#fa-demo-interests',el=>el.value),'');
      await page.click(choice);
      assert.match(await page.$eval('#fa-demo-interests',el=>el.value),code === 'sv' ? /rum 5/ : /lokale 5/);
      assert.equal(await page.$eval('#fa-demo-consent',el=>el.checked),false);
    }
    console.log('PASS',code, 'guides, feed, request links, clipboard and mobile layout');
    if (scorecard.length) {
      await page.goto(base.origin + resourcesPath + '#demo-scorecard', {waitUntil: 'load'});
      const panel = await page.$$eval('#demo-scorecard a:not([download])', nodes => nodes.map(a => a.href));
      for (const link of panel) {
        const index = ['#sample-parking','#sample-cooling','#sample-schedule'].indexOf(new URL(link).hash);
        assert.equal(publishedCampaign(new URL(link).searchParams)?.utm_content, 'scorecard_' + code);
        await page.goto(link, {waitUntil:'domcontentloaded'});
        if (index >= 0) {
          await page.waitForSelector('#fa-scenario-' + index + '[aria-current="step"]');
        } else {
          await page.waitForSelector('#cost-inquiry a[href^="mailto:"]', {visible:true});
        }
      }
    }
  }
  // Clipboard permissions can be denied in an embedded or restricted browser.
  await page.goto(base.origin + '/fire-safety-ai/resources/#integration-review');
  await page.waitForSelector('[data-copy-address]', {visible:true});
  const denied = await page.evaluate(async () => {
    navigator.clipboard.writeText = async () => { throw new Error('denied'); };
    const results = [];
    for (const key of ['address','request']) {
      document.querySelector('[data-copy-' + key + ']').click();
      await Promise.resolve();
      results.push(window.getSelection().toString());
    }
    return results;
  });
  assert.deepEqual(denied, ['bigplanner0799@gmail.com',integrationCopy.ko.request]);
  await page.setJavaScriptEnabled(false);
  await page.goto(base.origin + '/fire-safety-ai/ar/resources/#integration-review');
  assert.ok(await page.$('#integration-review .integration-contact a[href^="mailto:bigplanner0799@gmail.com"]'));
  assert.equal(await page.$eval('.integration-address bdi', el => el.textContent), 'bigplanner0799@gmail.com');
  assert.equal(await page.$$eval('.integration-sample button:not([hidden])', buttons => buttons.length),0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
