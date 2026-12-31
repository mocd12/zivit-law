import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contactCandidateEnv,contactCandidateConfig} from '../scripts/verify-contact-candidate.mjs';

test('synthetic contact candidate rejects inherited live switches and credentials',()=>{
  for(const key of ['SITE_URL','SITE_INDEXABLE','CONTACT_FORM_ENABLED','CONTACT_ENABLED','TURNSTILE_SITE_KEY','TURNSTILE_SECRET','CONTACT_FROM','CONTACT_ORIGIN'])
    assert.throws(()=>contactCandidateEnv({[key]:'arbitrary'}),/refuses inherited/);
  const env=contactCandidateEnv({CLOUDFLARE_API_TOKEN:'fake',CF_API_KEY:'fake'});
  assert.equal(env.SITE_URL,'https://zivit-law.example');
  assert.equal(env.CONTACT_FORM_ENABLED,'true');
  assert.equal(env.CONTACT_ENABLED,'false');
  assert.equal(env.SITE_INDEXABLE,'false');
  assert.equal(env.TURNSTILE_SECRET,undefined);
  assert.equal(env.CLOUDFLARE_API_TOKEN,undefined);
  assert.equal(env.CF_API_KEY,undefined);
});

test('synthetic config is unrouteable, mail is local and API disabled',()=>{
  const c=contactCandidateConfig();
  assert.equal(c.workers_dev,false);
  assert.equal(c.preview_urls,false);
  assert.deepEqual(c.routes,[]);
  assert.equal(c.vars.CONTACT_ENABLED,'false');
  assert.equal(c.vars.CONTACT_ORIGIN,'https://zivit-law.example');
  assert.deepEqual(c.assets.run_worker_first,['/api','/api/*']);
  assert.deepEqual(c.send_email,[{name:'EMAIL',destination_address:'test@zivit-law.example',allowed_sender_addresses:['forms@zivit-law.example'],remote:false}]);
  assert.ok(!JSON.stringify(c).includes('zivit.law@gmail.com'));
});
