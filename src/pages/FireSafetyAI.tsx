import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { suggestedTopic, type DemoTopic } from '../utils/fireSafetyDemoTopics';
import { guideLink, referral, requestLink } from '../utils/fireSafetyNavigation';
import resources from 'virtual:fire-safety-resources';
import { ArrowUpRight, Building2, CalendarDays, Check, ChevronDown, BookOpen, Headphones, Mail, CirclePlay, MessagesSquare, Phone, UserRoundCheck } from 'lucide-react';
import { getLandingCopy, type Language, type PageKind } from '../data/fireSafetyLanding';
import { internationalDemoRequestCopy } from './fireSafetyInternationalRequestCopy';
import FireSafetyDemo from './FireSafetyDemo';
import FireSafetyHeader from '../components/FireSafetyHeader';
import DirectoryLanguageLinks from '../components/DirectoryLanguageLinks';
import FireSafetyInquiry from '../components/FireSafetyInquiry';
import priceFirstCopy from '../data/fireSafetyPriceFirst.json';
import FacilitiesCallback from '../components/FacilitiesCallback';
import FireSafetyProductDemo from '../components/FireSafetyProductDemo';
import FireSafetyHero from '../components/FireSafetyHero';
import FireSafetyScrollStory from '../components/FireSafetyScrollStory';
import FireSafetyDemoDialog, { DemoRequestButton } from '../components/FireSafetyDemoDialog';
import { DemoPrivacy } from '../components/FireSafetyDemoRequestForm';
import { demoRequestCopy } from '../components/fireSafetyDemoRequestCopy';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import './fire-safety-ai.css';
import './fire-safety-locales.css';

const shiftPracticeLabels: Partial<Record<string, string>> = {
  ko: '냉난방 민원 3건으로 인계 비교하기',
  ja: '共用灯の故障など、引き継ぎ練習用の3例',
  en: 'Compare shift handovers with three sample requests',
};

const koreanProcess = [
  { title: '현장 업무 확인', text: '방재실에 자주 들어오는 문의와 민원 접수 방법, 건물 운영 매뉴얼을 함께 살펴봅니다.' },
  { title: '챗봇 설정', text: '입주사의 접속 방법, 민원 접수에 필요한 정보, 담당자에게 전달할 내용을 정합니다.' },
  { title: '시범 운영', text: '주차 문의와 냉난방 민원 등 현장에서 자주 겪는 상황으로 답변과 접수 내역을 점검합니다.' },
  { title: '근무자 교육', text: '방재실 근무자가 직접 민원을 확인하고 담당자를 지정한 뒤 다음 근무자에게 인계해 봅니다.' },
  { title: '운영 지원', text: '계약 범위에 따라 챗봇을 유지·관리하고 변경된 안내 사항을 매뉴얼에 반영합니다.' },
];

const koreanBenefits = [
  {
    audience: '관리사무소·방재실',
    icon: Headphones,
    points: [
      '방문 차량 등록이나 공용 시설 이용 방법은 챗봇이 먼저 안내합니다.',
      '민원이 들어온 장소와 증상, 연락처를 따로 적지 않고 시설팀에 전달합니다.',
      '교대할 때 미처리 건을 누가 맡았는지, 입주사에는 어디까지 안내했는지 확인합니다.',
    ],
  },
  {
    audience: '건물 관리업체 본사',
    icon: Building2,
    points: [
      '주차 등록 방법처럼 건물마다 다른 안내 사항을 각 현장의 매뉴얼에 맞춥니다.',
      '각 현장에서 민원 접수 내역과 담당자 전달 여부를 같은 기준으로 기록합니다.',
      '한 곳에서 먼저 운영해 보고 근무자 의견과 업무량을 살핀 뒤 다른 현장에 도입할지 결정합니다.',
    ],
  },
];

const koreanFaqs = [
  { q: '전화도 받는데 챗봇까지 확인하면 일이 더 늘지 않나요?', a: '방재실 전화는 그대로 두고 방문 주차처럼 자주 받는 문의부터 챗봇에 맡길 수 있습니다. 시범 운영 때 근무자가 접수 내역을 어떻게 확인하는지, 따로 기록할 일이 얼마나 남는지 함께 점검합니다.' },
  { q: '입주사는 어디서 민원을 접수하나요?', a: '입주사는 PC나 휴대폰에서 챗봇을 열어 문의할 수 있습니다. 접속 방법은 건물에서 평소 입주사에 공지하는 방식에 맞춰 정합니다. 기존 전화나 메신저와 연동할 수 있는지는 별도로 확인합니다.' },
  { q: '챗봇이 답하기 어렵거나 긴급한 민원은 누가 처리하나요?', a: '주말 작업 승인처럼 담당자의 판단이 필요한 건은 챗봇이 요청 내용만 접수합니다. 긴급하거나 안전과 관련된 사안은 전화로도 알리고 현장 담당자가 직접 확인해 조치합니다.' },
  { q: '건물 매뉴얼은 누가 정리하나요?', a: '기존 안내문과 업무 자료, 자주 들어오는 문의를 바탕으로 저희가 초안을 정리하고 현장 담당자가 확인합니다. 이후 수정 담당자와 주기, 지원 범위는 견적을 드릴 때 함께 정합니다.' },
  { q: '지금 쓰는 건물 관리 시스템과 연동할 수 있나요?', a: '사용 중인 시스템에서 어떤 정보를 주고받을 수 있는지 먼저 확인합니다. 현장에 필요한 기능을 검토한 뒤 연동 가능한 범위와 추가 개발이 필요한 부분을 제안서에 담습니다.' },
  { q: '구축비와 운영비는 어떻게 정하나요?', a: '관리 건물 수와 매뉴얼 분량, 민원 종류, 시스템 연동 여부, 교육과 운영 지원 범위에 따라 견적을 드립니다. 유지관리비, 매뉴얼 수정 비용, AI 사용료와 알림 발송비가 어디까지 포함되는지도 알려 드립니다.' },
];

export default function FireSafetyAI({ language, page = 'landing' }: { language: Language; page?: PageKind }) {
  const copy = getLandingCopy(language.code);
  const { search } = useLocation();
  const [sceneTopic, setSceneTopic] = useState<DemoTopic>();
  const topic = sceneTopic ?? suggestedTopic(search) ?? (page === 'video' ? 'cooling' : undefined);
  const content = page === 'landing'
    ? <Landing language={language} copy={copy} sceneTopic={sceneTopic} onDemoTopic={setSceneTopic} />
    : <FireSafetyDemo language={language} page={page} copy={copy} />;
  return (
    <div className={page === 'landing' ? 'fire-ai' : 'fire-ai fa-standalone'} lang={language.code} dir={language.direction ?? 'ltr'}>
      {page === 'request' ? content : (
        <FireSafetyDemoDialog topic={topic} locale={language.code} translation={internationalDemoRequestCopy[language.code]}>
          {content}
        </FireSafetyDemoDialog>
      )}
    </div>
  );
}

function Landing({ language, copy, sceneTopic, onDemoTopic }: {
  language: Language; copy: ReturnType<typeof getLandingCopy>; sceneTopic?: DemoTopic; onDemoTopic: (topic: DemoTopic) => void;
}) {
  const { code, path } = language;
  const { search } = useLocation();
  const link = (url: string) => guideLink(url, search, code);
  const labels = resources.links[code];
  const shiftPractice = shiftPracticeLabels[code];
  const translation = internationalDemoRequestCopy[code];
  const request = copy?.request ?? demoRequestCopy.ko.heading;
  const benefits = copy ? [
    { audience: copy.onSite, icon: Headphones, points: copy.steps.map(([, text]) => text) },
    { audience: copy.office, icon: Building2, points: copy.points },
  ] : koreanBenefits;
  const process = copy?.process.map(([title, text]) => ({ title, text })) ?? koreanProcess;
  const faqs = copy?.faq.map(([q, a]) => ({ q, a })) ?? koreanFaqs;
  const [demoVisible, setDemoVisible] = useState(false);
  const [callbackVisible, setCallbackVisible] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  const viewTracked = useRef(false);

  useEffect(() => {
    if (!viewTracked.current) {
      const source = referral(search, code)?.utm_source;
      trackFireSafetyEvent('landing_view', source ? {source} : {});
      viewTracked.current = true;
    }
  }, []);

  useEffect(() => {
    // React mounts after the initial hash navigation on a direct, localized deep link.
    if (window.location.hash === '#demo-request') return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    if (target.id === 'demo-privacy') target.setAttribute('open', '');
    const frame = requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' }));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const demo = document.getElementById('demo-request');
    const hero = document.querySelector('.fa-intro-actions');
    const callback = document.querySelector('.fa-callback');
    if (!demo || !hero) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === demo) setDemoVisible(entry.isIntersecting);
        if (entry.target === hero) setHeroVisible(entry.isIntersecting);
        if (entry.target === callback) setCallbackVisible(entry.isIntersecting);
      }
    });
    observer.observe(demo);
    observer.observe(hero);
    if (callback) observer.observe(callback);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <FireSafetyHeader language={language} page="landing" copy={copy} faqs={faqs} process={process}
        title={copy?.title ?? '방재실 AI 민원 도우미 | 건물 민원 접수·안내 챗봇'}
        description={copy?.description ?? '방재실 AI 챗봇이 방문 주차 문의에 답하고 냉난방 민원을 접수합니다. 방재실에서 시설팀에 점검을 요청하고 다음 근무자에게 미처리 건을 인계하는 과정을 확인해 보세요.'} />
      <main id="fa-main" tabIndex={-1}>
        {code === 'ja' && <DirectoryLanguageLinks search={search} />}
        <FireSafetyHero locale={code} copy={copy} />
        <FireSafetyScrollStory locale={code} copy={copy} />

        <section className="fa-section fa-product-section" id="product-demo" aria-labelledby="fa-product-demo-title">
          <div className="fa-container">
            <div className="fa-section-heading fa-heading-center">
              <h2 id="fa-product-demo-title">{copy?.productTitle ?? '입주사 문의와 방재실 접수 내역'}</h2>
              <p>{copy?.productIntro ?? '주차 문의, 냉방 민원, 주말 작업 요청에 챗봇이 어떻게 답하고 기록하는지 살펴보세요.'}</p>
            </div>
            <div className="fa-workflow-demo"><FireSafetyProductDemo locale={code} onDemoTopic={onDemoTopic} /></div>
            <div className="fa-workflow-note"><Phone size={18} aria-hidden="true" /><p>{copy?.faq[2][1] ?? '기존 방재실 전화도 함께 사용합니다. 긴급한 민원은 전화로도 알리고 현장 담당자가 직접 확인합니다.'}</p></div>
            <div className="fa-reference-links">
            <a href={link(language.videoPath)} className="fa-text-link fa-video-link">
              <CirclePlay size={20} aria-hidden="true" />{copy?.demoTitle ?? '냉방 민원 처리 영상 보기 · 27초'}
            </a>
            <a className="fa-text-link" type="application/pdf" href={labels.worksheet.path}>{labels.worksheet.label} (PDF)</a>
            {shiftPractice && (
              <a className="fa-text-link fa-shift-sample-link" type="application/pdf"
                href={`/fire-safety-ai/shift-samples/${code}.pdf`}
                onClick={() => trackFireSafetyEvent('shift_sample_click', { source: code })}>
                {shiftPractice} (PDF)
              </a>
            )}
            </div>
          </div>
        </section>

        <section className="fa-section fa-benefits" id="benefits" aria-labelledby="fa-benefits-title">
          <div className="fa-container">
            <div className="fa-section-heading">
              <h2 id="fa-benefits-title">{copy?.benefitsTitle ?? '도입 후 달라지는 현장과 본사 업무'}</h2>
            </div>
            <div className="fa-benefit-columns">
              {benefits.map(({ audience, icon: Icon, points }) => (
                <article className="fa-benefit-panel" key={audience}>
                  <h3><Icon aria-hidden="true" />{audience}</h3>
                  <ul>
                    {points.map(point => <li key={point}><Check size={18} aria-hidden="true" /><p>{point}</p></li>)}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="fa-section fa-case" id="case-study" aria-labelledby="fa-case-title">
          <div className="fa-container fa-case-grid">
            <div className="fa-case-copy">
              <h2 id="fa-case-title">{copy?.caseTitle ?? <>건물 관리업체의<br />방재실 챗봇 구축 사례</>}</h2>
              {copy ? <p className="fa-case-summary">{copy.caseSummary}</p> : <dl className="fa-case-story">
                <div><dt>도입 전</dt><dd>방재실에서 전화와 메신저로 받은 민원을 일일이 적어 담당 부서에 전달했습니다.</dd></div>
                <div><dt>시범 운영</dt><dd>챗봇이 건물 매뉴얼에 따라 입주사에 답하고, 방재실 근무자는 관리자 화면에서 접수 내역을 확인했습니다.</dd></div>
                <div><dt>점검 결과</dt><dd>내부 시범 운영 중 접수한 59건을 확인한 결과, 모두 담당자에게 전달됐습니다.</dd></div>
              </dl>}
              <DemoRequestButton className="fa-text-link" source="case_study">
                <CalendarDays size={18} aria-hidden="true" />{request}
              </DemoRequestButton>
            </div>
            <div className="fa-case-evidence">
              <div className="fa-evidence-numbers">
                <div><span>{copy?.caseLabels[0] ?? '시범 운영 중 접수'}</span><strong>59{!copy && <small>건</small>}</strong></div>
                <div><span>{copy?.caseLabels[1] ?? '담당자 전달 누락'}</span><strong>0{!copy && <small>건</small>}</strong></div>
              </div>
              {copy ? <div className="fa-evidence-notes"><p>{copy.caseScope}</p></div> : <>
              <div className="fa-evidence-notes">
                <p><b>집계 기간</b>2026. 9. 23. ~ 10. 22.</p>
                <p><b>집계 대상</b>기능 점검용 접수를 포함한 내부 시범 운영 기록</p>
                <p><b>점검 범위</b>PC·모바일 챗봇과 관리자 화면</p>
              </div>
              <p className="fa-evidence-disclaimer">
                위 수치는 익명 처리한 구축 사례의 완료보고서에 나온 내부 시범 운영 결과입니다. 실제 운영 성과나 향후 성능을 보장하지 않습니다.
              </p></>}
            </div>
          </div>
        </section>

        <section className="fa-section fa-process" id="process" aria-labelledby="fa-process-title">
          <div className="fa-container fa-process-grid">
            <div className="fa-section-heading">
              <h2 id="fa-process-title">{copy?.nav[4] ?? '도입 절차'}</h2>
              {!copy && <p>평소 방재실에 어떤 문의가 들어오고 누가 처리하는지부터 확인합니다.</p>}
              <div className="fa-price-note" id="cost-inquiry">
                <strong>{copy?.quoteTitle ?? '구축비와 운영비'}</strong>
                <p>{copy?.quoteText ?? '관리 건물 수, 매뉴얼 분량, 시스템 연동 여부와 운영 지원 범위에 따라 견적을 드립니다.'}</p>
                <a className="fa-text-link fa-quote-link" href={link(language.quotePath)}>
                  <BookOpen size={18} aria-hidden="true" />{labels.quote}
                </a>
                <FireSafetyInquiry locale={code} source="pricing" />
                {code === 'ko' ? (
                  <DemoRequestButton className="fa-text-link fa-price-demo" source="pricing" topic="cost"
                    onOpen={() => onDemoTopic('cost')}>
                    <CalendarDays size={18} aria-hidden="true" />{priceFirstCopy.ko.action}
                  </DemoRequestButton>
                ) : (
                  <a className="fa-text-link fa-price-demo" href={requestLink(language, search, false, 'cost')}>
                    <CalendarDays size={18} aria-hidden="true" />{priceFirstCopy[code as keyof typeof priceFirstCopy].action}
                  </a>
                )}
                {code === 'ko' && <FacilitiesCallback />}
              </div>
            </div>
            <ol className="fa-process-list">
              {process.map((step, index) => (
                <li key={step.title}>
                  <span aria-hidden="true" className="fa-process-index">0{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="fa-section fa-faq" aria-labelledby="fa-faq-title">
          <div className="fa-container fa-faq-grid">
            <div className="fa-section-heading">
              <h2 id="fa-faq-title">{copy?.faqTitle ?? '자주 묻는 질문'}</h2>
              {!copy && <p>우리 건물에서 자주 받는 문의에<br />챗봇이 어떻게 답하는지 확인해 보세요.</p>}
              <DemoRequestButton className="fa-text-link" source="faq">
                <CalendarDays size={18} aria-hidden="true" />{request}
              </DemoRequestButton>
            </div>
            <div className="fa-faq-list">
              {faqs.map((faq, index) => (
                <details key={faq.q} open={index === 0 ? true : undefined}>
                  <summary><span>{faq.q}</span><ChevronDown size={19} aria-hidden="true" /></summary>
                  <p>{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <aside className="fa-container fa-reference-library" aria-label={labels.library}>
          <a className="fa-text-link" href={link(language.resourcesPath)}>{labels.library} <ArrowUpRight size={18} /></a>
          <div className="fa-reference-links">
            <a href={link(language.handoverPath)}>{labels.handover}</a>
            <a href={link(path + 'maintenance-request-form/') + '#repeat-check'}>{labels.lighting}</a>
            <a href={link(language.adoptionPath)}>{labels.adoption}</a>
            <a href={link(path + 'faq-manual/')}>{labels.faq}</a>
            <a href={link(language.workloadPath)}>{labels.workload}</a>
            {(code === 'ko' || code === 'en') && <>
              <a href={link(path + 'after-hours-hvac-request/')}>{copy ? 'After-hours HVAC request form' : '야간·휴일 냉난방 연장 운전 신청서'}</a>
              <a href={path + 'facilities-ai-overview.pdf'} download>{copy ? 'Facilities AI overview (PDF)' : '제품 소개서 (PDF)'}</a>
              <a href={path + 'facilities-pilot-kit-' + code + '.zip'} download>{copy ? 'Facilities AI pilot kit (ZIP)' : '도입 검토 자료 (ZIP)'}</a>
            </>}
            <a href={language.feedPath} type="application/rss+xml">RSS</a>
          </div>
        </aside>

        <section className="fa-section fa-demo-section" id="demo-request" aria-labelledby="fa-demo-title">
          <div id="contact" className="fa-container fa-demo-grid">
            <div className="fa-demo-intro">
              {copy ? <>
                <h2 id="fa-demo-title">{translation.page.heading}</h2>
                <p>{translation.page.intro}</p>
              </> : <>
              <h2 id="fa-demo-title">우리 방재실에서는<br />어떻게 쓸 수 있을까요?</h2>
              <p>입주사와 방재실 화면을 함께 보며 챗봇에 어떤 업무를 맡길지 정합니다.</p>
              <ul className="fa-demo-agenda">
                <li><MessagesSquare aria-hidden="true" />챗봇이 바로 답할 수 있는 문의</li>
                <li><UserRoundCheck aria-hidden="true" />민원 접수와 담당자 지정, 미처리 건 인계</li>
                <li><BookOpen aria-hidden="true" />매뉴얼 정리, 근무자 교육과 운영 지원 범위</li>
              </ul>
              </>}
            </div>
            <div className="fa-demo-options">
              <DemoRequestButton className="fa-button" source="demo_section">
                <CalendarDays size={20} aria-hidden="true" />{request}
              </DemoRequestButton>
              <p>{translation?.form.introduction ?? demoRequestCopy.ko.introduction}</p>
              {copy && <a className="fa-request-link" data-tour-request="" href={requestLink(language, search, false, sceneTopic)}>{copy.formAction}</a>}
              {copy && <a href={`mailto:bigplanner0799@gmail.com?subject=${encodeURIComponent(copy.subject)}`}><Mail size={18} />{copy.contactAction}</a>}
              {!copy && <FireSafetyInquiry locale={code} source="demo_section" />}
              <DemoPrivacy translation={translation} id="demo-privacy" />
            </div>
          </div>
        </section>
      </main>

      <footer className="fa-footer">
        <div className="fa-container">
          <div className="fa-footer-top">
            <div>
              <strong>{copy?.service ?? '방재실 AI 민원 도우미'}</strong>
              <span>{copy?.workflowTitle ?? '민원 접수부터 인수인계까지'}</span>
            </div>
            <a href="https://bigplanner.co.kr/" className="fa-footer-company">
              <span className="fa-footer-logo"><img src="/images/bigplanner-logo.png" width="280" height="33" alt="BIGPLANNER PARTNERS" /></span>
              <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="fa-footer-bottom">
            <div>
              {copy ? <p dir="ltr" lang="en">BIGPLANNER PARTNERS · Seoul, Korea · 265-87-02571</p> : <>
                <p>빅플래너파트너스 · 사업자등록번호 265-87-02571</p>
                <p>서울특별시 용산구 회나무로 13가길 16 어반메시남산 C동 102호</p>
              </>}
              <p>
                <a dir="ltr" href={copy ? 'tel:+8227900799' : 'tel:027900799'}><Phone size={12} />{copy ? '+82 2 790 0799' : '02-790-0799'}</a>
                <a dir="ltr" href="mailto:bigplanner0799@gmail.com"><Mail size={12} />bigplanner0799@gmail.com</a>
              </p>
            </div>
            <div>
              <a href="#demo-privacy" onClick={() => document.querySelector('details#demo-privacy')?.setAttribute('open', '')}>
                {translation?.form.privacy.title ?? '개인정보 수집·이용 안내'}
              </a>
              {copy ? <a href="/privacy/" hrefLang="ko">{copy.privacy}</a> : <a href="/service/">서비스 전체 안내</a>}
              <span dir="ltr">© {new Date().getFullYear()} BIGPLANNER PARTNERS</span>
            </div>
          </div>
        </div>
      </footer>
      {!heroVisible && !demoVisible && !callbackVisible && <div className="fa-mobile-cta"><DemoRequestButton className="fa-button" source="mobile_sticky"><CalendarDays size={18} aria-hidden="true" />{request}</DemoRequestButton></div>}
    </>
  );
}
