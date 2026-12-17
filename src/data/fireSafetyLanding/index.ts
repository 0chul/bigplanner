import type en from '../../../scripts/fire-safety-global/en.json';
import { fireSafetyLanguages } from '../../utils/fireSafetyLocales.js';

export type LandingCopy = typeof en;
export type Language = typeof fireSafetyLanguages[number];
export type PageKind = 'landing' | 'request' | 'video';

const translations = import.meta.glob<LandingCopy>('../../../scripts/fire-safety-global/*.json', { eager: true, import: 'default' });

export function getLandingCopy(code: string) {
  if (code === 'ko') return undefined;
  return translations[`../../../scripts/fire-safety-global/${code.toLowerCase()}.json`];
}

export function pagePath(language: Language, page: PageKind) {
  if (page === 'request') return language.requestPath;
  if (page === 'video') return language.videoPath;
  return language.path;
}
