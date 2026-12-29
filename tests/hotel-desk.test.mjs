// Run with node --test after a production build, without submitting a demo or opening email.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { facilitiesEmail, fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { escapeHtml } from '../scripts/fire-safety-global/sharing.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const built = path => read('../dist' + path);
const hotelScript = '/fire-safety-ai/hotel-desk.js';
const teamExercise = '/fire-safety-ai/en/hotel-handover.pdf';
test('hotel team exercise is the public, single-page PDF', () => {
  const source = new URL('../public' + teamExercise, import.meta.url);
  const pdf = readFileSync(new URL('../dist' + teamExercise, import.meta.url));
  assert.deepEqual(pdf, readFileSync(source));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 1);
});
assert.equal(fireSafetyLanguages.length, 17);
const locales = fireSafetyLanguages.map(language => {
  return { ...language, hotelPath: language.path + 'hotel-maintenance-handover/' };
});
const alternate = Object.fromEntries(locales.map(({ code, hotelPath }) => [code, siteOrigin + hotelPath]));
alternate['x-default'] = alternate.en;

const attr = (tag, key) => tag.match(new RegExp('\\s' + key + '="([^"]*)"', 'i'))?.[1]?.replaceAll('&amp;', '&');
const hrefs = html => [...html.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => attr(tag, 'href')).filter(Boolean);

for (const { code, path, hotelPath, resourcesPath, quotePath, requestPath } of locales) {
  test(code + ' hotel handover is discoverable and linked to the local product', () => {
    const html = built(hotelPath + 'index.html');
    const head = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => tag);
    const canonical = siteOrigin + hotelPath;
    assert.deepEqual(head.filter(tag => attr(tag, 'rel') === 'canonical').map(tag => attr(tag, 'href')), [canonical]);
    const translations = head.filter(tag => attr(tag, 'rel') === 'alternate' && attr(tag, 'hreflang'));
    assert.equal(translations.length, locales.length + 1);
    assert.equal(attr(html.match(/<html\b[^>]*>/)[0], 'dir'), ['he', 'ar'].includes(code) ? 'rtl' : 'ltr');
    assert.deepEqual(Object.fromEntries(translations.map(tag => [attr(tag, 'hreflang'), attr(tag, 'href')])), alternate);
    assert.ok(built('/sitemap.xml').includes('<loc>' + canonical + '</loc>'), 'Missing sitemap entry');
    assert.ok(hrefs(built(resourcesPath + 'index.html')).includes(hotelPath), 'Missing local resources link');
    const links = hrefs(html);
    assert.ok(links.includes(quotePath), 'Missing quote link');
    const tags = {
      utm_source: 'hotel_desk', utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global',
      utm_content: code.toLowerCase(),
    };
    const actions = links.filter(href => !href.startsWith('mailto:')).map(href => new URL(href, siteOrigin));
    function checkAction(target, count, extra = {}) {
      const matches = actions.filter(url => url.pathname + url.hash === target);
      assert.equal(matches.length, count, target);
      for (const url of matches) {
        assert.equal(url.origin, siteOrigin);
        const params = { ...tags, ...extra };
        assert.equal(url.searchParams.size, Object.keys(params).length);
        assert.deepEqual(Object.fromEntries(url.searchParams), params);
        assert.deepEqual(publishedCampaign(url.searchParams), tags);
      }
    }
    checkAction(path + '#sample-cooling', 1);
    checkAction(requestPath, 2, { topic: 'cooling' });
    checkAction(path + '#callback-request', code === 'ko' ? 2 : 0);
  });

  test(code + ' hotel handover renders all local choices and a fixed public email draft', () => {
    const html = built(hotelPath + 'index.html');
    const copy = JSON.parse(read('../scripts/fire-safety-global/hotel-desk/' + code.toLowerCase() + '.json'));
    assert.ok(copy.exercisePdf?.trim());
    const exercise = html.match(/<a [^>]*type="application\/pdf"[^>]*>[^<]+<\/a>/g);
    assert.equal(exercise?.length, 1);
    assert.equal(attr(exercise[0], 'href'), teamExercise);
    assert.equal(attr(exercise[0], 'hreflang'), 'en');
    assert.ok(exercise[0].includes(escapeHtml(copy.exercisePdf)));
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
