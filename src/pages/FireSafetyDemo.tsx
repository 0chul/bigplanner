import { useLocation } from 'react-router-dom';
import { suggestedTopic } from '../utils/fireSafetyDemoTopics';
import { guideLink, requestLink } from '../utils/fireSafetyNavigation';
import resources from 'virtual:fire-safety-resources';
import { ArrowLeft, CalendarDays, CirclePlay } from 'lucide-react';
import FireSafetyHeader from '../components/FireSafetyHeader';
import FireSafetyDemoRequestForm from '../components/FireSafetyDemoRequestForm';
import { demoRequestCopy } from '../components/fireSafetyDemoRequestCopy';
import type { Language, LandingCopy } from '../data/fireSafetyLanding';
import { internationalDemoRequestCopy } from './fireSafetyInternationalRequestCopy';
import { DemoRequestButton } from '../components/FireSafetyDemoDialog';

const koreanVideo = {
  title: '방재실 AI 민원 도우미 시연 영상',
  description: '방재실에서 5층 공용 회의실 냉방 민원을 접수해 시설팀에 전달하고 다음 근무자에게 인계하는 과정을 27초 영상으로 확인하세요.',
  timelineTitle: '민원 처리 과정',
};

const koreanCaptions = [
  '5층 공용 회의실에서 냉방 민원이 들어옵니다.',
  '챗봇이 장소와 증상을 기록하고 민원을 접수합니다.',
  '방재실에서 DEMO-012의 담당자를 지정합니다.',
  '다음 근무자가 처리 내역과 담당자를 확인합니다.',
  '빅플래너파트너스 · 온라인 시연 신청',
];
const times = [0, 4.4, 9.8, 15.3, 21.4];
const media = resources.demoVideo;

export default function FireSafetyDemo({ language, page, copy }: {
  language: Language;
  page: 'request' | 'video';
  copy?: LandingCopy;
}) {
  const { code, label, path } = language;
  const { search } = useLocation();
  const topic = suggestedTopic(search);
  const example = topic && topic !== 'cost' ? '#sample-' + topic : '#product-demo';
  const labels = resources.links[code];
  const link = (url: string) => guideLink(url, search, code);
  const translation = internationalDemoRequestCopy[code];
  const video = copy?.watch ?? koreanVideo;
  const isRequest = page === 'request';
  const metadata = isRequest ? translation.page : video;
  return (
    <>
      <FireSafetyHeader {...{ language, page, copy }} title={metadata.title} description={metadata.description} />
      <main id="fa-main" tabIndex={-1} className="fa-container">
        <a className="fa-text-link fa-back" href={link(path)}><ArrowLeft size={18} aria-hidden="true" />{copy?.service ?? '방재실 AI 민원 도우미'}</a>
        {isRequest ? (
          <div className="fa-demo-grid" id="demo-request">
            <div className="fa-demo-intro">
              <h1>{translation.page.heading}</h1>
            </div>
            <FireSafetyDemoRequestForm topic={topic} locale={code} translation={translation} />
            <div className="fa-demo-intro fa-request-extra">
              <p>{translation.page.intro}</p>
              <a className="fa-text-link fa-request-example" href={link(path) + example}>{translation.page.example}</a>
              <a className="fa-text-link fa-request-back" href={link(language.videoPath)}><CirclePlay size={19} aria-hidden="true" />{translation.page.back}</a>
            </div>
          </div>
        ) : (
          <div className="fa-video-layout">
            <div className="fa-video-title">
              <h1>{copy?.demoTitle ?? '냉방 민원 접수부터 인수인계까지'}</h1>
              <p>{copy?.demoNote ?? '가상의 냉방 민원 사례를 담은 27초 시연 영상입니다. 한국어 자막을 제공합니다.'}</p>
            </div>
            <video controls playsInline preload="metadata" poster={media.thumbnail} src={media.content}
              width="1080" height="1920" aria-label={video.title} dir="ltr">
              <track kind="captions" default src={language.captions} srcLang={code} label={label} />
              <a href={media.content}>{copy?.videoFallback ?? '시연 영상 파일 열기'}</a>
            </video>
            <div className="fa-video-transcript">
              <h2>{video.timelineTitle}</h2>
              <ol>
                {(copy?.subtitles ?? koreanCaptions).map((text, index) => (
                  <li key={index}>
                    <time dateTime={`PT${times[index]}S`} dir="ltr">0:{String(Math.floor(times[index])).padStart(2, '0')}</time>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
              <DemoRequestButton className="fa-button" source="video">
                <CalendarDays size={18} aria-hidden="true" />{copy?.request ?? demoRequestCopy.ko.heading}
              </DemoRequestButton>
              <div className="fa-reference-links">
                {code === 'ko' && <a href={link(path) + '#callback-request'}>도입 비용을 전화로 문의하기</a>}
                <a className="fa-request-link" href={requestLink(language, search, true)}>{copy?.formAction ?? '시연 신청 페이지로 이동'}</a>
                <a id="captioned-video" href={labels.download.url} type="video/mp4" download>{labels.download.label}</a>
                <a href={link(language.handoverPath)}>{labels.handover}</a>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
