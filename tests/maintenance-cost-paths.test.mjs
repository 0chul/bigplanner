import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { facilitiesEmail, fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { readBrief } from '../scripts/fire-safety-global/quote-request.js';
import { escapeHtml } from '../scripts/fire-safety-global/sharing.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('maintenance forms offer localized quotes and static, field-free email drafts', () => {
  const prompts = new Set();
  for (const { code, path, quotePath } of fireSafetyLanguages) {
    const form = path + 'maintenance-request-form/';
    const html = read('../dist' + form + 'index.html');
    const next = html.match(/<section\b[^>]*\bclass="[^"]*\bintake-next\b[^"]*"[^>]*>([\s\S]*?)<\/section>/i)?.[1];
    const aside = next?.match(/<aside\b([^>]*\bid="intake-cost"[^>]*)>([\s\S]*?)<\/aside>/i);
    assert.ok(aside, code + ' cost options belong inside the non-printing next steps');
    assert.match(aside[1], /\bclass="[^"]*\bintake-cost\b[^"]*"/, code);
    const links = [...aside[2].matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)]
      .map(([, href, label]) => ({ href: href.replaceAll('&amp;', '&'), text: label.replace(/<[^>]+>/g, '').trim() }));
    const brief = readBrief(code);
    assert.deepEqual(links[0], { href: quotePath, text: escapeHtml(brief.open) }, code);
    assert.deepEqual(links.slice(2).map(link => link.href), code === 'ko' ? ['/fire-safety-ai/#callback-request'] : [], code);

    const mail = new URL(links[1].href);
    assert.equal(mail.protocol + mail.pathname, 'mailto:' + facilitiesEmail, code);
    assert.equal(mail.hash, '', code);
    assert.deepEqual([...mail.searchParams.keys()].sort(), ['body', 'subject'], code);
    assert.equal(mail.searchParams.get('subject'), brief.subject, code);
    const url = siteOrigin + form + '#example-title';
    const body = mail.searchParams.get('body');
    assert.ok(links[1].href.includes(encodeURIComponent(url)), code);
    assert.deepEqual(body.match(/https?:\/\/\S+/g), [url], code);
    const prompt = body.replace(url, '').trim();
    assert.match(prompt, /\p{L}/u, code);
    assert.doesNotMatch(prompt, /[?&][\w.-]+=|utm_|DEMO-012/i, code);
    const { fields } = JSON.parse(read('../scripts/fire-safety-global/maintenance-intake/' + code.toLowerCase() + '.json'));
    for (const field of fields.flat()) assert.ok(!prompt.includes(field), code + ' draft includes ' + field);
    prompts.add(prompt);
  }
  assert.equal(prompts.size, 17, 'each language needs its own prompt excluding the example URL');
});
