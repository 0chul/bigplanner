// Run after npm run build. Check the shipped links without relying on client JS.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const labels = { ko: /[가-힣]/, ja: /[ぁ-ヿ一-龯]/, en: /[a-z]{3}/i };
const asset = path => readFileSync(new URL('../dist' + path, import.meta.url));

test('only published sample identifiers propagate to the demo form', () => {
  for (const { code } of fireSafetyLanguages) {
    for (const campaign of ['launch', 'global']) {
      const tags = {
        utm_source: 'shift_samples', utm_medium: 'referral',
        utm_campaign: 'fire_safety_' + campaign, utm_content: code.toLowerCase(),
      };
      const published = campaign === 'launch' ? code === 'ko' : ['ja', 'en'].includes(code);
      const params = new URLSearchParams({ ...tags, note: 'private' });
      assert.deepEqual(publishedCampaign(params), published ? tags : undefined);
      params.append('utm_content', 'extra');
      assert.equal(publishedCampaign(params), undefined);
    }
  }
});

for (const { code, path } of fireSafetyLanguages) {
  test(`shift sample on ${path}`, () => {
    const html = asset(path + 'index.html').toString('utf8');
    const links = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
      .filter(([, attrs]) => /fa-shift-sample-link|\/shift-samples\//.test(attrs));
    assert.equal(links.length, labels[code] ? 1 : 0);
    if (!labels[code]) return;

    const [, attrs, body] = links[0];
    const file = `/fire-safety-ai/shift-samples/${code}.pdf`;
    assert.ok(attrs.match(/\bclass="([^"]*)"/)?.[1].split(/\s+/).includes('fa-shift-sample-link'));
    assert.equal(attrs.match(/\bhref="([^"]*)"/)?.[1], file);
    const text = body.replace(/<[^>]+>/g, '');
    assert.match(text, /PDF/);
    assert.match(text.replace(/PDF/g, ''), labels[code]);
    const pdf = asset(file);
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    assert.match(pdf.subarray(-64).toString(), /%%EOF\s*$/);
  });
}
