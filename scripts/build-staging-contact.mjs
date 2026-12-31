import { rm, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { acquireBuildLock } from './build-lock.mjs';
import { validateContactCandidate,contactCandidateEnv } from './verify-contact-candidate.mjs';
import { stagingContactOrigin, stagingTurnstileSiteKey } from '../src/config/contact-form.ts';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir=join(root,'dist-contact');
export function stagingContactEnv(inherited=process.env){
  return {...contactCandidateEnv(inherited),SITE_URL:stagingContactOrigin,TURNSTILE_SITE_KEY:stagingTurnstileSiteKey};
}
export function stagingContactConfig(){
  // Short public, noindex staging test: fixed synthetic data and an automatic cutoff enforced in the Worker.
  // Actual sending requires a separately configured runtime secret.
  return {
    $schema:'./node_modules/wrangler/config-schema.json',
    name:'zivit-law',compatibility_date:'2026-12-28',main:'./worker/index.ts',
    workers_dev:false,preview_urls:false,routes:[{pattern:'staging.zivitlaw.co.il',custom_domain:true}],
    assets:{directory:'./dist-contact',binding:'ASSETS',not_found_handling:'404-page',run_worker_first:['/api','/api/*']},
    vars:{CONTACT_ENABLED:'true',CONTACT_TEST_UNTIL:'2026-12-31T10:30:00Z',CONTACT_ORIGIN:stagingContactOrigin,CONTACT_FROM:'forms@zivitlaw.co.il'},
    ratelimits:[{name:'CONTACT_RATE_LIMIT',namespace_id:'49862731',simple:{limit:5,period:60}}],
    send_email:[{name:'EMAIL',destination_address:'zivit.law@gmail.com',allowed_sender_addresses:['forms@zivitlaw.co.il'],remote:false}],
  };
}
export function validateStagingContactConfig(config){
  if(!isDeepStrictEqual(config,stagingContactConfig()))throw Error('Incorrect isolated staging integration configuration');
}
async function main(){
  let release;
  try{
    if(process.argv.length!==2)throw Error('Build and dry-run only');
    release=await acquireBuildLock(root);
    await rm(dir,{recursive:true,force:true});
    const env=stagingContactEnv();
    const config=join(root,'wrangler.jsonc');
    validateStagingContactConfig(JSON.parse(await readFile(config,'utf8')));
    const run=(args)=>{
      const r=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit'});
      if(r.status!==0)throw Error('Staging integration gate failed');
    };
    run(['node_modules/astro/bin/astro.mjs','build','--outDir',dir]);
    await validateContactCandidate(dir,{expectedOrigin:stagingContactOrigin,expectedSiteKey:stagingTurnstileSiteKey});
    if(!(await readFile(join(dir,'index.html'),'utf8')).includes('בדיקה בלבד — יש להזין פרטים פיקטיביים'))throw Error('Missing testing notice');
    run(['node_modules/wrangler/bin/wrangler.js','deploy','--dry-run','--config',config,'--outdir',join(root,'.wrangler/staging-contact-dry-run'),'--no-autoconfig']);
    console.log('Staging contact artifact verified. Synthetic-only runtime test config verified; nothing deployed.');
  }catch(error){if(release)await rm(dir,{recursive:true,force:true});console.error(error.message);process.exitCode=1;}
  finally{if(release)await release();}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await main();
