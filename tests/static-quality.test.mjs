import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateStaticQuality } from '../scripts/static-quality.mjs';
const wrapper = content => `<html lang="he" dir="rtl"><main><h1>Example</h1>${content}</main></html>`;
test('static quality gate rejects broken ids, labels, external assets and oversized HTML',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'zivit-quality-'));
  try {
    await mkdir(join(dir,'images')); for(const name of ['zivit-hero-640.webp','zivit-hero-1120.webp','zivit-portrait-480.webp','zivit-portrait-960.webp']) await writeFile(join(dir,'images',name),'test');
    await writeFile(join(dir,'404.html'),wrapper(''));
    const policyLinks='<a href="/privacy">Privacy</a><a href="/accessibility">Accessibility</a><a href="/">Home</a>';
    for (const name of ['privacy','accessibility']) {await mkdir(join(dir,name)); await writeFile(join(dir,name,'index.html'),wrapper(policyLinks));}
    const valid=policyLinks+'<img src="/images/zivit-hero-1120.webp" srcset="/images/zivit-hero-640.webp 640w, /images/zivit-hero-1120.webp 1120w" sizes="100vw" alt="" width="1120" height="840"><label for="name">Name</label><input id="name"><a href="#name">Link</a>';
    await writeFile(join(dir,'index.html'),wrapper(valid)); await validateStaticQuality(dir);
    for (const broken of [valid.replace('href="/privacy"','href="/missing"'),valid+'<div id="name"></div>',valid.replace('for="name"','for="wrong"'),valid.replace('alt=""',''),valid.replace('href="#name"','href="#wrong"'),valid+'<script src="https://example.com/a.js"></script>',valid+'<iframe></iframe>',valid+'x'.repeat(101*1024),valid.replace('sizes="100vw"',''),valid.replace('/images/zivit-hero-640.webp 640w','https://example.com/a.webp 640w'),valid.replace('/images/zivit-hero-640.webp 640w','//example.com/a.webp 640w'),valid.replace('640w','1120w'),valid.replace('zivit-hero-640.webp 640w','missing.webp 640w'),valid.replace('width="1120"','width="640"'),valid.replace('640w','2x')]) {
      await writeFile(join(dir,'index.html'),wrapper(broken)); await assert.rejects(validateStaticQuality(dir));
    }
  } finally { await rm(dir,{recursive:true,force:true}); }
});
