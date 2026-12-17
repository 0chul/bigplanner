import { demoRequestCopy, englishDemoFieldErrors, type DemoRequestFormTranslation } from '../components/fireSafetyDemoRequestCopy';
import ar from '../components/fireSafetyDemoRequestLocales/ar.json';
import da from '../components/fireSafetyDemoRequestLocales/da.json';
import de from '../components/fireSafetyDemoRequestLocales/de.json';
import es from '../components/fireSafetyDemoRequestLocales/es.json';
import fi from '../components/fireSafetyDemoRequestLocales/fi.json';
import fr from '../components/fireSafetyDemoRequestLocales/fr.json';
import he from '../components/fireSafetyDemoRequestLocales/he.json';
import is from '../components/fireSafetyDemoRequestLocales/is.json';
import it from '../components/fireSafetyDemoRequestLocales/it.json';
import ja from '../components/fireSafetyDemoRequestLocales/ja.json';
import nb from '../components/fireSafetyDemoRequestLocales/nb.json';
import nl from '../components/fireSafetyDemoRequestLocales/nl.json';
import pt from '../components/fireSafetyDemoRequestLocales/pt.json';
import sv from '../components/fireSafetyDemoRequestLocales/sv.json';
import zhHant from '../components/fireSafetyDemoRequestLocales/zh-hant.json';

type DemoRequestTranslation = DemoRequestFormTranslation & {
  page: { title: string; description: string; back: string; example: string; heading: string; intro: string };
};

export const internationalDemoRequestCopy: Readonly<Record<string, DemoRequestTranslation>> = {
  en: {
    page: {
      title: 'Request a tenant services chatbot demo | BigPlanner Partners',
      description: 'Schedule an online demo to see how the chatbot answers tenant questions and helps your team track maintenance requests across shifts.',
      back: 'Watch the 27-second video',
      example: 'Try an interactive example',
      heading: 'See how it would work in your building',
      intro: 'We’ll walk through a tenant request from the first message to the next shift, then talk about how your team handles similar issues. The preview video is in Korean with English captions.',
    },
    form: demoRequestCopy.en,
    errors: englishDemoFieldErrors,
  },
  ar, da, de, es, fi, fr, he, is, it, ja, nb, nl, pt, sv, 'zh-Hant': zhHant,
};
