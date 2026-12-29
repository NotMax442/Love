(() => {
  'use strict';
  const el = document.getElementById('siteOnlineCount');
  if (!el || typeof firebase === 'undefined') return;
  const host = location.hostname.toLowerCase();
  const configs = {
    'testforuhs.com': {apiKey:'AIzaSyBaozk37GRu_NKyrhgObbPqvLy8dJXzzZw',databaseURL:'https://studio-4180160961-5aaaa-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'studio-4180160961-5aaaa'},
    'www.testforuhs.com': {apiKey:'AIzaSyBaozk37GRu_NKyrhgObbPqvLy8dJXzzZw',databaseURL:'https://studio-4180160961-5aaaa-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'studio-4180160961-5aaaa'},
    'love-staging-5tw.pages.dev': {apiKey:'AIzaSyBW1JuL30U0hpLuv0EBgxdFiCvGfmvHjJ0',databaseURL:'https://studio-7799254765-6fb17-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'studio-7799254765-6fb17'},
    'localhost': {databaseURL:'https://demo-chess-rules-default-rtdb.firebaseio.com',projectId:'demo-chess-rules',apiKey:'demo-key'},
    '127.0.0.1': {databaseURL:'https://demo-chess-rules-default-rtdb.firebaseio.com',projectId:'demo-chess-rules',apiKey:'demo-key'}
  };
  if (!configs[host]) return;
  let timer, last = null;
  try {
    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(configs[host]);
    const db = app.database();
    if (host === 'localhost' || host === '127.0.0.1') db.useEmulator('127.0.0.1',9000);
    async function refresh() {
      try {
        const snap = await db.ref('siteOnlineCount').once('value');
        const count = snap.val();
        if (!Number.isSafeInteger(count) || count < 0) throw Error('Invalid count');
        last = count;
        el.textContent = count + ' online';
      } catch { el.textContent = last === null ? 'Online count unavailable' : last + ' online (last update)'; }
      timer = setTimeout(refresh, last !== null && last >= 50 ? 60000 : 300000);
    }
    refresh();
    window.addEventListener('pagehide', () => clearTimeout(timer), {once:true});
  } catch { el.textContent = 'Online count unavailable'; }
})();
