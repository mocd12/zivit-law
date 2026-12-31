import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const root = mkdtempSync(join(tmpdir(), 'zivit-seo-'));
const stagingDir = join(root, 'staging');
const prodDir = join(root, 'production');
after(() => rmSync(root, {recursive:true, force:true}));
import { spawnSync } from 'node:child_process';
import { seoConfig } from '../src/config/seo.ts';

const resolve = path => path.replace(/^dist-production(?=\/)/, prodDir).replace(/^dist(?=\/)/, stagingDir);
const get = path => readFileSync(resolve(path), 'utf8');
const build = ({ SITE_INDEXABLE, SITE_URL } = {}) => {
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' };
  delete env.SITE_URL;
  delete env.SITE_INDEXABLE;
  if (SITE_INDEXABLE !== undefined) env.SITE_INDEXABLE = SITE_INDEXABLE;
  if (SITE_URL !== undefined) env.SITE_URL = SITE_URL;
  const r = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', SITE_INDEXABLE === 'true' ? prodDir : stagingDir], { env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
};
const body = html => html.split('<body>', 2)[1];

test('configuration defaults to non-indexable; preview URL is allowed only in staging', () => {
  assert.deepEqual(seoConfig({}), { indexable: false, origin: undefined });
  assert.equal(seoConfig({SITE_URL:'https://zivit-law.zivit-law.workers.dev'}).indexable, false);
});

test('invalid indexable settings fail closed', () => {
  for (const env of [
    {SITE_INDEXABLE:'yes'}, {SITE_INDEXABLE:'true'},
    ...['http://example.com', 'https://example.com/path', 'https://localhost', 'https://127.0.0.1',
      'https://example.com?x=1', 'https://abc.workers.dev', 'https://abc.pages.dev',
      'https://user@example.com', 'https://example.com:444'].map(SITE_URL => ({SITE_INDEXABLE:'true', SITE_URL})),
  ]) assert.throws(() => seoConfig(env));
});

test('default staging build contains noindex everywhere, no sitemap/canonical/JSON-LD', () => {
  build();
  const html = get('dist/index.html');
  assert.match(html, /name="robots" content="noindex,nofollow"/);
  assert.match(get('dist/404.html'), /name="robots" content="noindex,nofollow"/);
  for (const path of ['privacy','accessibility']) {
    const page=get('dist/'+path+'/index.html');
    assert.match(page,/name="robots" content="noindex,nofollow"/);
    assert.match(page,/טיוטה לעיון/);
    assert.match(html,new RegExp('href="/'+path+'"'));
  }
  assert.match(get('dist/_headers'), /X-Robots-Tag: noindex, nofollow/);
  assert.match(get('dist/robots.txt'), /Allow: \//);
  assert.ok(!existsSync(resolve('dist/sitemap.xml')));
  assert.doesNotMatch(html, /rel="canonical"|application\/ld\+json|property="og:image"/);
  assert.match(html, /property="og:title"/);
  // The initial mobile disclosure must be closed in HTML, independent of JS.
  assert.match(html, /<details class="mobile-menu">\s*<summary class="mobile-toggle"/);
  assert.match(html, /<nav class="menu desktop-menu"/);
  assert.match(html, /<nav class="menu mobile-menu-links"/);
  assert.doesNotMatch(html, /nav-enhanced/);
  assert.doesNotMatch(html, /פגישת ייעוץ משפטי בתשלום/);
  assert.match(html, /שיחה ראשונית ללא עלות/);
});

test('staging with known URL has absolute image and remains noindex', () => {
  build({SITE_URL:'https://zivit-law.zivit-law.workers.dev'});
  const html = get('dist/index.html');
  assert.match(html, /name="robots" content="noindex,nofollow"/);
  assert.match(html, /property="og:image" content="https:\/\/zivit-law\.zivit-law\.workers\.dev\/brand\/social-share\.png"/);
  assert.doesNotMatch(html, /rel="canonical"|application\/ld\+json/);
});

test('explicit indexable build stays in distinct dir; canonical, sitemap, OG and JSON-LD match', () => {
  const staging = get('dist/index.html');
  build({SITE_INDEXABLE:'true', SITE_URL:'https://zivit-law.example'});
  const html = get('dist-production/index.html');
  assert.match(html, /name="robots" content="index,follow"/);
  assert.match(html, /rel="canonical" href="https:\/\/zivit-law\.example\/"/);
  assert.match(html, /property="og:image" content="https:\/\/zivit-law\.example\/brand\/social-share\.png"/);
  const json = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.equal(json['@graph'][0].url, 'https://zivit-law.example/');
  assert.equal(json['@graph'][1].name, 'זיוית כהן');
  assert.match(get('dist-production/sitemap.xml'), /<loc>https:\/\/zivit-law\.example\/<\/loc>/);
  assert.match(get('dist-production/robots.txt'), /Sitemap: https:\/\/zivit-law\.example\/sitemap.xml/);
  const headers = get('dist-production/_headers');
  assert.doesNotMatch(headers.split('/404.html')[0], /X-Robots-Tag/);
  assert.match(headers, /\/404.html\n  X-Robots-Tag: noindex, nofollow/);
  assert.match(get('dist-production/404.html'), /name="robots" content="noindex,nofollow"/);
  assert.doesNotMatch(get('dist-production/404.html'), /rel="canonical"|application\/ld\+json/);
  assert.equal(get('dist/index.html'), staging);
  assert.equal(body(html), body(staging));
  const png = readFileSync(resolve('dist-production/brand/social-share.png'));
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test('restore default test staging build', () => {
  build();
  assert.match(get('dist/index.html'), /name="robots" content="noindex,nofollow"/);
});
