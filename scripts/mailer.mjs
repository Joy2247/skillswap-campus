import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import tls from 'node:tls';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function readDotEnvVars(rootDir = ROOT_DIR) {
  const merged = {};
  for (const name of ['.env', '.env.local']) {
    const filePath = resolve(rootDir, name);
    if (!existsSync(filePath)) continue;
    const raw = readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      merged[key] = val;
    }
  }
  return merged;
}

function createLineReader(socket) {
  let buffer = '';
  let waiter = null;
  const lines = [];

  const pump = () => {
    if (!waiter || lines.length === 0) return;
    const current = [];
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      current.push(line);
      if (/^\d{3}(?: |$)/.test(line)) {
        lines.splice(0, i + 1);
        const { resolveWaiter } = waiter;
        waiter = null;
        const code = Number(line.slice(0, 3));
        resolveWaiter({ code, text: current.join('\n') });
        return;
      }
    }
  };

  socket.setEncoding('utf8');
  socket.on('data', chunk => {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, idx).replace(/\r$/, '');
      buffer = buffer.slice(idx + 1);
      lines.push(line);
    }
    pump();
  });

  return {
    nextResponse(timeoutMs = 15000) {
      return new Promise((resolveWaiter, rejectWaiter) => {
        const timer = setTimeout(() => {
          waiter = null;
          rejectWaiter(new Error('SMTP server timed out.'));
        }, timeoutMs);
        const onError = err => {
          clearTimeout(timer);
          waiter = null;
          rejectWaiter(err);
        };
        socket.once('error', onError);
        waiter = {
          resolveWaiter(res) {
            clearTimeout(timer);
            socket.off('error', onError);
            resolveWaiter(res);
          },
        };
        pump();
      });
    },
  };
}

async function smtpCommand(socket, reader, cmd, expectedCodes) {
  socket.write(cmd + '\r\n');
  const res = await reader.nextResponse();
  if (!expectedCodes.includes(res.code)) {
    throw new Error(`SMTP error (${res.code}): ${res.text}`);
  }
  return res;
}

function extractEmailAddress(fromHeader, fallback) {
  const match = String(fromHeader || '').match(/<([^>]+)>/);
  return (match ? match[1] : String(fromHeader || fallback)).trim();
}

export async function sendSmtpEmail(config, { to, subject, text, html }) {
  const host = (config.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(config.SMTP_PORT || 465);
  const secure = config.SMTP_SECURE
    ? config.SMTP_SECURE === 'true' || config.SMTP_SECURE === '1'
    : port === 465;
  const user = String(config.SMTP_USER || '').trim();
  const rawPass = String(config.SMTP_PASS || '').trim();
  const pass = /gmail\.com$/i.test(host) ? rawPass.replace(/\s+/g, '') : rawPass;
  const fromHeader = (config.OTP_FROM_EMAIL && config.OTP_FROM_EMAIL.trim()) || `SkillSwap <${user}>`;
  const envelopeFrom = extractEmailAddress(fromHeader, user);

  let socket = await new Promise((resolveConn, rejectConn) => {
    const conn = secure
      ? tls.connect({ host, port, servername: host }, () => resolveConn(conn))
      : net.createConnection({ host, port }, () => resolveConn(conn));
    conn.once('error', rejectConn);
  });

  try {
    let reader = createLineReader(socket);
    const banner = await reader.nextResponse();
    if (banner.code !== 220) throw new Error(`SMTP greeting failed: ${banner.text}`);

    const ehlo = await smtpCommand(socket, reader, 'EHLO skillswap.local', [250]);

    if (!secure && port === 587 && /STARTTLS/i.test(ehlo.text)) {
      await smtpCommand(socket, reader, 'STARTTLS', [220]);
      socket.removeAllListeners('data');
      socket = await new Promise((resolveTls, rejectTls) => {
        const upgraded = tls.connect({ socket, servername: host }, () => resolveTls(upgraded));
        upgraded.once('error', rejectTls);
      });
      reader = createLineReader(socket);
      await smtpCommand(socket, reader, 'EHLO skillswap.local', [250]);
    }

    await smtpCommand(socket, reader, 'AUTH LOGIN', [334]);
    await smtpCommand(socket, reader, Buffer.from(user, 'utf8').toString('base64'), [334]);
    await smtpCommand(socket, reader, Buffer.from(pass, 'utf8').toString('base64'), [235]);

    await smtpCommand(socket, reader, `MAIL FROM:<${envelopeFrom}>`, [250]);
    await smtpCommand(socket, reader, `RCPT TO:<${to}>`, [250, 251]);
    await smtpCommand(socket, reader, 'DATA', [354]);

    const boundary = `skillswap_${randomUUID().replace(/-/g, '')}`;
    const domain = envelopeFrom.split('@')[1] || 'skillswap.local';
    const mimeLines = [
      `From: ${fromHeader}`,
      `To: <${to}>`,
      `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${randomUUID()}@${domain}>`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      text,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      html,
      '',
      `--${boundary}--`,
      '',
    ];

    const dotStuffed = mimeLines
      .join('\r\n')
      .split('\r\n')
      .map(line => (line.startsWith('.') ? '.' + line : line))
      .join('\r\n');

    await smtpCommand(socket, reader, `${dotStuffed}\r\n.`, [250]);
    try {
      await smtpCommand(socket, reader, 'QUIT', [221, 250]);
    } catch {}
  } finally {
    socket.destroy();
  }
}

export function createRuntimeMailEnv() {
  const fileVars = readDotEnvVars();
  const pick = key => process.env[key] || fileVars[key] || '';
  const config = {
    SMTP_HOST: pick('SMTP_HOST'),
    SMTP_PORT: pick('SMTP_PORT'),
    SMTP_SECURE: pick('SMTP_SECURE'),
    SMTP_USER: pick('SMTP_USER'),
    SMTP_PASS: pick('SMTP_PASS'),
    OTP_FROM_EMAIL: pick('OTP_FROM_EMAIL'),
    RESEND_API_KEY: pick('RESEND_API_KEY'),
    OTP_WEBHOOK_URL: pick('OTP_WEBHOOK_URL'),
  };
  return {
    ...config,
    sendSmtpMail: config.SMTP_USER && config.SMTP_PASS
      ? message => sendSmtpEmail(config, message)
      : undefined,
  };
}
