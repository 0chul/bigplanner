import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lightReports, renderRepeatCheck } from '../scripts/fire-safety-global/repeat-exercise.js';
import { repeatExerciseCopy } from '../scripts/fire-safety-global/repeat-exercise-copy.js';
import { fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { intakeDemoUrl } from '../scripts/fire-safety-global/common-area.js';
import { escapeHtml } from '../scripts/fire-safety-global/sharing.js';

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

test('the five exercises match their feeds, identify practice answers locally and use the repeat demo route', () => {
  const languages = ['en','fi','ko','nl','sv'];
  assert.deepEqual(Object.keys(repeatExerciseCopy).sort(), languages);
  const read = file => readFileSync(new URL('../dist' + file, import.meta.url), 'utf8');
  for (const lang of fireSafetyLanguages) {
    const { path, code, feedPath } = lang;
    const exercise = renderRepeatCheck(lang);
    const form = path + 'maintenance-request-form/';
    const html = read(form + 'index.html');
    const entries = read(feedPath).split('<item>').slice(1);
    const published = languages.includes(code);
    assert.equal(html.includes('id="repeat-check"'), published);
    assert.equal(html.includes('/fire-safety-ai/repeat-check.js'), published);
    assert.equal(entries.some(item => item.includes('#repeat-check')), published);
    if (!published) continue;
    const copy = repeatExerciseCopy[code];
    assert.equal(new Set(copy.zones).size, 4);
    for (const str of [copy.place, copy.report])
      assert.deepEqual(str.match(/{[bfz]}/g).sort(), ['{b}','{f}','{z}']);
    assert.ok(entries[0].includes('<link>' + siteOrigin + form + '#repeat-check</link>'));
    assert.ok(entries[0].includes(escapeHtml(copy.title)));
    assert.ok(html.includes(exercise));
    for (const flag of [true, false])
      assert.equal(exercise.split('<template data-match="' + flag + '">').length - 1, 6);
    assert.equal(exercise.split('data-change>').length - 1, 12);
    assert.ok(exercise.includes('href="' + escapeHtml(intakeDemoUrl(lang,true)) + '"'));
    assert.doesNotMatch(exercise, /{[bfz]}|undefined|<input|<form|<textarea/);
  }
  const script = read('/fire-safety-ai/repeat-check.js');
  assert.doesNotMatch(script, /localStorage|sessionStorage|document\.cookie|fetch\(|sendBeacon|XMLHttpRequest/);
});
