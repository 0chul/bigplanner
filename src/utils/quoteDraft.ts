import resources from 'virtual:fire-safety-resources';
import { fireSafetyLanguages } from './fireSafetyLocales.js';

// One opted-in, same-tab trip from the local worksheet to its own review form.
// No URL parameters or free text are used to populate the request.
export function takeQuoteDraft(locale: string, destination: 'demo' | 'callback' = 'demo') {
  const lang = fireSafetyLanguages.find(item => item.code === locale);
  if (!lang) return;
  const callback = destination === 'callback';
  if (callback && locale !== 'ko') return;
  if (locale === 'ko') {
    if (location.pathname !== lang.path || location.hash !== (callback ? '#callback-request' : '#demo-request')) return;
  } else if (location.pathname !== lang.requestPath) return;
  if (!callback && new URLSearchParams(location.search).get('topic') !== 'cost') return;
  try {
    // A phone request must never consume a draft meant for a demo, or vice versa.
    const key = locale === 'ko' && !callback ? 'bp:facility-quote:ko-demo:v1' : 'bp:facility-quote:v1';
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    sessionStorage.removeItem(key);
    if (raw.length > 500) return;
    // Some embedded browsers omit the referrer or send only the origin.
    // The same-tab record, short lifetime and explicit destination still apply.
    if (document.referrer) {
      const from = new URL(document.referrer);
      if (from.origin !== location.origin ||
          !['/', lang.quotePath, lang.quotePath + 'index.html'].includes(from.pathname)) return;
    }
    const draft = JSON.parse(raw);
    const { created, sites, monthly, tasks, log } = draft;
    const age = Date.now() - created;
    const labels = resources.links[locale].quoteFields;
    if (draft.locale !== locale || !Number.isSafeInteger(created) || age < 0 || age > 60000 ||
        !(sites === null || (Number.isInteger(sites) && sites >= 1 && sites <= 99999)) ||
        !(monthly === null || (Number.isInteger(monthly) && monthly >= 0 && monthly <= 9999999)) ||
        !Array.isArray(tasks) || tasks.length !== labels.choices.length || tasks.some(t => typeof t !== 'boolean') ||
        !Number.isInteger(log) || log < 0 || log > labels.systems.length) return;

    const number = new Intl.NumberFormat(locale, { useGrouping: false });
    const chosen = labels.choices.filter((_, index) => tasks[index]);
    const rows = [
      [labels.sites, sites === null ? labels.unknown : number.format(sites)],
      [labels.monthly, monthly === null ? labels.unknown : number.format(monthly)],
      [labels.tasks, chosen.join(' · ') || labels.unknown],
      [labels.records, labels.systems[log - 1] ?? labels.unknown],
    ];
    return {
      buildingCount: sites === null ? '' : String(sites),
      // The demo form has its own building count field.
      interests: rows.slice(callback ? 0 : 1).map(([name, value]) => name + ' — ' + value).join('\n'),
    };
  } catch {
    // Storage restrictions and invalid drafts must not prevent an ordinary request.
    return;
  }
}
