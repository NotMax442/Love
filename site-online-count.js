(() => {
  'use strict';
  if (!['https:','http:'].includes(location.protocol) || !crypto.getRandomValues) return;
  const el = document.getElementById('siteOnlineCount');
  // Staging Worker URL is provisional until its deployment is verified.
  // Other hosts retain the same-origin endpoint unless explicitly configured.
  const stagingEndpoint = 'https://testforuhs-site-presence-staging.pensamkhan9.workers.dev/api/site-online-count';
  const productionEndpoint = 'https://testforuhs-site-presence-production.pensamkhan9.workers.dev/api/site-online-count';
  const productionHost = ['testforuhs.com', 'www.testforuhs.com'].includes(location.hostname);
  const defaultEndpoint = location.hostname === 'love-staging-5tw.pages.dev' ? stagingEndpoint : productionHost ? productionEndpoint : '/api/site-online-count';
  const endpoint = new URL(window.SITE_PRESENCE_ENDPOINT || defaultEndpoint, location.origin);
  const key = 'site_presence_tab';
  let session;
  try { session = sessionStorage.getItem(key); } catch {}
  if (!/^[0-9a-f]{32}$/.test(session || '')) {
    session = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,'0')).join('');
    try { sessionStorage.setItem(key, session); } catch {}
  }
  const FOCUS_COOLDOWN = 5000;
  const heartbeatDelay = () => presenceCount >= 300 ? 600000 : presenceCount >= 150 ? 300000 : presenceCount >= 50 ? 120000 : 30000;
  let last = null, presenceCount = null, timer, beat, stopped = false, lastBeat = 0, reading = false;
  const delay = () => 5 * 60 * 1000;
  function show(count) {
    last = count;
    presenceCount = count;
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
    fetch(url, {method:'POST', cache:'no-store', credentials:'omit'})
      .then(res => { if (!res.ok) throw Error('Heartbeat unavailable'); return res.json(); })
      .then(data => {
        if (!Number.isSafeInteger(data.count) || data.count < 0) return;
        const previous = heartbeatDelay();
        presenceCount = data.count;
        if (heartbeatDelay() !== previous && !stopped) scheduleBeat();
      }).catch(() => {});
  }
  function scheduleBeat() {
    clearTimeout(beat);
    if (!stopped) beat = setTimeout(() => { heartbeat(); scheduleBeat(); }, heartbeatDelay());
  }
  heartbeat();
  if (el) read();
  scheduleBeat();
  document.addEventListener('visibilitychange', () => heartbeat(true));
  window.addEventListener('pagehide', () => {
    stopped = true; clearTimeout(beat); clearTimeout(timer);
    const url = new URL(endpoint); url.searchParams.set('session', session); url.searchParams.set('action', 'leave');
    try { if (navigator.sendBeacon && navigator.sendBeacon(url)) return; } catch {}
    fetch(url, {method:'POST', keepalive:true, credentials:'omit'}).catch(() => {});
  });
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    clearTimeout(beat);
    clearTimeout(timer);
    stopped = false;
    heartbeat();
    scheduleBeat();
    if (el) read();
  });
})();
