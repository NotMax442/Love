import { DurableObject } from 'cloudflare:workers';

const PATH = '/api/site-online-count';
// Three missed 30-second heartbeats expire a session.
const TTL = 22 * 60 * 1000;
const MAX_SESSIONS = 10000;
const SESSION = /^[0-9a-f]{32}$/;

export class SitePresence extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, seen INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS sessions_seen ON sessions(seen)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS totals (id INTEGER PRIMARY KEY CHECK(id = 1), count INTEGER NOT NULL, next_expiry INTEGER)');
    // Reconcile existing sessions once when upgrading an existing object.
    this.sql.exec('INSERT OR IGNORE INTO totals(id, count, next_expiry) SELECT 1, COUNT(*), MIN(seen) + ? FROM sessions', TTL);
  }
  fetch(request) {
    const now = Date.now();
    let {count, next_expiry: next} = this.sql.exec('SELECT count, next_expiry FROM totals WHERE id = 1').one();
    const originalCount = count, originalNext = next;
    if (next !== null && next <= now) {
      const removed = this.sql.exec('DELETE FROM sessions WHERE seen <= ? RETURNING id', now - TTL).toArray().length;
      count -= removed;
      next = this.sql.exec('SELECT MIN(seen) + ? AS expiry FROM sessions', TTL).one().expiry;
    }
    if (request.method === 'POST') {
      const params = new URL(request.url).searchParams;
      const id = params.get('session');
      const action = params.get('action');
      if (action && action !== 'leave') return new Response('Invalid action', {status:400});
      if (!SESSION.test(id || '')) return new Response('Invalid session', {status:400});
      if (action === 'leave') {
        count -= this.sql.exec('DELETE FROM sessions WHERE id = ? RETURNING id', id).toArray().length;
        next = this.sql.exec('SELECT MIN(seen) + ? AS expiry FROM sessions', TTL).one().expiry;
      } else {
      const existing = this.sql.exec('UPDATE sessions SET seen = ? WHERE id = ? RETURNING id', now, id).toArray().length;
      if (!existing) {
        if (count >= MAX_SESSIONS) {
          this.sql.exec('UPDATE totals SET count = ?, next_expiry = ? WHERE id = 1', count, next);
          return new Response('Capacity reached', {status:503});
        }
        this.sql.exec('INSERT INTO sessions(id, seen) VALUES (?, ?)', id, now);
        count++;
        if (next === null) next = now + TTL;
      }
      }
    }
    if (count !== originalCount || next !== originalNext) this.sql.exec('UPDATE totals SET count = ?, next_expiry = ? WHERE id = 1', count, next);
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
    if (!['local','staging','production'].includes(env.ENVIRONMENT)) return new Response('Environment not configured', {status:503});
    const id = env.SITE_PRESENCE.idFromName(env.ENVIRONMENT);
    const response = await env.SITE_PRESENCE.get(id).fetch(request);
    const headers = new Headers(response.headers);
    if (origin) headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Cache-Control', 'no-store');
    return new Response(response.body, {status:response.status, headers});
  }
};
