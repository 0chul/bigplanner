import test from 'node:test';
import assert from 'node:assert/strict';
import { trackLeadConversion } from '../src/utils/leadAnalytics.ts';

test('tracks GA4 generate_lead and channel conversion events for contact inquiries', () => {
  const events = [];
  globalThis.window = {
    gtag: (...args) => events.push(args),
    location: { pathname: '/contact', search: '?utm_source=naver' },
  };

  trackLeadConversion({
    leadType: 'contact_inquiry',
    leadSource: 'contact_page',
    leadCategory: 'general_inquiry',
    language: 'ko',
  });

  assert.deepEqual(events, [
    [
      'event',
      'generate_lead',
      {
        lead_type: 'contact_inquiry',
        lead_source: 'contact_page',
        lead_category: 'general_inquiry',
        language: 'ko',
        page_path: '/contact',
      },
    ],
    [
      'event',
      'contact_inquiry_submit',
      {
        lead_type: 'contact_inquiry',
        lead_source: 'contact_page',
        lead_category: 'general_inquiry',
        language: 'ko',
        page_path: '/contact',
      },
    ],
  ]);

  delete globalThis.window;
});

test('tracks GA4 generate_lead and partnership_inquiry_submit for partnership inquiries', () => {
  const events = [];
  globalThis.window = {
    gtag: (...args) => events.push(args),
    location: { pathname: '/partners/' },
  };

  trackLeadConversion({
    leadType: 'partnership_inquiry',
    leadSource: 'partners_page',
    leadCategory: 'architectural',
    language: 'ko',
  });

  assert.equal(events.length, 2);
  assert.equal(events[0][1], 'generate_lead');
  assert.equal(events[0][2].lead_category, 'architectural');
  assert.equal(events[0][2].page_path, '/partners');
  assert.equal(events[1][1], 'partnership_inquiry_submit');

  delete globalThis.window;
});

test('tracks GA4 generate_lead for fire safety demo requests and strips PII-like categories', () => {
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
    location: { pathname: '/contact' },
  };
  assert.doesNotThrow(() =>
    trackLeadConversion({ leadType: 'contact_inquiry', leadSource: 'contact_page' }),
  );

  delete globalThis.window;
  assert.doesNotThrow(() =>
    trackLeadConversion({ leadType: 'contact_inquiry', leadSource: 'contact_page' }),
  );
});
