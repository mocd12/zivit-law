import {rm,mkdir,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {acquireBuildLock} from './build-lock.mjs';
import {releasePresentationMode,releaseReviewOrigin,validReleaseSiteKey} from '../src/config/release-review.ts';
import {contactCandidateEnv} from './verify-contact-candidate.mjs';
import {validateReleaseReview} from './verify-release-review.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const work=join(root,'.wrangler/release-approved');
const assets=join(work,'assets');

export function approvedReleaseInputs(env,head,branch,dirty){
  if(branch!=='main'||dirty||!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(head)||
    env.RELEASE_APPROVED_SHA!==head||env.RELEASE_CONTACT_VERIFIED!=='true')
    throw Error('Requires clean main, exact explicitly approved commit and completed real contact verification');
  if(!validReleaseSiteKey(env.RELEASE_TURNSTILE_SITE_KEY))throw Error('Separate real production public site key required');
  const from=env.RELEASE_FROM;
  const namespace=env.RELEASE_RATE_LIMIT_NAMESPACE;
  if(from!=='forms@zivitlaw.co.il'||!/^[1-9][0-9]{0,9}$/.test(namespace??'')||namespace==='12345')
    throw Error('Requires confirmed sender and separate non-placeholder rate limit namespace');
  return {siteKey:env.RELEASE_TURNSTILE_SITE_KEY,from,namespace};
}

export function approvedReleaseConfig({from,namespace}){
  return {
    name:'zivit-law-production',compatibility_date:'2026-12-28',main:'../../worker/index.ts',
    workers_dev:false,preview_urls:false,routes:[{pattern:'zivitlaw.co.il',custom_domain:true}],
    assets:{directory:'./assets',binding:'ASSETS',not_found_handling:'404-page',run_worker_first:['/api','/api/*']},
    vars:{CONTACT_ENABLED:'true',CONTACT_ORIGIN:releaseReviewOrigin,CONTACT_FROM:from},
    ratelimits:[{name:'CONTACT_RATE_LIMIT',namespace_id:namespace,simple:{limit:5,period:60}}],
    send_email:[{name:'EMAIL',destination_address:'zivit.law@gmail.com',allowed_sender_addresses:[from],remote:false}],
  };
}

async function main(){
  let release;
  const git=(...args)=>{
    const r=spawnSync('git',args,{cwd:root,encoding:'utf8'});
    if(r.status!==0)throw Error('Git release check failed');
    return r.stdout.trim();
  };
  const run=(args,env)=>{
    const r=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit'});
    if(r.status!==0)throw Error('Approved release gate failed');
  };
  try{
    if(process.argv.length!==2)throw Error('Build command only; no deploy option');
    release=await acquireBuildLock(root);
    await rm(work,{recursive:true,force:true});
    const head=git('rev-parse','HEAD');
    const params=approvedReleaseInputs(process.env,head,git('branch','--show-current'),!!git('status','--porcelain'));
    const env={...contactCandidateEnv(),SITE_RELEASE_APPROVED:'true',SITE_INDEXABLE:'true',
      SITE_URL:releaseReviewOrigin,TURNSTILE_SITE_KEY:params.siteKey};
    if(releasePresentationMode(env)!=='approved')throw Error('Incorrect release profile');
    await mkdir(work,{recursive:true});
    run(['node_modules/astro/bin/astro.mjs','build','--outDir',assets],env);
    await validateReleaseReview(assets,params.siteKey);
    const configPath=join(work,'wrangler.jsonc');
    await writeFile(configPath,JSON.stringify(approvedReleaseConfig(params),null,2)+'\n');
    await writeFile(join(work,'SOURCE_COMMIT'),head+'\n');
    // Dry-run only. No credentials are used by this script, no domain/routing changes.
    run(['node_modules/wrangler/bin/wrangler.js','deploy','--dry-run','--config',configPath,'--outdir',join(work,'dry-run'),'--no-autoconfig'],env);
    console.log('Approved release artifact verified, not uploaded. Explicit live release remains a separate operator action.');
  }catch(error){
    if(release)await rm(work,{recursive:true,force:true});
    console.error(error instanceof Error?error.message:error);process.exitCode=1;
  }finally{if(release)await release();}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await main();
