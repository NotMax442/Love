import { DurableObject } from 'cloudflare:workers';

const PATH = '/api/site-online-count';
const TTL = 180000;
const MAX_SESSIONS = 10000;
const SESSION = /^[0-9a-f]{32}$/;

export class SitePresence extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, seen INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS sessions_seen ON sessions(seen)');
  }
  fetch(request) {
    const now = Date.now();
    this.sql.exec('DELETE FROM sessions WHERE seen < ?', now - TTL);
    if (request.method === 'POST') {
      const id = new URL(request.url).searchParams.get('session');
      if (!SESSION.test(id || '')) return new Response('Invalid session', {status:400});
      const count = this.sql.exec('SELECT COUNT(*) AS n FROM sessions').one().n;
      const exists = this.sql.exec('SELECT 1 FROM sessions WHERE id = ?', id).toArray().length;
      if (!exists && count >= MAX_SESSIONS) return new Response('Capacity reached', {status:503});
      this.sql.exec('INSERT INTO sessions(id, seen) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET seen = excluded.seen', id, now);
    }
    const count = this.sql.exec('SELECT COUNT(*) AS n FROM sessions').one().n;
    return Response.json({count}, {headers:{'Cache-Control':'no-store'}});
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== PATH || !['GET','POST'].includes(request.method)) return new Response('Not found', {status:404});
    const origin = request.headers.get('Origin');
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim());
    if (origin && !allowed.includes(origin)) return new Response('Forbidden', {status:403});
    if (request.method === 'POST' && !origin) return new Response('Forbidden', {status:403});
    const id = env.SITE_PRESENCE.idFromName(env.ENVIRONMENT || 'default');
    const response = await env.SITE_PRESENCE.get(id).fetch(request);
    const headers = new Headers(response.headers);
    if (origin) headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Cache-Control', 'no-store');
    return new Response(response.body, {status:response.status, headers});
  }
};
