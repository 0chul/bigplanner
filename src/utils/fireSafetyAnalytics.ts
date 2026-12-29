import { fireSafetyPath, fireSafetyRequestPages } from './fireSafetyLocales.js';

type FireSafetyEvent =
  | 'landing_view'
  | 'shift_sample_click'
  | 'corporate_quote_click'
  | 'corporate_demo_click'
  | 'corporate_callback_click'
  | 'directory_language_click'
  | 'hero_cost_click'
  | 'contact_email_click'
  | 'contact_phone_click'
  | 'contact_email_copy'
  | 'contact_draft_copy'
  | 'callback_open'
  | 'callback_link'
  | 'callback_start'
  | 'callback_success'
  | 'callback_error'
  | 'proposal_open'
  | 'proposal_form_start'
  | 'proposal_request_success'
  | 'proposal_request_error'
  | 'demo_cta_click'
  | 'example_click'
  | 'demo_scenario_view'
  | 'demo_form_start'
  | 'demo_form_invalid'
  | 'demo_request_success'
  | 'demo_request_error';

/** Only categorical product events belong in analytics, never form contents. */
export function trackFireSafetyEvent(
  name: FireSafetyEvent,
  properties: Record<string, string> = {},
) {
  if (typeof window === 'undefined') return;
  const analytics = (window as Window & {
    gtag?: (...args: unknown[]) => void;
  }).gtag;
  if (!analytics) return;

  const allowedKeys = ['source', 'scenario', 'role'];
  const safeProperties = Object.fromEntries(
    Object.entries(properties).filter(([key]) => allowedKeys.includes(key)),
  );
  const currentPath = window.location?.pathname.replace(/\/$/, '');
  const corporate = name.startsWith('corporate_') && ['', '/service', '/contact'].includes(currentPath);
  try {
    analytics('event', `fire_safety_${name}`, {
      ...safeProperties,
      page_path: corporate ? currentPath || '/' :
        fireSafetyRequestPages.has(`${currentPath}/`) ? currentPath : fireSafetyPath.slice(0, -1),
    });
  } catch {
    // Analytics availability must never affect navigation or an application.
  }
}
