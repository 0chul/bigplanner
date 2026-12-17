import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowDown, ArrowRight, Bell, BookOpen, BotMessageSquare, Building2, Check, CheckCheck, ChevronDown, ClipboardList, MessageSquare, Send, UserRound } from 'lucide-react';
import { FIRE_SAFETY_INCIDENT as incident } from '../data/fireSafetyStory';
import { getLandingCopy } from '../data/fireSafetyLanding';
import { getProductCopy, scenarios, type ProductCopy } from '../data/fireSafetyProduct';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import type { DemoTopic } from '../utils/fireSafetyDemoTopics';
import { fireSafetyLanguages, siteOrigin } from '../utils/fireSafetyLocales.js';
import { DemoRequestButton } from './FireSafetyDemoDialog';
import './fire-safety-product-scroll.css';
import './fire-safety-scene-link.css';

const sceneTopics = {
  guide: 'parking',
  request: 'cooling',
  handoff: 'schedule',
} as const satisfies Record<typeof scenarios[number]['id'], DemoTopic>;
const koreanActions = { guide: '방문 주차 시연 신청', request: '냉방 민원 시연 신청', handoff: '주말 작업 시연 신청' };
type ProductDemoProps = {
  locale?: string;
  onDemoTopic?: (topic: DemoTopic) => void;
};

type ShareLabels = typeof import('../../scripts/fire-safety-global/workload-calculator/en.json')['share'];
const shareLabels = import.meta.glob<ShareLabels>([
  '../../scripts/fire-safety-global/workload-calculator/*.json',
  '!../../scripts/fire-safety-global/workload-calculator/embed-copy.json',
], { eager: true, import: 'share' });

function SceneShare({ locale, topic, title }: { locale: string; topic: DemoTopic; title: string }) {
  const [status, setStatus] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const language = fireSafetyLanguages.find(item => item.code === locale);
  const labels = shareLabels[`../../scripts/fire-safety-global/workload-calculator/${locale}.json`];
  if (!language || !labels || locale === 'ko') return null;
  // Never expose incoming campaign parameters or other visitor data in shared links.
  const url = siteOrigin + language.path + '#sample-' + topic;
  const share = async (native: boolean) => {
    try {
      if (native) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setStatus(labels.copied);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      field.current?.select();
      setStatus(labels.manual);
    }
  };
  return <details className="fa-scene-share" data-tour-share
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
    onKeyDown={event => {
      if (event.key !== 'Escape') return;
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
    }}>
    <summary>{labels.summary}</summary>
    <div>
      <label>{labels.address}<input ref={field} dir="ltr" readOnly value={url} onFocus={e => e.target.select()} /></label>
      {typeof navigator.share === 'function' && <button type="button" onClick={() => share(true)}>{labels.native}</button>}
      <button type="button" onClick={() => share(false)}>{labels.copy}</button>
      <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`}>{labels.email}</a>
      <span role="status">{status}</span>
    </div>
  </details>;
}

function ProductScene({ copy, locale = 'ko', index, assigned, onAssign, onDemoTopic, sceneId, measure = false }: ProductDemoProps & {
  copy: ProductCopy;
  index: number;
  assigned: boolean;
  onAssign: () => void;
  sceneId: string;
  measure?: boolean;
}) {
  const { id, recordId } = scenarios[index];
  const scenario = copy[id];
  const topic = sceneTopics[id];
  const action = <>{getLandingCopy(locale)?.request ?? koreanActions[id]}<ArrowDown size={15} aria-hidden="true" /></>;
  const chat = useRef<HTMLDivElement>(null);
  const [chatStarted, setChatStarted] = useState(measure);

  useEffect(() => {
    if (measure || !chat.current) return;
    // Begin when this conversation is in view, including each natural-flow
    // mobile scene. The hidden height measurer must never start a conversation.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < .2) return;
      setChatStarted(true);
      observer.disconnect();
    }, { threshold: .2 });
    observer.observe(chat.current);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <article className={measure ? 'fa-product-measure-scene' : 'fa-product-scene'} data-scenario={index} id={sceneId} aria-labelledby={`fa-scenario-${index}`}>
      {!measure && <div className="fa-product-scene-heading">
        <h3>{scenario.topic}</h3><span>{scenario.label}</span>
      </div>}
      <div className="fa-product-screens">
        <div className="fa-chat-screen">
          <div className="fa-screen-label"><MessageSquare size={13} /> {copy.tenantView}</div>
          <div className="fa-chat-header">
            <div className="fa-chat-avatar"><BotMessageSquare size={20} /></div>
            <div><strong>{copy.chatTitle}</strong><span>{copy.chatPrompt}</span></div>
          </div>
          <div ref={chat} className="fa-chat-content" data-chat-started={chatStarted ? 'true' : 'false'} key={id}>
            <p className="fa-chat-date"><strong>{copy.ai}</strong>{scenario.aiRole}</p>
            <div className="fa-chat-user"><p>{scenario.question}</p><span>{copy.tenant}</span></div>
            <div className="fa-chat-answer-slot">
              <div className="fa-chat-typing" aria-hidden="true"><i /><i /><i /></div>
              <div className="fa-chat-bot"><div className="fa-bot-icon"><BotMessageSquare size={13} /></div><p>{scenario.answer}</p></div>
            </div>
            <div className="fa-chat-receipt">
              <CheckCheck size={15} />
              <div><strong>{scenario.status}</strong><span>{copy.requestNumber} <bdi dir="ltr">{recordId}</bdi></span></div>
            </div>
          </div>
          <div className="fa-chat-compose" aria-hidden="true"><span>{copy.placeholder}</span><Send size={14} /></div>
        </div>
        <div className="fa-screen-connector" aria-hidden="true"><ArrowRight size={18} /><ArrowDown size={18} /></div>
        <div className="fa-admin-screen">
          <div className="fa-screen-label"><ClipboardList size={13} /> {copy.adminView}</div>
          <div className="fa-admin-heading"><strong>{copy.adminTitle}</strong></div>
          <div className="fa-admin-nav"><span className="fa-admin-active">{copy.requests}</span><span>{copy.staff}</span><span>{copy.manual}</span></div>
          <div className="fa-admin-record" key={id}>
            <div className="fa-record-top"><span className="fa-record-id" dir="ltr">{recordId}</span><span className={`fa-record-status${assigned ? ' is-assigned' : ''}`}>{assigned ? copy.assignedStatus : scenario.status}</span></div>
            {measure ? <p className="fa-measure-record-title">{scenario.summary}</p> : <h3>{scenario.summary}</h3>}
            <dl>
              <div><dt>{copy.type}</dt><dd>{scenario.category}</dd></div>
              <div><dt>{copy.location}</dt><dd>{scenario.location}</dd></div>
              <div><dt>{copy.contact}</dt><dd><bdi dir="ltr">{incident.contact}</bdi> <small>{copy.mock}</small></dd></div>
            </dl>
            {index === 0 ? (
              <div className="fa-record-guide"><BookOpen size={15} /><span>{copy.guideNote}</span></div>
            ) : (
              <div className="fa-record-assignment">
                <span><UserRound size={13} /> {copy.staff}</span>
                <button type="button" onClick={onAssign} aria-pressed={assigned}>
                  {assigned ? <><Check size={13} /> {copy.assigned}</> : <>{copy.assign} <ChevronDown size={13} /></>}
                </button>
              </div>
            )}
            {assigned && <div className="fa-example-notice" role="status"><Bell size={13} /><span>{copy.notified}{id === 'handoff' && <> · {scenario.status}</>}</span></div>}
          </div>
          <p className="fa-admin-note"><UserRound size={15} /><span><strong>{copy.staff}</strong>{scenario.humanRole}</span></p>
        </div>
      </div>
      <div className="fa-product-explanation">
        <span>{scenario.followup}</span>
        {measure ? <span className="fa-scene-link">{action}</span> : (
          <DemoRequestButton className="fa-scene-link" source="product_demo" topic={topic}
            scenario={id} onOpen={() => onDemoTopic?.(topic)}>
            {action}
          </DemoRequestButton>
        )}
        {locale !== 'ko' && <SceneShare locale={locale} topic={topic} title={scenario.topic} />}
      </div>
    </article>
  );
}

const stickyQuery = '(min-width: 1100px) and (min-height: 750px)';

function getStickyTop(element: HTMLElement | null) {
  const inset = element ? Number.parseFloat(getComputedStyle(element).getPropertyValue('--fa-sticky-top')) : NaN;
  return Number.isFinite(inset) ? inset : 12;
}

export default function FireSafetyProductDemo({ locale = 'ko', onDemoTopic }: ProductDemoProps) {
  const copy = getProductCopy(locale);
  const rtl = locale === 'ar' || locale === 'he';
  const [active, setActive] = useState(0);
  const [viewportEligible, setViewportEligible] = useState(() => typeof window !== 'undefined' && window.matchMedia(stickyQuery).matches);
  const [tooTall, setTooTall] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [assigned, setAssigned] = useState([false, false, false]);
  const container = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const measurement = useRef<HTMLDivElement>(null);
  const chapters = useRef<(HTMLElement | null)[]>([]);
  const viewed = useRef(new Set<number>());
  const sticky = viewportEligible && !tooTall;

  useEffect(() => {
    const layoutMedia = window.matchMedia(stickyQuery);
    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateLayout = () => { setViewportEligible(layoutMedia.matches); setTooTall(false); };
    const updateMotion = () => setReducedMotion(motionMedia.matches);
    updateLayout();
    updateMotion();
    layoutMedia.addEventListener('change', updateLayout);
    motionMedia.addEventListener('change', updateMotion);
    window.addEventListener('resize', updateLayout);
    return () => {
      layoutMedia.removeEventListener('change', updateLayout);
      motionMedia.removeEventListener('change', updateMotion);
      window.removeEventListener('resize', updateLayout);
    };
  }, []);

  useEffect(() => {
    if (!sticky || !viewer.current || !measurement.current) return;
    const checkFit = () => {
      // The centered stage fills the viewport; only real product content counts
      // toward the fit check, including the tallest assigned state.
      const frame = viewer.current?.querySelector('.fa-product');
      const currentScene = frame?.querySelector('.fa-product-scene');
      const measuredScenes = measurement.current?.querySelectorAll('.fa-product-measure-scene');
      if (!frame || !currentScene || !measuredScenes?.length) return;
      const maximumSceneHeight = Math.max(...Array.from(measuredScenes as NodeListOf<HTMLElement>, scene => scene.getBoundingClientRect().height));
      const requiredHeight = frame.getBoundingClientRect().height - currentScene.getBoundingClientRect().height + maximumSceneHeight;
      if (requiredHeight > window.innerHeight - getStickyTop(container.current) - 24) {
        setTooTall(true);
      } else if (container.current) {
        // End the scroll track with the tallest real frame, rather than an
        // empty viewport after the final scene. This does not size the cards.
        const finalHeight = `${Math.ceil(requiredHeight)}px`;
        if (container.current.style.getPropertyValue('--fa-product-frame-height') !== finalHeight) {
          container.current.style.setProperty('--fa-product-frame-height', finalHeight);
        }
      }
    };
    const observer = new ResizeObserver(checkFit);
    observer.observe(viewer.current);
    const product = viewer.current.querySelector('.fa-product');
    if (product) observer.observe(product);
    measurement.current.querySelectorAll('.fa-product-measure-scene').forEach(scene => observer.observe(scene));
    checkFit();
    return () => observer.disconnect();
  }, [sticky, active, assigned]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = container.current?.getBoundingClientRect();
      if (!bounds || bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      const target = sticky ? getStickyTop(container.current) : window.innerHeight * .5;
      let next = 0;
      let nearest = Infinity;
      chapters.current.forEach((chapter, index) => {
        if (!chapter) return;
        const box = chapter.getBoundingClientRect();
        // Sticky chapters mark scene starts. Their shorter scroll distances
        // are independent of card height; natural-flow scenes keep centering.
        const distance = Math.abs(box.top + (sticky ? 0 : box.height / 2) - target);
        if (distance < nearest) { nearest = distance; next = index; }
      });
      setActive(current => current === next ? current : next);
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [sticky]);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting || entry.intersectionRatio < .2) return;
        const index = Number((entry.target as HTMLElement).dataset.scenario);
        if (!Number.isInteger(index) || viewed.current.has(index)) return;
        viewed.current.add(index);
        trackFireSafetyEvent('demo_scenario_view', { scenario: scenarios[index].id });
      });
    }, { threshold: .2 });
    container.current?.querySelectorAll('.fa-product-scene').forEach(scene => observer.observe(scene));
    return () => observer.disconnect();
  }, [sticky, active]);

  useEffect(() => {
    // Restore published #sample-* links after React mounts and after a short
    // viewport switches from a pinned chapter to the natural scene layout.
    const restoreScene = () => {
      const index = scenarios.findIndex(({ id }) => window.location.hash === '#sample-' + sceneTopics[id]);
      if (index < 0) return;
      onDemoTopic?.(sceneTopics[scenarios[index].id]);
      chapters.current[index]?.scrollIntoView({ behavior: 'instant', block: 'start' });
    };
    const frame = requestAnimationFrame(restoreScene);
    window.addEventListener('hashchange', restoreScene);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', restoreScene);
    };
  }, [sticky, onDemoTopic]);

  const jumpTo = (index: number) => {
    const topic = sceneTopics[scenarios[index].id];
    onDemoTopic?.(topic);
    history.replaceState(history.state, '', '#sample-' + topic);
    chapters.current[index]?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };
  const onStepKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) next = (index + 1) % scenarios.length;
    else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) next = (index + scenarios.length - 1) % scenarios.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = scenarios.length - 1;
    else return;
    event.preventDefault();
    document.getElementById(`fa-scenario-${next}`)?.focus({ preventScroll: true });
    jumpTo(next);
  };
  const toggleAssigned = (index: number) => setAssigned(current => current.map((value, position) => position === index ? !value : value));

  const header = <div className="fa-product-topline">
    <Building2 size={17} aria-hidden="true" />
    <span>{copy.building}</span><span className="fa-demo-tag">{copy.demo}</span>
  </div>;
  const navigation = <nav className="fa-product-tabs" aria-label={copy.nav}>
    {scenarios.map((item, index) => <button key={item.id} type="button" id={`fa-scenario-${index}`}
      aria-current={active === index ? 'step' : undefined}
      aria-controls={sticky ? 'fa-scenario-panel' : `fa-product-scene-${index}`}
      onClick={() => jumpTo(index)} onKeyDown={event => onStepKeyDown(event, index)}>
      {copy[item.id].topic}<span>{copy[item.id].label}</span>
    </button>)}
  </nav>;
  const caption = <div className="fa-product-caption"><span className="fa-caption-dot" />{copy.caption}</div>;

  return <div ref={container} className="fa-product-scroll" lang={locale} dir={rtl ? 'rtl' : 'ltr'} data-scenario={active} data-layout={sticky ? 'sticky' : 'natural'}
    role="group" aria-label={copy.label}>
    {sticky ? <>
      <div className="fa-product-scroll-track" aria-hidden="true">
        {scenarios.map((scenario, index) => <div className="fa-product-chapter" id={`fa-product-chapter-${index}`} key={scenario.id}
          ref={element => { chapters.current[index] = element; }} />)}
      </div>
      <div ref={viewer} className="fa-product-scroll-sticky">
        <div className="fa-product">
          {header}{navigation}
          <div key={scenarios[active].id} className="fa-product-scene-transition">
            <ProductScene copy={copy} locale={locale} index={active} assigned={assigned[active]}
              onDemoTopic={onDemoTopic} onAssign={() => toggleAssigned(active)} sceneId="fa-scenario-panel" />
          </div>
          {caption}
        </div>
        <div ref={measurement} className="fa-product-scroll-measure" aria-hidden="true" inert>
          {scenarios.map((scenario, index) => <div key={scenario.id}>
            <ProductScene copy={copy} locale={locale} index={index} assigned={index !== 0} onAssign={() => {}} sceneId={`fa-product-measure-${index}`} measure />
          </div>)}
        </div>
      </div>
    </> : <>
      <div className="fa-product-scroll-overview">{header}{navigation}{caption}</div>
      <div className="fa-product-scroll-natural">
        {scenarios.map((scenario, index) => <div className="fa-product fa-product-chapter" key={scenario.id}
          ref={element => { chapters.current[index] = element; }}>
          <ProductScene copy={copy} locale={locale} index={index} assigned={assigned[index]}
            onDemoTopic={onDemoTopic} onAssign={() => toggleAssigned(index)} sceneId={`fa-product-scene-${index}`} />
        </div>)}
      </div>
    </>}
  </div>;
}
