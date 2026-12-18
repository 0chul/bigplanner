import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FileDown, Mail, MailCheck, X } from 'lucide-react';
import { proposalDeliveryDelayed, requestProposal } from '../lib/fireSafetyProposal';
import './FireSafetyProposal.css';

type Result = Awaited<ReturnType<typeof requestProposal>>;
const errors = {
  invalid: '회사·건물명, 담당자 이름과 이메일 주소를 확인해 주세요.',
  rate_limited: '신청이 많아 잠시 후 다시 신청할 수 있습니다. 이미 신청했다면 메일함을 확인해 주세요.',
  unavailable: '지금은 제안서를 발송할 수 없습니다. 잠시 후 다시 신청해 주세요.',
  failed: '발송 여부를 확인할 수 없습니다. 메일이 오지 않으면 잠시 후 다시 신청해 주세요.',
};

export default function FireSafetyProposal({ source }: { source: '/' | '/fire-safety-ai' }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [delayed, setDelayed] = useState(false);
  const [status, setStatus] = useState<Result | 'idle' | 'sending'>('idle');
  const busy = status === 'sending';
  const complete = status === 'sent' || status === 'pending';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.toggleAttribute('data-gutter', window.innerWidth > document.documentElement.clientWidth);
    dialog.showModal();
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
  }, [open]);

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
      setStatus(await requestProposal({
        company_name: value('company_name'),
        contact_name: value('contact_name'),
        email: value('email').toLowerCase(),
        consent_granted: true,
        source_path: source,
        website: value('website'),
      }));
    } catch {
      setStatus('failed');
    }
  }

  return (
    <>
      <button type="button" className="fa-proposal-open" aria-haspopup="dialog" aria-controls="fa-proposal"
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          if (!busy) setStatus('idle');
          setOpen(true);
        }}>
        <FileDown size={18} aria-hidden="true" />PDF 제안서 다운로드
      </button>
      <dialog ref={dialogRef} id="fa-proposal" className="fa-proposal" aria-labelledby="fa-proposal-title"
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
        onClose={() => {
          setOpen(false);
          if (!busy) setStatus('idle');
        }}>
        {(open || busy) && (
          <div className="fa-proposal-sheet">
            <div className="fa-proposal-heading">
              <h2 id="fa-proposal-title">방재실 AI 민원 도우미 제안서</h2>
              <button type="button" aria-label="제안서 신청 닫기" onClick={() => dialogRef.current?.close()}>
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            {complete ? (
              <div className="fa-proposal-receipt">
                <MailCheck size={34} aria-hidden="true" />
                <div role="status">
                  <h3>{status === 'sent' ? '이메일로 제안서를 보냈습니다.' : '제안서 신청이 접수되었습니다.'}</h3>
                  <p>{status === 'sent' ? '메일이 보이지 않으면 스팸 메일함도 확인해 주세요.'
                    : delayed ? '발송 대기 중입니다. 메일이 오지 않으면 bigplanner.mkt@gmail.com으로 문의해 주세요.'
                    : '입력하신 이메일로 PDF를 보내드립니다. 수신까지 몇 분 걸릴 수 있습니다. 메일이 보이지 않으면 스팸 메일함도 확인해 주세요.'}</p>
                </div>
                <button autoFocus type="button" className="fa-proposal-confirm" onClick={() => dialogRef.current?.close()}>확인</button>
              </div>
            ) : (
              <form method="dialog" onSubmit={submit} aria-busy={busy}>
                <p aria-live="polite">{delayed
                  ? '현재 신청을 먼저 접수하고 있습니다. 기업용 제안서(PDF 7쪽)는 발송 준비가 끝나면 이메일로 보내드립니다.'
                  : '입력하신 이메일로 기업용 제안서(PDF 7쪽)를 보내드립니다.'}</p>
                <fieldset disabled={busy}>
                  <div className="fa-proposal-fields">
                    <label>회사·건물명
                      <input name="company_name" autoComplete="organization" required maxLength={120} pattern=".*\S.*" />
                    </label>
                    <label>담당자 이름
                      <input name="contact_name" autoComplete="name" required maxLength={80} pattern=".*\S.*" />
                    </label>
                    <label>이메일
                      <input name="email" type="email" autoComplete="email" placeholder="name@company.co.kr"
                        required maxLength={254} pattern=".+@.+\..+" />
                    </label>
                  </div>
                  <input name="website" type="text" autoComplete="off" tabIndex={-1} hidden />
                  <p id="fa-proposal-privacy">
                    빅플래너파트너스는 회사·건물명, 담당자 이름, 이메일을 제안서 발송과 관련 문의 대응에만 사용하고
                    접수 후 90일 이내에 파기합니다. 발송 시 Gmail에는 수신자 이메일 주소만 전달합니다.
                    동의를 거부하면 제안서를 받을 수 없습니다.
                  </p>
                  <label className="fa-proposal-consent">
                    <input type="checkbox" name="consent_granted" aria-describedby="fa-proposal-privacy" required />
                    개인정보 수집·이용에 동의합니다 (필수)
                  </label>
                  {status !== 'idle' && status !== 'sending' && <p role="alert">{errors[status]}</p>}
                  <button type="submit" className="fa-proposal-confirm" disabled={busy}>
                    <Mail size={19} aria-hidden="true" />{busy ? '신청 처리 중…' : delayed ? '제안서 이메일 발송 신청' : '이메일로 제안서 받기'}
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
