import { publishedCampaign } from '../../public/fire-safety-ai/campaign.js';
import type { Language } from '../data/fireSafetyLanding';
import type { DemoTopic } from './fireSafetyDemoTopics';

const campaignFields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];

// Both sites link every translation to a Japanese page. Only offer a shortcut
// on the original entry, never after a visitor has explicitly selected Japanese.
export function directoryEntry(search: string) {
  const params = new URLSearchParams(search);
  if (params.getAll('ref').length === 1 && params.get('ref') === 'opendirs' &&
    !campaignFields.some(key => params.has(key))) return 'opendirs';
  if (!params.has('ref') && !params.has('utm_medium') &&
    publishedCampaign(params)?.utm_source === 'toolsbot-com') return 'toolsbot';
}

// Untagged public product links. Use exact origins only, never keep a referrer
// path, query, or any other part of an external address.
export function productDirectory(referrer: string, currentPath: string) {
  if (!referrer) return;
  let origin;
  try { origin = new URL(referrer).origin; } catch { return; }
  const path = currentPath.replace(/\/$/, '');
  if (path === '/fire-safety-ai') {
    const source = ['https://linkai.kr', 'https://www.linkai.kr'].includes(origin) ? 'linkai'
      : origin === 'https://aifinder.im' ? 'aifinder' : undefined;
    if (source) return {utm_source: source, utm_medium: 'referral', utm_campaign: 'fire_safety_launch', utm_content: 'ko'};
  }
  if (path === '/fire-safety-ai/en' && origin === 'https://aisotools.com') {
    return {utm_source: 'aiso_tools', utm_medium: 'referral', utm_campaign: 'fire_safety_global', utm_content: 'en'};
  }
}

export function referral(search: string, code: string) {
  if (!search && typeof document !== 'undefined') return productDirectory(document.referrer, document.location.pathname);
  const params = new URLSearchParams(search);
  if (params.getAll('ref').includes('opendirs')) {
    return directoryEntry(search) === 'opendirs' ? publishedCampaign(params, code) : undefined;
  }
  if (params.get('utm_source') === 'opendirs') {
    if (params.has('ref') || campaignFields.some(key => params.getAll(key).length > 1)) return;
    if (params.has('utm_medium') && params.get('utm_medium') !== 'referral') return;
    if (params.has('utm_campaign') && params.get('utm_campaign') !== 'fire_safety_global') return;
    return publishedCampaign(params, code);
  }
  return publishedCampaign(params);
}

export function guideLink(path: string, search: string, code: string) {
  const tags = referral(search, code);
  return tags ? path + '?' + new URLSearchParams(tags) : path;
}

export function requestLink(language: Language, search: string, video = false, topic?: DemoTopic) {
  const { code, path, requestPath } = language;
  const tags = referral(search, code);
  const query = new URLSearchParams(tags ?? {
    utm_source: video ? 'demo_video' : topic ? 'product_demo' : 'international',
    utm_medium: 'referral',
    utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global',
    utm_content: topic && !video ? code.toLowerCase() + '_' + topic : code.toLowerCase(),
  });
  if (video && (tags || code === 'ko')) query.set('topic', 'cooling');
  else if (topic && (tags || topic === 'cost')) query.set('topic', topic);
  return code === 'ko' ? path + '?' + query + '#demo-request' : requestPath + '?' + query;
}
