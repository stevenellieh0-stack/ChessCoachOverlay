/* ChessCoach Pro Engine - Legal Rules, Alpha-Beta Search, Quiescence, Openings, Move Grading & Coaching */
(function (global) {
  'use strict';

  const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
  const PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const FILES = 'abcdefgh';
  const KNIGHT_D = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  const BISHOP_D = [[-1,-1],[-1,1],[1,-1],[1,1]];
  const ROOK_D = [[-1,0],[1,0],[0,-1],[0,1]];
  const KING_D = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];

  const PST = {
    p: [
      0,0,0,0,0,0,0,0,
      50,50,50,50,50,50,50,50,
      10,10,20,30,30,20,10,10,
      5,5,10,27,27,10,5,5,
      0,0,0,24,24,0,0,0,
      5,-5,-10,0,0,-10,-5,5,
      5,10,10,-20,-20,10,10,5,
      0,0,0,0,0,0,0,0
    ],
    n: [
      -50,-40,-30,-30,-30,-30,-40,-50,
      -40,-20,0,0,0,0,-20,-40,
      -30,0,12,16,16,12,0,-30,
      -30,6,16,22,22,16,6,-30,
      -30,0,16,22,22,16,0,-30,
      -30,6,12,16,16,12,6,-30,
      -40,-20,0,5,5,0,-20,-40,
      -50,-40,-30,-30,-30,-30,-40,-50
    ],
    b: [
      -20,-10,-10,-10,-10,-10,-10,-20,
      -10,0,0,0,0,0,0,-10,
      -10,0,8,12,12,8,0,-10,
      -10,6,6,12,12,6,6,-10,
      -10,0,12,12,12,12,0,-10,
      -10,10,10,10,10,10,10,-10,
      -10,6,0,0,0,0,6,-10,
      -20,-10,-10,-10,-10,-10,-10,-20
    ],
    r: [
      0,0,0,0,0,0,0,0,
      6,12,12,12,12,12,12,6,
      -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5,
      0,0,0,6,6,0,0,0
    ],
    q: [
      -20,-10,-10,-5,-5,-10,-10,-20,
      -10,0,0,0,0,0,0,-10,
      -10,0,5,5,5,5,0,-10,
      -5,0,5,5,5,5,0,-5,
      0,0,5,5,5,5,0,-5,
      -10,5,5,5,5,5,0,-10,
      -10,0,5,0,0,0,0,-10,
      -20,-10,-10,-5,-5,-10,-10,-20
    ],
    k: [
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -20,-30,-30,-40,-40,-30,-30,-20,
      -10,-20,-20,-20,-20,-20,-20,-10,
      20,20,0,0,0,0,20,20,
      20,30,10,0,0,10,30,20
    ]
  };

  // Opening Book recognized by UCI move prefixes
  const OPENINGS = [
    ['e2e4 e7e5 g1f3 b8c6 f1b5', 'Ruy Lopez (Spanish Opening)'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5', 'Italian Game: Giuoco Piano'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4 g8f6', 'Two Knights Defense'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4', 'Italian Game'],
    ['e2e4 e7e5 g1f3 b8c6 d2d4', 'Scotch Game'],
    ['e2e4 e7e5 g1f3 g8f6', 'Petrov Defense'],
    ['e2e4 e7e5 g1f3 d7d6', 'Philidor Defense'],
    ['e2e4 e7e5 f2f4', 'King\'s Gambit'],
    ['e2e4 e7e5', 'Open Game'],
    ['e2e4 c7c5 g1f3 d7d6 d2d4', 'Sicilian Defense'],
    ['e2e4 c7c5', 'Sicilian Defense'],
    ['e2e4 e7e6', 'French Defense'],
    ['e2e4 c7c6', 'Caro-Kann Defense'],
    ['e2e4 d7d5', 'Scandinavian Defense'],
    ['e2e4 g7g6', 'Modern Defense'],
    ['e2e4 d7d6', 'Pirc Defense'],
    ['d2d4 d7d5 c2c4 e7e6', 'Queen\'s Gambit Declined'],
    ['d2d4 d7d5 c2c4 d5c4', 'Queen\'s Gambit Accepted'],
    ['d2d4 d7d5 c2c4', 'Queen\'s Gambit'],
    ['d2d4 d7d5 c1f4', 'London System'],
    ['d2d4 g8f6 c2c4 g7g6', 'King\'s Indian Defense'],
    ['d2d4 g8f6 c2c4 e7e6', 'Nimzo / Queen\'s Indian Setup'],
    ['d2d4 d7d5', 'Closed Game'],
    ['c2c4', 'English Opening'],
    ['g1f3', 'Réti Opening']
  ];

  const CENTER = new Set([27, 28, 35, 36]); // d5, e5, d4, e4

  function sqName(idx) {
    return FILES[idx % 8] + (8 - Math.floor(idx / 8));
  }

  function sqIndex(name) {
    if (!name || name.length < 2) return -1;
    const c = name.charCodeAt(0) - 97;
    const r = 8 - parseInt(name[1], 10);
    if (c < 0 || c > 7 || r < 0 || r > 7) return -1;
    return r * 8 + c;
  }

  function parseFen(fen) {
    const parts = (fen || START_FEN).trim().split(/\s+/);
    const board = new Array(64).fill(null);
    const rows = parts[0].split('/');
    for (let r = 0; r < 8 && r < rows.length; r++) {
      let c = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          c += parseInt(ch, 10);
        } else if (c < 8) {
          board[r * 8 + c] = {
            color: ch === ch.toUpperCase() ? 'w' : 'b',
            type: ch.toLowerCase()
          };
          c++;
        }
      }
    }
    const turn = parts[1] === 'b' ? 'b' : 'w';
    const castleStr = parts[2] || '-';
    const ep = parts[3] && parts[3] !== '-' ? sqIndex(parts[3]) : -1;
    const halfmove = parseInt(parts[4] || '0', 10) || 0;
    const fullmove = parseInt(parts[5] || '1', 10) || 1;
    return {
      board,
      turn,
      castling: {
        K: castleStr.includes('K'),
        Q: castleStr.includes('Q'),
        k: castleStr.includes('k'),
        q: castleStr.includes('q')
      },
      ep,
      halfmove,
      fullmove
    };
  }

  function toFen(state) {
    let out = '';
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let c = 0; c < 8; c++) {
        const p = state.board[r * 8 + c];
        if (!p) empty++;
        else {
          if (empty) { out += empty; empty = 0; }
          out += p.color === 'w' ? p.type.toUpperCase() : p.type;
        }
      }
      if (empty) out += empty;
      if (r < 7) out += '/';
    }
    const cStr =
      (state.castling.K ? 'K' : '') +
      (state.castling.Q ? 'Q' : '') +
      (state.castling.k ? 'k' : '') +
      (state.castling.q ? 'q' : '');
    return `${out} ${state.turn} ${cStr || '-'} ${state.ep >= 0 ? sqName(state.ep) : '-'} ${state.halfmove} ${state.fullmove}`;
  }

  function cloneState(s) {
    return {
      board: s.board.map((p) => (p ? { color: p.color, type: p.type } : null)),
      turn: s.turn,
      castling: { ...s.castling },
      ep: s.ep,
      halfmove: s.halfmove,
      fullmove: s.fullmove
    };
  }

  function opp(color) {
    return color === 'w' ? 'b' : 'w';
  }

  function findKing(board, color) {
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p && p.color === color && p.type === 'k') return i;
    }
    return -1;
  }

  function isSquareAttacked(board, sq, byColor) {
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    const pawnR = byColor === 'w' ? r + 1 : r - 1;
    if (pawnR >= 0 && pawnR < 8) {
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (nc >= 0 && nc < 8) {
          const p = board[pawnR * 8 + nc];
          if (p && p.color === byColor && p.type === 'p') return true;
        }
      }
    }
    for (const [dr, dc] of KNIGHT_D) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p && p.color === byColor && p.type === 'n') return true;
      }
    }
    for (const [dr, dc] of BISHOP_D) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p) {
          if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    for (const [dr, dc] of ROOK_D) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p) {
          if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    for (const [dr, dc] of KING_D) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
    return false;
  }

  function isInCheck(state, color = state.turn) {
    const k = findKing(state.board, color);
    if (k < 0) return false;
    return isSquareAttacked(state.board, k, opp(color));
  }

  function applyMoveRaw(state, move) {
    const s = cloneState(state);
    const p = s.board[move.from];
    if (!p) return s;
    const target = s.board[move.to];
    s.board[move.from] = null;

    if (move.ep) {
      const capR = p.color === 'w' ? Math.floor(move.to / 8) + 1 : Math.floor(move.to / 8) - 1;
      s.board[capR * 8 + (move.to % 8)] = null;
    }

    s.board[move.to] = move.promo ? { color: p.color, type: move.promo } : p;

    if (move.castle === 'K') { s.board[61] = s.board[63]; s.board[63] = null; }
    if (move.castle === 'Q') { s.board[59] = s.board[56]; s.board[56] = null; }
    if (move.castle === 'k') { s.board[5] = s.board[7]; s.board[7] = null; }
    if (move.castle === 'q') { s.board[3] = s.board[0]; s.board[0] = null; }

    if (move.from === 60 || move.to === 60) { s.castling.K = false; s.castling.Q = false; }
    if (move.from === 4 || move.to === 4) { s.castling.k = false; s.castling.q = false; }
    if (move.from === 63 || move.to === 63) s.castling.K = false;
    if (move.from === 56 || move.to === 56) s.castling.Q = false;
    if (move.from === 7 || move.to === 7) s.castling.k = false;
    if (move.from === 0 || move.to === 0) s.castling.q = false;

    if (p.type === 'p' && Math.abs(Math.floor(move.to / 8) - Math.floor(move.from / 8)) === 2) {
      s.ep = Math.floor((move.from + move.to) / 2);
    } else {
      s.ep = -1;
    }

    s.halfmove = (p.type === 'p' || target || move.ep) ? 0 : s.halfmove + 1;
    if (state.turn === 'b') s.fullmove += 1;
    s.turn = opp(state.turn);
    return s;
  }

  function generatePseudoMoves(state) {
    const moves = [];
    const b = state.board;
    const side = state.turn;

    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (!p || p.color !== side) continue;
      const r = Math.floor(i / 8);
      const c = i % 8;

      if (p.type === 'p') {
        const dir = side === 'w' ? -1 : 1;
        const startR = side === 'w' ? 6 : 1;
        const promoR = side === 'w' ? 0 : 7;
        const nr = r + dir;
        if (nr >= 0 && nr < 8) {
          const one = nr * 8 + c;
          if (!b[one]) {
            if (nr === promoR) {
              for (const pr of ['q', 'r', 'b', 'n']) moves.push({ from: i, to: one, promo: pr });
            } else {
              moves.push({ from: i, to: one });
              if (r === startR) {
                const two = (r + 2 * dir) * 8 + c;
                if (!b[two]) moves.push({ from: i, to: two });
              }
            }
          }
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (nc < 0 || nc > 7) continue;
            const cap = nr * 8 + nc;
            if (b[cap] && b[cap].color !== side) {
              if (nr === promoR) {
                for (const pr of ['q', 'r', 'b', 'n']) moves.push({ from: i, to: cap, promo: pr });
              } else {
                moves.push({ from: i, to: cap });
              }
            } else if (cap === state.ep) {
              moves.push({ from: i, to: cap, ep: true });
            }
          }
        }
      } else if (p.type === 'n') {
        for (const [dr, dc] of KNIGHT_D) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = nr * 8 + nc;
            if (!b[to] || b[to].color !== side) moves.push({ from: i, to });
          }
        }
      } else if (p.type === 'b' || p.type === 'r' || p.type === 'q') {
        const dirs = p.type === 'b' ? BISHOP_D : p.type === 'r' ? ROOK_D : BISHOP_D.concat(ROOK_D);
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = nr * 8 + nc;
            if (!b[to]) moves.push({ from: i, to });
            else {
              if (b[to].color !== side) moves.push({ from: i, to });
              break;
            }
            nr += dr; nc += dc;
          }
        }
      } else if (p.type === 'k') {
        for (const [dr, dc] of KING_D) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = nr * 8 + nc;
            if (!b[to] || b[to].color !== side) moves.push({ from: i, to });
          }
        }
        if (!isInCheck(state, side)) {
          if (side === 'w' && i === 60) {
            if (state.castling.K && !b[61] && !b[62] &&
                !isSquareAttacked(b, 61, 'b') && !isSquareAttacked(b, 62, 'b')) {
              moves.push({ from: 60, to: 62, castle: 'K' });
            }
            if (state.castling.Q && !b[59] && !b[58] && !b[57] &&
                !isSquareAttacked(b, 59, 'b') && !isSquareAttacked(b, 58, 'b')) {
              moves.push({ from: 60, to: 58, castle: 'Q' });
            }
          } else if (side === 'b' && i === 4) {
            if (state.castling.k && !b[5] && !b[6] &&
                !isSquareAttacked(b, 5, 'w') && !isSquareAttacked(b, 6, 'w')) {
              moves.push({ from: 4, to: 6, castle: 'k' });
            }
            if (state.castling.q && !b[3] && !b[2] && !b[1] &&
                !isSquareAttacked(b, 3, 'w') && !isSquareAttacked(b, 2, 'w')) {
              moves.push({ from: 4, to: 2, castle: 'q' });
            }
          }
        }
      }
    }
    return moves;
  }

  function legalMoves(state) {
    return generatePseudoMoves(state).filter((m) => !isInCheck(applyMoveRaw(state, m), state.turn));
  }

  function toUci(move) {
    return sqName(move.from) + sqName(move.to) + (move.promo || '');
  }

  function toSan(state, move, allLegal = null) {
    if (move.castle === 'K' || move.castle === 'k') return 'O-O';
    if (move.castle === 'Q' || move.castle === 'q') return 'O-O-O';

    const p = state.board[move.from];
    const target = state.board[move.to];
    const isCap = !!target || !!move.ep;
    const moves = allLegal || legalMoves(state);
    let san = '';

    if (p.type === 'p') {
      if (isCap) san += FILES[move.from % 8] + 'x';
      san += sqName(move.to);
      if (move.promo) san += '=' + move.promo.toUpperCase();
    } else {
      san += p.type.toUpperCase();
      const others = moves.filter((m) => m.from !== move.from && m.to === move.to && state.board[m.from]?.type === p.type);
      if (others.length) {
        const sameFile = others.some((m) => m.from % 8 === move.from % 8);
        const sameRank = others.some((m) => Math.floor(m.from / 8) === Math.floor(move.from / 8));
        if (!sameFile) san += FILES[move.from % 8];
        else if (!sameRank) san += (8 - Math.floor(move.from / 8));
        else san += sqName(move.from);
      }
      if (isCap) san += 'x';
      san += sqName(move.to);
    }

    const next = applyMoveRaw(state, move);
    const nextLegal = legalMoves(next);
    if (isInCheck(next, next.turn)) {
      san += nextLegal.length === 0 ? '#' : '+';
    }
    return san;
  }

  function evaluate(state) {
    let score = 0;
    for (let i = 0; i < 64; i++) {
      const p = state.board[i];
      if (!p) continue;
      const pstIdx = p.color === 'w' ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8);
      const val = PIECE_VALUES[p.type] + (PST[p.type][pstIdx] || 0);
      score += p.color === 'w' ? val : -val;
    }
    return score;
  }

  function orderMoves(state, moves) {
    return moves.slice().sort((a, b) => scoreOrder(state, b) - scoreOrder(state, a));
  }

  function scoreOrder(state, m) {
    let sc = 0;
    const target = state.board[m.to];
    const mover = state.board[m.from];
    if (target) sc += PIECE_VALUES[target.type] * 10 - PIECE_VALUES[mover.type];
    if (m.ep) sc += 900;
    if (m.promo) sc += 800 + (m.promo === 'q' ? 100 : 0);
    if (m.castle) sc += 200;
    if (CENTER.has(m.to)) sc += 30;
    return sc;
  }

  function quiescence(state, alpha, beta, maximizing, qDepth) {
    const stand = evaluate(state);
    if (qDepth === 0) return stand;
    if (maximizing) {
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
    } else {
      if (stand <= alpha) return alpha;
      if (stand < beta) beta = stand;
    }
    const caps = orderMoves(state, legalMoves(state).filter((m) => state.board[m.to] || m.ep || m.promo));
    for (const m of caps) {
      const evalScore = quiescence(applyMoveRaw(state, m), alpha, beta, !maximizing, qDepth - 1);
      if (maximizing) {
        if (evalScore >= beta) return beta;
        if (evalScore > alpha) alpha = evalScore;
      } else {
        if (evalScore <= alpha) return alpha;
        if (evalScore < beta) beta = evalScore;
      }
    }
    return maximizing ? alpha : beta;
  }

  function alphaBeta(state, depth, alpha, beta, maximizing) {
    const moves = legalMoves(state);
    if (moves.length === 0) {
      if (isInCheck(state, state.turn)) {
        return maximizing ? -95000 - depth : 95000 + depth;
      }
      return 0;
    }
    if (depth === 0) {
      return quiescence(state, alpha, beta, maximizing, 2);
    }
    const ordered = orderMoves(state, moves);
    if (maximizing) {
      let best = -100000;
      for (const m of ordered) {
        const val = alphaBeta(applyMoveRaw(state, m), depth - 1, alpha, beta, false);
        if (val > best) best = val;
        if (val > alpha) alpha = val;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = 100000;
      for (const m of ordered) {
        const val = alphaBeta(applyMoveRaw(state, m), depth - 1, alpha, beta, true);
        if (val < best) best = val;
        if (val < beta) beta = val;
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  function formatEval(cp) {
    if (Math.abs(cp) > 90000) {
      return cp > 0 ? '+M' : '-M';
    }
    const v = (cp / 100).toFixed(2);
    return cp >= 0 ? `+${v}` : v;
  }

  function explainConcept(state, move, evalAfterCp) {
    const p = state.board[move.from];
    const target = state.board[move.to];
    const after = applyMoveRaw(state, move);
    const givesCheck = isInCheck(after, after.turn);
    const isMate = givesCheck && legalMoves(after).length === 0;
    const inCheck = isInCheck(state, state.turn);
    const san = toSan(state, move);
    const sideLabel = state.turn === 'w' ? 'White' : 'Black';

    let badge = 'Plan';
    let title = 'Improve Position';
    let hint = 'Look for a square that activates a piece or improves coordination.';

    if (isMate) {
      badge = 'Mate';
      title = 'Deliver Checkmate!';
      hint = 'There is a forcing checkmate right now — look for a move that leaves zero escapes.';
    } else if (inCheck) {
      badge = 'Urgent';
      title = 'Escape Check';
      hint = 'Your king is in check. Capture the attacker, block the line, or move your king to safety.';
    } else if (move.promo) {
      badge = 'Winning';
      title = 'Promote Your Pawn';
      hint = 'Push your passed pawn to the back rank to promote into a new queen!';
    } else if (givesCheck && (target || move.ep)) {
      badge = 'Tactic';
      title = 'Capture with Check';
      hint = 'Look for a forcing capture that also attacks the opponent\'s king.';
    } else if (target && PIECE_VALUES[target.type] > PIECE_VALUES[p.type]) {
      badge = 'Tactic';
      title = 'Win Material';
      hint = `A higher-value ${PIECE_NAMES[target.type]} is hanging or undefended — trade up!`;
    } else if (target || move.ep) {
      badge = 'Tactic';
      title = 'Tactical Capture';
      hint = `Capture the ${PIECE_NAMES[target ? target.type : 'p']} to gain material or remove a key defender.`;
    } else if (move.castle) {
      badge = 'Principle';
      title = 'Castle for King Safety';
      hint = 'Tuck your king behind pawns and connect your rooks for the middlegame.';
    } else if (givesCheck) {
      badge = 'Active';
      title = 'Forcing Check';
      hint = 'A check keeps the initiative and forces your opponent to respond defensively.';
    } else if ((p.type === 'n' || p.type === 'b') &&
      ((p.color === 'w' && Math.floor(move.from / 8) === 7) || (p.color === 'b' && Math.floor(move.from / 8) === 0))) {
      badge = 'Opening';
      title = 'Develop a Minor Piece';
      hint = 'Bring your knights and bishops off the back rank toward the center.';
    } else if (CENTER.has(move.to)) {
      badge = 'Principle';
      title = 'Control the Center';
      hint = 'Claiming e4, d4, e5, or d5 gives every piece more mobility and space.';
    } else if (p.type === 'p' && ((p.color === 'w' && Math.floor(move.to / 8) <= 2) || (p.color === 'b' && Math.floor(move.to / 8) >= 5))) {
      badge = 'Endgame';
      title = 'Advance Passed Pawn';
      hint = 'Pushing a far-advanced pawn creates dangerous promotion threats.';
    }

    const full = `${sideLabel} plays ${san} (${sqName(move.from)} → ${sqName(move.to)}). ${hint} Eval: ${formatEval(evalAfterCp)}.`;
    return { badge, title, hint, full, san };
  }

  function analyze(state, depth = 2) {
    const moves = legalMoves(state);
    const inCheck = isInCheck(state, state.turn);
    if (moves.length === 0) {
      const mate = inCheck;
      const evalCp = mate ? (state.turn === 'w' ? -99000 : 99000) : 0;
      return {
        evalCp,
        evalFormatted: formatEval(evalCp),
        bestMove: null,
        candidates: [],
        isCheck: inCheck,
        isMate: mate,
        isStalemate: !mate,
        tip: mate
          ? { badge: 'Game Over', title: 'Checkmate', hint: 'No legal escapes.', full: state.turn === 'w' ? 'Black wins by checkmate.' : 'White wins by checkmate.', san: '' }
          : { badge: 'Draw', title: 'Stalemate', hint: 'No legal moves left.', full: 'Game drawn by stalemate.', san: '' }
      };
    }

    const maximizing = state.turn === 'w';
    const ordered = orderMoves(state, moves);
    const d = Math.max(1, Math.min(3, depth));
    const scored = [];

    for (const m of ordered) {
      const next = applyMoveRaw(state, m);
      const val = alphaBeta(next, d - 1, -100000, 100000, !maximizing);
      scored.push({ move: m, uci: toUci(m), san: toSan(state, m, moves), evalCp: val });
    }

    scored.sort((a, b) => (maximizing ? b.evalCp - a.evalCp : a.evalCp - b.evalCp));
    const best = scored[0];
    return {
      evalCp: best.evalCp,
      evalFormatted: formatEval(best.evalCp),
      bestMove: best.move,
      candidates: scored.slice(0, 3),
      isCheck: inCheck,
      isMate: false,
      isStalemate: false,
      tip: explainConcept(state, best.move, best.evalCp)
    };
  }

  function gradeMove(beforeEvalCp, afterEvalCp, moverColor) {
    const sign = moverColor === 'w' ? 1 : -1;
    const loss = Math.max(0, (beforeEvalCp - afterEvalCp) * sign);
    if (loss <= 15) return { code: '★', label: 'Best', cls: 'grade-best', loss };
    if (loss <= 55) return { code: '✓', label: 'Good', cls: 'grade-good', loss };
    if (loss <= 130) return { code: '?!', label: 'Inaccuracy', cls: 'grade-inacc', loss };
    if (loss <= 280) return { code: '?', label: 'Mistake', cls: 'grade-mistake', loss };
    return { code: '??', label: 'Blunder', cls: 'grade-blunder', loss };
  }

  function detectOpening(uciHistory) {
    const seq = uciHistory.join(' ');
    for (const [prefix, name] of OPENINGS) {
      if (seq.startsWith(prefix)) return name;
    }
    return uciHistory.length === 0 ? 'Starting Position' : 'Middlegame / Custom';
  }

  function insufficientMaterial(state) {
    const pieces = state.board.filter(Boolean);
    if (pieces.length <= 2) return true;
    if (pieces.length === 3 && pieces.some((p) => p.type === 'b' || p.type === 'n')) return true;
    return false;
  }

  function pickBotMove(state, level) {
    const analysis = analyze(state, level === 'strong' ? 3 : level === 'club' ? 2 : 1);
    if (!analysis.candidates.length) return null;
    if (level === 'beginner' && analysis.candidates.length >= 3) {
      const r = Math.random();
      if (r < 0.45) return analysis.candidates[2].move;
      if (r < 0.78) return analysis.candidates[1].move;
    } else if (level === 'casual' && analysis.candidates.length >= 2) {
      if (Math.random() < 0.28) return analysis.candidates[1].move;
    }
    return analysis.bestMove;
  }

  function pickAdaptiveMove(state, profile) {
    const elo = profile?.elo ?? 900;
    const skills = profile?.skills || { tactics: 50, opening: 50, defense: 50, endgame: 50, accuracy: 50 };
    const weakestKey = Object.entries(skills).sort((a, b) => a[1] - b[1])[0][0];

    const botColor = state.turn;
    const depth = elo >= 1350 ? 3 : 2;
    const analysis = analyze(state, depth);
    if (!analysis.candidates.length) return null;

    // Score candidates for adaptive sparring (balance fairness + weakness training)
    const botEvalSign = botColor === 'w' ? 1 : -1;
    const curAdvantage = analysis.evalCp * botEvalSign;

    // Rubber-band gently: if player is way ahead, play tighter; if player is crushed, soften slightly
    const maxAllowedSlip = curAdvantage > 350 ? 220 : curAdvantage < -300 ? 45 : Math.max(40, Math.round((1600 - elo) * 0.2));

    const pool = analysis.candidates.filter((c) => {
      const slip = (analysis.evalCp - c.evalCp) * botEvalSign;
      return slip <= maxAllowedSlip;
    });
    const choices = pool.length ? pool : [analysis.candidates[0]];

    // Bias toward moves that specifically test the player's weakest pillar
    const scored = choices.map((c, idx) => {
      let bonus = (choices.length - idx) * 10;
      const after = applyMoveRaw(state, c.move);
      const givesCheck = isInCheck(after, after.turn);
      const isCap = !!state.board[c.move.to];
      if ((weakestKey === 'defense' || weakestKey === 'tactics') && (givesCheck || isCap)) {
        bonus += 35;
      } else if (weakestKey === 'opening' && CENTER.has(c.move.to)) {
        bonus += 25;
      } else if (weakestKey === 'endgame' && isCap) {
        bonus += 25;
      }
      // Subtle human variety so games stay fresh
      bonus += Math.random() * 14;
      return { move: c.move, bonus };
    });

    scored.sort((a, b) => b.bonus - a.bonus);
    return scored[0].move;
  }

  global.ChessCoachEngine = {
    START_FEN,
    sqName,
    sqIndex,
    parseFen,
    toFen,
    cloneState,
    opp,
    isInCheck,
    applyMoveRaw,
    legalMoves,
    toUci,
    toSan,
    evaluate,
    formatEval,
    analyze,
    gradeMove,
    detectOpening,
    insufficientMaterial,
    pickBotMove,
    pickAdaptiveMove
  };
})(window);
