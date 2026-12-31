/* Loaded only by the opt-in custom-domain form. Never store or log input. */
(() => {
  const form = document.querySelector('form[data-contact-sitekey]');
  if (!form) return;
  const fields = form.querySelector('fieldset');
  const button = form.querySelector('button[type=submit]');
  const status = form.querySelector('#contact-status');
  const name = form.querySelector('[name=name]');
  const phone = form.querySelector('[name=phone]');
  const website = form.querySelector('[name=website]');
  let token = '', widgetId, busy = false, accepted = false;
  const setStatus = message => { status.textContent = message; };
  setStatus('טוען את אימות האבטחה…');
  const update = () => { button.disabled = busy || accepted || !token; };
  // Editing does not need a challenge token; actual submission always does.
  // Without this local script the HTML remains disabled (no-JS fail closed).
  fields.disabled = false;
  update();
  const reset = () => {
    token = '';
    update();
    if (widgetId !== undefined) {
      try { window.turnstile.reset(widgetId); } catch { setStatus('האימות אינו זמין. ניתן לפנות בטלפון או ב־WhatsApp.'); }
    }
  };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || accepted || !token || !form.reportValidity()) return;
    const fullName = name.value.trim().normalize('NFC');
    const number = phone.value.trim().replace(/[ ()-]/g, '');
    if (!/^[\p{L}\p{M} .'’״׳-]{2,80}$/u.test(fullName) || !/\p{L}/u.test(fullName)) {
      setStatus('יש להזין שם מלא תקין.'); name.focus(); return;
    }
    if (!/^(?:0|\+972)(?:5\d{8}|[23489]\d{7}|7\d{8})$/.test(number)) {
      setStatus('יש להזין מספר טלפון ישראלי תקין.'); phone.focus(); return;
    }
    busy = true; update(); name.readOnly = phone.readOnly = true;
    setStatus('שולח את הבקשה…');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({name: fullName, phone: number, token, website: website.value}),
        credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(30000),
      });
      const body = await response.json();
      if (response.status === 202 && body.code === 'accepted') {
        accepted = true; form.reset(); fields.disabled = true;
        setStatus('הבקשה נקלטה לשליחה. תודה על הפנייה.');
      } else if (response.status === 502 || response.status === 408) {
        setStatus('לא ניתן לאשר את השליחה. כדי להימנע מפנייה כפולה, מומלץ לפנות בטלפון או ב־WhatsApp.');
      } else if (body.code === 'test_window_closed') {
        setStatus('חלון הבדיקה הסתיים. לא נשלחה פנייה.');
      } else if (body.code === 'test_data_only') {
        setStatus('בסביבת הבדיקה ניתן לשלוח רק את הפרטים הפיקטיביים שמופיעים מעל הכפתור.');
      } else if (response.status === 429) {
        setStatus('בוצעו יותר מדי ניסיונות. אפשר להמתין דקה או לפנות בטלפון.');
      } else {
        setStatus('הפנייה לא נשלחה. אפשר לנסות שוב לאחר אימות או לפנות בטלפון.');
      }
    } catch {
      setStatus('לא ניתן לאשר את השליחה. מומלץ לפנות בטלפון או ב־WhatsApp.');
    } finally {
      busy = false; name.readOnly = phone.readOnly = false;
      if (!accepted) reset(); else update();
    }
  });
  let rendered = false;
  let loadingTimer;
  const unavailable = () => {
    clearTimeout(loadingTimer);
    token = ''; update();
    if (!busy && !accepted) setStatus('האימות אינו זמין. ניתן לפנות בטלפון או ב־WhatsApp.');
  };
  // Turnstile calls this named function when its API is ready. A script element
  // load event alone can occur while the API is still initializing.
  window.zivitTurnstileLoaded = () => {
    if (rendered) return;
    clearTimeout(loadingTimer);
    try {
      if (typeof window.turnstile?.render !== 'function') { unavailable(); return; }
      rendered = true;
      setStatus('טוען את אימות האבטחה…');
      const width = form.querySelector('#contact-turnstile')?.clientWidth;
      widgetId = window.turnstile.render('#contact-turnstile', {
        sitekey: form.dataset.contactSitekey, action: 'contact',
        appearance: 'interaction-only', theme: 'light', size: width > 0 && width < 300 ? 'compact' : 'normal',
        'response-field': false,
        callback: value => { token = value; update(); if (!busy && !accepted && /טוען את אימות|תוקף האימות פג|האימות אינו זמין/.test(status.textContent)) setStatus(''); },
        'expired-callback': () => { token = ''; update(); if (!busy && !accepted) setStatus('תוקף האימות פג. יש להמתין לאימות חוזר.'); },
        'error-callback': unavailable,
        'timeout-callback': unavailable,
      });
    } catch { unavailable(); }
  };
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=zivitTurnstileLoaded';
  script.async = true;
  script.addEventListener('error', unavailable);
  loadingTimer = setTimeout(unavailable, 15000);
  document.head.append(script);
})();
