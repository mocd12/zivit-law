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
