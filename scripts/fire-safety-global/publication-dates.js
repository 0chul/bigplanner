import { fireSafetyLanguages, siteOrigin } from '../../src/utils/fireSafetyLocales.js';

// UTC publication timestamps. Backfilled from the first successful GitHub
// Pages deployment for resources that predate editorial timestamps.
// Run IDs refer to https://github.com/0chul/bigplanner/actions/runs/{id}.
// Add new releases explicitly so later translations never inherit an older date.
const releases = [
  ['2026-11-27T01:26:32Z', 'ko', 'handoff-checklist/'], // 45922551179
  ['2026-11-27T02:38:54Z', 'ko', 'adoption-guide/'], // 45929515875
  ['2026-11-27T03:13:07Z', 'ko', 'demo-video/'], // 45932823863
  ['2026-11-27T04:37:01Z', 'en', 'shift-handover/'], // 45940942735
  ['2026-11-27T05:12:05Z', 'en', 'demo-video/'], // 45944321796
  ['2026-11-27T05:39:05Z', 'de fr ja zh-Hant ar', 'shift-handover/'], // 45947018195
  ['2026-11-27T05:46:20Z', 'nb da nl sv', 'shift-handover/'], // 45947731959
  ['2026-11-27T06:18:48Z', 'de fr ja zh-Hant ar nb da nl sv', 'demo-video/'], // 45951001915
  ['2026-11-27T06:54:20Z', 'ko en', 'after-hours-hvac-request/'], // 45954822889
  ['2026-11-27T07:01:12Z', 'fi it', 'demo-video/', 'shift-handover/'], // 45955533668
  ['2026-11-27T07:18:57Z', 'es he', 'demo-video/', 'shift-handover/'], // 45957560775
  ['2026-11-27T07:28:44Z', 'ko en', 'faq-manual/'], // 45958674331
  ['2026-11-27T07:37:11Z', 'is', 'demo-video/', 'shift-handover/'], // 45959653035
  ['2026-11-27T07:53:42Z', 'ko en', 'workload-calculator/'], // 45961552477
  ['2026-11-27T08:04:24Z', 'de fr ja zh-Hant ar nb da nl sv fi it he es is', 'workload-calculator/'], // 45962802979
  ['2026-11-27T08:50:39Z', 'ko en', 'resources/#pilot-kit'], // 45968755874
  ['2026-11-27T09:08:55Z', 'de fr ja zh-Hant ar nb da nl sv fi it he es is', 'resources/'], // 45971212459
  ['2026-11-27T09:25:36Z', 'en', 'adoption-guide/'], // 45973532540
  ['2026-11-27T09:35:03Z', 'de fr ja', 'adoption-guide/'], // 45974846597
  ['2026-11-27T09:47:31Z', 'zh-Hant', 'adoption-guide/'], // 45976576628
  ['2026-11-27T09:57:53Z', 'ar nb da nl sv fi it he es is', 'adoption-guide/'], // 45977994805
  ['2026-11-27T10:51:21Z', 'pt', 'demo-video/', 'shift-handover/', 'workload-calculator/', 'adoption-guide/', 'resources/'], // 45985504940
  ['2026-11-27T11:13:34Z', 'ko en de fr nb pt', 'maintenance-request-form/'], // 45988640541
  ['2026-11-27T11:29:48Z', 'ja zh-Hant', 'maintenance-request-form/'], // 45990851180
  ['2026-11-27T11:51:17Z', 'ar da nl sv fi it he es is', 'maintenance-request-form/'], // 45993789194
  ['2026-12-12T07:55:20Z', 'de fr nb', 'faq-manual/'], // 48949453537
  ['2026-12-12T08:39:00Z', 'is da ar nl sv zh-Hant he fi it ja es pt', 'faq-manual/'],
  ['2026-12-12T09:52:45Z', 'ko en de fr ja zh-Hant ar nb da nl sv fi it he es is pt', '#product-demo'], // 48959965532, printable exercise
  ['2026-12-12T12:22:30Z', 'ko en de fr ja zh-Hant ar nb da nl sv fi it he es is pt', 'demo-video/#captioned-video'], // 48973649889, captioned MP4s
  ['2026-12-29T08:47:00Z', 'ko en de fr ja zh-Hant ar nb da nl sv fi it he es is pt', 'resources/#integration-review'],
  ['2026-12-29T10:09:00Z', 'ko en', 'resources/#demo-scorecard'],
  ['2026-12-29T11:26:00Z', 'ko en de fr ja zh-Hant ar nb da nl sv fi it he es is pt', 'quote-request/'],
  ['2026-12-29T13:42:00Z', 'ko en ja zh-Hant', 'hotel-maintenance-handover/'],
  ['2026-12-29T15:42:00Z', 'ko en ja zh-Hant de fr', 'visitor-parking/'],
  ['2026-12-29T16:23:00Z', 'de fr ar nb da nl sv fi it he es is pt', 'hotel-maintenance-handover/'],
  ['2026-12-29T17:22:00Z', 'sv da', 'resources/#plan-example'],
  ['2026-12-29T18:32:00Z', 'ko en', 'workload-calculator/#maintenance-staffing'],
  ['2026-12-29T19:29:00Z', 'ko en sv fi nl', 'maintenance-request-form/#repeat-check'],
  ['2026-12-29T19:46:00Z', 'ja zh-Hant de fr ar he nb da is es it pt', 'maintenance-request-form/#repeat-check'],
];

const homes = new Map(fireSafetyLanguages.map(({ code, path }) => [code, siteOrigin + path]));
const publishedAt = new Map();
for (const [timestamp, languages, ...resources] of releases) {
  const time = Date.parse(timestamp);
  if (!Number.isFinite(time) || !timestamp.endsWith('Z')) throw new Error(`Invalid UTC release date: ${timestamp}`);
  for (const code of languages.split(' ')) {
    if (!homes.has(code)) throw new Error(`Unknown release language: ${code}`);
    for (const resource of resources) {
      const url = homes.get(code) + resource;
      if (publishedAt.has(url)) throw new Error(`Duplicate publication date: ${url}`);
      publishedAt.set(url, time);
    }
  }
}

export function publicationDate(url) {
  if (!publishedAt.has(url)) throw new Error(`Missing publication date: ${url}`);
  return new Date(publishedAt.get(url));
}
