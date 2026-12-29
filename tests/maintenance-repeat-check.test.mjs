import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lightReports, renderRepeatCheck } from '../scripts/fire-safety-global/repeat-exercise.js';
import { repeatExerciseCopy } from '../scripts/fire-safety-global/repeat-exercise-copy.js';
import { fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { intakeDemoUrl } from '../scripts/fire-safety-global/common-area.js';
import { escapeHtml } from '../scripts/fire-safety-global/sharing.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';

test('six repeats and six near matches. Changed floor, block and landmark are each tested twice', () => {
  assert.equal(lightReports.length, 12);
  const diffs = [0, 0, 0];
  for (const [a,b] of lightReports) {
    for (const fixture of [a,b]) assert.match(fixture, /^[ABC][1-9][0-3]$/);
    if (a === b) continue;
    const changed = [...a].map((v, i) => v !== b[i]);
    assert.equal(changed.filter(Boolean).length, 1);
    diffs[changed.indexOf(true)]++;
  }
  assert.deepEqual(diffs, [2, 2, 2]);
});

test('each translated request form includes all sixteen secondary lighting drills and their own demo links', () => {
  const followUp = JSON.parse(readFileSync(new URL('../src/data/fireSafetyClarify.json', import.meta.url), 'utf8'));
  let pairs = 0;
  for (const main of fireSafetyLanguages) {
    const form = main.path + 'maintenance-request-form/';
    const html = readFileSync(new URL('../dist' + form + 'index.html', import.meta.url), 'utf8');
    const variants = JSON.parse(html.split('id="intake-languages">')[1].split('</script>')[0]);
    assert.equal(variants[''].url, siteOrigin + form);
    for (const other of fireSafetyLanguages.filter(l => l.code !== main.code)) {
      const key = other.code.toLowerCase();
      const variant = variants[key];
      assert.equal(variant.url, siteOrigin + form + '#with=' + key);
      assert.equal(variant.lang, other.code);
      assert.equal(variant.dir, other.direction ?? 'ltr');
      const { url, ask, vague, ...exercise } = variant.lighting;
      assert.deepEqual(exercise, repeatExerciseCopy[other.code]);
      assert.equal(ask, followUp[other.code].ask);
      assert.equal(vague, followUp[other.code].vague);
      const target = new URL(intakeDemoUrl(other, true), siteOrigin);
      target.searchParams.set('utm_content', key + '_repeat_check');
      assert.equal(url, target.pathname + target.search + target.hash);
      pairs++;
    }
  }
  assert.equal(pairs, 272);
});

test('all exercises match their feeds, use clean share links and a distinct, validated demo route', () => {
  const languages = fireSafetyLanguages.map(l => l.code).sort();
  assert.equal(languages.length, 17);
  assert.deepEqual(Object.keys(repeatExerciseCopy).sort(), languages);
  const read = file => readFileSync(new URL('../dist' + file, import.meta.url), 'utf8');
  for (const lang of fireSafetyLanguages) {
    const { path, code, feedPath } = lang;
    const exercise = renderRepeatCheck(lang);
    const form = path + 'maintenance-request-form/';
    const html = read(form + 'index.html');
    const entries = read(feedPath).split('<item>').slice(1);
    assert.ok(html.includes('id="repeat-check"'));
    assert.ok(html.includes('/fire-safety-ai/repeat-check.js'));
    const exerciseItems = entries.filter(item => item.includes('#repeat-check'));
    assert.equal(exerciseItems.length, 1, code);
    const copy = repeatExerciseCopy[code];
    const landing = read(path + 'index.html');
    assert.ok(landing.includes('href="' + form + '#repeat-check"'), code + ' landing to lighting exercise');
    assert.ok(landing.includes(escapeHtml(copy.title)), code + ' localized exercise link');
    assert.equal(new Set(copy.zones).size, 4);
    for (const str of [copy.place, copy.report])
      assert.deepEqual(str.match(/{[bfz]}/g).sort(), ['{b}','{f}','{z}']);
    // Newer resources can precede the exercise in a date-sorted feed.
    assert.ok(exerciseItems[0].includes('<link>' + siteOrigin + form + '#repeat-check</link>'), code);
    assert.ok(exerciseItems[0].includes('<title>' + escapeHtml(copy.title).replaceAll("'", '&apos;') + '</title>'), code);
    assert.ok(html.includes(exercise));
    for (const flag of [true, false])
      assert.equal(exercise.split('<template data-match="' + flag + '">').length - 1, 6);
    assert.equal(exercise.split('data-change>').length - 1, 12);
    const target = new URL(intakeDemoUrl(lang, true), siteOrigin);
    const content = code.toLowerCase() + '_repeat_check';
    target.searchParams.set('utm_content', content);
    assert.ok(exercise.includes('href="' + escapeHtml(target.pathname + target.search + target.hash) + '" data-guide-demo="repeat"'));
    assert.equal(publishedCampaign(target.searchParams)?.utm_content, content);
    target.searchParams.append('utm_content', 'extra');
    assert.equal(publishedCampaign(target.searchParams), undefined);
    const share = siteOrigin + form + '#repeat-check';
    assert.ok(exercise.includes('href="' + share + '">' + share + '</a>'));
    assert.equal(exercise.includes('<bdi dir="ltr">'), lang.direction === 'rtl');
    assert.doesNotMatch(exercise, /{[bfz]}|undefined|<input|<form|<textarea/);
  }
  const script = read('/fire-safety-ai/repeat-check.js');
  assert.doesNotMatch(script, /localStorage|sessionStorage|document\.cookie|fetch\(|sendBeacon|XMLHttpRequest/);
});
