import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, PhoneIncoming } from 'lucide-react';
import { supabase } from '../supabase';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import { createRequestId } from '../utils/fireSafetyDemo';
import { directTopic, type DemoTopic } from '../utils/fireSafetyDemoTopics';
import { referral } from '../utils/fireSafetyNavigation';
import { takeQuoteDraft } from '../utils/quoteDraft';

const demoTopic = '현장 맞춤 시연 일정과 준비 사항';
const generalTopics = ['초기 구축비와 월 운영비', '기존 관리대장 연동 범위와 비용', '한 건물에서 먼저 시범 운영하는 방법', demoTopic];

// Show one relevant choice alongside the general questions. Never use raw URL text in an inquiry.
function topicFor(source: string, topic?: DemoTopic) {
  // A guide can retain an earlier referral even when the visitor chose a specific question.
  if (topic === 'cost') return generalTopics[0];
  if (topic === 'cleaning' || source === 'handover_time' || source === 'handover_drill') {
    return '미화 후 설비 점검과 교대 인계';
  }
  switch (source) {
    case 'handoff_checklist':
    case 'handoff_share':
    case 'facility_community':
    case 'naver_handover':
    case 'handover_template': return '교대 시 미처리 민원 인계';
    case 'resource_library':
    case 'naver_demo': return demoTopic;
    case 'hotel_desk': return '호텔 객실 점검 인계';
    case 'after_hours_hvac_guide': return '냉난방 연장 신청과 고장 접수';
    case 'visitor_parking': return '방문차량 등록과 장애 접수';
    case 'maintenance_request_form': return '시설보수 접수와 재점검 인계';
    case 'site_handover': return '스터디카페 좌석 이동 후 조명 재점검 인계';
    case 'naver_faq':
    case 'faq_manual_guide': return '건물 안내 자료로 챗봇 만들기';
    case 'workload_calculator':
    case 'workload_xlsx':
    case 'newsmeter_workload': return '반복 문의 업무량 검토';
    default: return generalTopics[0];
  }
}

// Use the same domestic telephone format as the general contact desk.
function callbackNumber(input: string) {
  const digits = input.replace(/[\s().-]/g, '').replace(/^\+820?/, '0');
  const parts = /^(02|0[3-6]\d|070|050\d|010)(\d{3,4})(\d{4})$/.exec(digits);
  if (!parts || (parts[1] === '010' && parts[2].length !== 4)) return '';
  return parts.slice(1).join('-');
}

export default function FacilitiesCallback() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [validation, setValidation] = useState('');
  const [brief, setBrief] = useState('');
  const [suggestion, setSuggestion] = useState(generalTopics[0]);
  const topics = [suggestion, ...generalTopics.filter(topic => topic !== suggestion)];
  const busy = useRef(false);
  const started = useRef(false);
  const attempt = useRef<{id: string; key: string} | null>(null);
  const receipt = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLDetailsElement>(null);
  const source = useRef('pricing');

  useEffect(() => {
    const draft = takeQuoteDraft('ko', 'callback');
    if (draft) setBrief(draft.interests);
    const campaign = referral(location.search, 'ko');
    const directory = campaign && ['opendirs', 'toolsbot-com', 'linkai', 'aifinder', 'aiso_tools',
      'the_tool_directory', 'techtools_launchpad'].includes(campaign.utm_source) ? campaign.utm_source : undefined;
    if (directory) source.current = directory;
    let frame = 0;
    function showCallback() {
      cancelAnimationFrame(frame);
      if (location.hash !== '#callback-request') return;
      frame = requestAnimationFrame(() => {
        const node = section.current;
        if (!node) return;
        if (directory) {
          source.current = directory;
        } else if (campaign?.utm_source === 'naver_blog' && campaign.utm_content === 'quote_mobile') {
          source.current = 'naver_quote';
        } else if (campaign?.utm_source === 'naver_blog' && campaign.utm_content === 'blog_header_request') {
          source.current = 'naver_demo';
        } else if (campaign?.utm_source === 'naver_blog' && campaign.utm_content === 'handover_checklist') {
          source.current = 'naver_handover';
        } else if (campaign && ['handoff_checklist', 'handoff_share', 'facility_community',
          'handover_template', 'handover_time', 'handover_drill', 'adoption_guide'].includes(campaign.utm_source)) {
          source.current = campaign.utm_source;
        } else if (campaign?.utm_source === 'resource_library' &&
          ['ko', 'ko_list_ko', 'en_list_ko'].includes(campaign.utm_content)) {
          source.current = 'resource_library';
        } else if (campaign?.utm_source === 'newsmeter') {
          source.current = 'newsmeter_workload';
        } else if (campaign?.utm_source === 'workload_calculator' || campaign?.utm_source === 'workload_xlsx') {
          source.current = campaign.utm_source;
        } else if (campaign?.utm_source === 'naver_blog' && campaign.utm_content === 'faq_manual') {
          source.current = 'naver_faq';
        } else if (campaign?.utm_source === 'faq_manual_guide') {
          source.current = 'faq_manual_guide';
        } else if (campaign?.utm_source === 'visitor_parking') {
          source.current = 'visitor_parking';
        } else if (campaign?.utm_source === 'hotel_desk') {
          source.current = 'hotel_desk';
        } else if (campaign?.utm_source === 'after_hours_hvac_guide' && campaign.utm_content === 'ko') {
          source.current = 'after_hours_hvac_guide';
        } else if (campaign?.utm_source === 'maintenance_request_form') {
          source.current = 'maintenance_request_form';
        } else if (campaign?.utm_source === 'site_handover' && campaign.utm_content === 'ko') {
          source.current = 'site_handover';
        } else {
          source.current = 'callback_link';
        }
        if (!started.current && !draft) setSuggestion(topicFor(source.current, directTopic(location.search)));
        node.open = true;
        node.querySelector('summary')?.focus({preventScroll: true});
        node.scrollIntoView({block: 'start'});
      });
    }
    showCallback();
    window.addEventListener('hashchange', showCallback);
    return () => {
      window.removeEventListener('hashchange', showCallback);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (status === 'sent' && receipt.current?.closest('details[open]')) {
      receipt.current.focus({preventScroll: true});
      receipt.current.scrollIntoView({block: 'center'});
    }
  }, [status]);

  async function requestCall(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || status === 'sent') return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('contact') ?? '').trim();
    const phone = callbackNumber(String(data.get('callback') ?? ''));
    const topic = String(data.get('question') ?? '');
    if (data.get('website') || !data.has('permission') || !topics.includes(topic)) return;
    if (!name || !phone) {
      setValidation(!name ? '이름을 입력해 주세요.' : '회신받을 국내 전화번호를 확인해 주세요.');
      form.querySelector<HTMLInputElement>(!name ? '#fa-call-name' : '#fa-call-phone')?.focus();
      return;
    }
    setValidation('');
    busy.current = true;
    setStatus('sending');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 25000);
    try {
      // This is a voluntary general enquiry, separate from a demo or proposal.
      const scope = brief && data.has('includeBrief') ? '\n' + brief : '';
      const inquiry = {name, phone, message: '[방재실 AI 전화 상담] ' + topic + '에 대해 전화로 안내해 주세요.' + scope};
      const key = JSON.stringify(inquiry);
      if (attempt.current?.key !== key) attempt.current = {key, id: createRequestId()};
      const {error} = await supabase.from('inquiries')
        .insert({...inquiry, id: attempt.current.id}).abortSignal(controller.signal);
      if (error && !(error.code === '23505' && error.message.includes('inquiries_pkey'))) throw error;
      attempt.current = null;
      setBrief('');
      setStatus('sent');
      trackFireSafetyEvent('callback_success', {source: source.current});
    } catch {
      setStatus('error');
      trackFireSafetyEvent('callback_error', {source: source.current});
    } finally {
      busy.current = false;
      window.clearTimeout(timer);
    }
  }

  return (
    <details className="fa-callback" id="callback-request" ref={section} onToggle={e => {
      if (e.currentTarget.open) trackFireSafetyEvent('callback_open', {source: source.current});
      else if (location.hash === '#callback-request') {
        history.replaceState(history.state, '', location.pathname + location.search + '#cost-inquiry');
      }
    }}>
      <summary>
        <PhoneIncoming size={17} aria-hidden="true" />
        {status === 'sent' ? '전화 상담 접수 완료' : '전화로 답변받기'}
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      {status === 'sent' ? (
        <div role="status" ref={receipt} tabIndex={-1} className="fa-call-success">접수했습니다. 남겨 주신 번호로 빅플래너파트너스에서 연락드립니다.</div>
      ) : (
        <form method="post" onSubmit={requestCall} aria-label="방재실 AI 전화 상담" aria-busy={status === 'sending'}
          onChange={() => {
            setValidation('');
            if (status === 'error') setStatus('idle');
            if (!started.current) {
              started.current = true;
              trackFireSafetyEvent('callback_start', {source: source.current});
            }
          }}>
          <fieldset disabled={status === 'sending'}>
            <label htmlFor="fa-call-topic">궁금한 내용</label>
            <select key={suggestion} id="fa-call-topic" name="question" defaultValue={suggestion}>
              {topics.map(t => <option key={t}>{t}</option>)}
            </select>
            {brief && <div className="fa-call-brief">
              <label className="fa-call-permission">
                <input id="fa-call-brief" name="includeBrief" type="checkbox" defaultChecked aria-describedby="fa-call-scope" />
                견적 조건 함께 보내기
              </label>
              <div id="fa-call-scope">{brief}</div>
            </div>}
            <label htmlFor="fa-call-name">이름</label>
            <input id="fa-call-name" name="contact" type="text" autoComplete="name" maxLength={80} required />
            <label htmlFor="fa-call-phone">회신받을 국내 전화번호</label>
            <input id="fa-call-phone" name="callback" type="tel" autoComplete="tel" maxLength={24} required />
            <input type="text" name="website" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />
            <div className="fa-call-policy">
              빅플래너파트너스가 문의에 답하기 위해 이름, 전화번호, 문의 내용{brief && '(함께 보내기로 선택한 견적 조건 포함)'}을 접수일부터 최대 1년간 보관합니다.
              동의하지 않으면 전화 회신을 요청할 수 없습니다.{' '}
              <a href="/privacy/" target="_blank" rel="noopener noreferrer">개인정보처리방침</a>
            </div>
            <label className="fa-call-permission">
              <input name="permission" type="checkbox" required />
              개인정보 수집·이용에 동의합니다 (필수)
            </label>
            {(validation || status === 'error') && <div role="alert">{validation ||
              '접수 여부를 확인하지 못했습니다. 다시 시도하거나 bigplanner0799@gmail.com으로 문의해 주세요.'}</div>}
            <button type="submit">{status === 'sending' ? '접수 중…' : '전화 상담 요청하기'}</button>
          </fieldset>
        </form>
      )}
    </details>
  );
}
