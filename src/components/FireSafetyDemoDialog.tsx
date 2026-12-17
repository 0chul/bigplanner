import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import FireSafetyRequestLanguages from './FireSafetyRequestLanguages';
import FireSafetyDemoRequestForm from './FireSafetyDemoRequestForm';
import type { DemoRequestFormTranslation } from './fireSafetyDemoRequestCopy';
import type { DemoTopic } from '../utils/fireSafetyDemoTopics';

const OpenDemoDialog = createContext<() => void>(() => {});

// A mobile keyboard can shrink the visual viewport without changing 100dvh.
function fitDialog(dialog: HTMLDialogElement) {
  const viewport = window.visualViewport;
  if (!viewport || viewport.scale !== 1) return;
  dialog.style.setProperty('--fa-view-height', `${viewport.height}px`);
  dialog.style.setProperty('--fa-view-top', `${viewport.offsetTop}px`);
  const field = dialog.querySelector('input:focus, textarea:focus');
  field?.scrollIntoView({ block: 'nearest' });
}

export function DemoRequestButton({ source, className, children, onOpen, scenario, topic }: {
  source: string;
  className?: string;
  children: ReactNode;
  onOpen?: () => void;
  scenario?: string;
  topic?: DemoTopic;
}) {
  const open = useContext(OpenDemoDialog);
  return (
    <button type="button" className={className} data-demo-topic={topic} aria-haspopup="dialog" aria-controls="fa-demo-dialog"
      onClick={event => {
        // Let the native dialog restore focus, including on browsers that don't focus clicked buttons.
        event.currentTarget.focus({ preventScroll: true });
        onOpen?.();
        open();
        trackFireSafetyEvent('demo_cta_click', scenario ? { source, scenario } : { source });
      }}>
      {children}
    </button>
  );
}

export default function FireSafetyDemoDialog({ children, locale = 'ko', translation, topic }: {
  children: ReactNode;
  locale?: string;
  topic?: DemoTopic;
  translation?: DemoRequestFormTranslation;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  function open() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.closest('.fire-ai')?.querySelector('video')?.pause();
    // Only reserve space for an existing scrollbar. Overlay scrollbars occupy no width.
    dialog.toggleAttribute('data-gutter', window.innerWidth > document.documentElement.clientWidth);
    dialog.showModal();
    fitDialog(dialog);
    dialog.querySelector<HTMLElement>('[data-step-focus]')?.focus();
  }

  useEffect(() => {
    function handleHash() {
      if (window.location.hash === '#demo-request') open();
      else {
        dialogRef.current?.close();
        if (window.location.hash === '#demo-privacy') document.getElementById('demo-privacy')?.setAttribute('open', '');
      }
    }
    function resize() {
      if (dialogRef.current?.open) fitDialog(dialogRef.current);
    }
    handleHash();
    window.addEventListener('hashchange', handleHash);
    window.visualViewport?.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('hashchange', handleHash);
      window.visualViewport?.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <OpenDemoDialog.Provider value={open}>
      {children}
      <dialog ref={dialogRef} className="fa-demo-dialog" id="fa-demo-dialog" aria-labelledby="fa-form-title"
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={() => {
          if (window.location.hash === '#demo-request') {
            history.replaceState(history.state, '', location.pathname + location.search);
          }
        }}>
        <FireSafetyRequestLanguages locale={locale} topic={topic} />
        <FireSafetyDemoRequestForm locale={locale} translation={translation} topic={topic} onClose={() => dialogRef.current?.close()} />
      </dialog>
    </OpenDemoDialog.Provider>
  );
}
