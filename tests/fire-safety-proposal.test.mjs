// No outbound requests. Set PROPOSAL_PDF to the private original to test the attachment too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pdfFiles, translatedMail } from '../supabase/functions/fire-safety-proposal/localized.ts';
import { proposalEmail, proposalEmailFor } from '../supabase/functions/fire-safety-proposal/email.ts';
import { handleProposal, pdfName } from '../supabase/functions/fire-safety-proposal/handler.ts';

const id = '800d12cc-3569-42f6-b5b5-d41a3928bd68';
const origin = 'https://bigplanner.co.kr';
const lead = {
  company_name: '  테스트 빌딩  ', contact_name: '테스트 담당자',
  email: 'QA@EXAMPLE.INVALID', source_path: '/', consent_granted: true,
  website: '', consent_version: 'proposal-v1',
};
const request = (body, source = origin) => new Request('https://example.invalid', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: source },
  body: JSON.stringify(body),
});
const job = { id, email: 'qa@example.invalid', attempts: 1, locale: 'ko' };
const base = {
  configured: true, reserve: async () => true,
  submit: async () => id, claim: async () => job,
  attachment: async () => new ArrayBuffer(0), finish: async () => {},
  sendMail: async () => { throw Error('Unexpected network request'); },
};

test('Korean HTML letterhead and text alternative match the approved proposal', () => {
  assert.match(proposalEmail.html, /bigplanner-logo\.png/);
  for (const body of [proposalEmail.text, proposalEmail.html]) {
    assert.doesNotMatch(body, /삭제해|직접 신청하지/);
    for (const item of ['빅플래너파트너스', '6주 시범 도입', '월 운영비', 'bigplanner0799@gmail.com', '회신해 주세요']) {
      assert.ok(body.includes(item));
    }
  }
});

test('only an explicit valid lead and approved origin reach storage', async () => {
  let calls = 0;
  const deps = { ...base, submit: async () => { calls++; } };
  for (const input of [
    { website: 'bot' }, { consent_granted: false }, { consent_granted: 'yes' },
    { company_name: '   ' }, { contact_name: 'a'.repeat(81) },
    { email: 'qa@example.invalid,other@example.invalid' }, { email: 'qa@local' },
    { email: 'qa\ncc@example.invalid' }, { source_path: '/admin' },
    ...['', null, 2, ['en'], 'en-US', 'zh-hant', '__proto__', 'constructor', '../en'].map(locale => ({ locale })),
    { consent_version: '' }, { extra: 'a'.repeat(4096) },
  ]) {
    const result = await handleProposal(request({ ...lead, ...input }), deps);
    assert.equal(result.status, 400);
  }
  for (const source of ['', 'https://example.invalid']) {
    const result = await handleProposal(request(lead, source), deps);
    assert.equal(result.status, 403);
    assert.equal(result.headers.get('Access-Control-Allow-Origin'), null);
  }
  assert.equal(calls, 0);
});

test('rate limit and insert failure do not report success', async () => {
  for (const [submit, status] of [[async () => null, 429], [async () => { throw Error(); }, 503]]) {
    const result = await handleProposal(request(lead), { ...base, submit });
    assert.equal(result.status, status);
  }
});

test('unconfigured sender saves consented request without calling provider', async () => {
  let saved;
  let claimed = false;
  const result = await handleProposal(request(lead), {
    ...base, configured: false, submit: async record => { saved = record; return id; },
    claim: async () => { claimed = true; return job; },
  });
  assert.equal(result.status, 202);
  assert.deepEqual(await result.json(), { status: 'pending' });
  assert.equal(claimed, false);
  assert.deepEqual(saved, { company: '테스트 빌딩', name: '테스트 담당자', email: job.email, path: '/', locale: 'ko' });
});

test('acknowledge a persisted request before the slow Gmail upload finishes', async () => {
  const tasks = [];
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  const result = await handleProposal(request(lead), {
    ...base,
    claim: async () => { await gate; return null; },
    waitUntil: task => { tasks.push(task); },
  });
  assert.equal(result.status, 202);
  assert.deepEqual(await result.json(), { status: 'pending' });
  assert.equal(tasks.length, 1);
  resume();
  await tasks[0];
});

test('incorrect PDF cannot be sent, retries are bounded', async () => {
  let posted = false;
  for (const [attempts, expected] of [[1, 'pending'], [6, 'failed']]) {
    let recorded;
    const result = await handleProposal(request(lead), {
      ...base, claim: async () => ({ ...job, attempts }),
      sendMail: async () => { posted = true; },
      finish: async (_, outcome) => { recorded = outcome; },
    });
    assert.equal((await result.json()).status, expected);
    assert.equal(recorded, expected);
    assert.equal(posted, false);
  }
});

test('Gmail gets only the recipient and the approved PDF with a consistent Message-ID', {
  skip: !process.env.PROPOSAL_PDF,
}, async () => {
  const original = await readFile(process.env.PROPOSAL_PDF);
  const receipts = [], calls = [];
  const deps = {
    ...base,
    attachment: async () => new Uint8Array(original).buffer,
    finish: async (_, state, receipt) => receipts.push([state, receipt]),
    sendMail: async message => {
      calls.push(message);
      if (calls.length === 1) throw { responseCode: 450 };
      return { accepted: [job.email], messageId: message.messageId };
    },
  };
  const initial = await handleProposal(request(lead), deps);
  assert.equal(initial.status, 202);
  const retry = await handleProposal(request({ job: id }, ''), deps);
  assert.equal(retry.status, 202);
  const messageId = '<proposal-' + id + '@bigplanner.co.kr>';
  assert.deepEqual(receipts, [['pending', undefined], ['sent', messageId]]);
  assert.equal(calls.length, 2);
  for (const message of calls) {
    assert.equal(message.from.address, 'bigplanner.mkt@gmail.com');
    assert.equal(message.messageId, messageId);
    assert.ok(!message.text.includes('테스트'));
    assert.equal(message.html, proposalEmail.html);
    assert.equal(message.text, proposalEmail.text);
    assert.equal(message.attachments.length, 1);
    assert.equal(message.to, job.email);
    assert.equal(message.attachments[0].filename, pdfName);
    assert.ok(message.attachments[0].content.equals(original));
  }
});

test('Gmail must accept the intended recipient, and uncertain DATA timeouts are not retried', {
  skip: !process.env.PROPOSAL_PDF,
}, async () => {
  const original = await readFile(process.env.PROPOSAL_PDF);
  for (const [sendMail, expected, recorded] of [
    [async () => ({ accepted: [job.email], messageId: 'ok' }), 'sent', 'sent'],
    [async () => ({ accepted: [], messageId: 'rejected' }), 'failed', 'failed'],
    [async () => { throw { code: 'EAUTH' }; }, 'pending', 'blocked'],
    [async () => { throw { command: 'CONN', code: 'ETIMEDOUT' }; }, 'pending', 'pending'],
    [async () => { throw { command: 'DATA', code: 'ETIMEDOUT' }; }, 'failed', 'failed'],
    [async () => { throw { responseCode: 550 }; }, 'failed', 'failed'],
  ]) {
    let saved;
    const result = await handleProposal(request(lead), {
      ...base, attachment: async () => new Uint8Array(original).buffer,
      finish: async (_, state) => { saved = state; },
      sendMail,
    });
    assert.equal(saved, recorded);
    assert.deepEqual(await result.json(), { status: expected });
  }
});


test('every application language has matching email parts and a unique private PDF', async () => {
  const forms = JSON.parse(await readFile(new URL('../src/data/fireSafetyProposal.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(pdfFiles).sort(), Object.keys(forms).sort());
  assert.equal(new Set(Object.values(pdfFiles).map(pdf => pdf.sha256)).size, 17);
  for (const locale of Object.keys(pdfFiles)) {
    const letter = proposalEmailFor(locale);
    const dir = ['ar', 'he'].includes(locale) ? 'rtl' : 'ltr';
    assert.ok(letter.html.includes('lang="' + locale + '" dir="' + dir + '"'));
    assert.doesNotMatch(letter.html, /undefined|삭제해|직접 신청하지/);
    if (locale === 'ko') continue;
    const copy = translatedMail[locale];
    assert.ok(letter.subject.includes(copy.title));
    assert.doesNotMatch(letter.subject + letter.text + letter.html, /[가-힣]/);
    for (const part of [letter.text, letter.html]) {
      for (const item of [copy.greeting, copy.guide, copy.scope, copy.pilot, copy.cost, copy.regards, 'bigplanner0799@gmail.com']) {
        assert.ok(item && part.includes(item), locale + ' missing ' + item);
      }
    }
  }
});

test('each language sends its own verified PDF and preserves it on a scheduled retry', {
  skip: !process.env.PROPOSAL_DIR,
}, async () => {
  for (const locale of Object.keys(pdfFiles)) {
    const name = 'Bigplanner-Proposal-' + locale + '.pdf';
    const original = await readFile(join(process.env.PROPOSAL_DIR, name));
    let saved;
    const calls = [], downloads = [], outcomes = [];
    const deps = {
      ...base,
      submit: async record => { saved = record.locale; return id; },
      claim: async () => ({ ...job, locale: saved }),
      attachment: async code => { downloads.push(code); return new Uint8Array(original).buffer; },
      finish: async (_, state) => outcomes.push(state),
      sendMail: async message => {
        calls.push(message);
        if (calls.length === 1) throw { responseCode: 450 };
        return { accepted: [job.email], messageId: message.messageId };
      },
    };
    await handleProposal(request({ ...lead, locale }), deps);
    await handleProposal(request({ job: id }, ''), deps);
    assert.equal(saved, locale);
    assert.deepEqual(downloads, [locale, locale]);
    assert.deepEqual(outcomes, ['pending', 'sent'], locale);
    assert.equal(calls.length, 2);
    for (const message of calls) {
      assert.equal(message.to, job.email);
      assert.equal(message.html, proposalEmailFor(locale).html);
      assert.equal(message.attachments.length, 1);
      assert.equal(message.attachments[0].filename, locale === 'ko' ? pdfName : name);
      assert.ok(message.attachments[0].content.equals(original));
    }
  }
});

test('a valid Korean PDF cannot be sent for an English request', {
  skip: !process.env.PROPOSAL_PDF,
}, async () => {
  const original = await readFile(process.env.PROPOSAL_PDF);
  let sent = false;
  const result = await handleProposal(request({ ...lead, locale: 'en' }), {
    ...base, claim: async () => ({ ...job, locale: 'en' }),
    attachment: async () => new Uint8Array(original).buffer,
    sendMail: async () => { sent = true; },
  });
  assert.equal(sent, false);
  assert.equal(result.status, 202);
});
