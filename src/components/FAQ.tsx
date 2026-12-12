import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ChevronDown, Search, X, ArrowRight, RotateCcw } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { faqCategories, filterFaqs, propTechFaqs as faqs, type FAQCategory } from '../data/faqData';
import {
  fireSafetyAdoptionPath, fireSafetyEnglishAdoptionPath, fireSafetyEnglishVideoPath, fireSafetyKoreanVideoPath,
} from '../utils/fireSafetyLocales.js';

interface FAQProps {
  initialCategory?: FAQCategory;
  surface?: 'white' | 'gray';
}

export default function FAQ({ initialCategory = 'all', surface = 'gray' }: FAQProps) {
  const { language } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<FAQCategory>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({ [faqs[0].id]: true });

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  // The API serves this same bundled list. Static pages can render it immediately.
  const filteredFaqs = useMemo(
    () => filterFaqs(language, selectedCategory, searchQuery),
    [language, selectedCategory, searchQuery],
  );
  const facilitiesOnly = selectedCategory === 'facilities' ||
    (filteredFaqs.length > 0 && filteredFaqs.every(item => item.category === 'facilities'));

  const toggleItem = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const allVisibleExpanded =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => Boolean(openIds[item.id]));

  const handleToggleAll = () => {
    if (allVisibleExpanded) {
      const next: Record<string, boolean> = { ...openIds };
      filteredFaqs.forEach((item) => {
        next[item.id] = false;
      });
      setOpenIds(next);
    } else {
      const next: Record<string, boolean> = { ...openIds };
      filteredFaqs.forEach((item) => {
        next[item.id] = true;
      });
      setOpenIds(next);
    }
  };

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
  };

  const faqSchema = useMemo(() => {
    if (faqs.length === 0) return null;
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: language,
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: language === 'ko' ? item.questionKo : item.questionEn,
        acceptedAnswer: {
          '@type': 'Answer',
          text: language === 'ko' ? item.answerKo : item.answerEn,
        },
      })),
    }).replaceAll('<', '\\u003c');
  }, [language]);

  const sectionBg = surface === 'white' ? 'bg-white' : 'bg-gray-50';

  return (
    <section
      id="faq"
      lang={language}
      aria-labelledby="faq-heading"
      className={`py-16 md:py-24 border-t border-gray-200 ${sectionBg}`}
    >
      {faqSchema && (
        <Helmet>
          <script type="application/ld+json">{faqSchema}</script>
        </Helmet>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Editorial Heading & Context */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase mb-3">
                Frequently Asked Questions
              </p>
              <h2
                id="faq-heading"
                className="text-3xl md:text-4xl font-bold text-gray-900 tracking-tight leading-tight text-balance"
              >
                {language === 'ko'
                  ? '프롭테크 서비스, 무엇이든 확인하세요'
                  : 'Clear Answers on Our Prop-Tech Services'}
              </h2>
              <p className="mt-4 text-sm sm:text-base text-gray-600 leading-relaxed">
                {language === 'ko'
                  ? '사업 타당성 분석, 공사 관리, 에스크로 계약과 방재실 AI 도입에 관해 자주 묻는 질문을 모았습니다.'
                  : 'Find answers about feasibility studies, project management, escrow contracts and facilities AI.'}
              </p>
            </div>

            {/* Quiet Unboxed Metadata */}
            <div className="pt-4 border-t border-gray-200 flex items-center gap-2 text-xs font-medium text-gray-500 tabular-nums">
              <span>
                {language === 'ko'
                  ? `총 ${faqs.length}개 핵심 질문`
                  : `${faqs.length} Key Questions`}
              </span>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
              {facilitiesOnly ? (
                <>
                  <h3 className="text-base font-bold text-gray-900">
                    {language === 'ko' ? '방재실 AI 도입을 검토하시나요?' : 'Considering facilities AI?'}
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {language === 'ko'
                      ? '회의실 냉방 민원을 접수하고 다음 근무자에게 인계하는 과정을 확인하세요.'
                      : 'See how a meeting room cooling request reaches the next shift.'}
                  </p>
                  <a href={language === 'ko' ? fireSafetyKoreanVideoPath : fireSafetyEnglishVideoPath}
                    className="block w-fit py-1 text-sm font-semibold text-blue-700 underline underline-offset-4">
                    {language === 'ko' ? '27초 시연 영상 보기' : 'Watch the 27-second demo'}
                  </a>
                  <a href={(language === 'ko' ? fireSafetyAdoptionPath : fireSafetyEnglishAdoptionPath) + '#compare-costs'}
                    className="block w-fit py-1 text-sm font-semibold text-blue-700 underline underline-offset-4">
                    {language === 'ko' ? '첫해 도입 견적 비교하기' : 'Compare first-year quotes'}
                  </a>
                </>
              ) : (
                <>
                  <h3 className="text-base font-bold text-gray-900">
                    {language === 'ko'
                      ? '프로젝트 맞춤 검토가 필요하신가요?'
                      : 'Need a Project-Specific Assessment?'}
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {language === 'ko'
                      ? '대상지 지번과 사업 목표를 남겨주시면 전담 PM이 1영업일 이내에 직접 안내해 드립니다.'
                      : 'Share your site address and goals, and a dedicated PM will respond within 1 business day.'}
                  </p>
                  <Link
                    to="/contact"
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                  >
                    <span>
                      {language === 'ko' ? '전담 PM 상담 신청' : 'Consult With a PM'}
                    </span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Right Column: Search, Category Filters & Accordion */}
          <div className="min-w-0 lg:col-span-8 space-y-6">
            {/* Filter & Search Toolbar */}
            <div className="space-y-4">
              {/* Search Box */}
              <div className="relative">
                <label htmlFor="faq-search-input" className="sr-only">
                  {language === 'ko' ? '자주 묻는 질문 검색' : 'Search FAQs'}
                </label>
                <Search
                  size={18}
                  aria-hidden="true"
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
                <input
                  id="faq-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    language === 'ko'
                      ? '방재실 AI, 에스크로, 감리 앱 검색'
                      : 'Search facilities AI, escrow, fees…'
                  }
                  className="w-full min-h-[48px] pl-11 pr-11 py-3 bg-white border border-gray-200 rounded-xl text-sm sm:text-base text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={language === 'ko' ? '검색어 지우기' : 'Clear search'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Segmented Category Filter + Expand/Collapse Control */}
              <div className="flex flex-col gap-3">
                <div
                  role="group"
                  aria-label={language === 'ko' ? 'FAQ 카테고리 필터' : 'FAQ category filter'}
                  className="flex flex-wrap items-center gap-1 p-1 bg-gray-100 border border-gray-200 rounded-xl"
                >
                  {faqCategories.map((cat) => {
                    const isActive = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-3 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          isActive
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {language === 'ko' ? cat.labelKo : cat.labelEn}
                      </button>
                    );
                  })}
                </div>

                {filteredFaqs.length > 0 && (
                  <div className="flex items-center justify-between sm:justify-end gap-4 text-xs sm:text-sm text-gray-600 shrink-0">
                    <span className="tabular-nums font-medium" role="status">
                      {language === 'ko'
                        ? `${filteredFaqs.length}개 표시`
                        : `${filteredFaqs.length} items`}
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleAll}
                      className="px-3 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold text-gray-700 hover:text-gray-900 hover:bg-gray-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      {allVisibleExpanded
                        ? language === 'ko'
                          ? '모두 접기'
                          : 'Collapse All'
                        : language === 'ko'
                        ? '모두 펼치기'
                        : 'Expand All'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Empty State */}
            {filteredFaqs.length === 0 && (
              <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center space-y-4">
                <div className="space-y-1.5">
                  <p role="status" className="text-base font-bold text-gray-900">
                    {language === 'ko'
                      ? '검색 조건과 일치하는 질문이 없습니다'
                      : 'No Matching Questions Found'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {language === 'ko'
                      ? '다른 키워드로 검색하거나 전체 카테고리를 선택해 보세요.'
                      : 'Try another keyword or reset the category filter.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw size={15} />
                  <span>{language === 'ko' ? '필터 초기화' : 'Reset Filters'}</span>
                </button>
              </div>
            )}

            {/* Accordion FAQ List */}
            {filteredFaqs.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-200">
                {filteredFaqs.map((item, idx) => {
                  const isOpen = Boolean(openIds[item.id]);
                  const buttonId = `faq-trigger-${item.id}`;
                  const panelId = `faq-panel-${item.id}`;
                  const displayIndex = String(idx + 1).padStart(2, '0');
                  const categoryLabel =
                    language === 'ko' ? item.categoryLabelKo : item.categoryLabelEn;
                  const question =
                    language === 'ko' ? item.questionKo : item.questionEn;
                  const answer =
                    language === 'ko' ? item.answerKo : item.answerEn;
                  const takeaway =
                    language === 'ko' ? item.keyTakeawayKo : item.keyTakeawayEn;
                  const relatedPath = language === 'en' ? item.relatedPathEn ?? item.relatedPath : item.relatedPath;
                  const relatedLabel =
                    language === 'ko' ? item.relatedLabelKo : item.relatedLabelEn;

                  return (
                    <div key={item.id} className="px-4 sm:px-8">
                      <h3>
                        <button
                          id={buttonId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleItem(item.id)}
                          className="w-full py-6 min-h-[56px] text-left flex items-start justify-between gap-6 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-lg"
                        >
                          <span className="space-y-1.5 flex-1 min-w-0">
                            <span className="flex items-center gap-2 text-xs font-medium text-gray-500 tabular-nums">
                              <span className="font-mono font-semibold text-gray-700">
                                {displayIndex}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-blue-600 font-semibold">
                                {categoryLabel}
                              </span>
                            </span>
                            <span data-faq-question className="block text-base sm:text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors leading-snug">
                              {question}
                            </span>
                          </span>

                          <span
                            aria-hidden="true"
                            className={`mt-1 w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform duration-200 ${
                              isOpen
                                ? 'rotate-180 bg-gray-900 text-white'
                                : 'bg-gray-100 text-gray-600 group-hover:bg-gray-200'
                            }`}
                          >
                            <ChevronDown size={18} />
                          </span>
                        </button>
                      </h3>

                      <div id={panelId} hidden={!isOpen} aria-labelledby={buttonId} className="pb-6 pt-1 space-y-4">
                        <p className="text-sm sm:text-base text-gray-700 leading-relaxed">
                          {answer}
                        </p>

                        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <p className="text-xs sm:text-sm text-gray-600">
                            <span className="font-bold text-gray-900 mr-1.5">
                              {language === 'ko' ? '핵심 요약:' : 'Key Point:'}
                            </span>
                            {takeaway}
                          </p>

                          {relatedPath && relatedLabel && (
                            <Link
                              to={relatedPath}
                              reloadDocument={item.category === 'facilities'}
                              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 transition-colors sm:shrink-0"
                            >
                              <span>{relatedLabel}</span>
                              <ArrowRight size={14} aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
