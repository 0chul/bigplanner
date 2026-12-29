import SEO from '../components/SEO';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Philosophy from '../components/Philosophy';
import CoreValues from '../components/CoreValues';
import Services from '../components/Services';
import Projects from '../components/Projects';
import FAQ from '../components/FAQ';
import ContactCTA from '../components/ContactCTA';
import Footer from '../components/Footer';
import { useLanguage } from '../contexts/LanguageContext';

export default function Home() {
  const { language } = useLanguage();

  return (
    <div className="min-h-screen bg-white font-sans text-gray-900">
      <SEO 
        title={language === 'ko' ? '홈 | 빅플래너파트너스' : 'Home | BIGPLANNER PARTNERS'}
        description={language === 'ko' ? "빅플래너파트너스의 부동산 개발 기획, 건설 PM과 건물 운영 서비스를 살펴보세요. 방재실 AI 챗봇의 입주사 민원 접수와 교대 인계 과정도 확인할 수 있습니다." : "Explore BigPlanner Partners’ property development and construction management services. See how our facilities AI chatbot records tenant requests and supports shift handovers."}
        keywords={language === 'ko' ? "빅플래너파트너스, 프롭테크, 부동산, 공간 가치, 방재실 AI 챗봇" : "BIGPLANNER PARTNERS, Proptech, Real Estate, Space Value, Facilities AI chatbot"}
        url="https://bigplanner.co.kr/"
        image="https://injrbniytgtubemniaps.supabase.co/storage/v1/object/public/bigplanner/logo.png"
      />
      <Helmet>
        <script type="application/ld+json">
          {`
            [
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                "name": "${language === 'ko' ? '빅플래너파트너스' : 'BIGPLANNER PARTNERS'}",
                "url": "https://bigplanner.co.kr",
                "logo": "https://injrbniytgtubemniaps.supabase.co/storage/v1/object/public/bigplanner/logo.png",
                "sameAs": ["https://blog.naver.com/bigplannerpartners"],
                "description": "${language === 'ko' ? '부동산과 공간 가치를 높이는 프롭테크 기업, 빅플래너파트너스입니다.' : 'BIGPLANNER PARTNERS, a proptech company that enhances real estate and space value.'}"
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                "name": "${language === 'ko' ? '빅플래너파트너스' : 'BIGPLANNER PARTNERS'}",
                "url": "https://bigplanner.co.kr"
              }
            ]
          `}
        </script>
      </Helmet>
      <Navbar />
      <main>
        <Hero />
        <Philosophy />
        <CoreValues />
        <Services />
        <Projects />
        <FAQ surface="white" />
        <ContactCTA facilitiesFrom="home" />
      </main>
      <Footer />
    </div>
  );
}
