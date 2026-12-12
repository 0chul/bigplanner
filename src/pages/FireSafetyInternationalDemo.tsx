import { Helmet } from 'react-helmet-async';
import { MessageSquareText, CirclePlay } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import FireSafetyDemoRequestForm from '../components/FireSafetyDemoRequestForm';
import FireSafetyRequestLanguages from '../components/FireSafetyRequestLanguages';
import { fireSafetyTranslations, siteOrigin } from '../utils/fireSafetyLocales.js';
import { internationalDemoRequestCopy } from './fireSafetyInternationalRequestCopy';
import './fire-safety-ai.css';
import './fire-safety-international-demo.css';

function exampleFragment(search: string) {
  const params = new URLSearchParams(search);
  if (params.get('utm_source') === 'product_demo') {
    // The language picker keeps the source language on the campaign. Only
    // carry the case itself back to the local page, never other URL data.
    const content = params.get('utm_content');
    for (const id of ['cooling', 'parking', 'schedule']) {
      if (fireSafetyTranslations.some(({ code }) => content === code.toLowerCase() + '_' + id)) {
        return '#sample-' + id;
      }
    }
  }
  return '#product-demo';
}

export default function FireSafetyInternationalDemo({ language }: { language: (typeof fireSafetyTranslations)[number] }) {
  const { code, path, requestPath, videoPath, direction = 'ltr' } = language;
  const copy = internationalDemoRequestCopy[code];
  const { search } = useLocation();
  return (
    <div className="fire-ai fa-international-demo" lang={code} dir={direction}>
      <Helmet>
        <html lang={code} dir={direction} />
        <title>{copy.page.title}</title>
        <meta name="description" content={copy.page.description} />
        <meta name="robots" content="noindex, follow" />
        <link rel="canonical" href={siteOrigin + requestPath} />
      </Helmet>
      <header className="fa-request-header">
        <div>
          <a className="fa-request-company" href={path} lang="en" dir="ltr">BigPlanner Partners</a>
          <FireSafetyRequestLanguages locale={code} />
        </div>
      </header>
      <main className="fa-international-request" id="demo-request">
        <div className="fa-request-intro">
          <div className="fa-request-examples">
            <a className="fa-request-example" href={path + exampleFragment(search)}>
              <MessageSquareText size={16} aria-hidden="true" />{copy.page.example}
            </a>
            <a className="fa-request-back" href={videoPath}>
              <CirclePlay size={16} aria-hidden="true" />{copy.page.back}
            </a>
          </div>
          <h1>{copy.page.heading}</h1>
          <p>{copy.page.intro}</p>
        </div>
        <div className="fa-form-panel">
          <FireSafetyDemoRequestForm locale={code} translation={copy} />
        </div>
      </main>
    </div>
  );
}
