import { categories } from '../shared/categories.js';

const categoryNames = new Set(categories.map(category => category.name));
const samples = [
  ['ananya','Ananya Rao','BSc Computer Science','Python Basics','Tech','Video Editing','Get comfortable with Python, write your first script, and build a small project together.',60],
  ['kabir','Kabir Shah','BA Media Studies','Video Editing','Media','Figma','Learn clean cuts, transitions, and sound design by editing a short reel together.',60],
  ['meera','Meera Iyer','BDes Visual Communication','Figma','Design','Python Basics','Turn an app idea into a clickable Figma prototype with components and auto layout.',60],
  ['rohan','Rohan Nair','BBA','Interview Practice','Career','Public Speaking','Practice common interview questions and get feedback on structure and delivery.',45],
  ['sana','Sana Khan','BA English','Conversational Spanish','Languages','Photography','Pick up everyday Spanish through short, relaxed conversations.',30],
  ['dev','Dev Menon','BSc Data Science','Photography','Lifestyle','Data Visualisation','Practice framing, lighting, and manual controls with the camera you already have.',45],
  ['isha','Isha Kulkarni','BSc Data Science','Data Visualisation','Data & AI','Poster Design','Turn a small dataset into a readable dashboard with three charts.',60],
  ['yash','Yash Verma','BSc Mathematics','Probability for Beginners','Math & Statistics','Python Basics','Learn to reason about uncertainty using games and everyday examples.',45],
  ['tara','Tara Bose','BSc Physics','Research Poster Design','Science & Research','Figma','Plan a clear scientific poster with a research question, figure, and takeaway.',45],
  ['vivek','Vivek Joshi','BSc Environmental Science','Campus Biodiversity Walk','Environment','Photography','Learn to document common plants on campus and record simple observations.',60],
  ['diya','Diya Sen','BA English','Short Story Workshop','Writing & Literature','Guitar Basics','Outline a short story and get peer feedback on your opening scene.',45],
  ['aarav','Aarav Gupta','BA Performing Arts','Guitar Basics','Music & Performance','Video Editing','Practise three beginner chords and a simple strumming pattern.',30],
  ['leena','Leena Das','BDes Product Design','Paper Model Making','Crafts & DIY','Public Speaking','Make a compact paper prototype using folding and simple joints.',45],
  ['nikhil','Nikhil Bhat','BA Communication','Public Speaking','Communication','Interview Practice','Structure a two-minute talk and practise delivery with a peer.',45],
  ['riya','Riya Patel','BCom','Spreadsheet Budgeting','Business & Finance','Data Visualisation','Build a basic budget template with formulas and category summaries.',45],
  ['omar','Omar Ali','BSc Sports Science','Badminton Footwork','Sports & Fitness','Conversational Spanish','Practise basic court movement and recovery steps through slow drills.',30],
  ['zoya','Zoya Ahmed','BDes Interaction Design','UI Motion & Micro-interactions','Design','Watercolor Sketching','Animate smooth button states, easing curves, and interactive prototypes.',60],
  ['arjun','Arjun Deshmukh','BTech CSE','Git & GitHub Workflows','Tech','Acoustic Fingerstyle','Master branches, pull requests, rebasing, and clean team commits.',45],
  ['nisha','Nisha Reddy','BA Economics','Excel Pivot Dashboards','Business & Finance','French Pronunciation','Turn messy club expense sheets into interactive pivot summaries.',45],
  ['kunal','Kunal Malhotra','BSc Data Science','SQL Query Essentials','Data & AI','Sketching Portraits','Write clean joins, window functions, and aggregations on real tables.',60],
  ['priya','Priya Nair','BA Music','Acoustic Fingerstyle','Music & Performance','Podcast Audio Mixing','Learn thumb-independent picking patterns and clean chord transitions.',45],
  ['sid','Siddharth Rao','BDes Communication','Podcast Audio Mixing','Media','UI Motion & Micro-interactions','Clean room noise, balance vocals, and export broadcast-ready episodes.',60],
  ['elena','Elena D Souza','BA Literature','Essay Editing & Clarity','Writing & Literature','Origami Geometry','Tighten thesis statements, structure arguments, and cut filler prose.',30],
  ['vikram','Vikram Kapoor','BTech Mechanical','3D CAD Basics','Crafts & DIY','Chess Endgames','Model a printable desk stand with clean constraints and fillets.',90],
];

const encoder = new TextEncoder();
const now = () => Math.floor(Date.now() / 1000);
const hex = value => Array.from(new Uint8Array(value), byte => byte.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const json = (data, status = 200, headers = {}) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
});
function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}
function field(body, key, min, max) {
  const value = typeof body[key] === 'string' ? body[key].trim() : '';
  if (value.length < min || value.length > max) {
    fail(400, min ? `Enter ${key.replaceAll('_', ' ')} between ${min} and ${max} characters.` : `Keep ${key.replaceAll('_', ' ')} within ${max} characters.`);
  }
  return value;
}
async function input(request) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) fail(415, 'Send a JSON request.');
  const reader = request.body?.getReader();
  if (!reader) fail(400, 'A request body is required.');
  let size = 0;
  let content = '';
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) {
      await reader.cancel();
      fail(413, 'The request is too large.');
    }
    content += decoder.decode(value, { stream: true });
  }
  try {
    const value = JSON.parse(content + decoder.decode());
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    fail(400, 'Enter valid JSON.');
  }
}
async function passwordDigest(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256',
  }, key, 256));
}
function sameDigest(a, b) {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
async function sha256(value) {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}
function generateOtpCode() {
  const limit = 4294000000;
  for (;;) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0];
    if (n < limit) return String(n % 1000000).padStart(6, '0');
  }
}
function normalizeEmail(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    fail(400, 'Enter a valid campus or personal email address.');
  }
  return email;
}
async function uniqueHandleForEmail(db, email) {
  let base = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20);
  if (base.length < 3) base = (base + 'user').slice(0, 20);
  for (let i = 0; i < 6; i += 1) {
    const suffix = i === 0 ? '' : '_' + hex(crypto.getRandomValues(new Uint8Array(2)));
    const candidate = (base.slice(0, 30 - suffix.length) + suffix).toLowerCase();
    const existing = await db.prepare('SELECT id FROM people WHERE handle=?').bind(candidate).first();
    if (!existing) return candidate;
  }
  return 'user_' + hex(crypto.getRandomValues(new Uint8Array(4)));
}
async function sendOtpEmail(env, email, code) {
  const subject = `Your SkillSwap verification code: ${code}`;
  const text = `Use verification code ${code} to sign in to SkillSwap. This code expires in 10 minutes.`;
  const html = `<div style="font-family:system-ui,sans-serif;padding:24px;background:#101118;color:#f8fafc;border-radius:16px">
    <p style="letter-spacing:.14em;font-size:12px;color:#d1e3dd;margin:0 0 8px">SKILLSWAP CAMPUS EXCHANGE</p>
    <h2 style="margin:0 0 12px;font-size:20px">Your one-time verification code</h2>
    <div style="font-family:monospace;font-size:32px;font-weight:800;letter-spacing:.22em;padding:14px 18px;background:#181a28;border:1px solid #484394;border-radius:12px;display:inline-block;color:#ffffff">${code}</div>
    <p style="margin:14px 0 0;color:#cbd5e1;font-size:14px">Enter this 6-digit code in SkillSwap within 10 minutes. If you did not request this code, you can safely ignore this email.</p>
  </div>`;

  if (typeof env.sendSmtpMail === 'function') {
    try {
      await env.sendSmtpMail({ to: email, subject, text, html });
      return { delivery: 'email' };
    } catch {
      fail(502, 'Could not send verification email via SMTP. Check SMTP_USER and SMTP_PASS.');
    }
  }
  const resendKey = typeof env.RESEND_API_KEY === 'string' ? env.RESEND_API_KEY.trim() : '';
  const webhookUrl = typeof env.OTP_WEBHOOK_URL === 'string' ? env.OTP_WEBHOOK_URL.trim() : '';
  if (resendKey) {
    const from = (typeof env.OTP_FROM_EMAIL === 'string' && env.OTP_FROM_EMAIL.trim()) || 'SkillSwap <onboarding@resend.dev>';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [email], subject, text, html }),
    });
    if (!response.ok) {
      let detail = '';
      try { detail = (await response.json())?.message || ''; } catch {}
      fail(502, detail ? `Email provider rejected delivery: ${detail}` : 'Could not send verification email right now.');
    }
    return { delivery: 'email' };
  }
  if (webhookUrl) {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: email, code, subject, text, html, expiresMinutes: 10 }),
    });
    if (!response.ok) fail(502, 'Could not deliver verification email right now.');
    return { delivery: 'email' };
  }
  fail(503, 'Email delivery is not configured yet. Add SMTP_USER and SMTP_PASS in .env.local (or Vercel Environment Variables) to send OTP codes to your email.');
}
async function publicToken(request) {
  const token = request.headers.get('cookie')?.match(/(?:^|;\s*)skillswap=([a-f0-9]{48})(?:;|$)/)?.[1];
  return token ? sha256(token) : null;
}
function cookie(request, value, age) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `skillswap=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure}`;
}
async function seed(db) {
  if (await db.prepare("SELECT id FROM offers WHERE id='sample-vikram'").first()) return;
  await db.batch(samples.flatMap(([handle, name, program, title, category, wants, description, minutes]) => {
    const id = 'sample-' + handle;
    return [
      db.prepare('INSERT OR IGNORE INTO people (id,handle,name,program) VALUES (?,?,?,?)').bind(id, id, name, program),
      db.prepare('INSERT OR IGNORE INTO offers (id,person_id,title,category,wants,description,minutes,created) VALUES (?,?,?,?,?,?,?,?)').bind(id, id, title, category, wants, description, minutes, 0),
    ];
  }));
}

const offerColumns = `o.*,p.name,p.program,(p.digest IS NULL) AS sample,
  (SELECT ROUND(AVG(f.rating),1) FROM feedback f JOIN swaps s ON s.id=f.swap_id
   JOIN offers related ON related.id=s.offer_id WHERE related.person_id=p.id AND f.author_id=s.learner_id) AS rating`;
const swapColumns = `s.*,o.title,o.minutes,o.person_id AS owner_id,teacher.name AS owner_name,learner.name AS learner_name`;
const swapJoins = `FROM swaps s JOIN offers o ON o.id=s.offer_id
  JOIN people teacher ON teacher.id=o.person_id JOIN people learner ON learner.id=s.learner_id`;

function exchangeMatches(offers) {
  const normalized = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const skills = new Map();
  for (const offer of offers) {
    const key = normalized(offer.title);
    if (!key) continue;
    if (!skills.has(key)) skills.set(key, []);
    skills.get(key).push(offer);
  }
  const next = offer => (skills.get(normalized(offer.wants)) ?? []).filter(other => other.person_id !== offer.person_id).slice(0, 12);
  const cycles = new Map();
  function add(path) {
    const key = path.map(offer => offer.id).sort().join(':');
    if (!cycles.has(key)) cycles.set(key, path.map(({ id, person_id, name, title, wants, sample }) => ({ id, person_id, name, title, wants, sample })));
  }
  for (const first of offers) {
    for (const second of next(first)) {
      if (normalized(second.wants) === normalized(first.title)) add([first, second]);
      for (const third of next(second)) {
        if (third.person_id !== first.person_id && normalized(third.wants) === normalized(first.title)) add([first, second, third]);
      }
    }
  }
  return [...cycles.values()];
}

async function api(request, env, url) {
  const db = env.DB;
  const path = url.pathname;
  const method = request.method;
  const token = await publicToken(request);
  const account = token && await db.prepare(`SELECT p.id,p.name,p.handle,p.program,p.email,
    (SELECT COALESCE(SUM(amount),0) FROM ledger WHERE person_id=p.id) AS balance
    FROM sessions s JOIN people p ON p.id=s.person_id WHERE s.token=? AND s.expires>?`).bind(token, now()).first();
  if (method === 'POST' && (request.headers.get('sec-fetch-site') === 'cross-site' ||
    (request.headers.get('origin') && request.headers.get('origin') !== url.origin))) {
    fail(403, 'Open SkillSwap directly to make changes.');
  }

  if (method === 'GET' && path === '/api/discover') {
    await seed(db);
    const { results: offers } = await db.prepare(`SELECT ${offerColumns} FROM offers o JOIN people p ON p.id=o.person_id
      ORDER BY o.created DESC, CASE WHEN o.created=0 THEN o.rowid END, o.id LIMIT 250`).all();
    const impact = await db.prepare(`SELECT COUNT(*) AS completed,COALESCE(SUM(o.minutes),0) AS minutes
      FROM swaps s JOIN offers o ON o.id=s.offer_id WHERE s.state='completed'`).first();
    const members = await db.prepare('SELECT COUNT(*) AS count FROM people WHERE digest IS NOT NULL').first();
    const matches = exchangeMatches(offers)
      .sort((a, b) => Number(b.some(offer => offer.person_id === account?.id)) - Number(a.some(offer => offer.person_id === account?.id)))
      .slice(0, 12);
    const mostWanted = await db.prepare(`SELECT MIN(trim(o.wants)) AS skill, COUNT(DISTINCT o.person_id) AS learners,
        (p.digest IS NULL) AS sample
      FROM offers o JOIN people p ON p.id=o.person_id
      WHERE trim(o.wants)<>''
      GROUP BY (p.digest IS NULL), trim(o.wants) COLLATE NOCASE
      ORDER BY sample, learners DESC, skill COLLATE NOCASE LIMIT 1`).first();
    return json({ account: account || null, offers, mostWanted: mostWanted || null, impact: { ...impact, members: members.count }, matches });
  }

  if (method === 'POST' && path === '/api/auth/otp/request') {
    const body = await input(request);
    const email = normalizeEmail(body);
    const existingOtp = await db.prepare('SELECT created FROM email_otps WHERE email=?').bind(email).first();
    const current = now();
    if (existingOtp && current - existingOtp.created < 25) {
      fail(429, 'Wait a few seconds before requesting another OTP code.');
    }
    const code = generateOtpCode();
    const otpSalt = random();
    const codeHash = await sha256(`${otpSalt}:${code}`);
    const existingPerson = await db.prepare('SELECT id FROM people WHERE email=?').bind(email).first();
    await db.prepare(
      `INSERT INTO email_otps (email,salt,code_hash,expires,attempts,created) VALUES (?,?,?,?,0,?)
       ON CONFLICT(email) DO UPDATE SET salt=excluded.salt,code_hash=excluded.code_hash,expires=excluded.expires,attempts=0,created=excluded.created`
    ).bind(email, otpSalt, codeHash, current + 600, current).run();
    let mailResult;
    try {
      mailResult = await sendOtpEmail(env, email, code);
    } catch (err) {
      await db.prepare('DELETE FROM email_otps WHERE email=?').bind(email).run();
      throw err;
    }
    return json({
      ok: true,
      email,
      existingAccount: Boolean(existingPerson),
      expiresIn: 600,
      ...mailResult,
    });
  }
  if (method === 'POST' && path === '/api/auth/otp/verify') {
    const body = await input(request);
    const email = normalizeEmail(body);
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    if (!/^\d{6}$/.test(code)) fail(400, 'Enter the 6-digit verification code sent to your email.');
    const otpRow = await db.prepare('SELECT salt,code_hash,expires,attempts FROM email_otps WHERE email=?').bind(email).first();
    const current = now();
    if (!otpRow || otpRow.expires <= current) {
      fail(401, 'This verification code has expired. Request a new code.');
    }
    if (otpRow.attempts >= 5) {
      fail(429, 'Too many incorrect attempts. Request a fresh OTP code.');
    }
    const candidateHash = await sha256(`${otpRow.salt}:${code}`);
    if (!sameDigest(candidateHash, otpRow.code_hash)) {
      await db.prepare('UPDATE email_otps SET attempts=attempts+1 WHERE email=?').bind(email).run();
      fail(401, 'Incorrect verification code.');
    }
    let person = await db.prepare('SELECT id FROM people WHERE email=?').bind(email).first();
    const session = random();
    const age = 60 * 60 * 24 * 7;
    const hash = await sha256(session);
    if (!person) {
      const name = field(body, 'name', 2, 60);
      const program = field(body, 'programme', 2, 70);
      const id = crypto.randomUUID();
      const handle = await uniqueHandleForEmail(db, email);
      const salt = random();
      const digest = 'otp:' + random();
      await db.batch([
        db.prepare('DELETE FROM email_otps WHERE email=?').bind(email),
        db.prepare('INSERT INTO people (id,handle,name,program,email,salt,digest) VALUES (?,?,?,?,?,?,?)')
          .bind(id, handle, name, program, email, salt, digest),
        db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').bind(current, token),
        db.prepare('INSERT INTO sessions (token,person_id,expires) VALUES (?,?,?)').bind(hash, id, current + age),
      ]);
      return json({ ok: true, created: true }, 200, { 'Set-Cookie': cookie(request, session, age) });
    }
    await db.batch([
      db.prepare('DELETE FROM email_otps WHERE email=?').bind(email),
      db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').bind(current, token),
      db.prepare('INSERT INTO sessions (token,person_id,expires) VALUES (?,?,?)').bind(hash, person.id, current + age),
    ]);
    return json({ ok: true, created: false }, 200, { 'Set-Cookie': cookie(request, session, age) });
  }
  if (method === 'POST' && ['/api/register', '/api/login'].includes(path)) {
    const body = await input(request);
    const handle = field(body, 'username', 3, 30).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[a-z0-9_]{3,30}$/.test(handle)) fail(400, 'Use letters, numbers and underscores in your username.');
    if (password.length < 8 || password.length > 128) fail(400, 'Use a password of 8 to 128 characters.');
    let id;
    if (path === '/api/register') {
      const name = field(body, 'name', 2, 60);
      const program = field(body, 'programme', 2, 70);
      id = crypto.randomUUID();
      const salt = random();
      const digest = await passwordDigest(password, salt);
      const result = await db.prepare('INSERT INTO people (id,handle,name,program,salt,digest) VALUES (?,?,?,?,?,?) ON CONFLICT(handle) DO NOTHING')
        .bind(id, handle, name, program, salt, digest).run();
      if (!result.meta.changes) fail(409, 'That username is already taken.');
    } else {
      const person = await db.prepare('SELECT id,salt,digest FROM people WHERE handle=?').bind(handle).first();
      const digest = await passwordDigest(password, person?.salt ?? 'skillswap-fallback-salt');
      if (!person?.digest || !sameDigest(digest, person.digest)) fail(401, 'Check your username and password.');
      id = person.id;
    }
    const session = random();
    const age = 60 * 60 * 24 * 7;
    const hash = hex(await crypto.subtle.digest('SHA-256', encoder.encode(session)));
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').bind(now(), token),
      db.prepare('INSERT INTO sessions (token,person_id,expires) VALUES (?,?,?)').bind(hash, id, now() + age),
    ]);
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, session, age) });
  }
  if (method === 'POST' && path === '/api/logout') {
    await input(request);
    if (token) await db.prepare('DELETE FROM sessions WHERE token=?').bind(token).run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(request, '', 0) });
  }

  if (!account) fail(401, 'Sign in to continue.');
  if (method === 'GET' && path === '/api/dashboard') {
    const [{ results: swaps }, { results: ledger }, balance] = await Promise.all([
      db.prepare(`SELECT ${swapColumns},(SELECT rating FROM feedback WHERE swap_id=s.id AND author_id=?) AS my_rating,
        (SELECT note FROM feedback WHERE swap_id=s.id AND author_id<>?) AS peer_feedback
        ${swapJoins} WHERE s.learner_id=? OR o.person_id=? ORDER BY s.created DESC,s.id`).bind(account.id, account.id, account.id, account.id).all(),
      db.prepare('SELECT label,amount,created FROM ledger WHERE person_id=? ORDER BY created DESC,rowid DESC LIMIT 20').bind(account.id).all(),
      db.prepare('SELECT COALESCE(SUM(amount),0) AS balance FROM ledger WHERE person_id=?').bind(account.id).first(),
    ]);
    return json({ swaps, ledger, balance: balance.balance });
  }

  if (method === 'POST' && path === '/api/offers') {
    const body = await input(request);
    const title = field(body, 'title', 2, 70);
    const category = field(body, 'category', 2, 20);
    const wants = field(body, 'skill_to_learn', 2, 70);
    const description = field(body, 'description', 10, 300);
    const minutes = Number(body.minutes);
    if (!categoryNames.has(category) || ![30,45,60,90].includes(minutes)) fail(400, 'Choose a category and session length.');
    const id = crypto.randomUUID();
    await db.prepare('INSERT INTO offers (id,person_id,title,category,wants,description,minutes,created) VALUES (?,?,?,?,?,?,?,?)')
      .bind(id, account.id, title, category, wants, description, minutes, now()).run();
    return json({ id }, 201);
  }

  if (method === 'POST' && path === '/api/swaps') {
    const body = await input(request);
    const offer = await db.prepare(`SELECT o.*,p.digest FROM offers o JOIN people p ON p.id=o.person_id WHERE o.id=?`)
      .bind(field(body, 'offer_id', 1, 50)).first();
    if (!offer) fail(404, 'This offer could not be found.');
    if (!offer.digest) fail(400, 'This listing is an example. Choose a student offer to request a session.');
    if (offer.person_id === account.id) fail(400, 'Choose an offer from another student.');
    if (!['credits','trade'].includes(body.mode)) fail(400, 'Choose how to exchange.');
    const cost = body.mode === 'credits' ? Math.round(offer.minutes * 50 / 60) : 0;
    const give = cost ? '' : field(body, 'skill_you_offer', 2, 70);
    const note = field(body, 'note', 0, 250);
    const scheduled = new Date(body.scheduled);
    if (!Number.isFinite(+scheduled) || +scheduled <= Date.now() || +scheduled > Date.now() + 90 * 864e5) fail(400, 'Choose a session time within the next 90 days.');
    const id = crypto.randomUUID();
    let result;
    try {
      result = await db.prepare(`INSERT INTO swaps (id,offer_id,learner_id,give_skill,note,scheduled,cost,state,created)
        VALUES (?,?,?,?,?,?,?,'pending',?) ON CONFLICT DO NOTHING`)
        .bind(id, offer.id, account.id, give, note, scheduled.toISOString(), cost, now()).run();
    } catch (error) {
      if (String(error).includes('insufficient_credits')) fail(409, 'Your wallet has too few credits. Try offering a skill in return.');
      throw error;
    }
    if (!result.meta.changes) fail(409, 'You already have an active request for this offer.');
    return json({ id }, 201);
  }

  const match = path.match(/^\/api\/swaps\/([a-z0-9-]+)\/(action|feedback)$/);
  if (method === 'POST' && match) {
    const [, id, endpoint] = match;
    const swap = await db.prepare(`SELECT ${swapColumns} ${swapJoins} WHERE s.id=?`).bind(id).first();
    if (!swap || ![swap.learner_id, swap.owner_id].includes(account.id)) fail(404, 'This exchange could not be found.');
    const body = await input(request);
    const owner = swap.owner_id === account.id;
    let result;
    if (endpoint === 'feedback') {
      const rating = Number(body.rating);
      const note = field(body, 'note', 0, 250);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail(400, 'Choose a rating between 1 and 5.');
      if (swap.state !== 'completed') fail(409, 'Complete the exchange before giving feedback.');
      result = await db.prepare('INSERT INTO feedback (swap_id,author_id,rating,note) VALUES (?,?,?,?) ON CONFLICT DO NOTHING').bind(id, account.id, rating, note).run();
    } else {
      const action = body.action;
      if (owner && ['accept','decline'].includes(action)) {
        if (action === 'accept' && Date.parse(swap.scheduled) <= Date.now()) fail(409, 'This session time has passed. Decline the request so the learner can book again.');
        result = await db.prepare("UPDATE swaps SET state=? WHERE id=? AND state='pending'")
          .bind(action === 'accept' ? 'accepted' : 'declined', id).run();
      } else if (action === 'cancel' && (!owner || swap.state === 'accepted')) {
        result = await db.prepare(`UPDATE swaps SET state='cancelled'
          WHERE id=? AND state IN ('pending','accepted') AND owner_done=0 AND learner_done=0`).bind(id).run();
      } else if (action === 'complete') {
        if (Date.parse(swap.scheduled) > Date.now()) fail(409, 'Confirm completion once the session has started.');
        const own = owner ? 'owner_done' : 'learner_done';
        const other = owner ? 'learner_done' : 'owner_done';
        result = await db.prepare(`UPDATE swaps SET ${own}=1,
          state=CASE WHEN ${other}=1 THEN 'completed' ELSE 'accepted' END
          WHERE id=? AND state='accepted' AND ${own}=0`).bind(id).run();
      } else {
        fail(403, 'This action is unavailable for your role.');
      }
    }
    if (!result.meta.changes) fail(409, 'This exchange has already changed. Refresh to see its current status.');
    return json({ ok: true });
  }
  fail(404, 'That endpoint could not be found.');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(request, env, url);
      const mime = { '/': 'text/html', '/style.css': 'text/css', '/app.js': 'text/javascript' };
      if (Object.hasOwn(mime, url.pathname) && ['GET','HEAD'].includes(request.method)) {
        return new Response(request.method === 'HEAD' ? null : assets[url.pathname], { headers: {
          'Content-Type': mime[url.pathname] + '; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'same-origin',
        } });
      }
      return new Response('Page not found', { status: 404 });
    } catch (error) {
      if (!error.status) console.error(error);
      return json({ error: error.status ? error.message : 'Something went wrong. Please try again.' }, error.status || 500);
    }
  },
};
