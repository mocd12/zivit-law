// A4 contact API foundation. Not wired to the live deployment until configured.
const DESTINATION = 'zivit.law@gmail.com';
const MAX_BYTES = 4096;
const ACTION = 'contact';
type EmailResult = { messageId?: string };
export interface ContactEnv {
  CONTACT_ENABLED?: string;
  CONTACT_ORIGIN?: string;
  CONTACT_FROM?: string;
  TURNSTILE_SECRET?: string;
  CONTACT_RATE_LIMIT?: { limit(input: { key: string }): Promise<{ success: boolean }> };
  EMAIL?: { send(input: {from: string; to: string; subject: string; text: string}): Promise<EmailResult> };
}
type Verify = typeof fetch;
const response = (status: number, code: string, additionalHeaders: Record<string,string> = {}) =>
  new Response(JSON.stringify({code}), { status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...additionalHeaders} });

async function readLimited(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('missing_body');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); throw new Error('body_too_large'); }
      chunks.push(value);
    }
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
  if (name.length < 2 || name.length > 80 || /[\p{Cc}\p{Cf}]/u.test(name) || !/^[\p{L}\p{M} .'’״׳-]+$/u.test(name)) return null;
  // Israeli mobile and landline formats (national or +972).
  if (!/^(?:0|\+972)(?:5\d{8}|[23489]\d{7}|7\d{8})$/.test(phone)) return null;
  if (p.token.length < 1 || p.token.length > 2048 || /\s/.test(p.token)) return null;
  return {name,phone,token:p.token};
}

export async function handleContact(request: Request, env: ContactEnv, verify: Verify = fetch): Promise<Response> {
  if (request.method !== 'POST') return response(405,'method_not_allowed',{'Allow':'POST'});
  // Fail closed until every configuration dependency is present.
  if (env.CONTACT_ENABLED !== 'true' || !env.CONTACT_ORIGIN || !env.CONTACT_FROM || !env.TURNSTILE_SECRET || !env.CONTACT_RATE_LIMIT || !env.EMAIL)
    return response(503,'contact_unavailable');
  let origin: URL;
  try { origin = new URL(env.CONTACT_ORIGIN); } catch { return response(503,'contact_unavailable'); }
  if (origin.protocol !== 'https:' || origin.origin !== env.CONTACT_ORIGIN) return response(503,'contact_unavailable');
  if (request.headers.get('Origin') !== origin.origin || new URL(request.url).origin !== origin.origin) return response(403,'invalid_origin');
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') return response(415,'unsupported_media_type');
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return response(403,'invalid_request');
  try {
    const limited = await env.CONTACT_RATE_LIMIT.limit({key: ip});
    if (!limited.success) return response(429,'too_many_requests',{'Retry-After':'60'});
  } catch { return response(503,'contact_unavailable'); }
  let raw: unknown;
  try { raw = await readLimited(request); }
  catch (err) { return response(err instanceof Error && err.message === 'body_too_large' ? 413 : 400,'invalid_request'); }
  const lead = validLead(raw);
  if (!lead) return response(400,'invalid_fields');
  try {
    const result = await verify('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method:'POST',
      body: new URLSearchParams({secret:env.TURNSTILE_SECRET,response:lead.token,remoteip:ip}),
      signal: AbortSignal.timeout(8000),
    });
    if (!result.ok) return response(503,'verification_unavailable');
    const verdict = await result.json() as {success?:boolean; hostname?:string; action?:string};
    if (verdict.success !== true || verdict.hostname !== origin.hostname || verdict.action !== ACTION) return response(403,'verification_failed');
  } catch { return response(503,'verification_unavailable'); }
  try {
    const time = new Intl.DateTimeFormat('he-IL',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Jerusalem'}).format(new Date());
    const result = await env.EMAIL.send({
      to:DESTINATION,from:env.CONTACT_FROM,subject:'פנייה חדשה מאתר המשרד',
      text: ['התקבלה בקשה לתיאום שיחת ייעוץ ראשונית.','',`שם: ${lead.name}`,`טלפון: ${lead.phone}`,`מועד: ${time}`,'','הודעה אוטומטית מאתר זיוית כהן'].join('\n')
    });
    if (!result?.messageId) return response(502,'delivery_unconfirmed');
    // Acceptance for processing is not proof of delivery to Gmail.
    return response(202,'accepted');
  } catch { return response(502,'delivery_unconfirmed'); }
}
