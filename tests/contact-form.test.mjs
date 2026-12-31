import test from 'node:test';
import assert from 'node:assert/strict';
import { contactFormConfig, stagingTurnstileSiteKey } from '../src/config/contact-form.ts';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
const custom = { CONTACT_FORM_ENABLED: 'true', SITE_URL: 'https://zivit-law.example', TURNSTILE_SITE_KEY: '0xSyntheticPublicKeyForTests' };

test('contact UI defaults disabled and refuses preview or reused staging key', () => {
  assert.deepEqual(contactFormConfig({}), {enabled:false});
  assert.throws(()=>contactFormConfig({...custom, CONTACT_FORM_ENABLED:'yes'}));
  assert.throws(()=>contactFormConfig({...custom, SITE_URL:'https://zivit-law.zivit-law.workers.dev'}));
  assert.throws(()=>contactFormConfig({...custom, TURNSTILE_SITE_KEY:stagingTurnstileSiteKey}));
  assert.throws(()=>contactFormConfig({...custom, TURNSTILE_SITE_KEY:undefined}));
  assert.deepEqual(contactFormConfig(custom), {enabled:true,siteKey:custom.TURNSTILE_SITE_KEY});
});

test('opt-in synthetic build includes form and narrow Turnstile CSP, no indexing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'zivit-contact-ui-'));
  try {
    const r = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs','build','--outDir',dir], {
      env:{...process.env, ...custom, SITE_INDEXABLE:'false', ASTRO_TELEMETRY_DISABLED:'1'},encoding:'utf8',
    });
    assert.equal(r.status,0,r.stdout+r.stderr);
    const html = readFileSync(join(dir,'index.html'),'utf8');
    const headers = readFileSync(join(dir,'_headers'),'utf8');
    assert.match(html,/data-contact-sitekey="0xSyntheticPublicKeyForTests"/);
    assert.match(html,/<fieldset disabled/);
    assert.match(html,/id="contact-form-note"/);
    assert.match(html,/href="\/privacy"/);
    assert.ok(html.indexOf('id="contact-form-note"') < html.indexOf('type="submit"'));
    assert.match(html,/src="\/scripts\/contact-form.js"/);
    assert.match(headers,/script-src [^;]*https:\/\/challenges\.cloudflare\.com/);
    assert.match(headers,/frame-src https:\/\/challenges\.cloudflare\.com/);
    assert.match(headers,/X-Robots-Tag: noindex, nofollow/);
    assert.doesNotMatch(headers,/unsafe-inline|unsafe-eval/);
    assert.ok(!html.includes(stagingTurnstileSiteKey));
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

const script = readFileSync(new URL('../public/scripts/contact-form.js',import.meta.url),'utf8');
function harness(response, {start = true, width = 320} = {}) {
  const button={disabled:true}, fields={disabled:true}, status={textContent:'טוען'}, name={value:'ישראל בדיקה',focus(){}}, phone={value:'050-0000000',focus(){}}, website={value:''};
  const elements={'#contact-turnstile':{clientWidth:width},'fieldset':fields,'button[type=submit]':button,'#contact-status':status,'[name=name]':name,'[name=phone]':phone,'[name=website]':website};
  let submit, widget, request, resetCount=0, count=0;
  const form={dataset:{contactSitekey:custom.TURNSTILE_SITE_KEY},querySelector:s=>elements[s],addEventListener:(_,fn)=>submit=fn,reportValidity:()=>true,reset(){ name.value=phone.value=''; }};
  const window={turnstile:{render:(_,opts)=>{ widget=opts; return 'widget'; },reset:()=>resetCount++}};
  const document={querySelector:()=>form,createElement:()=>({addEventListener:(event,fn)=>{if(event==='error')document.error=fn;}}),head:{append:()=>{if(start)window.zivitTurnstileLoaded();}}};
  runInNewContext(script,{window,document,AbortSignal,setTimeout:()=>1,clearTimeout:()=>{},fetch:async(url,opts)=>{count++; request={url,opts}; return response();}});
  return {button,fields,status,name,phone,get widget(){return widget;},ready:()=>window.zivitTurnstileLoaded(),fail:()=>document.error(),submit:()=>submit({preventDefault(){}}),get request(){return request;},get count(){return count;},get resetCount(){return resetCount;}};
}
test('client refuses submit before token, sends one same-origin JSON request, disables on acceptance', async()=>{
  const h=harness(()=>({status:202,json:async()=>({code:'accepted'})}));
  assert.equal(h.button.disabled,true); await h.submit(); assert.equal(h.count,0);
  h.widget.callback('synthetic-token'); assert.equal(h.button.disabled,false);
  await h.submit(); assert.equal(h.count,1); assert.equal(h.request.url,'/api/contact');
  assert.deepEqual(JSON.parse(h.request.opts.body),{name:'ישראל בדיקה',phone:'0500000000',token:'synthetic-token',website:''});
  assert.equal(h.fields.disabled,true); assert.equal(h.button.disabled,true); assert.equal(h.name.value,'');
  await h.submit(); assert.equal(h.count,1);
});
test('client does not auto-retry on uncertain delivery; resets token and reports alternate channels',async()=>{
  const h=harness(()=>({status:502,json:async()=>({code:'delivery_unconfirmed'})}));
  h.widget.callback('synthetic-token'); await h.submit(); assert.equal(h.count,1);
  assert.equal(h.button.disabled,true); assert.equal(h.resetCount,1); assert.match(h.status.textContent,/פנייה כפולה/);
  await h.submit(); assert.equal(h.count,1);
});

test('delayed widget readiness or script failure never locks editing or permits unverified send',async()=>{
  const h=harness(()=>({status:202,json:async()=>({code:'accepted'})}),{start:false});
  assert.equal(h.fields.disabled,false);
  assert.equal(h.button.disabled,true);
  assert.equal(h.widget,undefined);
  await h.submit();assert.equal(h.count,0);
  h.fail();assert.equal(h.fields.disabled,false);assert.equal(h.button.disabled,true);
  assert.match(h.status.textContent,/האימות אינו זמין/);
  h.ready();assert.ok(h.widget);const widget=h.widget;
  h.ready();assert.equal(h.widget,widget);
  h.widget.callback('synthetic-token');assert.equal(h.button.disabled,false);
  await h.submit();assert.equal(h.count,1);
});


test('Turnstile is light and interaction-only, with compact fallback only on narrow forms',()=>{
  const h=harness(()=>({}));
  assert.equal(h.widget.appearance,'interaction-only');
  assert.equal(h.widget.theme,'light');
  assert.equal(h.widget.size,'normal');
  assert.equal(harness(()=>({}),{width:270}).widget.size,'compact');
  assert.equal(h.button.disabled,true);
});
