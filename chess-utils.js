(() => {
  const { FILES } = window.ChessConstants;
      const rcToSq = (r, c) => r * 8 + c;
      const sqToR = s => s >> 3;
      const sqToC = s => s & 7;
      const sqName = s => FILES[sqToC(s)] + (8 - sqToR(s));
      const opp = c => c === 'w' ? 'b' : 'w';

      function moveMatches(m, h) { return (m.drop||null)===(h.drop||null) && m.from===h.from && m.to===h.to && (m.promo||null)===(h.promo||null) && (h.castle===undefined || (m.castle||null)===(h.castle||null)); }

      function sortedRoomMoves(moves) {
        return Object.entries(moves || {}).map(([key, val]) => ({ key, val }))
          .sort((a, b) => Number.isInteger(a.val.ply) && Number.isInteger(b.val.ply) ? a.val.ply - b.val.ply || a.key.localeCompare(b.key) : a.key.localeCompare(b.key));
      }

      function roomClockAt(clock, now) {
        if (!clock) return null;
        const result = { w: clock.w, b: clock.b };
        if (clock.running && clock.anchor != null) result[clock.running] = Math.max(0, result[clock.running] - Math.max(0, now - clock.anchor));
        return result;
      }

      function sfDepthForSkill(lvl) {
        if (lvl <= 1) return 4;
        if (lvl <= 4) return 6;
        if (lvl <= 8) return 14;
        if (lvl <= 12) return 16;
        if (lvl <= 16) return 18;
        return 20;
      }

      function formatTimeControlLabel(tc) {
        const map = {
          'none': 'Untimed',
          '60+0': '1 min', '60+1': '1 | 1', '120+1': '2 | 1',
          '180+0': '3 min', '180+2': '3 | 2', '300+0': '5 min', '300+5': '5 | 5',
          '600+0': '10 min', '600+5': '10 | 5', '900+10': '15 | 10', '1800+0': '30 min',
          '3600+0': '60 min'
        };
        return map[tc] || tc || 'Untimed';
      }
      function chess960BackRank(index) {
        if (!Number.isInteger(index) || index < 0 || index > 959) throw Error('Invalid Chess960 index');
        let n = index; const rank = Array(8).fill(null);
        rank[(n % 4) * 2 + 1] = 'B'; n = Math.floor(n / 4);
        rank[(n % 4) * 2] = 'B'; n = Math.floor(n / 4);
        const free = () => rank.map((p, i) => p ? -1 : i).filter(i => i >= 0);
        rank[free()[n % 6]] = 'Q'; n = Math.floor(n / 6);
        const pairs = [[0,1],[0,2],[0,3],[0,4],[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]];
        const f = free(); for (const j of pairs[n]) rank[f[j]] = 'N';
        const rest = free(); rank[rest[0]] = 'R'; rank[rest[1]] = 'K'; rank[rest[2]] = 'R';
        return rank;
      }

      function initialBackRank(variant, index) {
        return variant === 'chess960' ? chess960BackRank(index) : ['R','N','B','Q','K','B','N','R'];
      }

      function chess960FEN(index) {
        const rank=initialBackRank('chess960',index), rooks=rank.map((p,i)=>p==='R'?FILES[i]:null).filter(Boolean);
        const rights=(rooks[1]+rooks[0]).toUpperCase()+rooks[1]+rooks[0];
        return rank.join('').toLowerCase()+'/pppppppp/8/8/8/8/PPPPPPPP/'+rank.join('')+' w '+rights+' - 0 1';
      }


      function legacyEvalToAcc(avgLossCp) {
        // Smooth Chess.com-like accuracy curve from average centipawn loss
        return Math.max(25, Math.min(99.5, Math.round((103.1668 * Math.exp(-0.004354 * Math.max(0, avgLossCp)) - 3.1669) * 10) / 10));
      }

      function winChance(cp) { return 100 / (1 + Math.exp(-0.00368208 * Math.max(-2000, Math.min(2000, cp)))); }

      function moveAccuracy(before, after, mover) {
        const sign = mover === 'w' ? 1 : -1;
        const loss = Math.max(0, winChance(sign * before) - winChance(sign * after));
        return Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
      }

      function meanMoveAccuracy(arr) {
        return arr.length ? Math.round(10 * arr.reduce((a, b) => a + b, 0) / arr.length) / 10 : null;
      }

      function parseTimeControl(tc) {
        if (!tc || tc === 'none') return { baseMs: 0, incMs: 0 };
        const [b, inc] = String(tc).split('+').map(Number);
        if (!Number.isFinite(b) || b <= 0) return { baseMs: 0, incMs: 0 };
        return { baseMs: b * 1000, incMs: (Number.isFinite(inc) && inc > 0 ? inc : 0) * 1000 };
      }
      function formatClock(ms) {
        const safe = Math.max(0, ms);
        if (safe < 20000) {
          const s = Math.floor(safe / 1000);
          const tenths = Math.floor((safe % 1000) / 100);
          return `0:${String(s).padStart(2, '0')}.${tenths}`;
        }
        const clamped = Math.ceil(safe / 1000);
        const m = Math.floor(clamped / 60);
        const s = clamped % 60;
        return `${m}:${String(s).padStart(2, '0')}`;
      }

      function renderClocks({ activeTimeControl, flipped, clocks, gameOver, historyLength, turn }) {
        const topEl = document.getElementById('topClock');
        const botEl = document.getElementById('bottomClock');
        if (!topEl || !botEl) return;
        if (activeTimeControl === 'none') {
          topEl.classList.add('hidden');
          botEl.classList.add('hidden');
          return;
        }
        const topColor = flipped ? 'w' : 'b';
        const botColor = flipped ? 'b' : 'w';
        const apply = (el, color) => {
          el.classList.remove('hidden', 'active', 'low', 'critical');
          const ms = clocks[color] || 0;
          el.textContent = formatClock(ms);
          if (!gameOver && historyLength >= 2 && turn === color) el.classList.add('active');
          if (ms <= 10000) el.classList.add('critical');
          else if (ms <= 30000) el.classList.add('low');
        };
        apply(topEl, topColor);
        apply(botEl, botColor);
      }

      function reviewPositionKey(fen, engineVersion) {
        const fields = fen.trim().split(/\s+/);
        return [engineVersion, ...fields.slice(0, 5)].join('|');
      }

  window.ChessUtils = { reviewPositionKey, renderClocks, parseTimeControl, formatClock, moveMatches, sortedRoomMoves, roomClockAt, sfDepthForSkill, formatTimeControlLabel, rcToSq, sqToR, sqToC, sqName, opp, chess960BackRank, initialBackRank, chess960FEN, legacyEvalToAcc, winChance, moveAccuracy, meanMoveAccuracy };
})();
