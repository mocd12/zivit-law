import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { acquireBuildLock } from '../scripts/build-lock.mjs';
import { buildOutput, STAGING_ORIGIN } from '../scripts/build-targets.mjs';
import { productionCandidateEnv, validateProductionCandidateConfig, validateProductionCandidate, PRODUCTION_ORIGIN } from '../scripts/production-candidate.mjs';

test('candidate fixes canonical host and cannot enable contact or indexing', () => {
  assert.equal(productionCandidateEnv({}).SITE_URL, PRODUCTION_ORIGIN);
  assert.equal(productionCandidateEnv({}).SITE_INDEXABLE, 'false');
  assert.equal(productionCandidateEnv({}).CONTACT_FORM_ENABLED, 'false');
  for (const env of [
    {SITE_URL:'https://example.com'}, {SITE_URL:'https://www.zivitlaw.co.il'},
    {SITE_INDEXABLE:'true'}, {CONTACT_FORM_ENABLED:'true'}, {CONTACT_ENABLED:'true'},
    {TURNSTILE_SITE_KEY:'synthetic'}, {TURNSTILE_SECRET:'synthetic'},
  ]) assert.throws(() => productionCandidateEnv(env));
});

test('candidate config rejects public routes, staging name/output and runtime bindings', () => {
  const config=JSON.parse(readFileSync(new URL('../wrangler.production-candidate.jsonc',import.meta.url),'utf8'));
  validateProductionCandidateConfig(config);
  for (const altered of [
    {...config,name:'zivit-law'}, {...config,workers_dev:true}, {...config,preview_urls:true},
    {...config,routes:[{pattern:'zivitlaw.co.il',custom_domain:true}]},
    {...config,assets:{...config.assets,directory:'./dist'}},
    {...config,main:'worker/index.ts'}, {...config,send_email:[{name:'EMAIL'}]},
    {...config,env:{production:{workers_dev:true}}}, {...config,build:{command:'npm run build'}},
  ]) assert.throws(() => validateProductionCandidateConfig(altered));
});


test('raw Astro output cannot overwrite staging for a custom or unknown origin',()=>{
  for(const [seo,intake,expected] of [
    [{origin:undefined,indexable:false},{enabled:false},'./dist'],
    [{origin:STAGING_ORIGIN,indexable:false},{enabled:false},'./dist'],
    [{origin:PRODUCTION_ORIGIN,indexable:false},{enabled:false},'./dist-production-candidate'],
    [{origin:'https://unknown.example',indexable:false},{enabled:false},'./dist-production-candidate'],
    [{origin:PRODUCTION_ORIGIN,indexable:true},{enabled:false},'./dist-production'],
    [{origin:PRODUCTION_ORIGIN,indexable:false},{enabled:true},'./dist-contact'],
  ]) assert.equal(buildOutput(seo,intake),expected);
});

test('guarded build lock rejects a concurrent contender without deleting its artifact',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'zivit-build-lock-'));
  try {
    const release=await acquireBuildLock(dir);
    writeFileSync(join(dir,'artifact'),'preserve me');
    await assert.rejects(acquireBuildLock(dir),/Another guarded build/);
    assert.equal(readFileSync(join(dir,'artifact'),'utf8'),'preserve me');
    await release();
    const again=await acquireBuildLock(dir);await again();
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('real candidate build stays noindex, disabled and uses its own origin',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'zivit-production-candidate-'));
  try {
    const env=productionCandidateEnv({});
    // Retain executable environment but use only allowlisted project flags.
    const run=spawnSync(process.execPath,['node_modules/astro/bin/astro.mjs','build','--outDir',dir],{
      env:{...process.env,...env}, encoding:'utf8',
    });
    assert.equal(run.status,0,run.stdout+run.stderr);
    await validateProductionCandidate(dir);
    const html=readFileSync(join(dir,'index.html'),'utf8');
    writeFileSync(join(dir,'unexpected.txt'),'synthetic confidential file');
    await assert.rejects(validateProductionCandidate(dir),/asset inventory/);
    unlinkSync(join(dir,'unexpected.txt'));
    await validateProductionCandidate(dir);
    assert.doesNotMatch(html,/rel="canonical"|application\/ld\+json|data-contact-sitekey/);
    assert.match(html,/https:\/\/zivitlaw\.co\.il\/brand\/social-share\.png/);
    writeFileSync(join(dir,'index.html'),html.replace('property="og:url" content="https://zivitlaw.co.il/"','property="og:url" content="https://example.com/"'));
    await assert.rejects(validateProductionCandidate(dir),/OG URL/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
