// Only a local build is allowed. Exercise interactions must not send answers or contact details.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { intakeDemoUrl } from '../scripts/fire-safety-global/common-area.js';
import { lightReports } from '../scripts/fire-safety-global/repeat-exercise.js';
import { repeatExerciseCopy } from '../scripts/fire-safety-global/repeat-exercise-copy.js';

const words = JSON.parse(readFileSync(new URL('../src/data/fireSafetyClarify.json', import.meta.url), 'utf8'));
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
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    if (r.method() !== 'GET' || ['xhr', 'fetch'].includes(r.resourceType())) {
      errors.push(r.method() + ' ' + new URL(r.url()).pathname);
      return r.abort();
    }
    return new URL(r.url()).origin === origin ? r.continue() : r.abort();
  });
  for (const lang of fireSafetyLanguages) {
    const { code, direction = 'ltr' } = lang;
    const primary = code === 'ko' ? 'en' : 'ko';
    const form = fireSafetyLanguages.find(l => l.code === primary).path + 'maintenance-request-form/';
    const hash = '#with=' + code.toLowerCase();
    const paired = siteOrigin + form + hash + '&exercise=light';
    const demo = new URL(intakeDemoUrl(lang, true), origin);
    demo.searchParams.set('utm_content', code.toLowerCase() + '_repeat_check');
    const copy = repeatExerciseCopy[code];
    const format = (pattern, [b, f, z]) => pattern.replace('{b}', b).replace('{f}', f).replace('{z}', copy.zones[z]);
    const reports = lightReports.map(([a, b]) => [format(copy.place, a), format(copy.report, b), a === b]);
    for (const width of (code === 'en' ? [320, 1280] : [320])) {
      await page.setViewport({width, height: 820});
      const naver = code === 'en' && width === 320;
      // A fragment-only language switch keeps the previous round. Each full
      // exercise here needs a distinct navigation, as for a new visitor.
      const params = naver ? '?utm_source=naver_blog&utm_medium=organic_social&utm_campaign=fire_safety_launch&utm_content=bilingual_form' : '?private=omit-' + code + '-' + width;
      await page.goto(origin + form + params + hash + (naver ? '' : '&exercise=light'), {waitUntil: 'load'});
      assert.equal(await page.$eval('#repeat-check', el => el.open), !naver, code);
      if (naver) await page.click('#repeat-check summary');
      await page.$eval('#repeat-check', (root, code, dir, data, t, labels, url, href, single) => {
        const find = s => root.querySelector(s);
        const visible = s => !!find(s)?.getClientRects().length;
        function check(ok, msg) {
          if (!ok) throw new Error(code + ' ' + innerWidth + 'px ' + find('[data-number]').textContent + ': ' + msg);
        }
        function translated(selector, text) {
          const el = find(selector + ' .intake-translation');
          check(el?.lang === code && el.dir === dir && el.getClientRects().length && el.textContent.trim() === text,
            selector + ' translation, got ' + el?.textContent);
        }
        const rows = () => Array.from(root.querySelectorAll('dl dd .intake-translation'), n => n.textContent.trim());
        const fits = () => check(document.documentElement.scrollWidth <= innerWidth + 1, 'overflow');
        const share = value => check(find('[data-exercise-url]').href === value &&
          find('[data-exercise-url]').textContent.trim() === value, 'share URL');
        translated('summary', t.title);
        check(find('a[data-light-link]')?.href === href, 'secondary demo destination');
        share(url);
        for (const [i, [prior, now, same]] of data.entries()) {
          check(find('[data-number]').textContent === (i + 1) + ' / 12', 'round');
          if ([0, 5, 9].includes(i)) {
            translated('[data-clarify]', labels.ask);
            check(!visible('.light-choices') && rows()[1] === labels.vague && !find('dl').innerText.includes(now), 'answer disclosed');
            fits();
            find('[data-clarify]').click();
          }
          const [old, current, extra] = rows();
          check(old === prior && current === now && extra === undefined, 'translated locations');
          translated('[data-choice="false"]', t.other);
          fits();
          find('[data-choice="' + (i === 2 ? !same : same) + '"]').click();
          translated('[data-why]', same ? t.whySame : t.whyOther);
          translated('[data-step]', i === 11 ? t.finish : t.next);
          fits();
          find('[data-step]').click();
        }
        check(visible('[data-total] .intake-translation') && find('[data-total]').textContent.includes(t.recap), 'translated recap');
        check(find('[data-points]').textContent === '11 / 12', 'score');
        share(url);
        find('[data-again]').click();
        check(rows()[1] === labels.vague && visible('[data-clarify]') && !visible('[data-total]'), 'restart');
        const picker = document.querySelector('#second-language');
        function change(value) {
          picker.value = value;
          picker.dispatchEvent(new Event('change', {bubbles:true}));
        }
        const next = code === 'ar' ? 'ja' : 'ar';
        change(next);
        check(find('summary .intake-translation')?.lang === next && !find('.intake-translation[lang="' + code + '"]'), 'stale translation');
        check(visible('[data-clarify]') && !visible('.light-choices'), 'premature answer after switch');
        find('[data-clarify]').click();
        find('[data-choice="false"]').click();
        find('[data-step]').click();
        change(code.toLowerCase());
        check(find('[data-number]').textContent === '2 / 12' && rows()[1] === data[1][1], 'progress after switch');
        change('');
        check(!find('.intake-translation, [data-light-link]') && visible('.light-choices'), 'single-language reset');
        share(single);
      }, code, direction, reports, copy, words[code], paired,
        naver ? origin + lang.path + 'request/' + params + '&topic=repeat' : demo.href,
        siteOrigin + form + '#repeat-check');
      if (naver) {
        await page.select('#second-language', 'ja');
        assert.equal(await page.$eval('[data-light-link]', a => a.href),
          origin + '/fire-safety-ai/ja/request/' + params + '&topic=repeat');
      }
      assert.deepEqual(errors, [], code);
    }
  }
  console.log('PASS: bilingual lighting reports, 17 languages, Naver landing, share and demo URLs, restart and language changes.');
} finally {
  await browser.close();
}
