(() => {
  'use strict';
  if (!['https:','http:'].includes(location.protocol) || !crypto.getRandomValues) return;
  const el = document.getElementById('siteOnlineCount');
  // Configure a separate Worker URL after deployment; same-origin route is the default.
  const endpoint = new URL(window.SITE_PRESENCE_ENDPOINT || '/api/site-online-count', location.origin);
  const session = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,'0')).join('');
  let last = null, timer, stopped = false, nextDisplay = 0;
  const delay = () => last !== null && last >= 50 ? 60000 : 300000;
  function show(count) {
    last = count;
    if (el) el.textContent = count + ' online';
  }
  async function read() {
    try {
      const res = await fetch(endpoint, {cache:'no-store', credentials:'omit'});
      if (!res.ok) throw Error('Count unavailable');
      const data = await res.json();
      if (!Number.isSafeInteger(data.count) || data.count < 0) throw Error('Invalid count');
      show(data.count);
    } catch { if (el) el.textContent = last === null ? 'Online count unavailable' : last + ' online (last update)'; }
    if (!stopped) timer = setTimeout(read, delay());
  }
  function heartbeat() {
    if (stopped || document.hidden) return;
    const url = new URL(endpoint);
    url.searchParams.set('session', session);
    fetch(url, {method:'POST', cache:'no-store', credentials:'omit'}).catch(() => {});
  }
  heartbeat();
  if (el) read();
  const beat = setInterval(heartbeat, 60000);
  document.addEventListener('visibilitychange', heartbeat);
  window.addEventListener('pagehide', () => { stopped = true; clearInterval(beat); clearTimeout(timer); });
})();
