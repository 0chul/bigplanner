// Run after npm run build. Check the files shipped to crawlers without client JS.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fireSafetyLanguages, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { previewPath } from '../scripts/fire-safety-global/preview.js';
import { demoVideo } from '../scripts/fire-safety-global/video.js';

const signatures = new Set();
for (const { code, path, resourcesPath, videoPath } of fireSafetyLanguages) {
  for (const [kind, route] of Object.entries({ product:path, library:resourcesPath, video:videoPath })) {
    const html = readFileSync('dist' + route + 'index.html', 'utf8');
    const field = key => {
      const tags = [...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)"/g)]
        .filter(match => match[1] === key);
      assert.equal(tags.length, 1, route + ' ' + key);
      return tags[0][2];
    };
    const file = code === 'ko' && kind === 'product'
      ? '/images/fire-safety-organic-og.jpg' : previewPath(kind, code);
    assert.equal(field('og:url'), siteOrigin + route);
    assert.equal(field('og:image'), siteOrigin + file);
    assert.equal(field('og:image:width'), '1200');
    assert.equal(field('og:image:height'), '630');
    assert.equal(field('twitter:image'), field('og:image'));
    assert.equal(field('twitter:card'), 'summary_large_image');
    const alt = field('og:image:alt');
    assert.equal(field('twitter:image:alt'), alt);
    assert.doesNotMatch(alt, /undefined|null/);
    if (kind === 'video') {
      assert.match(alt, /0:27/);
      const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
      assert.equal(data.thumbnailUrl, siteOrigin + demoVideo.thumbnail);
      assert.equal(data.caption.inLanguage, code);
      assert.equal(data.inLanguage, 'ko');
      assert.equal(data.duration, 'PT27S');
    }
    if (kind === 'library') assert.match(alt, /PDF \/ XLSX/);
    const jpeg = readFileSync('dist' + file);
    assert.equal(jpeg.readUInt16BE(0), 0xffd8);
    assert.ok(jpeg.length < 400_000);
    const sof = jpeg.indexOf(Buffer.from([0xff,0xc0]));
    assert.ok(sof > 0, file);
    assert.deepEqual([jpeg.readUInt16BE(sof+7), jpeg.readUInt16BE(sof+5)], [1200,630]);
    signatures.add(createHash('sha256').update(jpeg).digest('hex'));
  }
}
assert.equal(signatures.size, 51);
console.log('PASS 51 unique language and topic previews, captions and original video thumbnails');
