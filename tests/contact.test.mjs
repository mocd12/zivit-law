import test from 'node:test';
import assert from 'node:assert/strict';
import {handleContact,validLead} from '../worker/contact.ts';
const origin='https://test.invalid';
const input={name:'ישראל ישראלי',phone:'050-1234567',token:'synthetic-test-token'};
const req=(body=input,opts={})=>new Request(origin+'/api/contact',{
  method:'POST',headers:{'Origin':origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1',...opts.headers},body:JSON.stringify(body),...opts,
});
const verify=async()=>Response.json({success:true,hostname:'test.invalid',action:'contact'});
function fixture(overrides={}){const sent=[];return {sent,env:{CONTACT_ENABLED:'true',CONTACT_ORIGIN:origin,CONTACT_FROM:'forms@test.invalid',TURNSTILE_SECRET:'fake-secret',CONTACT_RATE_LIMIT:{limit:async()=>({success:true})},EMAIL:{send:async(message)=>{sent.push(message);return {messageId:'mock-id'};}},...overrides}};}
test('disabled or not configured fails closed',async()=>{assert.equal((await handleContact(req(),{},verify)).status,503);});
test('GET is not allowed',async()=>{assert.equal((await handleContact(new Request(origin+'/api/contact'),{},verify)).status,405);});
test('valid lead accepted, recipient cannot be supplied by visitor',async()=>{const {env,sent}=fixture();const res=await handleContact(req(),env,verify);assert.equal(res.status,202);assert.equal((await res.json()).code,'accepted');assert.equal(sent.length,1);assert.equal(sent[0].to,'zivit.law@gmail.com');assert.ok(sent[0].text.includes(input.phone.replace(/-/g,'')));assert.ok(!sent[0].text.includes(input.token));});
test('bad origin is rejected',async()=>{const {env,sent}=fixture();assert.equal((await handleContact(req(input,{headers:{Origin:'https://evil.invalid','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'}}),env,verify)).status,403);assert.equal(sent.length,0);});
test('invalid lead fields, honeypot, extra recipient, control characters',async()=>{for(const x of [{...input,phone:'123'},{...input,website:'bot'},{...input,to:'evil@test.invalid'},{...input,name:'א\nב'},{...input,name:'<script>'}])assert.equal(validLead(x),null);});
test('rate limit stops outbound send',async()=>{const {env,sent}=fixture({CONTACT_RATE_LIMIT:{limit:async()=>({success:false})}});assert.equal((await handleContact(req(),env,verify)).status,429);assert.equal(sent.length,0);});
test('invalid verification, action and hostname prevent delivery',async()=>{const {env,sent}=fixture();for(const v of [{success:false},{success:true,hostname:'other.invalid',action:'contact'},{success:true,hostname:'test.invalid',action:'other'}])assert.equal((await handleContact(req(),env,async()=>Response.json(v))).status,403); assert.equal(sent.length,0);});
test('verification unavailable or throwing fails closed',async()=>{const {env,sent}=fixture();assert.equal((await handleContact(req(),env,async()=>{throw Error('mock');})).status,503);assert.equal(sent.length,0);});
test('email service rejects or gives no message id',async()=>{for(const send of [async()=>{throw Error('mock');},async()=>({})]){const {env}=fixture({EMAIL:{send}});assert.equal((await handleContact(req(),env,verify)).status,502);}});
test('oversized body rejected before verification',async()=>{const {env,sent}=fixture();assert.equal((await handleContact(req({...input,name:'א'.repeat(5000)}),env,verify)).status,413);assert.equal(sent.length,0);});
test('supports Israeli landlines and international mobile formatting',()=>{assert.ok(validLead({...input,phone:'+972 50-1234567'}));assert.ok(validLead({...input,phone:'04-1234567'}));});

const shortTimeouts={body:30,rate:30,verify:30,email:30};
test('punctuation-only names rejected, real Unicode letters allowed',()=>{
  assert.equal(validLead({...input,name:'-.'}),null);
  assert.ok(validLead({...input,name:'אבּי דה-לוי'}));
});
test('declared oversize rejected before verification',async()=>{
  const {env,sent}=fixture();
  const r=req(input,{headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1','Content-Length':'4097'}});
  assert.equal((await handleContact(r,env,verify)).status,413);
  assert.equal(sent.length,0);
});
test('incomplete stream times out even if cancellation never resolves',async()=>{
  const {env,sent}=fixture();let cancelled=false;
  const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array([123]));},cancel(){cancelled=true;return new Promise(()=>{});}});
  const r=new Request(origin+'/api/contact',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:stream,duplex:'half'});
  assert.equal((await handleContact(r,env,verify,shortTimeouts)).status,408);
  assert.equal(cancelled,true);assert.equal(sent.length,0);
});
test('rate, verification and send waits are bounded, ambiguous mail is not retried',async()=>{
  const pending=()=>new Promise(()=>{});
  let calls=0;
  const rate=fixture({CONTACT_RATE_LIMIT:{limit:pending}});
  assert.equal((await handleContact(req(),rate.env,verify,shortTimeouts)).status,503);
  const v=fixture();
  assert.equal((await handleContact(req(),v.env,pending,shortTimeouts)).status,503);
  const m=fixture({EMAIL:{send:()=>{calls++;return pending();}}});
  assert.equal((await handleContact(req(),m.env,verify,shortTimeouts)).status,502);
  assert.equal(calls,1);
});
test('bad content type, missing IP, malformed JSON and wrong request host fail closed',async()=>{
  const {env,sent}=fixture();
  const h={Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'};
  for(const [r,status] of [
    [new Request(origin+'/api/contact',{method:'POST',headers:{...h,'Content-Type':'text/plain'},body:'{}'}),415],
    [new Request(origin+'/api/contact',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'}),403],
    [new Request(origin+'/api/contact',{method:'POST',headers:h,body:'{'}),400],
    [new Request('https://other.invalid/api/contact',{method:'POST',headers:h,body:'{}'}),403],
  ]) assert.equal((await handleContact(r,env,verify)).status,status);
  assert.equal(sent.length,0);
});
test('router covers API root, unknown route, disabled contact and static delegation',async()=>{
  const {default:worker}=await import('../worker/index.ts');
  const hits=[];const env={ASSETS:{fetch:async r=>{hits.push(r.url);return new Response('asset');}}};
  for(const [path,method,status] of [['/api','GET',404],['/api/unknown','GET',404],['/api/contact','POST',503],['/api/contact','GET',405]]){
    const r=await worker.fetch(new Request(origin+path,{method}),env);
    assert.equal(r.status,status);
    assert.equal(r.headers.get('cache-control'),'no-store');
    assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
    assert.equal(r.headers.get('x-content-type-options'),'nosniff');
  }
  assert.equal(hits.length,0);
  assert.equal(await (await worker.fetch(new Request(origin+'/'),env)).text(),'asset');
  assert.equal(hits.length,1);
});

test('known Cloudflare preview hosts cannot activate live mail',async()=>{
  const staging='https://zivit-law.zivit-law.workers.dev';
  const {env,sent}=fixture({CONTACT_ORIGIN:staging});
  const request=new Request(staging+'/api/contact',{method:'POST',headers:{Origin:staging,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify(input)});
  assert.equal((await handleContact(request,env,verify)).status,503);
  assert.equal(sent.length,0);
});
