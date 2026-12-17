import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown, Bell, BookOpen, Building2, Check, CheckCheck, ChevronRight, PauseCircle,
  ClipboardList, MessageSquare, MessagesSquare, Snowflake, UserRound, UserRoundCheck,
} from 'lucide-react';
import { FIRE_SAFETY_INCIDENT as incident } from '../data/fireSafetyStory';
import { getWorkflow, type Workflow, type WorkflowCopy } from '../data/fireSafetyWorkflow';
import FireSafetyHandoffArt from './FireSafetyHandoffArt';
import FireSafetyRecordArt from './FireSafetyRecordArt';
import './fire-safety-scroll-story.css';
import './fire-safety-manual-art.css';

const stageIcons = [MessagesSquare, BookOpen, UserRoundCheck, ClipboardList];

function StoryArt({ stage, story }: { stage: number; story: Workflow }) {
  if (stage === 0) return (
    <div className="fa-story-art">
      <img src={incident.image} alt={story.buildingAlt} loading="lazy" decoding="async" />
      <div className="fa-story-floor">
        <span>{story.floorNumber ?? <Snowflake size={19} aria-hidden="true" />}</span>
        <div><strong>{story.floorTitle}</strong><small>{story.floorDetail}</small></div>
      </div>
    </div>
  );
  if (stage === 1) return (
    <div className="fa-story-art fa-story-manual-art" role="img"
      aria-label={story.manualAlt}>
      <div className="fa-manual-sheet" aria-hidden="true">
        <div className="fa-manual-imprint"><BookOpen size={17} strokeWidth={1.6} />{story.manual}</div>
        <strong className="fa-manual-heading">{story.product.request.topic}</strong>
        <div className="fa-manual-clause"><span>{story.instruction}</span></div>
        <div className="fa-manual-ruling"><i /><i /></div>
      </div>
    </div>
  );
  if (stage === 2) return <FireSafetyHandoffArt story={story} />;
  return <FireSafetyRecordArt story={story} />;
}

function IncidentPanel({ stage, story, mobile = false }: { stage: number; story: Workflow; mobile?: boolean }) {
  const { product, steps } = story;
  const { request } = product;
  const StageIcon = stageIcons[stage];
  return (
    <figure className={`fa-story-panel${mobile ? ' fa-story-panel-mobile' : ''}`} data-stage={stage}
      aria-label={story.panelLabel(steps[stage].label)}>
      <div className="fa-story-casebar">
        <span><Building2 size={17} aria-hidden="true" />{product.building}</span>
        <strong dir="ltr">{incident.id}</strong>
      </div>
      <StoryArt stage={stage} story={story} />
      <div className="fa-story-panel-body" key={stage}>
        <div className="fa-story-panel-label" data-role={steps[stage].role}><StageIcon size={17} aria-hidden="true" /><span>{steps[stage].role}</span></div>
        {stage === 0 && (
          <div className="fa-story-reception">
            <div className="fa-story-message"><MessageSquare size={18} aria-hidden="true" /><p>{request.question}</p></div>
            <dl className="fa-story-fields">
              <div><dt>{product.type}</dt><dd>{request.category}</dd></div>
              <div><dt>{story.intakeLocation}</dt><dd>{request.location}</dd></div>
              <div><dt>{product.contact}</dt><dd dir="ltr">{incident.contact}</dd></div>
            </dl>
            <div className="fa-story-summary"><small>{story.next}</small><p>{story.nextAction}</p></div>
            <div className="fa-story-status"><CheckCheck size={17} aria-hidden="true" /><span>{story.received}</span></div>
          </div>
        )}
        {stage === 1 && (
          <div className="fa-story-manual">
            <div className="fa-story-ai-answer" data-testid="fa-story-ai-answer">
              <p>{story.answer}</p>
              <span className="fa-story-source"><BookOpen size={14} aria-hidden="true" />{story.source}</span>
            </div>
            <dl className="fa-story-context">
              <div><dt>{story.checkLocation}</dt><dd>{story.room}</dd></div>
              <div><dt>{story.issue}</dt><dd>{story.detail}</dd></div>
            </dl>
            <div className="fa-story-human-check"><UserRound size={18} aria-hidden="true" /><div className="fa-story-human-roles"><p><strong>{story.manager}</strong><span>{story.assignAction}</span></p><p><strong>{story.technician}</strong><span>{story.siteAction}</span></p></div></div>
          </div>
        )}
        {stage === 2 && (
          <div className="fa-story-assignment">
            <p className="fa-story-same-card"><span><bdi>{incident.id}</bdi> · {story.sameCard}</span>{request.question}</p>
            <dl className="fa-story-context">
              <div><dt>{story.assignedLocation}</dt><dd>{story.room}</dd></div>
              <div><dt>{product.type}</dt><dd>{request.category}</dd></div>
              <div><dt>{product.contact}</dt><dd dir="ltr">{incident.contact}</dd></div>
            </dl>
            <div className="fa-story-assignee"><span className="fa-story-assignee-icon"><UserRound size={23} aria-hidden="true" /></span><div><small>{story.assigned}</small><strong>{story.technician}</strong></div><Check size={18} aria-hidden="true" /></div>
            <div className="fa-story-status"><Bell size={16} aria-hidden="true" /><span>{story.sent}</span></div>
          </div>
        )}
        {stage === 3 && (
          <div className="fa-story-history">
            <strong className="fa-story-issue-title"><bdi>{incident.id}</bdi> · {story.historyTitle}</strong>
            <ol>
              {story.history.map(([title, detail], index) => (
                <li key={title}><span><Check size={13} aria-hidden="true" /></span><div><strong>{title}</strong><small>{detail}</small></div><em>0{index + 1}</em></li>
              ))}
            </ol>
            <div className="fa-story-summary"><small>{story.remaining}</small><p>{story.remainingAction}</p></div>
          </div>
        )}
      </div>
      {!mobile && <div className="fa-story-panel-footer">
        <span className="fa-story-step-count" dir="ltr">0{stage + 1} / 04</span>
        <div className="fa-story-progress" aria-hidden="true">{steps.map((step, index) => <i key={step.id} data-complete={index <= stage} />)}</div>
        <div className="fa-story-scroll-cue" aria-hidden="true"><ArrowDown size={24} /></div>
      </div>}
    </figure>
  );
}

export default function FireSafetyScrollStory({ locale = 'ko', copy }: { locale?: string; copy?: WorkflowCopy }) {
  const story = getWorkflow(locale, copy);
  const { steps } = story;
  const [activeStep, setActiveStep] = useState(0);
  const [systemReduced, setSystemReduced] = useState(false);
  const [userReduced, setUserReduced] = useState(false);
  const section = useRef<HTMLElement>(null);
  const chapters = useRef<(HTMLElement | null)[]>([]);
  const reduced = systemReduced || userReduced;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystemReduced(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    let scheduledFrame = 0;
    const updateStep = () => {
      scheduledFrame = 0;
      const sectionBounds = section.current?.getBoundingClientRect();
      if (!sectionBounds || sectionBounds.bottom <= 0 || sectionBounds.top >= window.innerHeight) return;
      const viewportCenter = window.innerHeight * 0.48;
      let closest = 0;
      let smallestDistance = Infinity;
      chapters.current.forEach((chapter, index) => {
        if (!chapter) return;
        const bounds = chapter.getBoundingClientRect();
        const distance = Math.abs(bounds.top + bounds.height / 2 - viewportCenter);
        if (distance < smallestDistance) { smallestDistance = distance; closest = index; }
      });
      setActiveStep(current => current === closest ? current : closest);
    };
    const scheduleUpdate = () => {
      if (!scheduledFrame) scheduledFrame = window.requestAnimationFrame(updateStep);
    };
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    scheduleUpdate();
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (scheduledFrame) window.cancelAnimationFrame(scheduledFrame);
    };
  }, []);

  const jumpTo = (index: number) => {
    const chapter = chapters.current[index];
    if (!chapter) return;
    // Keep the start of the sticky panel and long mobile chapters in view.
    const alignStart = index === 0 || chapter.offsetHeight > window.innerHeight;
    chapter.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: alignStart ? 'start' : 'center' });
  };

  return (
    <section ref={section} className="fa-scroll-story" id="workflow" data-localized={locale !== 'ko'} data-step={activeStep} data-reduced={reduced}
      aria-labelledby="fa-story-title">
      <div className="fa-story-toolbar">
        <nav className="fa-container fa-story-nav" aria-label={story.nav}>
          {steps.map((step, index) => {
            const Icon = stageIcons[index];
            return (
              <button type="button" key={step.id} aria-current={activeStep === index ? 'step' : undefined}
                aria-controls={step.id} onClick={() => jumpTo(index)}>
                <Icon className="fa-story-nav-icon" strokeWidth={1.65} aria-hidden="true" />
                <span>{step.label}<small>{step.summary}</small></span>
                {index < steps.length - 1 && <ChevronRight className="fa-story-next" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>
      </div>
      <div className="fa-container">
        <header className="fa-story-heading">
          <h2 id="fa-story-title">{story.heading}</h2>
          <p>{story.intro}</p>
          <div className="fa-story-settings">
            <small className="fa-story-disclosure">{story.product.caption}</small>
            <button className="fa-story-reduce" type="button" aria-pressed={reduced} disabled={systemReduced}
              onClick={() => setUserReduced(current => !current)}>
              <PauseCircle size={16} aria-hidden="true" />{reduced ? story.motionOn : story.motion}
            </button>
          </div>
        </header>
        <div className="fa-story-layout">
          <div className="fa-story-chapters">
            {steps.map((step, index) => (
              <article id={step.id} key={step.id} className="fa-story-chapter" data-step={index}
                ref={element => { chapters.current[index] = element; }}>
                <div className="fa-story-chapter-copy">
                  <p className="fa-story-stage"><span>0{index + 1}</span>{step.label}</p>
                  <h3>{step.title[0]}{step.title[1] && <><br />{step.title[1]}</>}</h3>
                  <p className="fa-story-chapter-description">{step.description}</p>
                  <div className="fa-story-takeaway"><Check size={19} aria-hidden="true" /><p>{step.takeaway}</p></div>
                </div>
                <IncidentPanel stage={index} story={story} mobile />
              </article>
            ))}
          </div>
          <aside className="fa-story-sticky" aria-label={story.aside}>
            <IncidentPanel stage={activeStep} story={story} />
          </aside>
        </div>
      </div>
    </section>
  );
}
