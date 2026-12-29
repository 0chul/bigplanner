import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FileDown, Mail, MailCheck, X } from 'lucide-react';
import { proposalDeliveryDelayed, requestProposal } from '../lib/fireSafetyProposal';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import proposalCopy from '../data/fireSafetyProposal.json';
import './FireSafetyProposal.css';

type Result = Awaited<ReturnType<typeof requestProposal>>;
export default function FireSafetyProposal({ source, locale, demoLabel, demoHref = '#demo-request' }: {
  source: '/' | '/fire-safety-ai'; locale: string; demoLabel: string; demoHref?: string;
}) {
  const copy = proposalCopy[locale as keyof typeof proposalCopy];
  const dir = locale === 'ar' || locale === 'he' ? 'rtl' : 'ltr';
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<'link' | 'button' | null>(null);
  const started = useRef(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const entry = source === '/' ? 'home' : open === 'link' ? 'direct' : 'hero';
  const [delayed, setDelayed] = useState(false);
  const [status, setStatus] = useState<Result | 'idle' | 'sending'>('idle');
  const busy = status === 'sending';
  const complete = status === 'sent' || status === 'pending';

  // Only an explicit request on a product URL may open this form. Never submit on navigation.
  useEffect(() => {
    if (source !== '/fire-safety-ai') return;
    function syncHash() {
      if (window.location.hash === '#proposal-request') {
        if (dialogRef.current?.open) return;
        triggerRef.current?.focus({ preventScroll: true });
        setOpen('link');
      } else {
        dialogRef.current?.close();
      }
    }
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [source]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.toggleAttribute('data-gutter', window.innerWidth > document.documentElement.clientWidth);
    if (!dialog.open) {
      dialog.showModal();
      started.current = false;
      trackFireSafetyEvent('proposal_open', { source: entry });
    }
    const controller = new AbortController();
    proposalDeliveryDelayed(controller.signal).then(value => {
      if (!controller.signal.aborted) setDelayed(value);
    }).catch(() => {});
    // Keep the fields reachable when the mobile keyboard reduces the visual viewport.
    const viewport = window.visualViewport;
    function fit() {
      if (!viewport || viewport.scale !== 1) return;
      dialog.style.setProperty('--proposal-height', viewport.height + 'px');
      dialog.style.setProperty('--proposal-top', viewport.offsetTop + 'px');
      dialog.querySelector('input:focus')?.scrollIntoView({ block: 'nearest' });
    }
    fit();
    viewport?.addEventListener('resize', fit);
    return () => {
      controller.abort();
      viewport?.removeEventListener('resize', fit);
    };
  }, [open, locale, entry]);

  // Never present the wrong language when a new site locale lacks a proposal.
  if (!copy) return null;
  const delayedNotice = locale === 'ko'
    ? '발송 대기 중입니다. 메일이 오지 않으면 bigplanner.mkt@gmail.com으로 문의해 주세요.'
    : copy.delayed;
  const sentNotice = locale === 'ko' ? '메일이 보이지 않으면 스팸 메일함도 확인해 주세요.' : copy.pending;
  const errors = {
    invalid: copy.invalid,
    rate_limited: copy.rate_limited,
    unavailable: locale === 'ko' ? '지금은 제안서를 발송할 수 없습니다. 잠시 후 다시 신청해 주세요.' : copy.failed,
    failed: copy.failed,
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || complete) return;
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    if (!data.has('consent_granted') || value('website')) {
      setStatus('invalid');
      return;
    }
    setStatus('sending');
    try {
      const result = await requestProposal({
        company_name: value('company_name'),
        contact_name: value('contact_name'),
        email: value('email').toLowerCase(),
        consent_granted: true,
        source_path: source,
        locale,
        website: value('website'),
      });
      setStatus(result);
      trackFireSafetyEvent(result === 'sent' || result === 'pending'
        ? 'proposal_request_success' : 'proposal_request_error', { source: entry });
    } catch {
      setStatus('failed');
      trackFireSafetyEvent('proposal_request_error', { source: entry });
    }
  }

  return (
    <>
      <button ref={triggerRef} lang={locale} dir={dir} type="button" className="fa-proposal-open" aria-haspopup="dialog" aria-controls="fa-proposal"
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          if (!busy) setStatus('idle');
          setOpen('button');
        }}>
        <FileDown size={18} aria-hidden="true" />{copy.cta}
      </button>
      <dialog key={locale} lang={locale} dir={dir} ref={dialogRef} id="fa-proposal" className="fa-proposal" aria-labelledby="fa-proposal-title"
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        onClose={() => {
          if (source === '/fire-safety-ai' && window.location.hash === '#proposal-request') {
            history.replaceState(history.state, '', location.pathname + location.search);
          }
          setOpen(null);
          if (!busy) setStatus('idle');
        }}>
        {(open || busy) && (
          <div className="fa-proposal-sheet">
            <div className="fa-proposal-heading">
              <h2 id="fa-proposal-title">{copy.title}</h2>
              <button type="button" aria-label={locale === 'ko' ? '제안서 신청 닫기' : copy.close} onClick={() => dialogRef.current?.close()}>
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            {complete ? (
              <div className="fa-proposal-receipt">
                <MailCheck size={34} aria-hidden="true" />
                <div role="status">
                  <h3>{status === 'sent' ? copy.sent : copy.receipt}</h3>
                  <p>{status === 'sent' ? sentNotice : delayed ? delayedNotice : copy.pending}</p>
                </div>
                <button autoFocus type="button" className="fa-proposal-confirm" onClick={() => dialogRef.current?.close()}>{copy.close}</button>
                <a className="fa-proposal-demo" href={demoHref} onClick={() => {
                  trackFireSafetyEvent('demo_cta_click', { source: 'proposal_receipt' });
                }}>{demoLabel}</a>
              </div>
            ) : (
              <form method="dialog" onSubmit={submit} aria-busy={busy} onInput={() => {
                if (started.current) return;
                started.current = true;
                trackFireSafetyEvent('proposal_form_start', { source: entry });
              }}>
                <p aria-live="polite">{delayed ? copy.delayed : copy.intro}</p>
                <fieldset disabled={busy}>
                  <div className="fa-proposal-fields">
                    <label>{copy.company}
                      <input name="company_name" autoComplete="organization" required maxLength={120} pattern=".*\S.*" />
                    </label>
                    <label>{copy.person}
                      <input name="contact_name" autoComplete="name" required maxLength={80} pattern=".*\S.*" />
                    </label>
                    <label>{copy.email}
                      <input name="email" type="email" dir="ltr" autoComplete="email" placeholder={locale === 'ko' ? 'name@company.co.kr' : 'name@company.com'}
                        required maxLength={254} pattern=".+@.+\..+" />
                    </label>
                  </div>
                  <input name="website" type="text" autoComplete="off" tabIndex={-1} hidden />
                  <p id="fa-proposal-privacy">{copy.privacy}</p>
                  <label className="fa-proposal-consent">
                    <input type="checkbox" name="consent_granted" aria-describedby="fa-proposal-privacy" required />
                    {copy.consent}
                  </label>
                  {status !== 'idle' && status !== 'sending' && <p role="alert">{errors[status]}</p>}
                  {(status === 'failed' || status === 'unavailable') && (
                    <a dir="ltr" href={`mailto:bigplanner0799@gmail.com?subject=${encodeURIComponent(copy.title)}`}
                      onClick={() => trackFireSafetyEvent('contact_email_click', { source: 'proposal_error' })}>
                      bigplanner0799@gmail.com
                    </a>
                  )}
                  <button type="submit" className="fa-proposal-confirm" disabled={busy}>
                    <Mail size={19} aria-hidden="true" />{busy ? copy.sending : delayed && locale === 'ko' ? '제안서 이메일 발송 신청' : copy.submit}
                  </button>
                </fieldset>
              </form>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
