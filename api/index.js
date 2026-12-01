import { readFileSync } from 'node:fs';
import { openDatabase } from '../scripts/database.mjs';
import worker from '../dist/server/index.js';

const SCHEMA_SQL = readFileSync(new URL('../drizzle/0000_initial.sql', import.meta.url), 'utf8');

let cachedDb;
function getDb() {
  if (!cachedDb) {
    const dbPath = process.env.CAMPUSSWAP_DB || '/tmp/campusswap.sqlite';
    cachedDb = openDatabase(dbPath, SCHEMA_SQL);
  }
  return cachedDb;
}

/**
 * Restores original `/api/<route>` pathname and HTTPS origin from Vercel rewrite query and proxy headers.
 */
export function resolveForwardedApiRequest(request) {
  const url = new URL(request.url);
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim();
  const host = request.headers.get('x-forwarded-host')?.split(',')[0].trim();
  if (proto && /^https?$/i.test(proto)) url.protocol = proto + ':';
  if (host) url.host = host;

  const routePath = url.searchParams.get('__path');
  if (routePath !== null) {
    url.searchParams.delete('__path');
    url.pathname = '/api/' + routePath.replace(/^\/+/, '');
  }

  const init = {
    method: request.method,
    headers: request.headers,
  };
  if (request.method !== 'GET' && request.method !== 'HEAD' && request.body) {
    init.body = request.body;
    init.duplex = 'half';
  }
  return new Request(url, init);
}

export default {
  async fetch(request) {
    const forwarded = resolveForwardedApiRequest(request);
    return worker.fetch(forwarded, {
      DB: getDb(),
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      OTP_FROM_EMAIL: process.env.OTP_FROM_EMAIL,
      OTP_WEBHOOK_URL: process.env.OTP_WEBHOOK_URL,
    });
  },
};
