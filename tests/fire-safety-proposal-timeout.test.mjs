import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { FunctionsClient } from '@supabase/functions-js';

// Exercise the installed SDK with a local transport, without loading the site's client.
const stub = 'data:text/javascript,export const supabase = {}';
const { supabase } = await import(stub);
const hook = registerHooks({
  resolve(specifier, context, next) {
    return specifier === '../supabase' ? { url: stub, shortCircuit: true } : next(specifier, context);
  },
});
const { requestProposal } = await import('../src/lib/fireSafetyProposal.ts').finally(() => hook.deregister());
const lead = {
  locale: 'ko', company_name: '테스트', contact_name: '테스트', email: 'qa@example.invalid',
  consent_granted: true, source_path: '/fire-safety-ai', website: '',
};

test('a WebView without AbortSignal.timeout sends once and aborts at 30 seconds', async t => {
  const original = AbortSignal.timeout;
  AbortSignal.timeout = undefined;
  t.after(() => { AbortSignal.timeout = original; });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fetch = t.mock.fn((url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  }));
  supabase.functions = new FunctionsClient('https://example.invalid', { customFetch: fetch });
  const result = requestProposal(lead);
  const [url, { body, signal }] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://example.invalid/fire-safety-proposal');
  assert.deepEqual(JSON.parse(body), { ...lead, consent_version: 'proposal-v1' });
  t.mock.timers.tick(29_999);
  assert.equal(signal.aborted, false);
  t.mock.timers.tick(1);
  assert.equal(signal.aborted, true);
  assert.equal(await result, 'failed');
  assert.equal(fetch.mock.callCount(), 1);
});

test('completed requests clear their timers and preserve delivery and error statuses', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const [status, expected] of [
    [200, 'sent'], [202, 'pending'], [400, 'invalid'], [429, 'rate_limited'], [503, 'unavailable'], [500, 'failed'],
  ]) {
    const fetch = t.mock.fn(async () => Response.json({ status: expected }, { status }));
    supabase.functions = new FunctionsClient('https://example.invalid', { customFetch: fetch });
    assert.equal(await requestProposal(lead), expected);
    t.mock.timers.tick(30_000);
    assert.equal(fetch.mock.calls[0].arguments[1].signal.aborted, false);
  }
});
