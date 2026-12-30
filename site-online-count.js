(() => {
  'use strict';
  if (!['https:','http:'].includes(location.protocol) || !crypto.getRandomValues) return;
  const el = document.getElementById('siteOnlineCount');
  // Staging Worker URL is provisional until its deployment is verified.
  // Other hosts retain the same-origin endpoint unless explicitly configured.
  const stagingEndpoint = 'https://testforuhs-site-presence-staging.pensamkhan9.workers.dev/api/site-online-count';
  const defaultEndpoint = location.hostname === 'love-staging-5tw.pages.dev' ? stagingEndpoint : '/api/site-online-count';
  const endpoint = new URL(window.SITE_PRESENCE_ENDPOINT || defaultEndpoint, location.origin);
  const key = 'site_presence_tab';
  let session;
  try { session = sessionStorage.getItem(key); } catch {}
  if (!/^[0-9a-f]{32}$/.test(session || '')) {
    session = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,'0')).join('');
    try { sessionStorage.setItem(key, session); } catch {}
  }
  const HEARTBEAT = 10 * 60 * 1000, FOCUS_COOLDOWN = 60 * 1000;
  let last = null, timer, beat, stopped = false, lastBeat = 0, reading = false;
  const delay = () => 30 * 60 * 1000;
  function show(count) {
    last = count;
    if (el) el.textContent = count + ' online';
  }
  async function read() {
    if (stopped || reading) return;
    reading = true;
    clearTimeout(timer);
    try {
      const res = await fetch(endpoint, {cache:'no-store', credentials:'omit'});
      if (!res.ok) throw Error('Count unavailable');
      const data = await res.json();
      if (!Number.isSafeInteger(data.count) || data.count < 0) throw Error('Invalid count');
      show(data.count);
    } catch { if (el) el.textContent = last === null ? 'Online count unavailable' : last + ' online (last update)'; }
    reading = false;
    if (!stopped) timer = setTimeout(read, delay());
  }
  function heartbeat(force = false) {
    if (stopped || document.hidden || (!force && Date.now() - lastBeat < FOCUS_COOLDOWN)) return;
    lastBeat = Date.now();
    const url = new URL(endpoint);
    url.searchParams.set('session', session);
    fetch(url, {method:'POST', cache:'no-store', credentials:'omit'}).catch(() => {});
  }
  heartbeat();
  if (el) read();
  beat = setInterval(() => heartbeat(), HEARTBEAT);
  document.addEventListener('visibilitychange', () => heartbeat());
  window.addEventListener('pagehide', () => { stopped = true; clearInterval(beat); clearTimeout(timer); });
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    clearInterval(beat);
    clearTimeout(timer);
    stopped = false;
    heartbeat();
    beat = setInterval(() => heartbeat(), HEARTBEAT);
    if (el) read();
  });
})();
