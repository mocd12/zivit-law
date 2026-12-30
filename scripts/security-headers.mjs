import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const hashSource = text => "'sha256-" + createHash('sha256').update(text.replace(/\r\n?/g, '\n')).digest('base64') + "'";

// Static output only. Hash exact inline contents after Astro has built the HTML.
export async function htmlFiles(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(path));
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(path);
  }
  return files.sort();
}

export async function staticCsp(dir) {
  const scripts = new Set(), styles = new Set();
  let turnstile = false;
  for (const file of await htmlFiles(dir)) {
    const html = await readFile(file, 'utf8');
    if (/<form\b[^>]*\bdata-contact-sitekey=/i.test(html)) turnstile = true;
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
      if (!/\bsrc\s*=/i.test(match[1])) scripts.add(hashSource(match[2]));
    }
    for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) styles.add(hashSource(match[1]));
  }
  const policy = [
    "default-src 'none'", "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'",
    "form-action 'self'", "img-src 'self'", "font-src 'self'", "connect-src 'self'",
    "script-src 'self' " + [...scripts, ...(turnstile ? ["https://challenges.cloudflare.com"] : [])].join(' '), "style-src 'self' " + [...styles].join(' '),
    turnstile ? "frame-src https://challenges.cloudflare.com" : "frame-src 'none'",
  ].join('; ');
  // Cloudflare _headers lines have a 2,000-character maximum.
  if (('  Content-Security-Policy: ' + policy).length > 2000) throw Error('CSP exceeds Cloudflare header-rule line limit');
  return policy;
}
