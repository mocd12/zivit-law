import { apiResponse as response } from './response.ts';
import { stagingContactOrigin, stagingTestName, stagingTestPhone } from '../src/config/staging-test.ts';

// A4 contact API foundation. Not wired to the live deployment until configured.
const DESTINATION = 'zivit.law@gmail.com';
const MAX_BYTES = 4096;
const ACTION = 'contact';
type EmailResult = { messageId?: string };
export interface ContactEnv {
  CONTACT_ENABLED?: string;
  CONTACT_ORIGIN?: string;
  CONTACT_TEST_UNTIL?: string;
  CONTACT_FROM?: string;
  TURNSTILE_SECRET?: string;
  CONTACT_RATE_LIMIT?: { limit(input: { key: string }): Promise<{ success: boolean }> };
  EMAIL?: { send(input: {from: string; to: string; subject: string; text: string}): Promise<EmailResult> };
}
type Verify = typeof fetch;
export type ContactTimeouts = { body: number; rate: number; verify: number; email: number };
const DEFAULT_TIMEOUTS: ContactTimeouts = { body: 5000, rate: 3000, verify: 8000, email: 10000 };

async function within<T>(task: Promise<T>, ms: number, errorCode: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([task, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(errorCode)), ms);
    })]);
  } finally { if (timer !== undefined) clearTimeout(timer); }
}

async function readLimited(request: Request, timeoutMs: number) {
  const declared = request.headers.get('Content-Length');
  if (declared !== null) {
    if (!/^\d+$/.test(declared)) throw new Error('invalid_length');
    if (Number(declared) > MAX_BYTES) throw new Error('body_too_large');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new Error('missing_body');
  const chunks: Uint8Array[] = [];
  let size = 0;
  const task = async () => {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) throw new Error('body_too_large');
      chunks.push(value);
    }
  };
  try { await within(task(), timeoutMs, 'body_timeout'); }
  catch (error) {
    // Cancellation can itself stall; never wait for it to finish.
    void reader.cancel().catch(() => {});
    throw error;
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
}

export function validLead(input: unknown): {name: string; phone: string; token: string} | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const p = input as Record<string,unknown>;
  if (Object.keys(p).some(key => !['name','phone','token','website'].includes(key))) return null;
  if (p.website !== undefined && p.website !== '') return null; // honeypot
  if (typeof p.name !== 'string' || typeof p.phone !== 'string' || typeof p.token !== 'string') return null;
  const name = p.name.trim().normalize('NFC');
  const phone = p.phone.trim().replace(/[ ()-]/g,'');
  if (name.length < 2 || name.length > 80 || !/\p{L}/u.test(name) || /[\p{Cc}\p{Cf}]/u.test(name) || !/^[\p{L}\p{M} .'’״׳-]+$/u.test(name)) return null;
  // Israeli mobile and landline formats (national or +972).
  if (!/^(?:0|\+972)(?:5\d{8}|[23489]\d{7}|7\d{8})$/.test(phone)) return null;
  if (p.token.length < 1 || p.token.length > 2048 || /\s/.test(p.token)) return null;
  return {name,phone,token:p.token};
}

export async function handleContact(request: Request, env: ContactEnv, verify: Verify = fetch, timeouts: ContactTimeouts = DEFAULT_TIMEOUTS): Promise<Response> {
  if (request.method !== 'POST') return response(405,'method_not_allowed',{'Allow':'POST'});
  // Fail closed until every configuration dependency is present.
  if (env.CONTACT_ENABLED !== 'true' || !env.CONTACT_ORIGIN || !env.CONTACT_FROM || !env.TURNSTILE_SECRET || !env.CONTACT_RATE_LIMIT || !env.EMAIL)
    return response(503,'contact_unavailable');
  const secret = env.TURNSTILE_SECRET;
  let origin: URL;
  try { origin = new URL(env.CONTACT_ORIGIN); } catch { return response(503,'contact_unavailable'); }
  if (origin.protocol !== 'https:' || origin.origin !== env.CONTACT_ORIGIN ||
      /(?:^|\.)(workers\.dev|pages\.dev|localhost)$/i.test(origin.hostname)) return response(503,'contact_unavailable');
  const isStaging = origin.origin === stagingContactOrigin;
  if (isStaging) {
    const cutoff = Date.parse(env.CONTACT_TEST_UNTIL ?? '');
    if (!Number.isFinite(cutoff) || Date.now() >= cutoff) return response(503,'test_window_closed');
  }
  if (request.headers.get('Origin') !== origin.origin || new URL(request.url).origin !== origin.origin) return response(403,'invalid_origin');
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') return response(415,'unsupported_media_type');
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return response(403,'invalid_request');
  try {
    const limited = await within(env.CONTACT_RATE_LIMIT.limit({key: ip}), timeouts.rate, 'rate_timeout');
    if (!limited.success) return response(429,'too_many_requests',{'Retry-After':'60'});
  } catch { return response(503,'contact_unavailable'); }
  let raw: unknown;
  try { raw = await readLimited(request, timeouts.body); }
  catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'body_too_large') return response(413, 'invalid_request');
    if (code === 'body_timeout') return response(408, 'request_timeout');
    return response(400, 'invalid_request');
  }
  const lead = validLead(raw);
  if (!lead) return response(400,'invalid_fields');
  // Staging can send only an explicitly synthetic lead. Never deliver real client details from staging.
  if (isStaging && (lead.name !== stagingTestName || lead.phone !== stagingTestPhone))
    return response(400,'test_data_only');
  try {
    const verdict = await within((async () => {
      const result = await verify('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method:'POST',
        body: new URLSearchParams({secret,response:lead.token,remoteip:ip}),
        signal: AbortSignal.timeout(timeouts.verify),
      });
      if (!result.ok) throw Error('verification_unavailable');
      return await result.json() as {success?:boolean; hostname?:string; action?:string};
    })(), timeouts.verify, 'verification_timeout');
    if (verdict.success !== true || verdict.hostname !== origin.hostname || verdict.action !== ACTION) return response(403,'verification_failed');
  } catch { return response(503,'verification_unavailable'); }
  try {
    const time = new Intl.DateTimeFormat('he-IL',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Jerusalem'}).format(new Date());
    const result = await within(env.EMAIL.send({
      to:DESTINATION,from:env.CONTACT_FROM,subject:isStaging?'[בדיקה] פנייה מאתר המשרד':'פנייה חדשה מאתר המשרד',
      text: ['התקבלה בקשה לתיאום שיחת ייעוץ ראשונית.','',`שם: ${lead.name}`,`טלפון: ${lead.phone}`,`מועד: ${time}`,'','הודעה אוטומטית מאתר זיוית כהן'].join('\n')
    }), timeouts.email, 'email_timeout');
    if (!result?.messageId) return response(502,'delivery_unconfirmed');
    // Acceptance for processing is not proof of delivery to Gmail.
    return response(202,'accepted');
  } catch { return response(502,'delivery_unconfirmed'); }
}
