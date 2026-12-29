import {lazy, StrictMode, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import {HelmetProvider} from 'react-helmet-async';
import App from './App.tsx';
import { fireSafetyHost } from './utils/fireSafetyLanding';
import { fireSafetyLanguages, fireSafetyRequestPages } from './utils/fireSafetyLocales.js';
import './index.css';

const { hostname, pathname } = window.location;
const pathWithTrailingSlash = pathname.endsWith('/') ? pathname : pathname + '/';
const isDemoRequest = fireSafetyRequestPages.has(pathWithTrailingSlash);
const isFireSafetyRoute =
  fireSafetyLanguages.some(({path, videoPath}) => pathWithTrailingSlash === path || pathWithTrailingSlash === videoPath) ||
  isDemoRequest ||
  (hostname === fireSafetyHost && pathname === '/');
if (isFireSafetyRoute || ['/', '/service/', '/contact/'].includes(pathWithTrailingSlash)) {
  // React 19 recreates these route tags after loading a fallback or pre-rendered page.
  document.head.querySelectorAll('title, link[rel="canonical"], meta[name="description"], meta[name="keywords"], meta[property^="og:"], meta[name^="twitter:"]')
    .forEach(tag => tag.remove());
}
if (isFireSafetyRoute) {
  document.head.querySelectorAll('meta[name="robots"], meta[name="googlebot"], meta[name="author"], link[rel="alternate"], link[rel="describedby"], script[type="application/ld+json"]')
    .forEach(tag => tag.remove());
}

const requestFrame = isFireSafetyRoute && window.frameElement?.matches('dialog.fs-request-dialog > iframe[data-demo-request]')
  ? window.frameElement : null;
const EmbeddedRequest = lazy(() => import('./pages/FireSafetyEmbeddedRequest'));
const locale = fireSafetyRequestPages.get(pathWithTrailingSlash);
if (requestFrame) {
  document.documentElement.lang = locale?.code ?? 'ko';
  document.documentElement.dir = locale?.direction ?? 'ltr';
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {requestFrame ? <Suspense fallback={null}>
      <EmbeddedRequest frame={requestFrame} locale={locale?.code ?? 'ko'} />
    </Suspense> : <HelmetProvider>
      <App />
    </HelmetProvider>}
  </StrictMode>,
);
