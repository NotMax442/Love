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
  window.ChessUtils = { moveMatches, sortedRoomMoves, roomClockAt, sfDepthForSkill, formatTimeControlLabel, rcToSq, sqToR, sqToC, sqName, opp };
})();
