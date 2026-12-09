import test from 'node:test';
import assert from 'node:assert/strict';
import { trackLeadConversion } from '../src/utils/leadAnalytics.ts';

test('tracks GA4 generate_lead conversion event for Korean Fire Safety AI demo submissions', () => {
  const events = [];
  globalThis.window = {
    gtag: (...args) => events.push(args),
    location: { pathname: '/fire-safety-ai/', search: '?utm_source=naver' },
  };

  trackLeadConversion({
    leadType: 'fire_safety_demo',
    leadSource: 'fire_safety_landing',
    leadCategory: 'site',
    language: 'ko',
  });

  assert.deepEqual(events, [
    [
      'event',
      'generate_lead',
      {
        lead_type: 'fire_safety_demo',
        lead_source: 'fire_safety_landing',
        lead_category: 'site',
        language: 'ko',
        page_path: '/fire-safety-ai',
      },
    ],
  ]);

  delete globalThis.window;
});

test('tracks GA4 generate_lead for international Fire Safety AI demo submissions and strips PII-like categories', () => {
  const events = [];
  globalThis.window = {
    gtag: (...args) => events.push(args),
    location: { pathname: '/fire-safety-ai/en/request/' },
  };

  trackLeadConversion({
    leadType: 'fire_safety_demo',
    leadSource: 'fire_safety_international',
    leadCategory: 'private@example.invalid',
    language: 'en',
  });

  assert.deepEqual(events, [
    [
      'event',
      'generate_lead',
      {
        lead_type: 'fire_safety_demo',
        lead_source: 'fire_safety_international',
        language: 'en',
        page_path: '/fire-safety-ai/en/request',
      },
    ],
  ]);

  globalThis.window = {
    gtag: () => {
      throw new Error('Blocked');
    },
    location: { pathname: '/fire-safety-ai' },
  };
  assert.doesNotThrow(() =>
    trackLeadConversion({ leadType: 'fire_safety_demo', leadSource: 'fire_safety_landing' }),
  );

  delete globalThis.window;
  assert.doesNotThrow(() =>
    trackLeadConversion({ leadType: 'fire_safety_demo', leadSource: 'fire_safety_landing' }),
  );
});
