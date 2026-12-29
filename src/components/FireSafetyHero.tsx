import { BotMessageSquare, CalendarDays, MessageCircleQuestion, MessagesSquare, Snowflake } from 'lucide-react';
import { FIRE_SAFETY_INCIDENT as incident } from '../data/fireSafetyStory';
import type { LandingCopy } from '../data/fireSafetyLanding';
import { getProductCopy } from '../data/fireSafetyProduct';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';
import { DemoRequestButton } from './FireSafetyDemoDialog';
import FireSafetyProposal from './FireSafetyProposal';
import { directoryLabels } from './DirectoryLanguageLinks';
import { demoRequestCopy } from './fireSafetyDemoRequestCopy';
import './fire-safety-hero.css';

export default function FireSafetyHero({ locale, copy }: { locale: string; copy?: LandingCopy }) {
  const product = getProductCopy(locale);
  const example = product.request;
  return (
    <section className="fa-intro" aria-labelledby="fa-intro-title">
      <div className="fa-container fa-intro-inner">
        <div className="fa-intro-copy">
          <p className="fa-intro-service"><BotMessageSquare aria-hidden="true" />{copy?.service ?? '방재실 AI 민원 도우미'}</p>
          <h1 id="fa-intro-title">
            {copy?.heading ?? <>반복 안내는 줄이고,<br />현장 점검에 집중하세요.</>}
          </h1>
          <p className="fa-intro-description">
            {copy?.intro ?? <>챗봇이 건물 매뉴얼에 따라 주차 문의에 답합니다.{' '}<br />
            냉난방 민원은 위치와 증상을 정리해 접수합니다.</>}
          </p>
          <div className="fa-intro-actions">
            <DemoRequestButton className="fa-button" source="hero">
              <CalendarDays size={19} aria-hidden="true" />{copy?.request ?? demoRequestCopy.ko.heading}
            </DemoRequestButton>
            <a className="fa-button fa-intro-preview" href="#product-demo" onClick={() => trackFireSafetyEvent('example_click', { source: 'hero' })}>
              <MessagesSquare size={20} aria-hidden="true" />{copy?.chat ?? '챗봇 대화 보기'}
            </a>
          </div>
          <div className="fa-intro-enquiries">
            <a className="fa-intro-pricing" href="#cost-inquiry"
              onClick={() => trackFireSafetyEvent('hero_cost_click', {source: 'hero'})}>
              <MessageCircleQuestion size={18} aria-hidden="true" />{directoryLabels[locale][1]}
            </a>
            <FireSafetyProposal locale={locale} source="/fire-safety-ai" demoLabel={copy?.request ?? demoRequestCopy.ko.heading} />
          </div>
        </div>

        <figure className="fa-intro-incident" aria-label={copy ? product.caption : '가상 민원 접수 예시'}>
          <div className="fa-intro-model">
            <img src="/images/fire-safety-meeting-room.webp" alt={copy ? example.summary : '냉방 민원이 들어온 5층 공용 회의실 단면'}
              width="1254" height="1254" fetchPriority="high" decoding="async" />
            <div className="fa-intro-pin" aria-hidden="true">
              <span><Snowflake size={17} />{copy ? example.location : '5층 공용 회의실'}</span>
            </div>
          </div>
          <figcaption className="fa-intro-dialog">
            <p className="fa-intro-question">{example.question}</p>
            <div className="fa-intro-response">
              <div className="fa-intro-sender">
                <BotMessageSquare size={20} aria-hidden="true" />
                <strong>{product.chatTitle}</strong>
                <small>{copy ? product.mock : '접수 예시'} <bdi>{incident.id}</bdi></small>
              </div>
              <p>{example.answer}</p>
            </div>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
