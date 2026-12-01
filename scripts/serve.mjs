import './build.mjs';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { openDatabase } from './database.mjs';

const { default: worker } = await import('../dist/server/index.js');
const path = process.env.CAMPUSSWAP_DB ?? 'data/campusswap.sqlite';
mkdirSync('data', { recursive: true });
const binding = openDatabase(path);

const portArg = process.argv.indexOf('--port');
const port = Number(process.env.PORT || (portArg >= 0 ? process.argv[portArg + 1] : 3000));
const server = createServer(async (incoming, outgoing) => {
  try {
    const origin = 'http://' + (incoming.headers.host || 'localhost:' + port);
    const request = new Request(new URL(incoming.url, origin), {
      method: incoming.method,
      headers: incoming.headers,
      ...(incoming.method === 'GET' || incoming.method === 'HEAD' ? {} : { body: incoming, duplex: 'half' }),
    });
    const response = await worker.fetch(request, {
      DB: binding,
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      OTP_FROM_EMAIL: process.env.OTP_FROM_EMAIL,
      OTP_WEBHOOK_URL: process.env.OTP_WEBHOOK_URL,
    });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500).end();
  }
});
server.listen(port, '0.0.0.0', () => console.log('CampusSwap listening on port ' + server.address().port));
