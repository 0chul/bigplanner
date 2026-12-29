// Run with node --test after a production build, without submitting a demo or opening email.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { facilitiesEmail, fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { escapeHtml } from '../scripts/fire-safety-global/sharing.js';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const built = path => read('../dist' + path);
const hotelScript = '/fire-safety-ai/hotel-desk.js';
const locales = ['ko', 'en', 'ja', 'zh-Hant'].map(code => {
  const language = fireSafetyLanguages.find(item => item.code === code);
  assert.ok(language, 'Missing locale ' + code);
  return { ...language, hotelPath: language.path + 'hotel-maintenance-handover/' };
});
const alternate = Object.fromEntries(locales.map(({ code, hotelPath }) => [code, siteOrigin + hotelPath]));
alternate['x-default'] = alternate.en;

const attr = (tag, key) => tag.match(new RegExp('\\s' + key + '="([^"]*)"', 'i'))?.[1]?.replaceAll('&amp;', '&');
const hrefs = html => [...html.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => attr(tag, 'href')).filter(Boolean);

for (const { code, hotelPath, resourcesPath, quotePath, requestPath } of locales) {
  test(code + ' hotel handover is discoverable and linked to the local product', () => {
    const html = built(hotelPath + 'index.html');
    const head = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => tag);
    const canonical = siteOrigin + hotelPath;
    assert.deepEqual(head.filter(tag => attr(tag, 'rel') === 'canonical').map(tag => attr(tag, 'href')), [canonical]);
    const translations = head.filter(tag => attr(tag, 'rel') === 'alternate' && attr(tag, 'hreflang'));
    assert.equal(translations.length, 5);
    assert.deepEqual(Object.fromEntries(translations.map(tag => [attr(tag, 'hreflang'), attr(tag, 'href')])), alternate);
    assert.ok(built('/sitemap.xml').includes('<loc>' + canonical + '</loc>'), 'Missing sitemap entry');
    assert.ok(hrefs(built(resourcesPath + 'index.html')).includes(hotelPath), 'Missing local resources link');
    const links = hrefs(html);
    assert.ok(links.includes(quotePath), 'Missing quote link');
    assert.ok(links.includes(code === 'ko' ? '/fire-safety-ai/#demo-request' : requestPath), 'Missing demo link');
  });

  test(code + ' hotel handover renders all local choices and a fixed public email draft', () => {
    const html = built(hotelPath + 'index.html');
    const copy = JSON.parse(read('../scripts/fire-safety-global/hotel-desk/' + code.toLowerCase() + '.json'));
    const selects = [...html.matchAll(/<select\b[^>]*>([\s\S]*?)<\/select>/gi)];
    assert.equal(selects.length, 5);
    assert.equal(copy.options.length, 5);
    selects.forEach(([, list], index) => {
      const choices = [...list.matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi)].map(([, label]) => label.trim());
      assert.ok(choices.length > 1, 'Missing choices in step ' + (index + 1));
      assert.deepEqual(choices, copy.options[index].map(escapeHtml));
    });
    assert.doesNotMatch(html, /<textarea\b|\scontenteditable(?:\s|>|="true")|\sformaction=|<form\b[^>]*\saction=/i);
    for (const [input] of html.matchAll(/<input\b[^>]*>/gi)) {
      if (!/\sreadonly\b/i.test(input)) assert.match(attr(input, 'type') ?? 'text', /^(checkbox|radio|button|reset|hidden)$/i);
    }
    const scriptUrls = [...html.matchAll(/<script\b[^>]*>/gi)].map(([tag]) => attr(tag, 'src'));
    assert.ok(scriptUrls.includes(hotelScript));
    const drafts = hrefs(html).filter(link => link.startsWith('mailto:' + facilitiesEmail + '?'));
    assert.equal(drafts.length, 1);
    const { searchParams, hash } = new URL(drafts[0]);
    assert.equal(hash, '');
    assert.deepEqual([...searchParams.keys()].sort(), ['body', 'subject']);
    assert.equal(searchParams.get('subject'), copy.subject);
    const body = searchParams.get('body');
    assert.ok(body.includes(copy.ask));
    assert.deepEqual(body.match(/https?:\/\/\S+/g), [siteOrigin + hotelPath]);
    assert.equal(body.replace(copy.ask, '').replace(siteOrigin + hotelPath, '').trim(), '', 'Do not include selections in the draft');
  });
}

test('hotel handover script keeps selections local and leaves outbound links unchanged', () => {
  const js = built(hotelScript);
  assert.doesNotMatch(js, /\b(?:fetch|sendBeacon|XMLHttpRequest|WebSocket|EventSource|postMessage|requestSubmit|submit|open)\s*\(/);
  assert.doesNotMatch(js, /\b(?:href|location|src|action)\s*=|setAttribute\(\s*['"](?:href|src|action)['"]|mailto:/i);
});
