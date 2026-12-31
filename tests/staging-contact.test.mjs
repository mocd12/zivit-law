import test from 'node:test';
import assert from 'node:assert/strict';
import {stagingContactEnv,stagingContactConfig,validateStagingContactConfig} from '../scripts/build-staging-contact.mjs';
import {contactFormConfig,stagingContactOrigin,stagingTurnstileSiteKey} from '../src/config/contact-form.ts';
test('staging contact key is allowed only on exact non-indexable staging custom domain',()=>{
  const env=stagingContactEnv({});
  assert.deepEqual(contactFormConfig(env),{enabled:true,siteKey:stagingTurnstileSiteKey});
  assert.throws(()=>contactFormConfig({...env,SITE_INDEXABLE:'true'}));
  assert.throws(()=>contactFormConfig({...env,SITE_URL:'https://zivitlaw.co.il'}));
  assert.throws(()=>stagingContactEnv({TURNSTILE_SECRET:'secret'}));
});
test('integration config restricts temporary test window, host, recipient, sender and aliases',()=>{
  const config=stagingContactConfig();
  assert.equal(config.vars.CONTACT_ORIGIN,stagingContactOrigin);
  assert.equal(config.vars.CONTACT_ENABLED,'true');
  assert.equal(config.vars.CONTACT_TEST_UNTIL,'2026-12-31T10:30:00Z');
  assert.equal(config.workers_dev,false);
  assert.equal(config.preview_urls,false);
  assert.deepEqual(config.routes,[{pattern:'staging.zivitlaw.co.il',custom_domain:true}]);
  validateStagingContactConfig(config);
  assert.throws(()=>validateStagingContactConfig({...config,workers_dev:true}));
  assert.throws(()=>validateStagingContactConfig({...config,vars:{...config.vars,CONTACT_TEST_UNTIL:'2099-01-01T00:00:00Z'}}));
  assert.throws(()=>validateStagingContactConfig({...config,routes:[{pattern:'zivitlaw.co.il',custom_domain:true}]}));
});

import {handleContact} from '../worker/contact.ts';
import {stagingTestName,stagingTestPhone} from '../src/config/staging-test.ts';
test('staging permits only fixed synthetic data before cutoff and labels mail',async()=>{
  const sent=[];let verifies=0;
  const env={CONTACT_ENABLED:'true',CONTACT_ORIGIN:stagingContactOrigin,CONTACT_FROM:'forms@zivitlaw.co.il',
    CONTACT_TEST_UNTIL:new Date(Date.now()+60000).toISOString(),TURNSTILE_SECRET:'synthetic-secret',
    CONTACT_RATE_LIMIT:{limit:async()=>({success:true})},EMAIL:{send:async m=>{sent.push(m);return {messageId:'fake-id'};}}};
  const req=(name,phone)=>new Request(stagingContactOrigin+'/api/contact',{method:'POST',headers:{Origin:stagingContactOrigin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify({name,phone,token:'fake-token'})});
  const verify=async()=>{verifies++;return Response.json({success:true,hostname:'staging.zivitlaw.co.il',action:'contact'});};
  assert.equal((await handleContact(req('אדם אחר','0501234567'),env,verify)).status,400);
  assert.equal((await handleContact(req(stagingTestName,stagingTestPhone),{...env,CONTACT_TEST_UNTIL:'2020-01-01T00:00:00Z'},verify)).status,503);
  assert.equal((await handleContact(req(stagingTestName,stagingTestPhone),{...env,CONTACT_TEST_UNTIL:undefined},verify)).status,503);
  assert.equal(verifies,0);assert.equal(sent.length,0);
  assert.equal((await handleContact(req(stagingTestName,stagingTestPhone),env,verify)).status,202);
  assert.equal(sent.length,1);assert.match(sent[0].subject,/^\[בדיקה\]/);
  assert.equal(sent[0].to,'zivit.law@gmail.com');
});
