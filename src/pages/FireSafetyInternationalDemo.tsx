import { Helmet } from 'react-helmet-async';
import { MessageSquareText, CirclePlay } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import FireSafetyDemoRequestForm from '../components/FireSafetyDemoRequestForm';
import FireSafetyRequestLanguages from '../components/FireSafetyRequestLanguages';
import { type fireSafetyTranslations, siteOrigin } from '../utils/fireSafetyLocales.js';
import { suggestedTopic } from '../utils/fireSafetyDemoTopics';
import { internationalDemoRequestCopy } from './fireSafetyInternationalRequestCopy';
import './fire-safety-ai.css';
import './fire-safety-international-demo.css';

export default function FireSafetyInternationalDemo({ language }: { language: (typeof fireSafetyTranslations)[number] }) {
  const { code, path, requestPath, videoPath, direction = 'ltr' } = language;
  const copy = internationalDemoRequestCopy[code];
  const { search } = useLocation();
  const topic = suggestedTopic(search);
  const example = topic && topic !== 'cost' ? '#sample-' + topic : '#product-demo';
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
            <a className="fa-request-example" href={path + example}>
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
          <FireSafetyDemoRequestForm locale={code} translation={copy} topic={topic} />
        </div>
      </main>
    </div>
  );
}
