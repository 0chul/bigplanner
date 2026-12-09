export type LeadType =
  | 'contact_inquiry'
  | 'partnership_inquiry'
  | 'fire_safety_demo';

export interface LeadConversionParams {
  leadType: LeadType;
  leadSource: string;
  leadCategory?: string;
  language?: string;
}

type GtagFn = (...args: unknown[]) => void;

const SPECIFIC_CONVERSION_EVENT: Partial<Record<LeadType, string>> = {
  contact_inquiry: 'contact_inquiry_submit',
  partnership_inquiry: 'partnership_inquiry_submit',
};

function sanitizeCategory(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed.length > 48 || /[@\s]/.test(trimmed)) return undefined;
  return trimmed;
}

/**
 * Fires Google Analytics 4 conversion tracking (`generate_lead` + channel event)
 * when any public lead form is successfully submitted. Never transmits PII.
 */
export function trackLeadConversion({
  leadType,
  leadSource,
  leadCategory,
  language,
}: LeadConversionParams) {
  if (typeof window === 'undefined') return;
  const analytics = (window as Window & { gtag?: GtagFn }).gtag;
  if (typeof analytics !== 'function') return;

  const rawPath = window.location?.pathname || '/';
  const pagePath = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '') || '/';
  const safeCategory = sanitizeCategory(leadCategory);
  const safeLanguage = language?.trim() || undefined;

  const payload: Record<string, string> = {
    lead_type: leadType,
    lead_source: leadSource,
    page_path: pagePath,
    ...(safeCategory ? { lead_category: safeCategory } : {}),
    ...(safeLanguage ? { language: safeLanguage } : {}),
  };

  try {
    analytics('event', 'generate_lead', payload);
    const channelEvent = SPECIFIC_CONVERSION_EVENT[leadType];
    if (channelEvent) {
      analytics('event', channelEvent, payload);
    }
  } catch {
    // Analytics availability must never interfere with form completion UX.
  }
}
