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
async function publicToken(request) {
  const token = request.headers.get('cookie')?.match(/(?:^|;\s*)skillswap=([a-f0-9]{48})(?:;|$)/)?.[1];
  return token ? hex(await crypto.subtle.digest('SHA-256', encoder.encode(token))) : null;
}
function cookie(request, value, age) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `skillswap=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure}`;
}
async function seed(db) {
  if (await db.prepare("SELECT id FROM offers WHERE id='sample-omar'").first()) return;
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
  const account = token && await db.prepare(`SELECT p.id,p.name,p.handle,p.program,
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
