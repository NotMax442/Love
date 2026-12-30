      function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
      function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { } }
      function lsDel(k) { try { localStorage.removeItem(k); } catch { } }
