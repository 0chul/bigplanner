import { useLayoutEffect, useRef } from 'react';
import FireSafetyDemoRequestForm from '../components/FireSafetyDemoRequestForm';
import { suggestedTopic } from '../utils/fireSafetyDemoTopics';
import { internationalDemoRequestCopy } from './fireSafetyInternationalRequestCopy';
import './fire-safety-ai.css';
import './fire-safety-international-demo.css';

// The static page owns the modal. This document keeps the original localized
// request URL, campaign attribution and submission events.
export default function FireSafetyEmbeddedRequest({ frame, locale }: { frame: Element; locale: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const dialog = frame.closest('dialog')!;
  useLayoutEffect(() => {
    const content = panel.current!;
    const size = new ResizeObserver(() => {
      if (content.offsetHeight) frame.setAttribute('height', String(content.offsetHeight));
    });
    size.observe(content);
    frame.setAttribute('data-ready', '');
    if (dialog.open) content.querySelector<HTMLElement>('[data-step-focus]')?.focus();
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') dialog.close();
    }
    document.addEventListener('keydown', escape);
    return () => {
      size.disconnect();
      document.removeEventListener('keydown', escape);
    };
  }, [dialog, frame]);
  return (
    <div ref={panel} className={locale === 'ko' ? 'fire-ai' : 'fire-ai fa-international-demo'} lang={locale} style={{ minHeight: 0 }}>
      <FireSafetyDemoRequestForm locale={locale} translation={internationalDemoRequestCopy[locale]}
        topic={suggestedTopic(location.search)} onClose={() => dialog.close()} />
    </div>
  );
}
