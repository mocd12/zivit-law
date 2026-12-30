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
    await mkdir(join(dir,'images')); await writeFile(join(dir,'images/office-placeholder.webp'),'test');
    await writeFile(join(dir,'404.html'),wrapper(''));
    const valid='<img src="/images/office-placeholder.webp" alt="" width="1" height="1"><label for="name">Name</label><input id="name"><a href="#name">Link</a>';
    await writeFile(join(dir,'index.html'),wrapper(valid)); await validateStaticQuality(dir);
    for (const broken of [valid+'<div id="name"></div>',valid.replace('for="name"','for="wrong"'),valid.replace('alt=""',''),valid.replace('href="#name"','href="#wrong"'),valid+'<script src="https://example.com/a.js"></script>',valid+'<iframe></iframe>',valid+'x'.repeat(101*1024)]) {
      await writeFile(join(dir,'index.html'),wrapper(broken)); await assert.rejects(validateStaticQuality(dir));
    }
  } finally { await rm(dir,{recursive:true,force:true}); }
});
