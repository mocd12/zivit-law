import test from 'node:test';
import assert from 'node:assert/strict';
import {releaseReviewConfig,releaseReviewOrigin,releaseReviewSiteKey} from '../src/config/release-review.ts';
import {releaseReviewEnv,releaseReviewWorkerConfig} from '../scripts/verify-release-review.mjs';
import {stagingEnv} from '../scripts/staging.mjs';
import {productionCandidateEnv} from '../scripts/production-candidate.mjs';
import {buildOutput} from '../scripts/build-targets.mjs';

test('release review is separate and synthetic-only; ordinary deployment guards reject it',()=>{
  assert.equal(releaseReviewConfig({}),false);
  const env=releaseReviewEnv({});
  assert.equal(releaseReviewConfig(env),true);
  assert.equal(env.SITE_URL,releaseReviewOrigin);
  assert.equal(env.TURNSTILE_SITE_KEY,releaseReviewSiteKey);
  assert.equal(env.CONTACT_ENABLED,'false');
  for(const values of [{SITE_URL:'https://example.com'},{CONTACT_ENABLED:'true'},{SITE_INDEXABLE:'false'},{TURNSTILE_SITE_KEY:'0xRealLookingKeyButSynthetic'},{TURNSTILE_SECRET:'secret'}])assert.throws(()=>releaseReviewConfig({...env,...values}));
  assert.throws(()=>stagingEnv(env));
  assert.throws(()=>productionCandidateEnv(env));
  assert.throws(()=>releaseReviewEnv({SITE_RELEASE_REVIEW:'true'}));
  assert.equal(buildOutput({indexable:true,origin:releaseReviewOrigin},{enabled:true},'review'),'./.wrangler/release-review/assets');
});
test('release review configuration cannot route requests or send real messages',()=>{
  const c=releaseReviewWorkerConfig();
  assert.deepEqual(c.routes,[]);
  assert.equal(c.workers_dev,false);assert.equal(c.preview_urls,false);
  assert.equal(c.vars.CONTACT_ENABLED,'false');
  assert.equal(c.vars.CONTACT_ORIGIN,'https://zivit-law.example');
  assert.equal(c.send_email[0].remote,false);
  assert.equal(c.send_email[0].destination_address,'test@zivit-law.example');
});

import {approvedReleaseInputs,approvedReleaseConfig} from '../scripts/build-approved-release.mjs';
import {releasePresentationMode} from '../src/config/release-review.ts';
test('approved release inputs require explicit commit, clean main and verified contact',()=>{
  const sha='a'.repeat(40);
  // Invented key shape for isolated unit test only, never a provider credential.
  const e={RELEASE_APPROVED_SHA:sha,RELEASE_CONTACT_VERIFIED:'true',RELEASE_TURNSTILE_SITE_KEY:'0x0123456789AbCdEf',RELEASE_FROM:'forms@zivitlaw.co.il',RELEASE_RATE_LIMIT_NAMESPACE:'23456'};
  for(const args of [[e,sha,'staging',false],[e,sha,'main',true],[{...e,RELEASE_CONTACT_VERIFIED:'false'},sha,'main',false],[{...e,RELEASE_APPROVED_SHA:'wrong'},sha,'main',false],[{...e,RELEASE_TURNSTILE_SITE_KEY:releaseReviewSiteKey},sha,'main',false]])assert.throws(()=>approvedReleaseInputs(...args));
  const params=approvedReleaseInputs(e,sha,'main',false);
  const config=approvedReleaseConfig(params);
  assert.deepEqual(config.routes,[{pattern:'zivitlaw.co.il',custom_domain:true}]);
  assert.equal(config.vars.CONTACT_ENABLED,'true');
  assert.equal(config.vars.CONTACT_ORIGIN,releaseReviewOrigin);
  assert.equal(config.send_email[0].destination_address,'zivit.law@gmail.com');
  assert.equal(config.workers_dev,false);
  assert.equal(config.preview_urls,false);
  const env={...releaseReviewEnv({}),SITE_RELEASE_REVIEW:'false',SITE_RELEASE_APPROVED:'true',TURNSTILE_SITE_KEY:params.siteKey};
  assert.equal(releasePresentationMode(env),'approved');
  assert.throws(()=>stagingEnv(env));assert.throws(()=>productionCandidateEnv(env));
  assert.equal(buildOutput({indexable:true},{enabled:true},'approved'),'./.wrangler/release-approved/assets');
});
