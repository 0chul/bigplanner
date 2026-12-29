import { FileText, PhoneIncoming, Presentation } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import { fireSafetyEnglishDemoPath, fireSafetyEnglishPath, fireSafetyPath } from '../utils/fireSafetyLocales.js';

type Placement = 'home' | 'service' | 'contact';

export default function FacilitiesContactLinks({ placement }: { placement: Placement }) {
  const ko = useLanguage().language === 'ko';
  const dark = placement !== 'contact';
  const linkStyle = 'inline-flex items-center justify-center gap-2 min-h-11 text-[15px] font-semibold ' +
    'underline decoration-1 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 ' +
    (dark ? 'text-blue-200 hover:text-white' : 'text-blue-800 hover:text-blue-950');
  const label = ko ? '방재실 AI 챗봇' : 'Facilities AI chatbot';

  return (
    <div role="group" aria-label={label} data-facilities-contact={placement}
      className={'mx-auto mt-6 inline-flex flex-wrap items-center justify-center gap-x-6 gap-y-1 border-t pt-4 ' +
        (dark ? 'border-white/20 text-white' : 'border-slate-300 text-slate-900')}>
      <span className="basis-full sm:basis-auto text-base font-bold">{label}</span>
      <a className={linkStyle} href={ko ? fireSafetyPath + '#callback-request' : fireSafetyEnglishDemoPath + '?topic=cost'}
        onClick={() => trackFireSafetyEvent(ko ? 'corporate_callback_click' : 'corporate_demo_click', {source:placement})}>
        {ko ? <PhoneIncoming size={16} aria-hidden="true" /> : <Presentation size={16} aria-hidden="true" />}
        {ko ? '전화 상담 신청' : 'Request a demo'}
      </a>
      <a className={linkStyle} href={(ko ? fireSafetyPath : fireSafetyEnglishPath) + 'quote-request/'}
        onClick={() => trackFireSafetyEvent('corporate_quote_click', {source:placement})}>
        <FileText size={16} aria-hidden="true" />
        {ko ? '무료 견적 요청서 작성' : 'Create a quote request'}
      </a>
    </div>
  );
}
