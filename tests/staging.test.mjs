import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stagingEnv, validateStaging } from '../scripts/staging.mjs';
import { staticCsp, hashSource } from '../scripts/security-headers.mjs';

test('staging rejects production env and unexpected domains',()=>{
  assert.throws(()=>stagingEnv({SITE_INDEXABLE:'true'}));
  assert.throws(()=>stagingEnv({SITE_INDEXABLE:'yes'}));
  assert.throws(()=>stagingEnv({SITE_URL:'https://example.com'}));
  assert.equal(stagingEnv({}).SITE_INDEXABLE,'false');
  assert.throws(()=>stagingEnv({CONTACT_FORM_ENABLED:'true'}));
});
test('artifact gate checks headers, SEO and exact CSP hashes',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'zivit-gate-'));
  try {
    const home='<meta name="robots" content="noindex,nofollow"><meta property="og:image" content="https://zivit-law.zivit-law.workers.dev/brand/social-share.png"><fieldset disabled></fieldset><script>const ok=1;</script><style>p{color:red}</style>';
    await writeFile(join(dir,'index.html'),home);
    await writeFile(join(dir,'404.html'),'<meta name="robots" content="noindex,nofollow">');
    await writeFile(join(dir,'robots.txt'),'User-agent: *\nAllow: /\n');
    await mkdir(join(dir,'brand'));await writeFile(join(dir,'brand/social-share.png'),'test');
    const csp=await staticCsp(dir);
    assert.ok(csp.includes(hashSource('const ok=1;')));
    assert.ok(csp.includes(hashSource('p{color:red}')));
    assert.ok(csp.includes("frame-ancestors 'none'"));
    const headers='/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Content-Security-Policy: '+csp+'\n  X-Frame-Options: DENY\n';
    await writeFile(join(dir,'_headers'),headers);
    await validateStaging(dir);
    // Rules affecting the same path can override/detach headers. The gate
    // accepts only the generated profile, not a substring of the CSP.
    for (const altered of [
      headers.replace(csp,csp+"; upgrade-insecure-requests"),
      headers+' /index.html\n  ! X-Robots-Tag\n',
      headers+'  Content-Security-Policy: default-src *\n',
      headers.replace('  X-Robots-Tag','X-Robots-Tag'),
    ]) {
      await writeFile(join(dir,'_headers'),altered);
      await assert.rejects(validateStaging(dir),/headers/);
    }
    await writeFile(join(dir,'_headers'),headers);
    await writeFile(join(dir,'robots.txt'),'User-agent: *\nAllow: /\nUser-agent: Googlebot\nDisallow: /\n');
    await assert.rejects(validateStaging(dir),/robots.txt/);
    await writeFile(join(dir,'robots.txt'),'User-agent: *\nAllow: /\n');
    await writeFile(join(dir,'404.html'),'<meta name="robots" content="noindex,nofollow"><form action="/api/contact"></form>');
    await assert.rejects(validateStaging(dir),/Contact form/);
    await writeFile(join(dir,'404.html'),'<meta name="robots" content="noindex,nofollow"><meta name="robots" content="index,follow">');
    await assert.rejects(validateStaging(dir),/HTML/);
    await writeFile(join(dir,'404.html'),'<meta name="robots" content="noindex,nofollow">');
    await writeFile(join(dir,'index.html'),home.replace('noindex,nofollow','index,follow'));
    await assert.rejects(validateStaging(dir));
    await writeFile(join(dir,'index.html'),home.replace('const ok=1;','const ok=2;'));
    await assert.rejects(validateStaging(dir),/CSP/);
    await writeFile(join(dir,'index.html'),home);
    await writeFile(join(dir,'sitemap.xml'),'<urlset/>');
    await assert.rejects(validateStaging(dir),/sitemap/);
  } finally {await rm(dir,{recursive:true,force:true});}
});
