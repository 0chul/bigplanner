import { FIRE_SAFETY_INCIDENT } from '../fireSafetyStory';
import ko from './ko';
import en from './en.json';
import de from './de.json';
import fr from './fr.json';
import ja from './ja.json';
import zhHant from './zh-Hant.json';
import ar from './ar.json';
import nb from './nb.json';
import da from './da.json';
import nl from './nl.json';
import sv from './sv.json';
import fi from './fi.json';
import it from './it.json';
import he from './he.json';
import es from './es.json';
import is from './is.json';
import pt from './pt.json';

export type ProductCopy = typeof en;
const translations: Record<string, ProductCopy> = {
  ko, en, de, fr, ja, 'zh-Hant': zhHant, ar, nb, da, nl, sv, fi, it, he, es, is, pt,
};

export function getProductCopy(locale: string): ProductCopy {
  return translations[locale] ?? en;
}

// The record numbers and analytics IDs are language independent.
export const scenarios = [
  { id: 'guide', recordId: 'DEMO-011' },
  { id: 'request', recordId: FIRE_SAFETY_INCIDENT.id },
  { id: 'handoff', recordId: 'DEMO-013' },
] as const;
