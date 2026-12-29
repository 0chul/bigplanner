import { useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, ChevronDown, Languages } from 'lucide-react';
import { fireSafetyLanguages, fireSafetyTranslations } from '../utils/fireSafetyLocales.js';
import { directTopic, type DemoTopic } from '../utils/fireSafetyDemoTopics';
import { referral } from '../utils/fireSafetyNavigation';
import './fire-safety-request-languages.css';

const labels: Record<string, string> = {
  ko: '신청서 언어', en: 'Form language', de: 'Formularsprache', fr: 'Langue du formulaire',
  ja: '申込フォームの言語', 'zh-Hant': '申請表語言', ar: 'لغة النموذج', nb: 'Skjemaspråk',
  da: 'Formularsprog', nl: 'Taal van het formulier', sv: 'Formulärets språk', fi: 'Lomakkeen kieli',
  it: 'Lingua del modulo', he: 'שפת הטופס', es: 'Idioma del formulario',
  is: 'Tungumál eyðublaðs', pt: 'Idioma do formulário',
};

const requestLanguages = fireSafetyLanguages.map(({ code, label, path }) => ({
  code, label, requestPath: fireSafetyTranslations.find(item => item.code === code)?.requestPath ?? path,
}));

export function campaignQuery(search: string, target: string, topic = directTopic(search)) {
  const source = new URLSearchParams(search);
  const tags = referral(search, target);
  const campaign = new URLSearchParams(tags);
  const directory = source.getAll('ref').includes('opendirs') ||
    source.getAll('utm_source').some(value => ['opendirs', 'toolsbot-com'].includes(value));
  if (!tags && !directory) for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
    const value = source.get(key);
    if (value && /^[a-z0-9_-]{1,80}$/i.test(value)) campaign.set(key, value);
  }
  if (topic) campaign.set('topic', topic);
  return campaign.size ? `?${campaign}` : '';
}

export default function FireSafetyRequestLanguages({ locale, topic }: { locale: string; topic?: DemoTopic }) {
  const { search } = useLocation();
  const summary = useRef<HTMLElement>(null);
  const current = requestLanguages.find(({ code }) => code === locale);
  return (
    <details
      className="fa-request-language-picker"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.currentTarget.open = false;
          summary.current?.focus();
        }
      }}
    >
      <summary ref={summary} aria-label={`${labels[locale]} · ${current?.label}`}>
        <Languages size={18} aria-hidden="true" />
        <span><span className="fa-request-language-label">{labels[locale]} · </span><bdi>{current?.label}</bdi></span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <nav aria-label={labels[locale]}>
        {requestLanguages.map(({ code, label, requestPath }) => code === locale
          ? <span key={code} lang={code} dir="auto" aria-current="page">{label}<Check size={15} aria-hidden="true" /></span>
          : <a key={code} lang={code} dir="auto" hrefLang={code}
              href={requestPath + campaignQuery(search, code, topic) + (code === 'ko' ? '#demo-request' : '')}>{label}</a>
        )}
      </nav>
    </details>
  );
}
