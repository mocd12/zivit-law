import { rm, mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { acquireBuildLock } from './build-lock.mjs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { validateStaticQuality } from './static-quality.mjs';
import { htmlFiles, staticCsp } from './security-headers.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const work = join(root, '.wrangler/contact-candidate');
const assets = join(work, 'assets');
const configPath = join(work, 'wrangler.jsonc');
const origin = 'https://zivit-law.example';
const siteKey = '0xSyntheticPublicKeyForTests';

export function contactCandidateEnv(inherited = process.env) {
  // Do not inherit real credentials or deployment switches, even accidentally.
  for (const key of ['SITE_RELEASE_REVIEW','SITE_RELEASE_APPROVED','SITE_URL','SITE_INDEXABLE','CONTACT_FORM_ENABLED','CONTACT_ENABLED','TURNSTILE_SITE_KEY','TURNSTILE_SECRET','CONTACT_ORIGIN','CONTACT_FROM']) {
    if (inherited[key] !== undefined) throw Error('Contact candidate refuses inherited ' + key);
  }
  const sanitized={...inherited};
  for(const key of ['CLOUDFLARE_API_TOKEN','CLOUDFLARE_API_KEY','CLOUDFLARE_EMAIL','CLOUDFLARE_ACCOUNT_ID','CF_API_TOKEN','CF_API_KEY','CF_EMAIL','CF_ACCOUNT_ID','WRANGLER_API_TOKEN']) delete sanitized[key];
  return {...sanitized, SITE_URL:origin, SITE_INDEXABLE:'false',
    CONTACT_FORM_ENABLED:'true', CONTACT_ENABLED:'false', TURNSTILE_SITE_KEY:siteKey,
    ASTRO_TELEMETRY_DISABLED:'1', WRANGLER_SEND_METRICS:'false'};
}

export function contactCandidateConfig() {
  // Generated under .wrangler only; never a live configuration. Reserved .example
  // origin, no remote bindings or secret, no route, no workers.dev, API disabled.
  return {
    name:'zivit-law-contact-candidate-not-for-deploy', compatibility_date:'2026-12-28',
    main:'../../worker/index.ts', workers_dev:false, preview_urls:false, routes:[],
    assets:{directory:'./assets',binding:'ASSETS',not_found_handling:'404-page',run_worker_first:['/api','/api/*']},
    vars:{CONTACT_ENABLED:'false',CONTACT_ORIGIN:origin,CONTACT_FROM:'forms@zivit-law.example'},
    ratelimits:[{name:'CONTACT_RATE_LIMIT',namespace_id:'12345',simple:{limit:5,period:60}}],
    send_email:[{name:'EMAIL',destination_address:'test@zivit-law.example',allowed_sender_addresses:['forms@zivit-law.example'],remote:false}],
  };
}

export async function validateContactCandidate(dir, {expectedOrigin=origin, expectedSiteKey=siteKey}={}) {
  const headers = await readFile(join(dir,'_headers'),'utf8');
  const csp = await staticCsp(dir);
  const expectedHeaders = ['/*','  X-Robots-Tag: noindex, nofollow','  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin','  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    '  Content-Security-Policy: '+csp,'  X-Frame-Options: DENY'].join('\n')+'\n';
  if(headers!==expectedHeaders || !/script-src [^;]*https:\/\/challenges\.cloudflare\.com/.test(csp) ||
    !csp.includes('frame-src https://challenges.cloudflare.com') || /unsafe-inline|unsafe-eval/.test(csp))
    throw Error('Candidate CSP/noindex mismatch');
  if(await readFile(join(dir,'robots.txt'),'utf8')!=='User-agent: *\nAllow: /\n') throw Error('Candidate robots mismatch');
  try { await stat(join(dir,'sitemap.xml')); throw Error('Candidate contains sitemap'); } catch(error){if(error.code!=='ENOENT')throw error;}
  for(const file of await htmlFiles(dir)){
    const html=await readFile(file,'utf8');
    if(!/<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/.test(html) ||
      /rel="canonical"|application\/ld\+json/i.test(html)) throw Error('Indexable candidate: '+file);
    if(file!==join(dir,'index.html') && /data-contact-sitekey|src="\/scripts\/contact-form\.js"/.test(html))
      throw Error('Contact form on non-home page');
  }
  const home=await readFile(join(dir,'index.html'),'utf8');
  if(!home.includes('data-contact-sitekey="'+expectedSiteKey+'"') || !home.includes('action="/api/contact"') ||
    !home.includes('<fieldset disabled') || !home.includes('src="/scripts/contact-form.js"') ||
    !home.includes('id="contact-form-note"') || !home.includes('property="og:url" content="'+expectedOrigin+'/"'))
    throw Error('Missing expected contact form or origin');
  return validateStaticQuality(dir);
}

async function main(){
  let release;
  const run=(args,env)=>{
    const r=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit'});
    if(r.status!==0)throw Error('Contact candidate gate failed: '+args.join(' '));
  };
  try{
    release=await acquireBuildLock(root);
    await rm(work,{recursive:true,force:true});
    const env=contactCandidateEnv();
    await mkdir(work,{recursive:true});
    await writeFile(configPath,JSON.stringify(contactCandidateConfig(),null,2)+'\n');
    run(['node_modules/astro/bin/astro.mjs','build','--outDir',assets],env);
    console.log('Synthetic contact artifact verified.',await validateContactCandidate(assets));
    run(['node_modules/wrangler/bin/wrangler.js','deploy','--dry-run','--config',configPath,'--outdir',join(work,'dry-run'),'--no-autoconfig'],env);
    console.log('Contact Worker dry-run complete. No deployment, no real mail, no live credentials.');
  }catch(error){
    if(release)await rm(work,{recursive:true,force:true});
    console.error(error instanceof Error?error.message:error);process.exitCode=1;
  }finally{if(release)await release();}
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) await main();
