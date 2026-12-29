import { publishedCampaign } from '../../public/fire-safety-ai/campaign.js';
import type { Language } from '../data/fireSafetyLanding';
import type { DemoTopic } from './fireSafetyDemoTopics';

export function referral(search: string, code: string) {
  const params = new URLSearchParams(search);
  const directories = params.get('ref') === 'opendirs' || params.get('utm_source') === 'opendirs';
  return publishedCampaign(params, directories ? code : '');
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
