import { readFile, stat } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import worker from '../worker/index.ts';

// Optional manual QA tooling, intentionally not a site/CI runtime dependency.
// Install matching tools in a separate local directory; no external requests
// are allowed by this test harness.
const require=createRequire(process.env.CONTACT_QA_PACKAGE_ROOT
  ? resolve(process.env.CONTACT_QA_PACKAGE_ROOT,'package.json')
  : new URL('../package.json',import.meta.url));
const {default:lambda}=await import(pathToFileURL(require.resolve('@sparticuz/chromium')));
const {chromium}=require('playwright-core');

const root=fileURLToPath(new URL('../.wrangler/contact-candidate/assets',import.meta.url)).replace(/\/$/,'');
const origin='https://zivit-law.example';
const headers=Object.fromEntries((await readFile(resolve(root,'_headers'),'utf8')).split('\n').filter(x=>/^  [\w-]+:/.test(x)).map(x=>{const i=x.indexOf(':');return[x.slice(2,i),x.slice(i+2)]}));
const types={'.html':'text/html; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.js':'text/javascript','.txt':'text/plain'};
const mockScript=`window.turnstile={render:(target,opts)=>{window.mockWidget=opts;return 'test-widget'},reset:()=>{window.mockResets=(window.mockResets||0)+1}};window.zivitTurnstileLoaded();`;
let scenario, sends, requests, verifies;
const realFetch=globalThis.fetch;
globalThis.fetch=async(url,options)=>{
 assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
 assert.equal(options.body.get('secret'),'synthetic-secret');
 verifies++;
 return Response.json({success:scenario!=='verify-fail',hostname:'zivit-law.example',action:'contact'});
};
const browser=await chromium.launch({executablePath:await lambda.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--headless'],headless:true});
try{
for(const [mode,width] of [['success',320],['success',390],['success',1440],['verify-fail',390],['rate-limit',390],['mail-fail',390],['disabled-api',390],['expired',390],['invalid',390],['script-fail',390],['no-js',390],['duplicate',390]]){
 scenario=mode;sends=[];requests=0;verifies=0;
 const errors=[],unexpected=[];
 const page=await browser.newPage({viewport:{width,height:900},javaScriptEnabled:mode!=='no-js'});
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  try{
   if(url.origin==='https://challenges.cloudflare.com'&&url.pathname==='/turnstile/v0/api.js'){
    if(mode==='script-fail')return route.abort();
    return route.fulfill({status:200,contentType:'text/javascript',body:mockScript});
   }
   if(url.origin!==origin){unexpected.push(url.origin);return route.abort();}
   if(url.pathname==='/api/contact'){
    requests++;
    const env={CONTACT_ENABLED:mode==='disabled-api'?'false':'true',CONTACT_ORIGIN:origin,CONTACT_FROM:'forms@zivit-law.example',TURNSTILE_SECRET:'synthetic-secret',
      CONTACT_RATE_LIMIT:{limit:async()=>({success:mode!=='rate-limit'})},
      EMAIL:{send:async message=>{sends.push(message);if(mode==='mail-fail')throw Error('mock failure');if(mode==='duplicate') await new Promise(r=>setTimeout(r,300));return {messageId:'synthetic-message-id'};}},
      ASSETS:{fetch:async()=>Response.json({})}};
    const request=new Request(req.url(),{method:req.method(),headers:{...req.headers(),'CF-Connecting-IP':'192.0.2.1'},body:req.postData()});
    const response=await worker.fetch(request,env);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
    return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});
   }
   let path=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
   assert.ok(path.startsWith(root+'/'));
   if(!(await stat(path)).isFile())throw Error('not a file');
   return route.fulfill({status:200,headers:{...headers,'Content-Type':types[extname(path)]??'application/octet-stream'},body:await readFile(path)});
  }catch(error){unexpected.push(String(error));return route.abort();}
 });
 await page.goto(origin+'/');
 const form=page.locator('form[data-contact-sitekey]'),submit=form.locator('button[type=submit]'),status=form.locator('#contact-status');
 const name=form.locator('[name=name]'),phone=form.locator('[name=phone]');
 assert.ok(await submit.isDisabled());
 if(mode==='no-js'||mode==='script-fail'){
  if(mode==='script-fail')await page.waitForFunction(()=>document.querySelector('#contact-status').textContent.includes('האימות אינו זמין'));
  assert.equal(await name.isDisabled(),mode==='no-js');assert.equal(requests,0);
  if(mode==='no-js'){assert.match(await status.textContent(),/יש להמתין לאימות/);assert.ok(await form.locator('noscript').isVisible());}
 }else{
  await page.waitForFunction(()=>!!window.mockWidget);
  await name.fill('ישראל בדיקה');await phone.fill(mode==='invalid'?'123':'050-0000000');
  await page.evaluate(()=>window.mockWidget.callback('synthetic-token'));
  assert.ok(await submit.isEnabled());
  if(mode==='expired'){
   await page.evaluate(()=>window.mockWidget['expired-callback']());
   assert.ok(await submit.isDisabled());assert.equal(requests,0);assert.match(await status.textContent(),/תוקף האימות פג/);
  }else{
   if(mode==='duplicate'){
    await form.evaluate(f=>{f.requestSubmit();f.requestSubmit();});
   }else await submit.click();
   if(mode==='invalid'){
    assert.match(await status.textContent(),/מספר טלפון ישראלי תקין/);assert.equal(requests,0);
   }else{
    const expected=mode==='success'||mode==='duplicate'?/הבקשה נקלטה/:mode==='mail-fail'?/לא ניתן לאשר/:mode==='rate-limit'?/יותר מדי/:/הפנייה לא נשלחה/;
    await page.waitForFunction(({source})=>new RegExp(source).test(document.querySelector('#contact-status').textContent),{source:expected.source});
    assert.equal(requests,1);assert.ok(await submit.isDisabled());
    if(['success','duplicate'].includes(mode)){assert.equal(sends.length,1);assert.equal(await name.inputValue(),'');assert.ok(await name.isDisabled());assert.equal(sends[0].to,'zivit.law@gmail.com');assert.ok(!sends[0].text.includes('synthetic-token'));}
    else if(mode==='mail-fail')assert.equal(sends.length,1);
    else assert.equal(sends.length,0);
   }
  }
 }
 const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
 assert.equal(layout.width,layout.scroll);assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
 console.log(JSON.stringify({mode,width,requests,verifies,mockSends:sends.length,status:await status.textContent(),layout,errors,unexpected}));
 await page.close();
}
}finally{globalThis.fetch=realFetch;await browser.close();}
