import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft, ArrowRight, BotMessageSquare, Building2, CalendarDays, Check, CheckCircle2,
  ChevronDown, ChevronRight, Ellipsis, Headphones, LoaderCircle, Mail, Pencil, Plus, X,
} from 'lucide-react';
import { appendDemoTopic, demoTopics, isGuideCase, topicCopy, type DemoTopic } from '../utils/fireSafetyDemoTopics';
import { referral } from '../utils/fireSafetyNavigation';
import { supabase } from '../supabase';
import FireSafetyInquiry, { CallbackLink } from './FireSafetyInquiry';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import { trackLeadConversion } from '../utils/leadAnalytics';
import {
  prepareDemoRequest, EMPTY_DEMO_FORM, validateDemoForm,
  type DemoFormErrors, type DemoFormValues, type DemoRole,
} from '../utils/fireSafetyDemo';
import { demoRequestCopy, type DemoRequestFormTranslation } from './fireSafetyDemoRequestCopy';
import { demoConversation } from './fireSafetyDemoConversation';
import priceFirstCopy from '../data/fireSafetyPriceFirst.json';
import clarificationCopy from '../data/fireSafetyClarify.json';
import { takeQuoteDraft } from '../utils/quoteDraft';
import './fire-safety-demo-form.css';

const steps = ['role', 'company', 'contact', 'review'] as const;
type Step = typeof steps[number];
type Answer = 'role' | 'company' | 'name' | 'email';
const roleIcons = { 'head-office': Building2, site: Headphones, other: Ellipsis };

export function DemoPrivacy({ translation, id }: { translation?: DemoRequestFormTranslation; id?: string }) {
  const privacy = (translation?.form ?? demoRequestCopy.ko).privacy;
  return (
    <details className="fa-form-privacy" id={id}>
      <summary>{privacy.title}<ChevronDown size={16} aria-hidden="true" /></summary>
      <dl>
        {privacy.rows.map(([term, description]) => (
          <div key={term}><dt>{term}</dt><dd>{description}</dd></div>
        ))}
        <div><dt>{privacy.contact}</dt><dd><a dir="ltr" href="mailto:bigplanner0799@gmail.com">bigplanner0799@gmail.com</a></dd></div>
      </dl>
    </details>
  );
}

export default function FireSafetyDemoRequestForm({
  locale = 'ko', translation, topic, onClose,
}: { locale?: string; translation?: DemoRequestFormTranslation; topic?: DemoTopic; onClose?: () => void } = {}) {
  const copy = translation?.form ?? demoRequestCopy.ko;
  const chat = demoConversation[locale];
  const tags = typeof window !== 'undefined' ? referral(window.location.search, locale) : undefined;
  const source = tags?.utm_source;
  const lightingCase = topic === 'repeat' && source === 'maintenance_request_form'
    && tags?.utm_content === locale.toLowerCase() + '_repeat_check';
  const guideCase = lightingCase || isGuideCase(locale, topic, source);
  const topics = topicCopy(locale, guideCase || topic === 'cooling' || topic === 'repeat' ? source : undefined);
  if (lightingCase) topics.repeat = clarificationCopy[locale as keyof typeof clarificationCopy].topic;
  // referral() validates the published campaign. Only its fixed source label
  // belongs in event properties, never the query or a visitor's answers.
  const attribution: Record<string, string> = source ? { source } : {};
  const [step, setStep] = useState<Step>('role');
  const [editing, setEditing] = useState<Answer>();
  const index = steps.indexOf(step);
  const [values, setValues] = useState<DemoFormValues>({ ...EMPTY_DEMO_FORM });
  const [errors, setErrors] = useState<DemoFormErrors>({});
  const [submitError, setSubmitError] = useState<'invalidRequest' | 'failedRequest' | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState<false | 'demo' | 'price-first'>(false);
  const previousStep = useRef(step);
  const bodyRef = useRef<HTMLDivElement>(null);
  const extrasRef = useRef<HTMLDetailsElement>(null);
  const startedRef = useRef(false);
  const validationTrackedRef = useRef(false);
  const busyRef = useRef(false);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const attemptRef = useRef<ReturnType<typeof prepareDemoRequest> | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // Korean quote links open the landing dialog. Other locales use their own request page.
    if (locale === 'ko' ? !onClose : onClose) return;
    const draft = takeQuoteDraft(locale);
    if (draft) setValues(current => ({ ...current, ...draft }));
  }, [locale, onClose]);

  useEffect(() => () => controllerRef.current?.abort(), []);
  useLayoutEffect(() => {
    // Let the page or dialog manage initial focus. Only move it on a reply or receipt.
    if (step === previousStep.current && !complete) return;
    previousStep.current = step;
    const body = bodyRef.current;
    if (!body || body.closest('dialog:not([open])')) return;
    body.scrollTop = 0;
    if (extrasRef.current && (values.buildingCount || values.interests)) extrasRef.current.open = true;
    body.querySelector<HTMLElement>('[data-step-focus]')?.focus();
  }, [step, complete]);

  function goTo(next: Step, edit?: Answer) {
    setStep(next);
    setEditing(edit);
    setErrors({});
    setSubmitError('');
  }

  function update<K extends keyof DemoFormValues>(key: K, value: DemoFormValues[K]) {
    if (!startedRef.current) {
      startedRef.current = true;
      trackFireSafetyEvent('demo_form_start', attribution);
    }
    setValues(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: undefined }));
    setSubmitError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyRef.current || step === 'role') return;
    const allErrors = validateDemoForm(values);
    // Validate only the current reply until the final, explicit submission.
    const nextErrors: DemoFormErrors = step === 'company' ? { company: allErrors.company }
      : step === 'contact' ? { name: allErrors.name, email: allErrors.email }
      : allErrors;
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.values(nextErrors).some(Boolean)) {
      if (!validationTrackedRef.current) {
        validationTrackedRef.current = true;
        trackFireSafetyEvent('demo_form_invalid', attribution);
      }
      if ((nextErrors.buildingCount || nextErrors.interests) && extrasRef.current) extrasRef.current.open = true;
      requestAnimationFrame(() => {
        bodyRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return;
    }
    if (step !== 'review') {
      goTo(editing ? 'review' : steps[index + 1]);
      return;
    }
    if (honeypotRef.current?.value) {
      setSubmitError('invalidRequest');
      return;
    }

    busyRef.current = true;
    setSubmitting(true);
    const controller = new AbortController();
    controllerRef.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 25000);
    try {
      const payload = prepareDemoRequest(values, attemptRef.current);
      attemptRef.current = payload;
      const { error } = await supabase
        .from('fire_safety_demo_requests')
        .insert(payload)
        .abortSignal(controller.signal);

      // Only this client's same immutable UUID/application can produce this conflict.
      const alreadySaved = error?.code === '23505' &&
        error.message.includes('fire_safety_demo_requests_pkey');
      if (error && !alreadySaved) throw error;

      setComplete(priceFirst ? 'price-first' : 'demo');
      setValues({ ...EMPTY_DEMO_FORM });
      attemptRef.current = null;
      trackFireSafetyEvent('demo_request_success', { ...attribution, role: payload.role,
        ...(priceFirst ? { scenario: 'price_first' } : {}),
      });
      trackLeadConversion({
        leadType: 'fire_safety_demo',
        leadSource: locale === 'ko' ? 'fire_safety_landing' : 'fire_safety_international',
        leadCategory: payload.role,
        language: locale,
      });
    } catch {
      setSubmitError('failedRequest');
      requestAnimationFrame(() => bodyRef.current?.querySelector<HTMLElement>('[role="alert"]')?.focus());
      trackFireSafetyEvent('demo_request_error', attribution);
    } finally {
      window.clearTimeout(timeout);
      controllerRef.current = null;
      busyRef.current = false;
      setSubmitting(false);
    }
  }

  function topicButton(id: DemoTopic, suggested = false) {
    const label = topics[id];
    const { included, next } = appendDemoTopic(values.interests, label);
    return (
      <button key={id} type="button" className="fa-topic-choice" data-topic={id}
        aria-label={included ? label : `${topics.add} · ${label}`}
        aria-controls="fa-demo-interests" aria-pressed={included}
        disabled={next === values.interests}
        onClick={() => {
          update('interests', next);
          if (extrasRef.current) extrasRef.current.open = true;
          const field = bodyRef.current?.querySelector<HTMLTextAreaElement>('#fa-demo-interests');
          if (field) requestAnimationFrame(() => {
            field.scrollTop = field.scrollHeight;
            field.scrollIntoView({ block: 'nearest' });
          });
        }}>
        {included ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
        <span>{suggested && !included && <small>{topics.add} · {copy.optional}</small>}{label}</span>
      </button>
    );
  }

  function fieldError(key: keyof DemoFormValues) {
    const error = errors[key];
    return error ? <p className="fa-form-error" id={`fa-demo-${key}-error`}>{translation?.errors[key] ?? error}</p> : null;
  }

  const fieldAttributes = (key: keyof DemoFormValues, hint?: string) => ({
    id: `fa-demo-${key}`,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': [hint, errors[key] && `fa-demo-${key}-error`].filter(Boolean).join(' ') || undefined,
  });

  // Keep the preference in the editable request itself. Editing or removing that
  // line must never re-add it at submission, and retrying must keep the same ID.
  const pricing = priceFirstCopy[locale as keyof typeof priceFirstCopy];
  const priceFirst = values.interests.split('\n', 1)[0] === pricing.preference;
  const withPrice = pricing.preference + (values.interests ? '\n' + values.interests : '');
  const noRoom = !priceFirst && withPrice.length > 1000;
  const preference = (topic === 'cost' || guideCase || priceFirst) && (
    <div className="fa-price-preference">
      <label className="fa-form-check" htmlFor="fa-price-first">
        <input id="fa-price-first" type="checkbox" autoComplete="off" checked={priceFirst}
          disabled={noRoom} aria-describedby="fa-price-first-note"
          onChange={e => update('interests', e.target.checked ? withPrice : values.interests.split('\n').slice(1).join('\n'))} />
        <span>{pricing.preference}</span>
      </label>
      <small id="fa-price-first-note">{copy.optional}{noRoom && <> · {copy.interests} <bdi>{values.interests.length} / {1000 - pricing.preference.length - 1}</bdi></>}</small>
    </div>
  );
  const role = copy.roles[values.role as DemoRole];
  const answers = [
    { key: 'role', step: 'role', label: copy.role, text: role },
    { key: 'company', step: 'company', label: copy.company, text: values.company.trim() },
    { key: 'name', step: 'contact', label: copy.name, text: values.name.trim() },
    { key: 'email', step: 'contact', label: translation ? copy.email : '이메일', text: values.email.trim() },
  ] as const;

  return (
    <div className="fa-request-form" lang={locale}>
      <div className="fa-form-heading">
        {!complete && index > 0 && (
          <button type="button" className="fa-form-back" aria-label={chat.back} disabled={submitting}
            onClick={() => goTo(steps[index - 1])}><ArrowLeft size={21} aria-hidden="true" /></button>
        )}
        <h2 id="fa-form-title">{copy.heading}</h2>
        {!complete && <span className="fa-form-count" dir="ltr">{index + 1} / {steps.length}</span>}
        {onClose && <button type="button" className="fa-form-close" aria-label={chat.close} onClick={onClose}>
          <X size={22} aria-hidden="true" />
        </button>}
      </div>
      {!complete && <div className="fa-form-progress" aria-hidden="true">
        <div style={{ width: `${100 * (index + 1) / steps.length}%` }} />
      </div>}

      <div className="fa-form-body" ref={bodyRef}>
        {complete ? (
          <div className="fa-form-success" data-step-focus tabIndex={-1} role="status">
            <CheckCircle2 size={46} aria-hidden="true" />
            <h3>{copy.successTitle}</h3>
            <p>{complete === 'price-first' ? pricing.receipt : copy.successText}</p>
            <a href="mailto:bigplanner0799@gmail.com"><Mail size={16} aria-hidden="true" /><span>{copy.emailLabel} <bdi>bigplanner0799@gmail.com</bdi></span></a>
            {onClose && <button className="fa-button" type="button" onClick={onClose}>{chat.close}</button>}
            <button className="fa-form-reset" type="button" onClick={() => {
              startedRef.current = false;
              validationTrackedRef.current = false;
              setComplete(false);
              goTo('role');
            }}>{copy.reset}</button>
          </div>
        ) : (
          <form method="post" onSubmit={submit} noValidate aria-busy={submitting}>
            <div className="fa-form-honeypot" aria-hidden="true">
              <label htmlFor="fa-demo-website">{copy.website}</label>
              <input ref={honeypotRef} id="fa-demo-website" name="website" tabIndex={-1} autoComplete="off" />
            </div>
            <fieldset disabled={submitting} className="fa-form-fields" key={step} aria-labelledby="fa-form-question">
              {(step === 'company' || step === 'contact') && (
                <button type="button" className="fa-form-reply" onClick={() => goTo(steps[index - 1])}>
                  <span className="sr-only">{chat.edit} </span>
                  <bdi>{answers[index - 1].text}</bdi><Pencil size={14} aria-hidden="true" />
                </button>
              )}
              {step === 'role' && preference}
              <div className="fa-form-question">
                <BotMessageSquare size={25} aria-hidden="true" />
                <p id="fa-form-question" tabIndex={-1} data-step-focus={step === 'role' || step === 'review' || undefined}>
                  {chat[step]}
                </p>
              </div>

              {step === 'role' && (
                <>
                  <div className="fa-form-roles">
                    {(Object.keys(roleIcons) as DemoRole[]).map(value => {
                      const Icon = roleIcons[value];
                      const selected = values.role === value;
                      return (
                        <button type="button" name="role" value={value} key={value} aria-pressed={selected}
                          onClick={() => {
                            update('role', value);
                            goTo(editing ? 'review' : 'company');
                          }}>
                          <Icon size={21} aria-hidden="true" />{copy.roles[value]}
                          {selected ? <Check size={19} aria-hidden="true" /> : <ChevronRight size={19} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                  <p className="fa-form-intro"><Mail size={16} aria-hidden="true" />{copy.introduction}</p>
                  <FireSafetyInquiry locale={locale} source="demo_role" />
                </>
              )}

              {step === 'company' && (
                <div className="fa-form-field">
                  <label htmlFor="fa-demo-company">{copy.company}</label>
                  <input {...fieldAttributes('company', translation && 'fa-demo-company-hint')} name="company" data-step-focus
                    autoComplete="organization" required maxLength={120} enterKeyHint="next"
                    placeholder={translation ? undefined : copy.companyPlaceholder} value={values.company}
                    onChange={e => update('company', e.target.value)} />
                  {translation && <p className="fa-form-hint" id="fa-demo-company-hint">{copy.companyPlaceholder}</p>}
                  {fieldError('company')}
                </div>
              )}

              {step === 'contact' && (
                <>
                  <div className="fa-form-field">
                    <label htmlFor="fa-demo-name">{copy.name}</label>
                    <input {...fieldAttributes('name')} name="name" data-step-focus={editing !== 'email' || undefined} autoComplete="name" required maxLength={80}
                      enterKeyHint="next" onKeyDown={event => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing && !values.email) {
                          event.preventDefault();
                          bodyRef.current?.querySelector<HTMLInputElement>('#fa-demo-email')?.focus();
                        }
                      }}
                      placeholder={copy.namePlaceholder} value={values.name} onChange={e => update('name', e.target.value)} />
                    {fieldError('name')}
                  </div>
                  <div className="fa-form-field">
                    <label htmlFor="fa-demo-email">{copy.email}</label>
                    <input {...fieldAttributes('email')} name="email" type="email" dir="ltr" autoComplete="email" inputMode="email" required maxLength={254}
                      data-step-focus={editing === 'email' || undefined} enterKeyHint="next"
                      placeholder={copy.emailPlaceholder} value={values.email} onChange={e => update('email', e.target.value)} />
                    {fieldError('email')}
                  </div>
                </>
              )}

              {(step === 'company' || step === 'contact') && (
                <button className="fa-button fa-form-next" type="submit">{chat.next}<ArrowRight size={19} aria-hidden="true" /></button>
              )}
              {step === 'company' && <FireSafetyInquiry locale={locale} source="demo_company" />}
              {step === 'contact' && locale === 'ko' && (
                <div className="fa-inquiry" data-source="demo_contact">
                  <div className="fa-inquiry-actions"><CallbackLink source="demo_contact" /></div>
                </div>
              )}

              {step === 'review' && (
                <>
                  <div className="fa-form-review">
                    {answers.map(answer => (
                      <button type="button" key={answer.key} onClick={() => goTo(answer.step, answer.key)}>
                        <span>{answer.label}</span><bdi>{answer.text}</bdi><Pencil size={15} aria-hidden="true" />
                        <span className="sr-only">{chat.edit}</span>
                      </button>
                    ))}
                  </div>
                  {preference}
                  {topic && !(priceFirst && topic === 'cost') && <div className="fa-topic-suggestion">{topicButton(topic, true)}</div>}
                  <details className="fa-form-extras fa-form-optional" ref={extrasRef}>
                    <summary><span>{chat.details} <small>({copy.optional})</small></span><ChevronDown size={18} aria-hidden="true" /></summary>
                    <div className="fa-form-field">
                      <label htmlFor="fa-demo-buildingCount">{copy.buildingCount}</label>
                      <input {...fieldAttributes('buildingCount')} name="buildingCount" inputMode="numeric"
                        placeholder={copy.buildingCountPlaceholder} value={values.buildingCount} onChange={e => update('buildingCount', e.target.value)} />
                      {fieldError('buildingCount')}
                    </div>
                    <div className="fa-form-field">
                      <label htmlFor="fa-demo-interests">{copy.interests}</label>
                      <div className="fa-topic-choices" role="group" aria-label={topics.add}>
                        {demoTopics.filter(id => id !== topic && !(priceFirst && id === 'cost')).map(id => topicButton(id))}
                      </div>
                      <textarea {...fieldAttributes('interests', 'fa-demo-interests-hint')} name="interests" rows={3} maxLength={1000}
                        placeholder={copy.interestsPlaceholder} value={values.interests} onChange={e => update('interests', e.target.value)} />
                      <p className="fa-form-hint" id="fa-demo-interests-hint">{copy.interestsHint}</p>
                      {fieldError('interests')}
                    </div>
                  </details>
                  <DemoPrivacy translation={translation} id={onClose ? undefined : 'demo-privacy'} />
                  <div className="fa-form-consent">
                    <label htmlFor="fa-demo-consent" className="fa-form-check">
                      <input {...fieldAttributes('consent')} name="consent" type="checkbox" required checked={values.consent} onChange={e => update('consent', e.target.checked)} />
                      <span>{copy.consent} <strong>{copy.consentRequired}</strong></span>
                    </label>
                    {fieldError('consent')}
                  </div>
                  {submitError && <div className="fa-form-submit-error" tabIndex={-1} role="alert">
                    <p>{copy[submitError]}</p><a dir="ltr" href="mailto:bigplanner0799@gmail.com">bigplanner0799@gmail.com</a>
                  </div>}
                  <button type="submit" className="fa-button fa-form-submit" disabled={submitting}>
                    {submitting ? <><LoaderCircle className="fa-form-spinner" size={18} aria-hidden="true" />{copy.submitting}</> : <><CalendarDays size={19} aria-hidden="true" />{copy.submit}</>}
                  </button>
                </>
              )}
              {Object.values(errors).some(Boolean) && <p className="sr-only" role="alert">{copy.validationSummary}</p>}
            </fieldset>
          </form>
        )}
      </div>
    </div>
  );
}
