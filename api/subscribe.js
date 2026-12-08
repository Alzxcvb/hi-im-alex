const GFORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScU9XIiJYrDDp0v9H0oobnZj2mXQbO4qS8aBzVrcP4sNEvuJA/formResponse';
const GFORM_NAME_ENTRY = 'entry.42988216';
const GFORM_EMAIL_ENTRY = 'entry.1779722930';
// Added 2026-09-19. Vercel's Hobby plan keeps runtime logs for one hour, so the
// submitter ip was being lost before anyone could look at it. Writing it into
// the response sheet instead gives permanent retention of the one field that
// matters, at no cost. Not required on the form, so it can never block a real
// submission.
const GFORM_DIAG_ENTRY = 'entry.1524134786';
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function parseBody(req) {
  const ct = (req.headers['content-type'] || '').toLowerCase();
  if (typeof req.body === 'object' && req.body) return req.body;
  const raw = typeof req.body === 'string' ? req.body : '';
  if (ct.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(raw));
  }
  if (ct.includes('application/json')) {
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return {};
}

// Nothing is thrown away. Submissions that fail a check are still recorded,
// they are just labelled so the real signups stay countable and the honest
// number is always available: total submissions vs verified humans.
async function recordToGForm(name, email, diagnostics) {
  const params = new URLSearchParams();
  if (name) params.set(GFORM_NAME_ENTRY, name);
  params.set(GFORM_EMAIL_ENTRY, email);
  params.set('emailAddress', email);
  if (diagnostics) params.set(GFORM_DIAG_ENTRY, diagnostics);
  try {
    const gres = await fetch(GFORM_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (hi-im-alex lead capture)',
      },
      body: params.toString(),
      redirect: 'manual',
      // A hung request must not hold the visitor on a blank page (added 2026-12-08).
      signal: AbortSignal.timeout(8000),
    });
    console.log(JSON.stringify({ type: 'gform_result', status: gres.status, email }));
    // Google answers 200 when the row is written. Anything else (a closed form,
    // a changed field, a sign in wall) means the row was NOT saved.
    return gres.status === 200;
  } catch (err) {
    console.error('GForm submit failed:', err && err.message);
    return false;
  }
}

async function turnstileOk(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // Until the secret is set in Vercel, Turnstile is simply not enforced.
  if (!secret) return { enforced: false, ok: true };
  if (!token) return { enforced: true, ok: false, why: 'no token' };
  try {
    const params = new URLSearchParams({ secret, response: token });
    if (ip) params.set('remoteip', ip);
    const r = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const data = await r.json();
    return { enforced: true, ok: !!data.success, why: (data['error-codes'] || []).join(',') };
  } catch (err) {
    // A Cloudflare outage must not swallow a real signup.
    console.error('Turnstile verify failed open:', err && err.message);
    return { enforced: true, ok: true, why: 'verify threw, failed open' };
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).send('Method not allowed');
    return;
  }

  const body = parseBody(req);
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ua = String(req.headers['user-agent'] || '');
  // A cell that starts with = + - or @ can be read as a formula by a spreadsheet,
  // so those are taken off the front of the name and the email (added 2026-12-08).
  const plain = (v) => String(v || '').trim().replace(/^[=+\-@\s]+/, '');
  const name = plain(body.name).slice(0, 150);
  const email = plain(body.email_address || body.email).slice(0, 200);
  // Optional firm name from the case study signup form (2026-12-01). It rides in the
  // diagnostics column, so the "|" separator and line breaks are taken out.
  const firm = String(body.firm || '').replace(/\s*[|\r\n]+\s*/g, ' ').trim().slice(0, 150);
  // Optional phone number from the live session signup form (2026-12-08). It rides in
  // the diagnostics column like firm does. Only phone characters are kept.
  const phone = String(body.phone || '').normalize('NFKC').replace(/[^0-9+()./ x-]/gi, '').replace(/\s+/g, ' ').trim().slice(0, 30);

  // Which form this came from. The Origin header only carries the host, so
  // without this a homepage submission and a /setup submission are identical in
  // the sheet. Each form ships a hidden src value.
  // The most informative value is the absence of one: src=none means the caller
  // never rendered either page and posted straight at the API, which is exactly
  // what the August bot did.
  const src = String(body.src || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 24);

  // Where the browser goes next. Case study signups (src starting "casestudy") land
  // on the case study video page; every other form keeps the starter guide PDF.
  const isCaseStudy = src.toLowerCase().startsWith('casestudy');
  // Live session signups (src starting "live", added 2026-12-08) land on the
  // confirmation page. If the row could not be saved they are sent back to the form
  // with a plain message, so nobody is told they have a seat when no row exists.
  const isLive = src.toLowerCase().startsWith('live');
  const nextOk = isLive ? '/registered/' : isCaseStudy ? '/casestudy/watch/' : '/starter-guide.pdf';
  const nextBadEmail = isLive ? '/?e=email#register' : isCaseStudy ? '/casestudy/#register' : '/starter-guide.pdf';

  const flags = [];

  // 1. Honeypot. The form ships a hidden field no human ever sees or fills.
  // The live session form names its hidden field hp_field, so a browser's autofill
  // does not mistake it for a real "company website" box.
  if (String(body.company_website || body.hp_field || '').trim()) flags.push('honeypot');

  // 2. Same origin. A browser posting our own form sends these; a script usually does not.
  const host = String(req.headers.host || '');
  const origin = String(req.headers.origin || req.headers.referer || '');
  if (!origin) flags.push('no origin');
  else if (host && !origin.includes(host)) flags.push('foreign origin');

  // 3. Machine generated names: the August 2026 bot used ten random lowercase letters.
  // On the live session form a lowercase one word name ("christopher") is common for
  // real people, so there it only counts when another check has already fired.
  if (/^[a-z]{8,12}$/.test(name) && (!isLive || flags.length)) flags.push('random name');

  // 4. Turnstile, once the secret exists in the environment.
  const ts = await turnstileOk(String(body['cf-turnstile-response'] || ''), ip);
  if (ts.enforced && !ts.ok) flags.push('turnstile: ' + ts.why);

  const validEmail = /.+@.+\..+/.test(email);
  if (!validEmail) {
    console.log(JSON.stringify({ type: 'lead_discarded', at: new Date().toISOString(), reason: 'unusable email', ip, ua }));
    res.writeHead(302, { Location: nextBadEmail });
    res.end();
    return;
  }

  const suspected = flags.length > 0;

  console.log(JSON.stringify({
    type: suspected ? 'lead_flagged' : 'lead',
    at: new Date().toISOString(),
    name,
    email,
    ip,
    ua,
    flags,
    turnstile: ts.enforced ? 'enforced' : 'not enforced',
  }));

  // Flagged rows are kept, with the reason written into the name column so the
  // spreadsheet itself says which submissions are trustworthy.
  const recordedName = suspected ? `[FLAGGED ${flags.join(' + ')}] ${name}`.slice(0, 200) : name;

  // Provenance goes in its own column so it stays sortable and never has to be
  // untangled from the name. Long values are trimmed to keep the cell readable.
  // (src is worked out near the top of the handler, see above.)
  const diagnostics = [
    `src=${src || 'none'}`,
    ...(firm ? [`firm=${firm}`] : []),
    ...(phone ? [`phone=${phone}`] : []),
    `ip=${ip || 'none'}`,
    `ua=${ua ? ua.slice(0, 120) : 'none'}`,
    `origin=${origin ? origin.slice(0, 80) : 'none'}`,
    `flags=${flags.length ? flags.join('+') : 'none'}`,
  ].join(' | ');

  const saved = await recordToGForm(recordedName, email, diagnostics);

  // Only the live session form acts on a failed save. Every older form keeps its
  // old behaviour and goes on to its usual page.
  if (isLive && !saved) {
    console.error(JSON.stringify({ type: 'lead_not_saved', at: new Date().toISOString(), name, email, phone, src }));
    res.writeHead(302, { Location: '/?e=save#register' });
    res.end();
    return;
  }

  res.writeHead(302, { Location: nextOk });
  res.end();
}
