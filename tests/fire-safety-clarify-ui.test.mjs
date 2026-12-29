// Local production preview only. The simulated reports and contact fields never leave the page.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';
import { lightReports } from '../scripts/fire-safety-global/repeat-exercise.js';
import { repeatExerciseCopy } from '../scripts/fire-safety-global/repeat-exercise-copy.js';
import { intakeDemoUrl } from '../scripts/fire-safety-global/common-area.js';

const messages = JSON.parse(readFileSync(new URL('../src/data/fireSafetyClarify.json', import.meta.url), 'utf8'));
const { origin, hostname, protocol } = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['localhost', '127.0.0.1'].includes(hostname) && ['http:', 'https:'].includes(protocol));
assert.equal(fireSafetyLanguages.length, 17);
assert.equal(lightReports.length, 12);
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--disable-background-networking'],
});

try {
  const page = await browser.newPage();
  const errors = [];
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => {
    if (req.method() !== 'GET' || ['fetch', 'xhr'].includes(req.resourceType())) {
      errors.push(req.method() + ' ' + new URL(req.url()).pathname);
      return req.abort();
    }
    return new URL(req.url()).origin === origin ? req.continue() : req.abort();
  });

  for (const language of fireSafetyLanguages) {
    const { code, path } = language;
    const copy = repeatExerciseCopy[code];
    const labels = messages[code];
    const exerciseUrl = origin + path + 'maintenance-request-form/#repeat-check';
    const demo = new URL(intakeDemoUrl(language, true), origin);
    demo.searchParams.set('utm_content', code.toLowerCase() + '_repeat_check');
    const format = (pattern, [block, floor, zone]) => pattern.replace('{b}', block)
      .replace('{f}', floor).replace('{z}', copy.zones[zone]);
    const cases = lightReports.map(([prior, next], i) => ({
      prior: format(copy.place, prior), report: format(copy.report, next),
      ask: [0, 5, 9].includes(i), repeat: prior === next,
    }));

    for (const width of [1280, 320]) {
      await page.setViewport({width, height: 820});
      await page.goto(exerciseUrl, {waitUntil: 'load'});
      await page.waitForSelector('#repeat-check[open] [data-clarify]', {visible: true});
      await page.$eval('#repeat-check', (root, reports, text, words, href, context) => {
        const find = selector => root.querySelector(selector);
        const shown = selector => !!find(selector)?.getClientRects().length;
        const check = (condition, what) => {
          if (!condition) throw new Error(context + ' ' + find('[data-number]').textContent + ' ' + what);
        };
        const fits = () => {
          check(document.documentElement.scrollWidth <= innerWidth + 1, 'horizontal overflow');
          check(find('[data-guide-demo="repeat"]').href === href, 'unexpected demo parameters');
        };
        for (const [i, report] of reports.entries()) {
          check(find('[data-number]').textContent === (i + 1) + ' / 12', 'round');
          check(shown('[data-clarify]') === report.ask, 'clarification visibility');
          if (report.ask) {
            check(!shown('.light-choices'), 'premature choices');
            check(find('dl').innerText.includes(text.vague) && !find('dl').innerText.includes(report.report), 'vague report');
            check(find('[data-clarify]').textContent.includes(text.ask), 'question');
            fits();
            find('[data-clarify]').click();
          }
          check(!shown('[data-clarify]') && shown('.light-choices'), 'choices after clarification');
          const rows = Array.from(root.querySelectorAll('dl dd'), el => el.innerText.trim());
          check(rows.includes(report.prior) && rows.includes(report.report), 'full locations');
          fits();
          const wrong = i === 5;
          find('[data-choice="' + (wrong ? !report.repeat : report.repeat) + '"]').click();
          check(shown('[data-result]') && !shown('.light-choices'), 'verdict visibility');
          check(find('[data-eval]').textContent === (wrong ? words.no : words.yes), 'verdict');
          fits();
          find('[data-step]').click();
        }
        check(shown('[data-total]') && find('[data-points]').textContent === '11 / 12', 'score');
        find('[data-again]').click();
        check(shown('[data-clarify]') && !shown('.light-choices') && !shown('[data-total]'), 'restart');
        check(find('dl').innerText.includes(text.vague) && find('[data-number]').textContent === '1 / 12', 'first report');
        fits();
      }, cases, labels, copy, demo.href, code + ' ' + width);
      assert.equal(page.url(), exerciseUrl);
    }

    const click = selector => page.locator(selector).click();
    const checked = selector => page.$eval(selector, el => el.checked);
    const price = '#fa-price-first';
    const topic = '.fa-topic-suggestion [data-topic="repeat"]';
    await Promise.all([page.waitForNavigation({waitUntil: 'load'}), click('#repeat-check [data-guide-demo="repeat"]')]);
    assert.equal(page.url(), demo.href, code);
    await page.waitForSelector(price, {visible:true});
    assert.equal(await checked(price), false, code);
    await click('button[name="role"][value="site"]');
    await page.locator('#fa-demo-company').fill('Test Facilities');
    await click('.fa-form-next');
    await page.locator('#fa-demo-name').fill('Test Contact');
    await page.locator('#fa-demo-email').fill('qa@example.invalid');
    await click('.fa-form-next');
    await page.waitForSelector(topic, {visible:true});
    const interests = () => page.$eval('#fa-demo-interests', el => el.value);
    assert.equal(await interests(), '', code);
    await click(topic);
    assert.equal(await interests(), labels.topic, code);
    assert.equal(await checked(price), false, code);
    await click(price);
    const preference = await page.$eval(price, el => el.labels[0].innerText.trim());
    assert.equal(await interests(), preference + '\n' + labels.topic, code);
    await click(price);
    assert.equal(await interests(), labels.topic, code);
    assert.equal(await checked('#fa-demo-consent'), false, code);
    assert.deepEqual(errors, [], code);
    console.log('PASS', code, '12 reports at 1280px and 320px, restart, topic and price preference');
  }
} finally {
  await browser.close();
}
