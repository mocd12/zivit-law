import {rm,mkdir,readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {acquireBuildLock} from './build-lock.mjs';
import {staticCsp,htmlFiles} from './security-headers.mjs';
import {validateStaticQuality} from './static-quality.mjs';
import {contactCandidateConfig,contactCandidateEnv} from './verify-contact-candidate.mjs';
import {releaseReviewConfig,releaseReviewOrigin,releaseReviewSiteKey} from '../src/config/release-review.ts';

const root=fileURLToPath(new URL('../',import.meta.url));
const work=join(root,'.wrangler/release-review');
const assets=join(work,'assets');
const configPath=join(work,'wrangler.jsonc');

export function releaseReviewEnv(inherited=process.env){
  const env={...contactCandidateEnv(inherited),SITE_RELEASE_REVIEW:'true',SITE_INDEXABLE:'true',
    SITE_URL:releaseReviewOrigin,TURNSTILE_SITE_KEY:releaseReviewSiteKey};
  if(!releaseReviewConfig(env))throw Error('Release review disabled');
  return env;
}

export function releaseReviewWorkerConfig(){
  // Deliberately unrouted, synthetic bindings, disabled runtime and no secret.
  // The production canonical exists in HTML only; not in this runtime config.
  return {...contactCandidateConfig(),name:'zivit-law-release-review-not-for-deploy'};
}

export async function validateReleaseReview(dir,siteKey=releaseReviewSiteKey){
  const origin=releaseReviewOrigin;
  const home=await readFile(join(dir,'index.html'),'utf8');
  const required=[
    'name="robots" content="index,follow"','rel="canonical" href="'+origin+'/"',
    'property="og:url" content="'+origin+'/"','property="og:image" content="'+origin+'/brand/social-share.png"',
    'data-contact-sitekey="'+siteKey+'"','action="/api/contact"','<fieldset disabled',
    'src="/scripts/contact-form.js"','id="contact-form-note"','שיחה ראשונית ללא עלות',
    'סביבת העבודה בתמונה להמחשה',
  ];
  for(const value of required)if(!home.includes(value))throw Error('Missing review element: '+value);
  const json=home.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
  const graph=JSON.parse(json?.[1]??'null')?.['@graph'];
  if(graph?.[0]?.url!==origin+'/' || graph?.[1]?.name!=='זיוית כהן')throw Error('Structured data mismatch');
  const files=await htmlFiles(dir);
  if(files.length!==4)throw Error('Unexpected review pages');
  const absent=/סביבת בדיקה|גרסת בדיקה|טרם אושרה לפרסום|טיוטה לעיון|טיוטה לבדיקת|פגישת ייעוץ משפטי בתשלום/;
  for(const file of files){
    const html=await readFile(file,'utf8');
    if(absent.test(html))throw Error('Draft marker in review presentation: '+file);
    if(file!==join(dir,'index.html') &&
      (!html.includes('name="robots" content="noindex,nofollow"') || /rel="canonical"|application\/ld\+json|data-contact-sitekey/.test(html)))
      throw Error('Unexpected secondary page metadata: '+file);
  }
  const sitemap=await readFile(join(dir,'sitemap.xml'),'utf8');
  if(sitemap!=='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+origin+'/</loc></url></urlset>\n')throw Error('Unexpected review sitemap');
  if(await readFile(join(dir,'robots.txt'),'utf8')!=='User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')throw Error('Unexpected review robots');
  const csp=await staticCsp(dir);
  const expected=['/*','  X-Content-Type-Options: nosniff','  Referrer-Policy: strict-origin-when-cross-origin',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=()','  Content-Security-Policy: '+csp,
    '  X-Frame-Options: DENY','','/404.html','  X-Robots-Tag: noindex, nofollow',
    '/404','  X-Robots-Tag: noindex, nofollow',''].join('\n');
  if(await readFile(join(dir,'_headers'),'utf8')!==expected || !csp.includes('frame-src https://challenges.cloudflare.com') || /unsafe-inline|unsafe-eval/.test(csp))throw Error('Review security headers mismatch');
  return validateStaticQuality(dir,{canonicalOrigin:origin});
}

async function main(){
  let release;
  const run=(args,env)=>{
    const r=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit'});
    if(r.status!==0)throw Error('Release review failed: '+args.join(' '));
  };
  try{
    if(process.argv.length!==2)throw Error('Release review takes no parameters and cannot deploy');
    release=await acquireBuildLock(root);
    await rm(work,{recursive:true,force:true});
    const env=releaseReviewEnv();
    await mkdir(work,{recursive:true});
    await writeFile(configPath,JSON.stringify(releaseReviewWorkerConfig(),null,2)+'\n');
    run(['node_modules/astro/bin/astro.mjs','build','--outDir',assets],env);
    console.log('Release presentation and SEO verified.',await validateReleaseReview(assets));
    run(['node_modules/wrangler/bin/wrangler.js','deploy','--dry-run','--config',configPath,'--outdir',join(work,'dry-run'),'--no-autoconfig'],env);
    console.log('Release review only: synthetic key, no route, no real secret, no deployment, no live sending.');
  }catch(error){
    if(release)await rm(work,{recursive:true,force:true});
    console.error(error instanceof Error?error.message:error);process.exitCode=1;
  }finally{if(release)await release();}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await main();
