import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail, Phone, PhoneIncoming } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { guideLink } from '../utils/fireSafetyNavigation';
import { facilitiesEmail as address, fireSafetyPath } from '../utils/fireSafetyLocales.js';
import primary from '../data/fireSafetyInquiry.json';
import european from '../data/fireSafetyInquiryEurope.json';
import requestCopy from '../data/fireSafetyRequestCopy.json';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import './fire-safety-inquiry.css';

const messages: Record<string, typeof primary.ko> = { ...primary, ...european };
type Placement = 'pricing' | 'demo_section' | 'demo_role' | 'demo_company';

export function CallbackLink({ source }: { source: Exclude<Placement, 'pricing'> | 'demo_contact' }) {
  const {pathname, search} = useLocation();
  const onLanding = pathname.replace(/\/$/, '') === fireSafetyPath.slice(0, -1);
  return (
    <a href={(onLanding ? '' : guideLink(fireSafetyPath, search, 'ko')) + '#callback-request'}
      target={onLanding ? undefined : '_blank'} rel={onLanding ? undefined : 'noopener'}
      onClick={event => {
        trackFireSafetyEvent('callback_link', {source});
        if (!onLanding) return;
        event.currentTarget.closest('dialog')?.close();
        if (location.hash === '#callback-request') {
          document.querySelector<HTMLElement>('#callback-request summary')?.focus();
        }
      }}>
      <PhoneIncoming size={16} aria-hidden="true" />
      {source === 'demo_contact' ? '이메일 대신 전화 상담 요청하기' : '전화로 답변받기'}{!onLanding && ' (새 창)'}
    </a>
  );
}

export default function FireSafetyInquiry({ locale, source }: { locale: string; source: Placement }) {
  const addressRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState<'address' | 'request' | null>(null);
  const [manual, setManual] = useState(false);
  const fallback = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (manual) {
      fallback.current?.focus();
      fallback.current?.select();
    }
  }, [manual]);
  const text = messages[locale];
  if (!text) return null;
  const [, copyDraft, draftCopied] = requestCopy[locale as keyof typeof requestCopy];
  // Only prefill the public template. Form answers and URL parameters stay out of email.
  const href = `mailto:${address}?subject=${encodeURIComponent(text.subject)}&body=${encodeURIComponent(text.body)}`;

  async function copy(part: 'address' | 'request') {
    setCopied(null);
    try {
      await navigator.clipboard.writeText(part === 'address' ? address : text.body);
      setManual(false);
      setCopied(part);
      trackFireSafetyEvent(part === 'address' ? 'contact_email_copy' : 'contact_draft_copy', { source });
    } catch {
      if (part === 'address') {
        if (addressRef.current) window.getSelection()?.selectAllChildren(addressRef.current);
      } else if (manual) {
        fallback.current?.focus();
        fallback.current?.select();
      } else setManual(true);
    }
  }

  return (
    <div className="fa-inquiry" data-source={source}>
      {source === 'pricing' && <div className="fa-inquiry-heading">{text.title}</div>}
      <div className="fa-inquiry-actions">
        <a href={href} onClick={() => trackFireSafetyEvent('contact_email_click', { source })}>
          <Mail size={17} aria-hidden="true" />{text.compose}
        </a>
        {locale === 'ko' && <a href="tel:027900799" onClick={() => trackFireSafetyEvent('contact_phone_click', { source })}>
          <Phone size={16} aria-hidden="true" />02-790-0799
        </a>}
        {locale === 'ko' && source !== 'pricing' && <CallbackLink source={source} />}
      </div>
      <div className="fa-inquiry-address">
        <bdi dir="ltr" ref={addressRef}>{address}</bdi>
        <button type="button" title={text.copy} aria-label={text.copy} onClick={() => copy('address')} onBlur={() => setCopied(null)}>
          {copied === 'address' ? <Check size={17} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        </button>
        <button type="button" className="fa-copy-draft" onClick={() => copy('request')} onBlur={() => setCopied(null)}>
          {copied === 'request' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copied === 'request' ? draftCopied : copyDraft}
        </button>
        <span role="status" className="sr-only">{copied === 'address' ? text.copied : copied ? draftCopied : ''}</span>
      </div>
      {manual && <textarea ref={fallback} aria-label={copyDraft} rows={5} readOnly value={text.body} />}
    </div>
  );
}
