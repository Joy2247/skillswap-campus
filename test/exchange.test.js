import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categories } from '../shared/categories.js';
import { openDatabase } from '../scripts/database.mjs';

const { default: worker } = await import('../dist/server/index.js');

function setup() {
  const env = { DB: openDatabase(':memory:') };
  async function call(path, { body, session, status = 200 } = {}) {
    const request = new Request('https://skillswap.test' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json', Origin: 'https://skillswap.test' }),
        ...(session ? { Cookie: session } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const response = await worker.fetch(request, env);
    const data = await response.json();
    if (status !== null) assert.equal(response.status, status, JSON.stringify(data));
    return { data, status: response.status, session: response.headers.get('Set-Cookie')?.split(';')[0] };
  }
  const register = (username, status = 200) => call('/api/register', {
    status, body: { username, password: 'test-only-password', name: username, programme: 'Computer Science' },
  });
  const offer = async (session, title, skill) => (await call('/api/offers', {
    session, status: 201, body: { title, category: 'Tech', skill_to_learn: skill, description: 'Bring a laptop and try a guided exercise.', minutes: 60 },
  })).data.id;
  const balance = async session => (await call('/api/dashboard', { session })).data.balance;
  const action = (id, session, action, status = 200) => call('/api/swaps/' + id + '/action', { session, status, body: { action } });
  return { call, register, offer, balance, action };
}

test('seeded example circle, two-person and three-person live matches, and session cookies', async () => {
  const { call, register, offer } = setup();
  const first = await call('/api/discover');
  assert.deepEqual(new Set(first.data.offers.map(offer => offer.category)), new Set(categories.map(category => category.name)));
  assert.equal(first.data.offers.length, 24);
  assert.deepEqual(first.data.mostWanted, { skill: 'Data Visualisation', learners: 2, sample: 1 });
  assert.equal(first.data.matches[0].length, 3);
  assert.deepEqual(first.data.impact, { completed: 0, minutes: 0, members: 0 });
  await call('/api/dashboard', { status: 401 });
  const a = (await register('alpha')).session;
  const b = (await register('beta')).session;
  const c = (await register('gamma')).session;
  await register('ALPHA', 409);
  await call('/api/offers', { session: a, status: 201, body: { title: 'Campus Ecology', category: 'Environment', skill_to_learn: 'Python', description: 'Build a basic campus observation checklist.', minutes: 45 } });
  await call('/api/offers', { session: a, status: 400, body: { title: 'Invalid category', category: 'Unknown', skill_to_learn: 'Python', description: 'Build a basic campus observation checklist.', minutes: 45 } });
  await offer(a, 'SQL', 'TypeScript');
  await offer(b, 'TypeScript', 'UI Design');
  await offer(b, 'TypeScript', 'sql');
  await offer(c, 'UI Design', 'SQL');
  const match = (await call('/api/discover', { session: a })).data;
  assert.equal(match.account.handle, 'alpha');
  assert.deepEqual(match.mostWanted, { skill: 'SQL', learners: 2, sample: 0 });
  assert(match.offers.some(row => row.title === 'Campus Ecology' && row.category === 'Environment' && !row.sample));
  assert(match.matches.some(cycle => cycle.length === 3 && cycle.every(row => !row.sample)));
  assert(match.matches.some(cycle => cycle.length === 2 && cycle.every(row => !row.sample)));
  await call('/api/logout', { session: a, body: {} });
  await call('/api/dashboard', { session: a, status: 401 });
  const login = await call('/api/login', { body: { username: 'alpha', password: 'test-only-password' } });
  assert.equal((await call('/api/discover', { session: login.session })).data.account.handle, 'alpha');
});

test('against the same wallet, simultaneous requests cannot overspend or double-reserve', async () => {
  const { call, register, offer, balance, action } = setup();
  const teacher = (await register('teacher')).session;
  const learner = (await register('learner')).session;
  const offers = await Promise.all(['Algorithms', 'SQL', 'JavaScript'].map(title => offer(teacher, title, 'Math')));
  const scheduled = new Date(Date.now() + 60000).toISOString();
  const request = (offer_id, status = 201) => call('/api/swaps', { status, session: learner, body: { offer_id, scheduled, mode: 'credits' } });
  const first = (await request(offers[0])).data.id;
  await request(offers[0], 409);
  assert.equal(await balance(learner), 50);
  const competing = await Promise.all([request(offers[1], null), request(offers[2], null)]);
  assert.deepEqual(competing.map(result => result.status).sort(), [201, 409]);
  const blockedOffer = offers[competing[0].status === 409 ? 1 : 2];
  assert.equal(await balance(learner), 0);
  await action(first, teacher, 'decline');
  await action(first, teacher, 'decline', 409);
  assert.equal(await balance(learner), 50);
  await request(blockedOffer);
  assert.equal(await balance(learner), 0);
  assert.equal(await balance(teacher), 100);
});

test('authorization, two confirmations, one credit payout, feedback and measured impact', async t => {
  const { call, register, offer, balance, action } = setup();
  const teacher = (await register('teacher')).session;
  const learner = (await register('learner')).session;
  const stranger = (await register('stranger')).session;
  const offer_id = await offer(teacher, 'Statistics', 'Python');
  const start = Date.now() + 60000;
  const { data } = await call('/api/swaps', { status: 201, session: learner, body: {
    offer_id, mode: 'credits', scheduled: new Date(start).toISOString(),
  } });
  await action(data.id, stranger, 'accept', 404);
  await action(data.id, learner, 'accept', 403);
  await action(data.id, teacher, 'accept');
  await action(data.id, learner, 'complete', 409);
  t.mock.timers.enable({ apis: ['Date'], now: start + 1000 });
  await action(data.id, learner, 'complete');
  assert.equal(await balance(teacher), 100);
  await action(data.id, learner, 'complete', 409);
  await action(data.id, teacher, 'complete');
  await action(data.id, teacher, 'complete', 409);
  assert.equal(await balance(teacher), 150);
  assert.equal(await balance(learner), 50);
  const comment = { session: learner, body: { rating: 5, note: 'Clear explanations.' } };
  await call('/api/swaps/' + data.id + '/feedback', comment);
  await call('/api/swaps/' + data.id + '/feedback', { ...comment, status: 409 });
  assert.equal((await call('/api/dashboard', { session: teacher })).data.swaps[0].peer_feedback, 'Clear explanations.');
  const { data: discover } = await call('/api/discover');
  assert.equal(discover.offers.find(item => item.id === offer_id).rating, 5);
  assert.deepEqual(discover.impact, { completed: 1, minutes: 60, members: 3 });
});

test('credit-free trade, cancellation refund, and foreign-origin writes', async () => {
  const { call, register, offer, balance, action } = setup();
  const teacher = (await register('teacher')).session;
  const learner = (await register('learner')).session;
  const offer_id = await offer(teacher, 'SQL', 'Math');
  const scheduled = new Date(Date.now() + 60000).toISOString();
  const trade = (await call('/api/swaps', { status: 201, session: learner, body: {
    offer_id, scheduled, mode: 'trade', skill_you_offer: 'Linear Algebra',
  } })).data.id;
  assert.equal(await balance(learner), 100);
  await action(trade, learner, 'cancel');
  const credit = (await call('/api/swaps', { status: 201, session: learner, body: {
    offer_id, scheduled, mode: 'credits',
  } })).data.id;
  await action(credit, learner, 'cancel');
  assert.equal(await balance(learner), 100);
  const denied = await worker.fetch(new Request('https://skillswap.test/api/logout', {
    method: 'POST', headers: { Origin: 'https://elsewhere.test' },
  }), { DB: openDatabase(':memory:') });
  assert.equal(denied.status, 403);
});

test('vercel function adapter forwards rewritten routes, cookies, and POST bodies', async () => {
  process.env.CAMPUSSWAP_DB = ':memory:';
  const { default: vercelFn } = await import('../api/index.js');

  const discoverRes = await vercelFn.fetch(new Request('https://skillswap.vercel.app/api?__path=discover'));
  assert.equal(discoverRes.status, 200);
  const discoverData = await discoverRes.json();
  assert.equal(discoverData.offers.length, 24);

  const regRes = await vercelFn.fetch(new Request('https://skillswap.vercel.app/api?__path=register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://skillswap.vercel.app' },
    body: JSON.stringify({
      username: 'vercel_user', password: 'test-only-password', name: 'Vercel User', programme: 'CS',
    }),
  }));
  assert.equal(regRes.status, 200);
  const cookieHeader = regRes.headers.get('Set-Cookie');
  assert.match(cookieHeader, /skillswap=/);
  assert.match(cookieHeader, /Secure/);
  const session = cookieHeader.split(';')[0];

  const offerRes = await vercelFn.fetch(new Request('https://skillswap.vercel.app/api?__path=offers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://skillswap.vercel.app', Cookie: session },
    body: JSON.stringify({
      title: 'Edge Design', category: 'Design', skill_to_learn: 'Rust', description: 'Learn prototyping and grids cleanly.', minutes: 60,
    }),
  }));
  assert.equal(offerRes.status, 201);

  const foreignRes = await vercelFn.fetch(new Request('https://skillswap.vercel.app/api?__path=logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
    body: '{}',
  }));
  assert.equal(foreignRes.status, 403);
});

test('email OTP signup via real SMTP client, verification limits, existing-account login, and zero on-screen code leak', async () => {
  const net = await import('node:net');
  const { sendSmtpEmail } = await import('../scripts/mailer.mjs');
  const db = openDatabase(':memory:');
  const origin = 'https://skillswap.test';
  const email = 'NewStudent@Campus.Edu';

  // 0. Without email credentials configured, server returns 503 and NEVER leaks previewCode
  const unconfigured = await worker.fetch(new Request(`${origin}/api/auth/otp/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin },
    body: JSON.stringify({ email }),
  }), { DB: db });
  assert.equal(unconfigured.status, 503);
  const unconfBody = await unconfigured.json();
  assert.equal(unconfBody.previewCode, undefined);

  // Spin up a local RFC-compliant SMTP test server to verify real SMTP AUTH LOGIN + MIME delivery
  const smtpMessages = [];
  const smtpServer = net.createServer(socket => {
    socket.setEncoding('utf8');
    socket.write('220 smtp.campus.test ESMTP ready\r\n');
    let state = 'CMD';
    let authStep = 0;
    let dataBuf = '';
    let lineBuf = '';
    socket.on('data', chunk => {
      lineBuf += chunk;
      let idx;
      while ((idx = lineBuf.indexOf('\r\n')) >= 0) {
        const line = lineBuf.slice(0, idx);
        lineBuf = lineBuf.slice(idx + 2);
        if (state === 'DATA') {
          if (line === '.') {
            smtpMessages.push(dataBuf);
            dataBuf = '';
            state = 'CMD';
            socket.write('250 2.0.0 Queued\r\n');
          } else {
            dataBuf += (line.startsWith('..') ? line.slice(1) : line) + '\n';
          }
          continue;
        }
        if (authStep === 1) {
          authStep = 2;
          socket.write('334 UGFzc3dvcmQ6\r\n');
          continue;
        }
        if (authStep === 2) {
          authStep = 0;
          socket.write('235 2.7.0 Authenticated\r\n');
          continue;
        }
        if (/^EHLO/i.test(line)) socket.write('250-smtp.campus.test\r\n250 AUTH LOGIN\r\n');
        else if (/^AUTH LOGIN/i.test(line)) { authStep = 1; socket.write('334 VXNlcm5hbWU6\r\n'); }
        else if (/^MAIL FROM:/i.test(line)) socket.write('250 OK\r\n');
        else if (/^RCPT TO:/i.test(line)) socket.write('250 OK\r\n');
        else if (/^DATA$/i.test(line)) { state = 'DATA'; socket.write('354 End data with <CR><LF>.<CR><LF>\r\n'); }
        else if (/^QUIT/i.test(line)) { socket.write('221 Bye\r\n'); socket.end(); }
      }
    });
  });
  await new Promise(resolveListen => smtpServer.listen(0, '127.0.0.1', resolveListen));
  const smtpPort = smtpServer.address().port;
  const mailEnv = {
    DB: db,
    sendSmtpMail: msg => sendSmtpEmail({
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: String(smtpPort),
      SMTP_SECURE: 'false',
      SMTP_USER: 'mailer@gmail.com',
      SMTP_PASS: 'abcd efgh ijkl mnop',
    }, msg),
  };

  try {
    // 1. Request OTP via real SMTP client — never returns previewCode to browser
    const req1 = await worker.fetch(new Request(`${origin}/api/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email }),
    }), mailEnv);
    assert.equal(req1.status, 200);
    const req1Body = await req1.json();
    assert.equal(req1Body.ok, true);
    assert.equal(req1Body.email, 'newstudent@campus.edu');
    assert.equal(req1Body.existingAccount, false);
    assert.equal(req1Body.delivery, 'email');
    assert.equal(req1Body.previewCode, undefined);
    assert.equal(smtpMessages.length, 1);
    const otpMatch = smtpMessages[0].match(/Use verification code (\d{6})/);
    assert.ok(otpMatch, 'Expected 6-digit OTP inside delivered SMTP email body');
    const deliveredCode = otpMatch[1];

    // 2. Cooldown blocks immediate duplicate OTP request
    const reqTooSoon = await worker.fetch(new Request(`${origin}/api/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email }),
    }), mailEnv);
    assert.equal(reqTooSoon.status, 429);

    // 3. Wrong OTP fails with 401
    const badVerify = await worker.fetch(new Request(`${origin}/api/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email, code: '000000', name: 'New Student', programme: 'Design' }),
    }), { DB: db });
    assert.equal(badVerify.status, 401);

    // 4. Correct OTP without name/programme asks to complete profile before creating account
    const missingProfile = await worker.fetch(new Request(`${origin}/api/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ email, code: deliveredCode }),
    }), { DB: db });
    assert.equal(missingProfile.status, 400);

    // 5. Correct OTP with name & programme creates account with 100 Starter SC and sets session cookie
    const okVerify = await worker.fetch(new Request(`${origin}/api/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({
        email,
        code: deliveredCode,
        name: 'Maya Verma',
        programme: 'B.Des Interaction',
      }),
    }), { DB: db });
    assert.equal(okVerify.status, 200);
    const okBody = await okVerify.json();
    assert.equal(okBody.ok, true);
    assert.equal(okBody.created, true);
    const sessionCookie = okVerify.headers.get('Set-Cookie').split(';')[0];
    assert.match(sessionCookie, /^skillswap=/);

    const discoverRes = await worker.fetch(new Request(`${origin}/api/discover`, {
      headers: { Cookie: sessionCookie },
    }), { DB: db });
    assert.equal(discoverRes.status, 200);
    const discover = await discoverRes.json();
    assert.equal(discover.account.name, 'Maya Verma');
    assert.equal(discover.account.email, 'newstudent@campus.edu');
    assert.equal(discover.account.balance, 100);

    // 6. Existing email OTP request via webhook reports existingAccount: true and delivery: 'email'
    await db.prepare('UPDATE email_otps SET created = 0 WHERE email = ?')
      .bind('newstudent@campus.edu')
      .run();

    const delivered = [];
    const origFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      delivered.push({ url, payload: JSON.parse(init.body) });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    try {
      const req2 = await worker.fetch(new Request(`${origin}/api/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ email }),
      }), { DB: db, OTP_WEBHOOK_URL: 'https://mailer.example/otp' });
      assert.equal(req2.status, 200);
      const req2Body = await req2.json();
      assert.equal(req2Body.existingAccount, true);
      assert.equal(req2Body.delivery, 'email');
      assert.equal(req2Body.previewCode, undefined);
      assert.equal(delivered.length, 1);
      assert.equal(delivered[0].payload.to, 'newstudent@campus.edu');
      assert.match(delivered[0].payload.code, /^\d{6}$/);

      const loginVerify = await worker.fetch(new Request(`${origin}/api/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify({ email, code: delivered[0].payload.code }),
      }), { DB: db });
      assert.equal(loginVerify.status, 200);
      const loginBody = await loginVerify.json();
      assert.equal(loginBody.created, false);
    } finally {
      globalThis.fetch = origFetch;
    }
  } finally {
    smtpServer.close();
  }
});
