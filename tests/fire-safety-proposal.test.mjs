// No outbound requests. Set PROPOSAL_PDF to the private original to test the attachment too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
const job = { id, email: 'qa@example.invalid', attempts: 1 };
const base = {
  key: 'mock', sender: 'proposal@bigplanner.co.kr',
  submit: async () => id, claim: async () => job,
  attachment: async () => new ArrayBuffer(0), finish: async () => {},
  post: async () => { throw Error('Unexpected network request'); },
};

test('only an explicit valid lead and approved origin reach storage', async () => {
  let calls = 0;
  const deps = { ...base, submit: async () => { calls++; } };
  for (const input of [
    { website: 'bot' }, { consent_granted: false }, { consent_granted: 'yes' },
    { company_name: '   ' }, { contact_name: 'a'.repeat(81) },
    { email: 'qa@example.invalid,other@example.invalid' }, { email: 'qa@local' },
    { email: 'qa\ncc@example.invalid' }, { source_path: '/admin' },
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
    ...base, key: '', submit: async record => { saved = record; return id; },
    claim: async () => { claimed = true; return job; },
  });
  assert.equal(result.status, 202);
  assert.deepEqual(await result.json(), { status: 'pending' });
  assert.equal(claimed, false);
  assert.deepEqual(saved, { company: '테스트 빌딩', name: '테스트 담당자', email: job.email, path: '/' });
});

test('incorrect PDF cannot be sent, retries are bounded', async () => {
  let posted = false;
  for (const [attempts, expected] of [[1, 'pending'], [6, 'failed']]) {
    let recorded;
    const result = await handleProposal(request(lead), {
      ...base, claim: async () => ({ ...job, attempts }),
      post: async () => { posted = true; },
      finish: async (_, outcome) => { recorded = outcome; },
    });
    assert.equal((await result.json()).status, expected);
    assert.equal(recorded, expected);
    assert.equal(posted, false);
  }
});

test('Resend gets only a fixed message with the exact private PDF, even on retry', {
  skip: !process.env.PROPOSAL_PDF,
}, async () => {
  const original = await readFile(process.env.PROPOSAL_PDF);
  const receipts = [], calls = [];
  const responses = [503, 200];
  const deps = {
    ...base,
    attachment: async () => new Uint8Array(original).buffer,
    finish: async (_, state, receipt) => receipts.push([state, receipt]),
    post: async (url, params) => {
      calls.push({ url, params });
      return Response.json({ id }, { status: responses.shift() });
    },
  };
  const initial = await handleProposal(request(lead), deps);
  assert.equal(initial.status, 202);
  const retry = await handleProposal(request({ job: id }, ''), deps);
  assert.equal(retry.status, 202);
  assert.deepEqual(receipts, [['pending', undefined], ['sent', id]]);
  assert.equal(calls.length, 2);
  for (const { url, params } of calls) {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(params.headers['Idempotency-Key'], 'fire-safety-proposal/' + id);
    assert.ok(!params.body.includes('테스트'));
    const msg = JSON.parse(params.body);
    assert.deepEqual(msg.to, [job.email]);
    assert.equal(msg.attachments[0].filename, pdfName);
    assert.ok(Buffer.from(msg.attachments[0].content, 'base64').equals(original));
  }
  assert.equal(calls[0].params.body, calls[1].params.body);
});

test('only the provider receipt counts as sent', { skip: !process.env.PROPOSAL_PDF }, async () => {
  const original = await readFile(process.env.PROPOSAL_PDF);
  for (const [status, response, expected] of [[200, { id }, 'sent'], [200, {}, 'pending'], [403, {}, 'pending'], [422, {}, 'failed']]) {
    let saved;
    const result = await handleProposal(request(lead), {
      ...base, attachment: async () => new Uint8Array(original).buffer,
      finish: async (_, state) => { saved = state; },
      post: async () => Response.json(response, { status }),
    });
    assert.equal(saved, status === 403 ? 'blocked' : expected);
    assert.deepEqual(await result.json(), { status: expected });
  }
});
