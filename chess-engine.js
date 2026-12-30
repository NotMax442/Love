(() => {
  const { rcToSq, sqToR, sqToC, opp } = window.ChessUtils;
      function findKing(color, b ) {
        const target = color + 'K';
        for (let i = 0; i < 64; i++) if (b[i] === target) return i;
        return -1;
      }

      function isSquareAttacked(sq, byColor, b ) {
        const r = sqToR(sq), c = sqToC(sq);
        const pr = byColor === 'w' ? r + 1 : r - 1;
        if (pr >= 0 && pr < 8) {
          if (c > 0 && b[rcToSq(pr, c - 1)] === byColor + 'P') return true;
          if (c < 7 && b[rcToSq(pr, c + 1)] === byColor + 'P') return true;
        }
        const nOff = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
        for (const [dr, dc] of nOff) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[rcToSq(nr, nc)] === byColor + 'N') return true;
        }
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[rcToSq(nr, nc)] === byColor + 'K') return true;
          }
        }
        const orth = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dr, dc] of orth) {
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const p = b[rcToSq(nr, nc)];
            if (p) { if (p[0] === byColor && (p[1] === 'R' || p[1] === 'Q')) return true; break; }
            nr += dr; nc += dc;
          }
        }
        const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        for (const [dr, dc] of diag) {
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const p = b[rcToSq(nr, nc)];
            if (p) { if (p[0] === byColor && (p[1] === 'B' || p[1] === 'Q')) return true; break; }
            nr += dr; nc += dc;
          }
        }
        return false;
      }

      function atomicInCheck(color, b) {
        const k=findKing(color,b), enemy=opp(color), ek=findKing(enemy,b);
        if(k<0) return true;
        if(ek<0) return false;
        const near=(a,z)=>Math.max(Math.abs(sqToR(a)-sqToR(z)),Math.abs(sqToC(a)-sqToC(z)))<=1;
        // Connected kings are immune to check in Atomic.
        // Keep the enemy king on the board: it can block a sliding attack.
        if(near(k,ek)) return false;
        return isSquareAttacked(k,enemy,b);
      }

      function inCheck(color, b, variant) {
        if (variant === 'giveaway'||variant==='fogofwar') return false;
        if (variant === 'atomic') return atomicInCheck(color,b);
        const k = findKing(color, b);
        return k !== -1 && isSquareAttacked(k, opp(color), b);
      }
function isInsufficientMaterial(board, gameVariant, pockets, pocketTypes) {
        if (gameVariant === 'giveaway') return false;
        const pieces = [];
        for (let i = 0; i < 64; i++) if (board[i] && board[i][1] !== 'K') pieces.push({ p: board[i], sq: i });
        if(gameVariant==='atomic') return pieces.length===0;
        if(gameVariant==='crazyhouse') return pieces.length===0 && ['w','b'].every(c=>pocketTypes.every(t=>!pockets[c][t]));
        if (pieces.length === 0) return true;
        if (pieces.length === 1 && (pieces[0].p[1] === 'N' || pieces[0].p[1] === 'B')) return true;
        if (pieces.length === 2 && pieces[0].p[1] === 'B' && pieces[1].p[1] === 'B' && pieces[0].p[0] !== pieces[1].p[0]) {
          return ((sqToR(pieces[0].sq) + sqToC(pieces[0].sq)) & 1) === ((sqToR(pieces[1].sq) + sqToC(pieces[1].sq)) & 1);
        }
        return false;
      }

function genLegalMoves(color, { board, gameVariant, genPseudoMoves, applyMoveRaw, undoMoveRaw }) {
        const pseudo = genPseudoMoves(color);
        if (gameVariant === 'fogofwar') return pseudo;
        if (gameVariant === 'giveaway') {
          const captures = pseudo.filter(m => board[m.to] || m.ep);
          return captures.length ? captures : pseudo;
        }
        const legal = [];
        if(gameVariant==='atomic' && findKing(color, board)<0) return legal;
        for (const m of pseudo) {
          const prev = applyMoveRaw(m);
          if (gameVariant==='atomic' ? findKing(color, board)>=0 && (findKing(opp(color), board)<0 || !inCheck(color, board, gameVariant)) : !inCheck(color, board, gameVariant)) legal.push(m);
          undoMoveRaw(prev);
        }
        return legal;
      }

  window.ChessEngine = { findKing, isSquareAttacked, atomicInCheck, inCheck, isInsufficientMaterial, genLegalMoves };
})();
