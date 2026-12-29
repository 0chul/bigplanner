import { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CalendarDays, Check, ChevronDown, Globe2, Menu, X } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import { fireSafetyLanguages, siteOrigin } from '../utils/fireSafetyLocales.js';
import { type LandingCopy, type Language, type PageKind, pagePath } from '../data/fireSafetyLanding';
import { DemoRequestButton } from './FireSafetyDemoDialog';
import { demoRequestCopy } from './fireSafetyDemoRequestCopy';
import SEO from './SEO';
import { useLocation } from 'react-router-dom';
import { campaignQuery } from './FireSafetyRequestLanguages';
import { guideLink } from '../utils/fireSafetyNavigation';
import { fireSafetyCanonicalUrl } from '../utils/fireSafetyLanding';
import { fireSafetyProductStructuredData } from '../utils/fireSafetyStructuredData.js';
import resources from 'virtual:fire-safety-resources';

type HeaderProps = {
  language: Language;
  page: PageKind;
  copy?: LandingCopy;
  faqs?: { q: string; a: string }[];
  process?: { title: string; text: string }[];
  title: string;
  description: string;
};

const sections = ['workflow', 'product-demo', 'benefits', 'case-study', 'process'];
const koreanNav = ['민원 처리 과정', '챗봇 대화', '도입 효과', '구축 사례', '비용·절차'];

export default function FireSafetyHeader({ language, page, copy, title, description, faqs, process }: HeaderProps) {
  const [open, setOpen] = useState<'languages' | 'menu' | null>(null);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const languageButton = useRef<HTMLButtonElement>(null);
  const { code, label, path, direction = 'ltr' } = language;
  const { search } = useLocation();
  const landing = page === 'landing';
  const koreanLanding = landing && code === 'ko';
  const url = koreanLanding ? fireSafetyCanonicalUrl : siteOrigin + pagePath(language, page);
  const image = siteOrigin + (koreanLanding ? '/images/fire-safety-organic-og.jpg'
    : '/fire-safety-ai/previews/' + (page === 'video' ? 'video-' : 'product-') + code.toLowerCase() + '.jpg');
  const imageAlt = page === 'video' ? title + ' · 0:27 · ' + label : title;
  const video = resources.demoVideo;
  const schema = page === 'request' ? null : landing
    ? fireSafetyProductStructuredData({
      ...language, url, title, description, image, faqs, steps: process, howToName: copy?.nav[4], videoMeta: undefined,
    })
    : JSON.stringify({
      '@context': 'https://schema.org', '@type': 'VideoObject', name: title, description,
      thumbnailUrl: siteOrigin + video.thumbnail, contentUrl: siteOrigin + video.content,
      duration: 'PT' + video.duration + 'S', uploadDate: video.uploadDate, inLanguage: 'ko',
      caption: { '@type': 'MediaObject', contentUrl: siteOrigin + language.captions, encodingFormat: 'text/vtt', inLanguage: code },
    }).replaceAll('<', '\\u003c');
  useLayoutEffect(() => {
    if (!schema) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = schema;
    document.head.appendChild(script);
    return () => script.remove();
  }, [schema]);

  const languagePath = (item: Language) => {
    if (page !== 'request') return guideLink(pagePath(item, page), search, item.code);
    return (item.code === 'ko' ? item.path : item.requestPath) + campaignQuery(search, item.code) + (item.code === 'ko' ? '#demo-request' : '');
  };
  const nav = copy?.nav ?? koreanNav;
  const request = copy?.request ?? demoRequestCopy.ko.heading;
  const chooseLanguage = copy?.navLabel ?? '언어 선택';

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(null);
      (open === 'languages' ? languageButton : menuButton).current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const sectionLinks = (mobile: boolean) => nav.map((text, index) => (
    <a key={sections[index]} href={`#${sections[index]}`} onClick={() => setOpen(null)}>
      {text}{mobile && <ArrowUpRight size={15} aria-hidden="true" />}
    </a>
  ));

  return (
    <>
      <SEO title={title} description={description} url={url}
        name="BIGPLANNER PARTNERS" type={page === 'video' ? 'video.other' : 'website'} locale={language.locale}
        keywords={code === 'ko' ? '방재실 AI 민원 도우미, 건물관리 AI 챗봇, 시설관리 민원 접수, 방재실 인수인계' : ''} image={image} />
      <Helmet>
        <html lang={code} dir={direction} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={imageAlt} />
        <meta name="twitter:image:alt" content={imageAlt} />
        {page !== 'request' && <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />}
        {page !== 'request' && <meta name="author" content="BIGPLANNER PARTNERS" />}
        {page !== 'request' && <link rel="describedby" href={siteOrigin + '/llms.txt'} />}
        {page !== 'request' && <link rel="alternate" type="text/plain" href={siteOrigin + '/llms-full.txt'} />}
        {page !== 'request' && <link rel="alternate" type="application/rss+xml" title={resources.links[code].library + ' RSS'} href={siteOrigin + language.feedPath} />}
        {page === 'request' && <meta name="robots" content="noindex, follow" />}
        {page !== 'request' && fireSafetyLanguages.map(item => (
          <link key={item.code} rel="alternate" hrefLang={item.code} href={siteOrigin + pagePath(item, page)} />
        ))}
        {page !== 'request' && <link rel="alternate" hrefLang="x-default"
          href={siteOrigin + pagePath(fireSafetyLanguages.find(item => item.code === 'en')!, page)} />}
      </Helmet>
      <a className="fa-skip-link" href="#fa-main">{copy?.skip ?? '본문으로 바로가기'}</a>
      <header className="fa-header" ref={header}>
        <div className="fa-container fa-header-inner">
          <a href={landing ? '#fa-main' : guideLink(path, search, code)} className="fa-brand" onClick={() => setOpen(null)}
            aria-label={copy?.service ?? '방재실 AI 민원 도우미 첫 화면'}>
            <span className="fa-brand-logo"><img src="/images/bigplanner-logo.png" width="280" height="33" alt="BIGPLANNER PARTNERS" /></span>
          </a>
          {landing && <nav className="fa-desktop-nav" aria-label={copy?.service ?? '서비스 메뉴'}>{sectionLinks(false)}
            {code === 'ko' && <a href={guideLink(language.resourcesPath, search, code)}>자료실</a>}
          </nav>}
          <div className="fa-header-actions">
            <div className="fa-languages">
              <button type="button" className="fa-language-toggle" ref={languageButton}
                aria-label={`${chooseLanguage} · ${label}`} aria-expanded={open === 'languages'}
                aria-controls="fa-languages" onClick={() => setOpen(open === 'languages' ? null : 'languages')}>
                <Globe2 size={18} aria-hidden="true" />
                <span>{label}</span><bdi>{code === 'zh-Hant' ? '繁中' : code.toUpperCase()}</bdi>
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {open === 'languages' && (
                <nav className="fa-language-list" id="fa-languages" aria-label={chooseLanguage}>
                  {fireSafetyLanguages.map(item => (
                    <a key={item.code} href={languagePath(item)} hrefLang={item.code} lang={item.code}
                      aria-current={item.code === code ? 'page' : undefined}
                      onClick={event => {
                        if (item.code === code) { event.preventDefault(); languageButton.current?.focus(); }
                        setOpen(null);
                      }}>
                      <bdi>{item.label}</bdi>{item.code === code && <Check size={16} aria-hidden="true" />}
                    </a>
                  ))}
                </nav>
              )}
            </div>
            {page !== 'request' && <DemoRequestButton className="fa-button fa-button-small fa-header-cta"
              source="header" onOpen={() => setOpen(null)}>{request}</DemoRequestButton>}
            {landing && <button ref={menuButton} type="button" className="fa-menu-toggle"
              aria-label={open === 'menu' ? copy?.close ?? '메뉴 닫기' : copy?.menu ?? '메뉴 열기'}
              aria-expanded={open === 'menu'} aria-controls="fa-mobile-menu"
              onClick={() => setOpen(open === 'menu' ? null : 'menu')}>
              {open === 'menu' ? <X size={23} /> : <Menu size={23} />}
            </button>}
          </div>
        </div>
        {open === 'menu' && <nav id="fa-mobile-menu" className="fa-mobile-menu" aria-label={copy?.service ?? '모바일 서비스 메뉴'}>
          {sectionLinks(true)}
          {code === 'ko' && <a href="#callback-request" onClick={() => setOpen(null)}>전화 상담 요청<ArrowUpRight size={15} aria-hidden="true" /></a>}
          <a href={guideLink(language.resourcesPath, search, code)}>{resources.links[code].library}</a>
          <DemoRequestButton source="mobile_menu" onOpen={() => {
            menuButton.current?.focus({ preventScroll: true });
            setOpen(null);
          }}>
            {request}<CalendarDays size={17} aria-hidden="true" />
          </DemoRequestButton>
          <a href="https://bigplanner.co.kr/">{copy ? 'BIGPLANNER PARTNERS' : 'BIGPLANNER 홈페이지'}</a>
        </nav>}
      </header>
    </>
  );
}
