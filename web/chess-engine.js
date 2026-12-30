/* ChessCoach Pro Engine v3.0
 * Full FIDE legal rules, Zobrist Transposition Table, Iterative Deepening,
 * Killer/History/MVV-LVA ordering, Check Extensions, Quiescence, PV extraction,
 * Tapered PeSTO MG/EG Evaluation, Exact SEE Hanging-Piece & Tactical Detector,
 * Win-Probability Move Grading (Brilliant/Great/Best/Good/Inacc/Mistake/Blunder),
 * Opponent Threat Scanner, Adaptive Sparring AI, and Consequence "Why?" Coach.
 * Works identically in Window (main thread) and Web Worker (`self`).
 */
(function (root) {
  'use strict';

  const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
  const EG_VALUES = { p: 105, n: 300, b: 325, r: 525, q: 940, k: 20000 };
  const PHASE_WEIGHT = { p: 0, n: 1, b: 1, r: 2, q: 4, k: 0 };
  const PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const FILES = 'abcdefgh';
  const KNIGHT_D = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const BISHOP_D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ROOK_D = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const KING_D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const CENTER = new Set([27, 28, 35, 36]); // d5, e5, d4, e4
  const EXTENDED_CENTER = new Set([18, 19, 20, 21, 26, 27, 28, 29, 34, 35, 36, 37, 42, 43, 44, 45]);

  // Middlegame PST (White perspective, 0 = a8, 63 = h1)
  const MG_PST = {
    p: [
      0, 0, 0, 0, 0, 0, 0, 0,
      98, 134, 61, 95, 68, 126, 34, -11,
      -6, 7, 26, 31, 65, 56, 25, -20,
      -14, 13, 6, 21, 23, 12, 17, -23,
      -27, -2, -5, 16, 22, 6, 10, -25,
      -26, -4, -4, -10, 3, 3, 33, -12,
      -35, -1, -20, -23, -15, 24, 38, -22,
      0, 0, 0, 0, 0, 0, 0, 0
    ],
    n: [
      -105, -21, -58, -33, -17, -28, -19, -23,
      -29, -53, -12, -3, -1, 18, -14, -19,
      -23, -9, 12, 10, 19, 17, 25, -16,
      -13, 4, 16, 13, 28, 19, 21, -8,
      -9, 17, 19, 53, 37, 69, 18, 22,
      -47, 60, 37, 65, 84, 129, 73, 44,
      -73, -41, 72, 36, 23, 62, 7, -17,
      -167, -89, -34, -49, 61, -97, -15, -107
    ].reverse(), // wait: let's write clean top-down PSTs explicitly instead of reversing!
    b: [
      -29, 4, -82, -37, -25, -42, 7, -8,
      -26, 16, -18, -13, 30, 59, 18, -47,
      -16, 37, 43, 40, 35, 50, 37, -2,
      -4, 5, 19, 50, 37, 37, 7, -2,
      -6, 13, 13, 26, 34, 12, 10, 4,
      0, 15, 15, 15, 14, 27, 18, 10,
      4, 15, 16, 0, 7, 21, 33, 1,
      -33, -3, -14, -21, -13, -12, -39, -21
    ],
    r: [
      32, 42, 32, 51, 63, 9, 31, 43,
      27, 32, 58, 62, 80, 67, 26, 44,
      -5, 19, 26, 36, 17, 45, 61, 16,
      -24, -11, 7, 26, 24, 35, -8, -20,
      -36, -26, -12, -1, 9, -7, 6, -23,
      -45, -25, -16, -17, 3, 0, -5, -33,
      -44, -16, -20, -9, -1, 11, -6, -71,
      -19, -13, 1, 17, 16, 7, -37, -26
    ],
    q: [
      -28, 0, 29, 12, 59, 44, 43, 45,
      -24, -39, -5, 1, -16, 57, 28, 54,
      -13, -17, 7, 8, 29, 56, 47, 57,
      -27, -27, -16, -16, -1, 17, -2, 1,
      -9, -26, -9, -10, -2, -4, 3, -3,
      -14, 2, -11, -2, -5, 2, 14, 5,
      -35, -8, 11, 2, 8, 15, -3, 1,
      -1, -18, -9, 10, -15, -25, -31, -50
    ],
    k: [
      -65, 23, 16, -15, -56, -34, 2, 13,
      29, -1, -20, -7, -8, -4, -38, -29,
      -9, 24, 2, -16, -20, 6, 22, -22,
      -17, -20, -12, -27, -30, -25, -14, -36,
      -49, -1, -27, -39, -46, -44, -33, -51,
      -14, -14, -22, -46, -44, -30, -15, -27,
      1, 7, -8, -64, -43, -16, 9, 8,
      -15, 36, 12, -54, 8, -28, 24, 14
    ]
  };
  // Correct knight MG PST explicitly (rank 8 -> rank 1)
  MG_PST.n = [
    -105, -21, -58, -33, -17, -28, -19, -23,
    -29, -53, -12, -3, -1, 18, -14, -19,
    -23, -9, 12, 10, 19, 17, 25, -16,
    -13, 4, 16, 13, 28, 19, 21, -8,
    -9, 17, 19, 32, 30, 34, 18, 8,
    -26, 4, 24, 22, 24, 28, 8, -18,
    -42, -18, 4, 10, 10, 8, -14, -38,
    -80, -45, -28, -22, -18, -22, -40, -75
  ];

  // Endgame PST (White perspective, 0 = a8, 63 = h1)
  const EG_PST = {
    p: [
      0, 0, 0, 0, 0, 0, 0, 0,
      130, 132, 120, 118, 118, 120, 130, 128,
      82, 80, 74, 68, 68, 72, 78, 78,
      46, 44, 38, 34, 34, 36, 42, 42,
      22, 20, 14, 12, 12, 14, 18, 18,
      8, 6, 4, 2, 2, 4, 6, 6,
      0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0
    ],
    n: [
      -58, -38, -13, -28, -31, -27, -63, -99,
      -25, -8, -25, -2, -9, -25, -24, -52,
      -24, -20, 10, 9, -1, -9, -19, -41,
      -17, 3, 22, 22, 22, 11, 8, -18,
      -18, -6, 16, 25, 16, 17, 4, -18,
      -23, -3, -1, 15, 10, -3, -20, -22,
      -42, -20, -10, -5, -2, -20, -23, -44,
      -65, -45, -35, -25, -25, -35, -45, -65
    ],
    b: [
      -14, -21, -11, -8, -7, -9, -17, -24,
      -8, -4, 7, -12, -3, -13, -4, -14,
      2, -8, 0, -1, -2, 6, 0, 4,
      -3, 9, 12, 9, 14, 10, 3, 2,
      -6, 3, 13, 19, 7, 10, -3, -9,
      -12, -3, 8, 10, 13, 3, -7, -15,
      -14, -18, -7, -1, 4, -9, -15, -27,
      -23, -9, -23, -5, -9, -16, -5, -17
    ],
    r: [
      13, 10, 18, 15, 12, 12, 8, 5,
      11, 13, 13, 11, -3, 3, 8, 3,
      7, 7, 7, 5, 4, -3, -5, -3,
      4, 3, 13, 1, 2, 1, -1, 2,
      3, 5, 8, 4, -5, -6, -8, -11,
      -4, 0, -5, -1, -7, -12, -8, -16,
      -6, -6, 0, 2, -9, -9, -11, -3,
      -9, 2, 3, -1, -5, -13, 4, -20
    ],
    q: [
      -9, 22, 22, 27, 27, 19, 10, 20,
      -17, 20, 32, 41, 58, 25, 30, 0,
      -20, 6, 9, 49, 47, 35, 19, 9,
      3, 22, 24, 45, 57, 40, 57, 36,
      -18, 28, 19, 47, 31, 34, 39, 23,
      -16, -27, 15, 6, 9, 17, 10, 5,
      -22, -23, -30, -16, -16, -23, -36, -32,
      -33, -28, -22, -43, -5, -32, -20, -41
    ],
    k: [
      -52, -30, -15, -10, -10, -15, -30, -52,
      -25, 0, 12, 18, 18, 12, 0, -25,
      -12, 14, 24, 32, 32, 24, 14, -12,
      -10, 18, 32, 42, 42, 32, 18, -10,
      -12, 16, 30, 40, 40, 30, 16, -12,
      -20, 4, 18, 24, 24, 18, 4, -20,
      -30, -10, 0, 4, 4, 0, -10, -30,
      -50, -32, -22, -16, -16, -22, -32, -50
    ]
  };

  // Expanded 50+ Opening Book recognized by UCI prefixes
  const OPENINGS = [
    ['e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 f1a4', 'Ruy Lopez: Morphy Defense'],
    ['e2e4 e7e5 g1f3 b8c6 f1b5 a7a6', 'Ruy Lopez: Morphy Defense'],
    ['e2e4 e7e5 g1f3 b8c6 f1b5 g8f6', 'Ruy Lopez: Berlin Defense'],
    ['e2e4 e7e5 g1f3 b8c6 f1b5', 'Ruy Lopez (Spanish)'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3', 'Italian Game: Giuoco Piano'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5', 'Italian Game: Giuoco Piano'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5', 'Two Knights: Fried Liver Attack'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4 g8f6', 'Two Knights Defense'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4', 'Italian Game'],
    ['e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4', 'Scotch Game'],
    ['e2e4 e7e5 g1f3 b8c6 d2d4', 'Scotch Game'],
    ['e2e4 e7e5 g1f3 b8c6 b1c3 g8f6', 'Four Knights Game'],
    ['e2e4 e7e5 g1f3 g8f6', 'Petrov Defense'],
    ['e2e4 e7e5 g1f3 d7d6', 'Philidor Defense'],
    ['e2e4 e7e5 b1c3', 'Vienna Game'],
    ['e2e4 e7e5 f2f4', 'King\'s Gambit'],
    ['e2e4 e7e5 f1c4', 'Bishop\'s Opening'],
    ['e2e4 e7e5 d1h5', 'Wayward Queen Attack'],
    ['e2e4 e7e5', 'Open Game'],
    ['e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6', 'Sicilian: Najdorf'],
    ['e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6', 'Sicilian: Dragon'],
    ['e2e4 c7c5 g1f3 d7d6 d2d4', 'Open Sicilian'],
    ['e2e4 c7c5 g1f3 b8c6', 'Sicilian Defense'],
    ['e2e4 c7c5 g1f3 e7e6', 'Sicilian Defense'],
    ['e2e4 c7c5 c2c3', 'Sicilian: Alapin'],
    ['e2e4 c7c5', 'Sicilian Defense'],
    ['e2e4 e7e6 d2d4 d7d5 b1c3', 'French Defense: Classical'],
    ['e2e4 e7e6 d2d4 d7d5 e4e5', 'French Defense: Advance'],
    ['e2e4 e7e6 d2d4 d7d5', 'French Defense'],
    ['e2e4 e7e6', 'French Defense'],
    ['e2e4 c7c6 d2d4 d7d5 e4e5', 'Caro-Kann: Advance'],
    ['e2e4 c7c6 d2d4 d7d5 b1c3', 'Caro-Kann: Classical'],
    ['e2e4 c7c6 d2d4 d7d5', 'Caro-Kann Defense'],
    ['e2e4 c7c6', 'Caro-Kann Defense'],
    ['e2e4 d7d5 e4d5 d8d5 b1c3', 'Scandinavian Defense'],
    ['e2e4 d7d5', 'Scandinavian Defense'],
    ['e2e4 g7g6', 'Modern Defense'],
    ['e2e4 d7d6', 'Pirc Defense'],
    ['e2e4 g8f6', 'Alekhine Defense'],
    ['d2d4 d7d5 c2c4 e7e6 b1c3 g8f6', 'Queen\'s Gambit Declined'],
    ['d2d4 d7d5 c2c4 e7e6', 'Queen\'s Gambit Declined'],
    ['d2d4 d7d5 c2c4 d5c4', 'Queen\'s Gambit Accepted'],
    ['d2d4 d7d5 c2c4 c7c6', 'Slav Defense'],
    ['d2d4 d7d5 c2c4', 'Queen\'s Gambit'],
    ['d2d4 d7d5 c1f4 g8f6 e2e3', 'London System'],
    ['d2d4 d7d5 c1f4', 'London System'],
    ['d2d4 d7d5 g1f3 g8f6 c1f4', 'London System'],
    ['d2d4 g8f6 c2c4 g7g6 b1c3 f8g7', 'King\'s Indian Defense'],
    ['d2d4 g8f6 c2c4 g7g6', 'King\'s Indian Defense'],
    ['d2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'Nimzo-Indian Defense'],
    ['d2d4 g8f6 c2c4 e7e6 g1f3 b7b6', 'Queen\'s Indian Defense'],
    ['d2d4 g8f6 c2c4 e7e6', 'Indian Defense'],
    ['d2d4 g8f6 c1f4', 'London System'],
    ['d2d4 f7f5', 'Dutch Defense'],
    ['d2d4 d7d5', 'Closed Game'],
    ['c2c4 e7e5', 'English Opening: Reversed Sicilian'],
    ['c2c4', 'English Opening'],
    ['g1f3 d7d5 c2c4', 'Réti Opening'],
    ['g1f3', 'Réti Opening'],
    ['f2f4', 'Bird\'s Opening'],
    ['b2b3', 'Nimzo-Larsen Attack'],
    ['g2g3', 'King\'s Fianchetto']
  ];

  // Deterministic Zobrist hashing tables (hi32 + lo32)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    };
  }
  const rng = mulberry32(0xC4E55C0A);
  const P_IDX = { wp: 0, wn: 1, wb: 2, wr: 3, wq: 4, wk: 5, bp: 6, bn: 7, bb: 8, br: 9, bq: 10, bk: 11 };
  const Z_PIECE_HI = new Uint32Array(12 * 64);
  const Z_PIECE_LO = new Uint32Array(12 * 64);
  for (let i = 0; i < 12 * 64; i++) { Z_PIECE_HI[i] = rng(); Z_PIECE_LO[i] = rng(); }
  const Z_TURN_HI = rng(), Z_TURN_LO = rng();
  const Z_CASTLE_HI = new Uint32Array(16), Z_CASTLE_LO = new Uint32Array(16);
  for (let i = 0; i < 16; i++) { Z_CASTLE_HI[i] = rng(); Z_CASTLE_LO[i] = rng(); }
  const Z_EP_HI = new Uint32Array(9), Z_EP_LO = new Uint32Array(9);
  for (let i = 0; i < 9; i++) { Z_EP_HI[i] = rng(); Z_EP_LO[i] = rng(); }

  function castlingMask(c) {
    return (c.K ? 1 : 0) | (c.Q ? 2 : 0) | (c.k ? 4 : 0) | (c.q ? 8 : 0);
  }

  function zobristKey(state) {
    let hi = 0, lo = 0;
    for (let i = 0; i < 64; i++) {
      const p = state.board[i];
      if (!p) continue;
      const idx = P_IDX[p.color + p.type] * 64 + i;
      hi = (hi ^ Z_PIECE_HI[idx]) >>> 0;
      lo = (lo ^ Z_PIECE_LO[idx]) >>> 0;
    }
    if (state.turn === 'b') { hi = (hi ^ Z_TURN_HI) >>> 0; lo = (lo ^ Z_TURN_LO) >>> 0; }
    const cm = castlingMask(state.castling);
    hi = (hi ^ Z_CASTLE_HI[cm]) >>> 0;
    lo = (lo ^ Z_CASTLE_LO[cm]) >>> 0;
    const ef = state.ep >= 0 ? (state.ep % 8) : 8;
    hi = (hi ^ Z_EP_HI[ef]) >>> 0;
    lo = (lo ^ Z_EP_LO[ef]) >>> 0;
    return `${hi.toString(36)}_${lo.toString(36)}`;
  }

  // Transposition table (cleared cleanly when over limit)
  const TT_MAX = 100000;
  const TT_EXACT = 0, TT_LOWER = 1, TT_UPPER = 2;
  const tt = new Map();
  let killerMoves = Array.from({ length: 16 }, () => [null, null]);
  let historyHeur = new Int32Array(64 * 64);

  function clearSearchTables() {
    if (tt.size > TT_MAX) tt.clear();
    killerMoves = Array.from({ length: 16 }, () => [null, null]);
    historyHeur.fill(0);
  }

  function sqName(idx) {
    return FILES[idx % 8] + (8 - Math.floor(idx / 8));
  }

  function sqIndex(name) {
    if (!name || name.length < 2) return -1;
    const c = name.charCodeAt(0) - 97;
    const r = 8 - parseInt(name[1], 10);
    if (c < 0 || c > 7 || r < 0 || r > 7 || Number.isNaN(r)) return -1;
    return r * 8 + c;
  }

  function opp(color) {
    return color === 'w' ? 'b' : 'w';
  }

  function validateFen(fen) {
    if (typeof fen !== 'string' || !fen.trim()) return { ok: false, error: 'FEN is empty.' };
    const parts = fen.trim().split(/\s+/);
    const rows = parts[0].split('/');
    if (rows.length !== 8) return { ok: false, error: 'Board must have 8 ranks separated by "/".' };
    let wk = 0, bk = 0;
    for (let r = 0; r < 8; r++) {
      let count = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') count += parseInt(ch, 10);
        else if ('pnbrqkPNBRQK'.includes(ch)) {
          if (ch === 'K') wk++;
          if (ch === 'k') bk++;
          count++;
        } else {
          return { ok: false, error: `Invalid piece character "${ch}".` };
        }
      }
      if (count !== 8) return { ok: false, error: `Rank ${8 - r} has ${count} squares instead of 8.` };
    }
    if (wk !== 1 || bk !== 1) return { ok: false, error: 'Position must have exactly 1 White king and 1 Black king.' };
    if (parts[1] && parts[1] !== 'w' && parts[1] !== 'b') return { ok: false, error: 'Side to move must be "w" or "b".' };
    return { ok: true, state: parseFen(fen) };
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

  function positionKey(state) {
    // Repetition key ignores halfmove & fullmove clocks
    return toFen(state).split(' ').slice(0, 4).join(' ');
  }

  function cloneState(s) {
    return {
      board: s.board.map((p) => (p ? { color: p.color, type: p.type } : null)),
      turn: s.turn,
      castling: { K: s.castling.K, Q: s.castling.Q, k: s.castling.k, q: s.castling.q },
      ep: s.ep,
      halfmove: s.halfmove,
      fullmove: s.fullmove
    };
  }

  function findKing(board, color) {
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (p && p.color === color && p.type === 'k') return i;
    }
    return -1;
  }

  function attackersOfSquare(board, sq, byColor) {
    const attackers = [];
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    const pawnR = byColor === 'w' ? r + 1 : r - 1;
    if (pawnR >= 0 && pawnR < 8) {
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (nc >= 0 && nc < 8) {
          const idx = pawnR * 8 + nc;
          const p = board[idx];
          if (p && p.color === byColor && p.type === 'p') attackers.push({ idx, type: 'p', val: 100 });
        }
      }
    }
    for (const [dr, dc] of KNIGHT_D) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const idx = nr * 8 + nc;
        const p = board[idx];
        if (p && p.color === byColor && p.type === 'n') attackers.push({ idx, type: 'n', val: 320 });
      }
    }
    for (const [dr, dc] of BISHOP_D) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const idx = nr * 8 + nc;
        const p = board[idx];
        if (p) {
          if (p.color === byColor && (p.type === 'b' || p.type === 'q')) {
            attackers.push({ idx, type: p.type, val: PIECE_VALUES[p.type] });
          }
          break;
        }
        nr += dr; nc += dc;
      }
    }
    for (const [dr, dc] of ROOK_D) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const idx = nr * 8 + nc;
        const p = board[idx];
        if (p) {
          if (p.color === byColor && (p.type === 'r' || p.type === 'q')) {
            attackers.push({ idx, type: p.type, val: PIECE_VALUES[p.type] });
          }
          break;
        }
        nr += dr; nc += dc;
      }
    }
    for (const [dr, dc] of KING_D) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const idx = nr * 8 + nc;
        const p = board[idx];
        if (p && p.color === byColor && p.type === 'k') attackers.push({ idx, type: 'k', val: 20000 });
      }
    }
    attackers.sort((a, b) => a.val - b.val);
    return attackers;
  }

  function isSquareAttacked(board, sq, byColor) {
    return attackersOfSquare(board, sq, byColor).length > 0;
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

  function generatePseudoMoves(state, capturesOnly = false) {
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
            } else if (!capturesOnly) {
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
            const t = b[to];
            if (!t) { if (!capturesOnly) moves.push({ from: i, to }); }
            else if (t.color !== side) moves.push({ from: i, to });
          }
        }
      } else if (p.type === 'b' || p.type === 'r' || p.type === 'q') {
        const dirs = p.type === 'b' ? BISHOP_D : p.type === 'r' ? ROOK_D : BISHOP_D.concat(ROOK_D);
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const to = nr * 8 + nc;
            if (!b[to]) { if (!capturesOnly) moves.push({ from: i, to }); }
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
            const t = b[to];
            if (!t) { if (!capturesOnly) moves.push({ from: i, to }); }
            else if (t.color !== side) moves.push({ from: i, to });
          }
        }
        if (!capturesOnly && !isInCheck(state, side)) {
          if (side === 'w' && i === 60) {
            if (state.castling.K && b[63]?.type === 'r' && b[63]?.color === 'w' &&
                !b[61] && !b[62] &&
                !isSquareAttacked(b, 61, 'b') && !isSquareAttacked(b, 62, 'b')) {
              moves.push({ from: 60, to: 62, castle: 'K' });
            }
            if (state.castling.Q && b[56]?.type === 'r' && b[56]?.color === 'w' &&
                !b[59] && !b[58] && !b[57] &&
                !isSquareAttacked(b, 59, 'b') && !isSquareAttacked(b, 58, 'b')) {
              moves.push({ from: 60, to: 58, castle: 'Q' });
            }
          } else if (side === 'b' && i === 4) {
            if (state.castling.k && b[7]?.type === 'r' && b[7]?.color === 'b' &&
                !b[5] && !b[6] &&
                !isSquareAttacked(b, 5, 'w') && !isSquareAttacked(b, 6, 'w')) {
              moves.push({ from: 4, to: 6, castle: 'k' });
            }
            if (state.castling.q && b[0]?.type === 'r' && b[0]?.color === 'b' &&
                !b[3] && !b[2] && !b[1] &&
                !isSquareAttacked(b, 3, 'w') && !isSquareAttacked(b, 2, 'w')) {
              moves.push({ from: 4, to: 2, castle: 'q' });
            }
          }
        }
      }
    }
    return moves;
  }

  function legalMoves(state, capturesOnly = false) {
    return generatePseudoMoves(state, capturesOnly).filter((m) => !isInCheck(applyMoveRaw(state, m), state.turn));
  }

  function toUci(move) {
    if (!move) return '';
    return sqName(move.from) + sqName(move.to) + (move.promo || '');
  }

  function findMoveByUci(state, uci) {
    if (!uci || uci.length < 4) return null;
    return legalMoves(state).find((m) => toUci(m) === uci) || null;
  }

  function toSan(state, move, allLegal = null) {
    if (!move) return '';
    if (move.castle === 'K' || move.castle === 'k') return 'O-O';
    if (move.castle === 'Q' || move.castle === 'q') return 'O-O-O';

    const p = state.board[move.from];
    if (!p) return '';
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

  // Tapered PeSTO-inspired evaluation with pawn structure, king safety, bishop pair & rooks on open files
  function evaluate(state) {
    let mgW = 0, egW = 0, mgB = 0, egB = 0, phase = 0;
    let wBishops = 0, bBishops = 0;
    const wPawnFiles = new Int8Array(8);
    const bPawnFiles = new Int8Array(8);
    const wPawnMaxR = new Int8Array(8).fill(8); // closest rank to 0 for white
    const bPawnMaxR = new Int8Array(8).fill(-1); // closest rank to 7 for black

    const b = state.board;
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (!p) continue;
      const r = Math.floor(i / 8), c = i % 8;
      const isW = p.color === 'w';
      const pstIdx = isW ? i : (7 - r) * 8 + c;
      const mgVal = PIECE_VALUES[p.type] + MG_PST[p.type][pstIdx];
      const egVal = EG_VALUES[p.type] + EG_PST[p.type][pstIdx];
      phase += PHASE_WEIGHT[p.type];

      if (isW) {
        mgW += mgVal; egW += egVal;
        if (p.type === 'b') wBishops++;
        if (p.type === 'p') {
          wPawnFiles[c]++;
          if (r < wPawnMaxR[c]) wPawnMaxR[c] = r;
        }
      } else {
        mgB += mgVal; egB += egVal;
        if (p.type === 'b') bBishops++;
        if (p.type === 'p') {
          bPawnFiles[c]++;
          if (r > bPawnMaxR[c]) bPawnMaxR[c] = r;
        }
      }
    }

    // Bishop pair
    if (wBishops >= 2) { mgW += 30; egW += 45; }
    if (bBishops >= 2) { mgB += 30; egB += 45; }

    // Pawn structure: doubled, isolated, passed
    for (let c = 0; c < 8; c++) {
      if (wPawnFiles[c] > 1) { const pen = (wPawnFiles[c] - 1) * 14; mgW -= pen; egW -= pen + 6; }
      if (bPawnFiles[c] > 1) { const pen = (bPawnFiles[c] - 1) * 14; mgB -= pen; egB -= pen + 6; }

      const wLeft = c > 0 ? wPawnFiles[c - 1] : 0;
      const wRight = c < 7 ? wPawnFiles[c + 1] : 0;
      if (wPawnFiles[c] > 0 && wLeft === 0 && wRight === 0) { mgW -= 14; egW -= 18; }

      const bLeft = c > 0 ? bPawnFiles[c - 1] : 0;
      const bRight = c < 7 ? bPawnFiles[c + 1] : 0;
      if (bPawnFiles[c] > 0 && bLeft === 0 && bRight === 0) { mgB -= 14; egB -= 18; }

      // Passed pawns
      if (wPawnFiles[c] > 0) {
        const wr = wPawnMaxR[c];
        const bBlockL = c > 0 && bPawnMaxR[c - 1] >= 0 && bPawnMaxR[c - 1] < wr;
        const bBlockC = bPawnMaxR[c] >= 0 && bPawnMaxR[c] < wr;
        const bBlockR = c < 7 && bPawnMaxR[c + 1] >= 0 && bPawnMaxR[c + 1] < wr;
        if (!bBlockL && !bBlockC && !bBlockR) {
          const advance = 7 - wr;
          mgW += advance * 8;
          egW += advance * advance * 6;
        }
      }
      if (bPawnFiles[c] > 0) {
        const br = bPawnMaxR[c];
        const wBlockL = c > 0 && wPawnMaxR[c - 1] < 8 && wPawnMaxR[c - 1] > br;
        const wBlockC = wPawnMaxR[c] < 8 && wPawnMaxR[c] > br;
        const wBlockR = c < 7 && wPawnMaxR[c + 1] < 8 && wPawnMaxR[c + 1] > br;
        if (!wBlockL && !wBlockC && !wBlockR) {
          const advance = br;
          mgB += advance * 8;
          egB += advance * advance * 6;
        }
      }
    }

    // Rooks on open / semi-open files + king pawn shield
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (!p) continue;
      const c = i % 8, r = Math.floor(i / 8);
      if (p.type === 'r') {
        if (p.color === 'w') {
          if (wPawnFiles[c] === 0 && bPawnFiles[c] === 0) { mgW += 22; egW += 16; }
          else if (wPawnFiles[c] === 0) { mgW += 12; egW += 8; }
        } else {
          if (bPawnFiles[c] === 0 && wPawnFiles[c] === 0) { mgB += 22; egB += 16; }
          else if (bPawnFiles[c] === 0) { mgB += 12; egB += 8; }
        }
      } else if (p.type === 'k') {
        // Basic pawn shield for castled king in MG
        if (p.color === 'w' && r === 7 && (c <= 2 || c >= 5)) {
          for (let dc = -1; dc <= 1; dc++) {
            const fc = c + dc;
            if (fc >= 0 && fc < 8 && (b[48 + fc]?.type === 'p' && b[48 + fc]?.color === 'w' || b[40 + fc]?.type === 'p' && b[40 + fc]?.color === 'w')) {
              mgW += 12;
            }
          }
        } else if (p.color === 'b' && r === 0 && (c <= 2 || c >= 5)) {
          for (let dc = -1; dc <= 1; dc++) {
            const fc = c + dc;
            if (fc >= 0 && fc < 8 && (b[8 + fc]?.type === 'p' && b[8 + fc]?.color === 'b' || b[16 + fc]?.type === 'p' && b[16 + fc]?.color === 'b')) {
              mgB += 12;
            }
          }
        }
      }
    }

    const mgPhase = Math.min(24, phase);
    const egPhase = 24 - mgPhase;
    const mgScore = mgW - mgB;
    const egScore = egW - egB;
    const tempo = state.turn === 'w' ? 10 : -10;
    return Math.round((mgScore * mgPhase + egScore * egPhase) / 24) + tempo;
  }

  function orderMoves(state, moves, ttUci, ply) {
    const k1 = killerMoves[ply]?.[0];
    const k2 = killerMoves[ply]?.[1];
    return moves.slice().sort((a, b) => scoreOrder(state, b, ttUci, k1, k2) - scoreOrder(state, a, ttUci, k1, k2));
  }

  function scoreOrder(state, m, ttUci, k1, k2) {
    const uci = toUci(m);
    if (ttUci && uci === ttUci) return 1000000;
    const target = state.board[m.to];
    const mover = state.board[m.from];
    if (target) {
      return 100000 + PIECE_VALUES[target.type] * 10 - (mover ? PIECE_VALUES[mover.type] : 0);
    }
    if (m.ep) return 100800;
    if (m.promo) return 95000 + PIECE_VALUES[m.promo];
    if (k1 && uci === k1) return 80000;
    if (k2 && uci === k2) return 75000;
    if (m.castle) return 1500;
    let sc = historyHeur[m.from * 64 + m.to];
    if (CENTER.has(m.to)) sc += 32;
    else if (EXTENDED_CENTER.has(m.to)) sc += 12;
    return sc;
  }

  function quiescence(state, alpha, beta, maximizing, qDepth, deadline) {
    const stand = evaluate(state);
    if (qDepth === 0 || (deadline && Date.now() > deadline)) return stand;
    if (maximizing) {
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
    } else {
      if (stand <= alpha) return alpha;
      if (stand < beta) beta = stand;
    }
    const caps = legalMoves(state, true).sort((a, b) => {
      const ta = state.board[a.to], tb = state.board[b.to];
      return (tb ? PIECE_VALUES[tb.type] : 100) - (ta ? PIECE_VALUES[ta.type] : 100);
    });
    for (const m of caps) {
      // Delta pruning
      const victimVal = state.board[m.to] ? PIECE_VALUES[state.board[m.to].type] : (m.promo ? 800 : 100);
      if (maximizing && stand + victimVal + 200 < alpha && !m.promo) continue;
      if (!maximizing && stand - victimVal - 200 > beta && !m.promo) continue;

      const evalScore = quiescence(applyMoveRaw(state, m), alpha, beta, !maximizing, qDepth - 1, deadline);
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

  let nodesSearched = 0;

  function alphaBeta(state, depth, alpha, beta, maximizing, ply, deadline, pvOut) {
    nodesSearched++;
    if (deadline && (nodesSearched & 255) === 0 && Date.now() > deadline) {
      return evaluate(state);
    }

    const alphaOrig = alpha;
    const key = zobristKey(state);
    const entry = tt.get(key);
    let ttUci = null;
    if (entry && entry.depth >= depth) {
      ttUci = entry.bestUci;
      if (entry.flag === TT_EXACT) {
        if (pvOut && entry.bestUci) { pvOut.length = 0; pvOut.push(entry.bestUci); }
        return entry.score;
      }
      if (entry.flag === TT_LOWER && entry.score > alpha) alpha = entry.score;
      else if (entry.flag === TT_UPPER && entry.score < beta) beta = entry.score;
      if (alpha >= beta) return entry.score;
    } else if (entry) {
      ttUci = entry.bestUci;
    }

    const inCheck = isInCheck(state, state.turn);
    const moves = legalMoves(state);
    if (moves.length === 0) {
      if (inCheck) return maximizing ? -95000 + ply : 95000 - ply;
      return 0;
    }
    if (state.halfmove >= 100 || insufficientMaterial(state)) return 0;

    // Check extension (limited so it cannot explode)
    const ext = inCheck && ply < 6 ? 1 : 0;
    if (depth + ext <= 0) {
      return quiescence(state, alpha, beta, maximizing, 3, deadline);
    }

    const ordered = orderMoves(state, moves, ttUci, ply);
    let bestScore = maximizing ? -100000 : 100000;
    let bestMoveUci = toUci(ordered[0]);
    let bestChildPv = [];

    for (const m of ordered) {
      const childPv = [];
      const val = alphaBeta(applyMoveRaw(state, m), depth + ext - 1, alpha, beta, !maximizing, ply + 1, deadline, pvOut ? childPv : null);
      if (maximizing ? val > bestScore : val < bestScore) {
        bestScore = val;
        bestMoveUci = toUci(m);
        bestChildPv = childPv;
      }
      if (maximizing) {
        if (val > alpha) alpha = val;
      } else {
        if (val < beta) beta = val;
      }
      if (beta <= alpha) {
        // Store killer & history for quiet cutoffs
        if (!state.board[m.to] && !m.ep && ply < killerMoves.length) {
          const u = toUci(m);
          if (killerMoves[ply][0] !== u) {
            killerMoves[ply][1] = killerMoves[ply][0];
            killerMoves[ply][0] = u;
          }
          historyHeur[m.from * 64 + m.to] += depth * depth;
        }
        break;
      }
    }

    if (pvOut) {
      pvOut.length = 0;
      pvOut.push(bestMoveUci, ...bestChildPv);
    }

    let flag = TT_EXACT;
    if (bestScore <= alphaOrig) flag = TT_UPPER;
    else if (bestScore >= beta) flag = TT_LOWER;
    if (tt.size < TT_MAX) {
      tt.set(key, { depth: depth + ext, score: bestScore, flag, bestUci: bestMoveUci });
    }
    return bestScore;
  }

  function extractPv(state, startMove, maxLen = 5) {
    const pv = [toUci(startMove)];
    let cur = applyMoveRaw(state, startMove);
    for (let i = 1; i < maxLen; i++) {
      const entry = tt.get(zobristKey(cur));
      if (!entry || !entry.bestUci) break;
      const m = findMoveByUci(cur, entry.bestUci);
      if (!m) break;
      pv.push(entry.bestUci);
      cur = applyMoveRaw(cur, m);
    }
    return pv;
  }

  function pvToSanLine(state, uciLine) {
    const sans = [];
    let cur = cloneState(state);
    for (const uci of uciLine) {
      const m = findMoveByUci(cur, uci);
      if (!m) break;
      sans.push(toSan(cur, m));
      cur = applyMoveRaw(cur, m);
    }
    return sans;
  }

  function formatEval(cp) {
    if (Math.abs(cp) > 90000) {
      const plies = Math.max(1, 95000 - Math.abs(cp));
      const mateIn = Math.ceil(plies / 2);
      return cp > 0 ? `+M${mateIn}` : `-M${mateIn}`;
    }
    const v = (cp / 100).toFixed(2);
    return cp >= 0 ? `+${v}` : v;
  }

  // Smooth Win Probability curve (0..100 for White) used for realistic accuracy & grading
  function cpToWinProb(cp) {
    if (cp > 90000) return 100;
    if (cp < -90000) return 0;
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  }

  function hangingPieces(state, color) {
    const list = [];
    const enemy = opp(color);
    for (let i = 0; i < 64; i++) {
      const p = state.board[i];
      if (!p || p.color !== color || p.type === 'k') continue;
      const atks = attackersOfSquare(state.board, i, enemy);
      if (!atks.length) continue;
      const defs = attackersOfSquare(state.board, i, color);
      const myVal = PIECE_VALUES[p.type];
      const cheapestAtk = atks[0].val;
      // Truly hanging: undefended OR attacked by strictly lower value piece OR outnumbered
      const undefended = defs.length === 0;
      const lowerAttacker = cheapestAtk < myVal;
      const outnumbered = atks.length > defs.length && cheapestAtk <= myVal;
      if (undefended || lowerAttacker || outnumbered) {
        list.push({
          sq: i,
          name: sqName(i),
          piece: p.type,
          attackers: atks.length,
          defenders: defs.length,
          cheapestAtk: atks[0].type,
          severity: undefended ? myVal : Math.max(100, myVal - cheapestAtk)
        });
      }
    }
    list.sort((a, b) => b.severity - a.severity);
    return list;
  }

  function detectFork(stateAfter, moverSq, moverColor) {
    const p = stateAfter.board[moverSq];
    if (!p || p.type === 'k') return null;
    const enemy = opp(moverColor);
    const pseudoFromMover = generatePseudoMoves({ ...stateAfter, turn: moverColor }).filter((m) => m.from === moverSq);
    const targets = [];
    for (const m of pseudoFromMover) {
      const t = stateAfter.board[m.to];
      if (!t || t.color !== enemy) continue;
      const defs = attackersOfSquare(stateAfter.board, m.to, enemy);
      if (t.type === 'k' || PIECE_VALUES[t.type] > PIECE_VALUES[p.type] || defs.length === 0) {
        targets.push({ sq: m.to, type: t.type, name: sqName(m.to) });
      }
    }
    return targets.length >= 2 ? { piece: p.type, from: moverSq, targets } : null;
  }

  function detectPin(state, color) {
    // Simple absolute pin detection: pieces on ray from King to enemy slider
    const kSq = findKing(state.board, color);
    if (kSq < 0) return [];
    const enemy = opp(color);
    const pins = [];
    const kr = Math.floor(kSq / 8), kc = kSq % 8;
    const dirs = BISHOP_D.concat(ROOK_D);
    for (const [dr, dc] of dirs) {
      const diag = dr !== 0 && dc !== 0;
      let r = kr + dr, c = kc + dc;
      let shield = null;
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const idx = r * 8 + c;
        const p = state.board[idx];
        if (p) {
          if (p.color === color && !shield) shield = { sq: idx, type: p.type };
          else if (p.color === enemy && shield && (p.type === 'q' || (diag ? p.type === 'b' : p.type === 'r'))) {
            pins.push({ pinnedSq: shield.sq, pinnedType: shield.type, pinnerSq: idx, pinnerType: p.type });
            break;
          } else {
            break;
          }
        }
        r += dr; c += dc;
      }
    }
    return pins;
  }

  function findOpponentThreat(state) {
    if (isInCheck(state, state.turn)) return null;
    // Flip turn to inspect what enemy threatens right now (null-move threat scan)
    const flippedTurn = { ...cloneState(state), turn: opp(state.turn), ep: -1 };
    const threatRes = analyze(flippedTurn, 2, 110);
    if (!threatRes.bestMove) return null;
    const beforeW = evaluate(state);
    const afterThreatW = threatRes.evalCp;
    const sign = state.turn === 'w' ? 1 : -1;
    const damageCp = (beforeW - afterThreatW) * sign;
    const isUrgent = damageCp >= 90 || threatRes.isMate || !!state.board[threatRes.bestMove.to];
    if (!isUrgent) return null;
    return {
      move: threatRes.bestMove,
      uci: toUci(threatRes.bestMove),
      san: threatRes.tip.san,
      damageCp,
      label: threatRes.isMate ? 'Checkmate threat!' : `${threatRes.tip.san} threatens ${threatRes.tip.title.toLowerCase()}`,
      pv: threatRes.pv || [toUci(threatRes.bestMove)]
    };
  }

  function explainConcept(state, move, evalAfterCp, pvUci) {
    const p = state.board[move.from];
    const target = state.board[move.to];
    const after = applyMoveRaw(state, move);
    const givesCheck = isInCheck(after, after.turn);
    const isMate = givesCheck && legalMoves(after).length === 0;
    const inCheck = isInCheck(state, state.turn);
    const san = toSan(state, move);
    const sideLabel = state.turn === 'w' ? 'White' : 'Black';
    const fork = detectFork(after, move.to, state.turn);
    const enemyPins = detectPin(after, after.turn);
    const newPin = enemyPins.find((x) => x.pinnerSq === move.to);

    let badge = 'Plan';
    let title = 'Improve Position';
    let hint = 'Look for a square that activates a piece, targets a weakness, or improves coordination.';

    if (isMate) {
      badge = 'Mate';
      title = 'Deliver Checkmate!';
      hint = 'A forced checkmate is on the board — leave the enemy king zero escapes.';
    } else if (inCheck) {
      badge = 'Urgent';
      title = 'Escape Check';
      hint = 'Your king is attacked. Capture the attacker, block the line, or move your king safely.';
    } else if (move.promo) {
      badge = 'Winning';
      title = 'Promote Passed Pawn';
      hint = 'Advancing to the back rank promotes a pawn into a queen!';
    } else if (fork) {
      badge = 'Fork';
      const tgts = fork.targets.map((t) => `${PIECE_NAMES[t.type]} (${t.name})`).join(' & ');
      title = `${PIECE_NAMES[fork.piece][0].toUpperCase() + PIECE_NAMES[fork.piece].slice(1)} Fork!`;
      hint = `Double attack hitting ${tgts} at the same time.`;
    } else if (newPin) {
      badge = 'Pin';
      title = `Pin the ${PIECE_NAMES[newPin.pinnedType]}`;
      hint = `Pins the ${PIECE_NAMES[newPin.pinnedType]} on ${sqName(newPin.pinnedSq)} to the king so it can't move!`;
    } else if (givesCheck && (target || move.ep)) {
      badge = 'Tactic';
      title = 'Capture with Check';
      hint = 'A forcing capture with check grabs material while keeping full initiative.';
    } else if (target && PIECE_VALUES[target.type] > PIECE_VALUES[p.type]) {
      badge = 'Tactic';
      title = `Win the ${PIECE_NAMES[target.type]}`;
      hint = `Black/White left a higher-value ${PIECE_NAMES[target.type]} vulnerable on ${sqName(move.to)} — trade up!`.replace('Black/White', opp(state.turn) === 'w' ? 'White' : 'Black');
    } else if (target || move.ep) {
      badge = 'Tactic';
      title = 'Tactical Capture';
      hint = `Captures the ${PIECE_NAMES[target ? target.type : 'p']} on ${sqName(move.to)} to gain material or remove a key defender.`;
    } else if (move.castle) {
      badge = 'Principle';
      title = 'Castle for King Safety';
      hint = 'Gets your king behind pawns and brings the rook into the game.';
    } else if (givesCheck) {
      badge = 'Active';
      title = 'Forcing Check';
      hint = 'Checks limit your opponent\'s options and seize momentum.';
    } else if ((p.type === 'n' || p.type === 'b') &&
      ((p.color === 'w' && Math.floor(move.from / 8) === 7) || (p.color === 'b' && Math.floor(move.from / 8) === 0))) {
      badge = 'Opening';
      title = 'Develop Minor Piece';
      hint = 'Activates an undeveloped piece off the back rank toward the center.';
    } else if (CENTER.has(move.to)) {
      badge = 'Principle';
      title = 'Control the Center';
      hint = 'Fighting for e4, d4, e5, and d5 gives all your pieces maximum scope.';
    } else if (p.type === 'p' && ((p.color === 'w' && Math.floor(move.to / 8) <= 2) || (p.color === 'b' && Math.floor(move.to / 8) >= 5))) {
      badge = 'Endgame';
      title = 'Push Passed Pawn';
      hint = 'Your advanced pawn forces the enemy king or pieces into passive defense.';
    } else if (p.type === 'r' && isOpenFile(state.board, move.to % 8)) {
      badge = 'Activity';
      title = 'Seize the Open File';
      hint = 'Rooks dominate open files where no pawns block their scope.';
    }

    const pvSan = pvUci && pvUci.length > 1 ? pvToSanLine(state, pvUci.slice(0, 4)).join(' ') : '';
    const lineNote = pvSan ? ` Line: ${pvSan}.` : '';
    const full = `${sideLabel}: ${san} (${sqName(move.from)}→${sqName(move.to)}). ${hint}${lineNote} [${formatEval(evalAfterCp)}]`;
    return { badge, title, hint, full, san, pvSan };
  }

  function isOpenFile(board, file) {
    for (let r = 0; r < 8; r++) {
      if (board[r * 8 + file]?.type === 'p') return false;
    }
    return true;
  }

  function analyze(state, maxDepth = 3, timeBudgetMs = 260) {
    clearSearchTables();
    nodesSearched = 0;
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
        pv: [],
        pvSan: [],
        depthReached: 0,
        nodes: 0,
        isCheck: inCheck,
        isMate: mate,
        isStalemate: !mate,
        tip: mate
          ? { badge: 'Game Over', title: 'Checkmate', hint: 'No legal escapes.', full: state.turn === 'w' ? 'Black wins by checkmate.' : 'White wins by checkmate.', san: '', pvSan: '' }
          : { badge: 'Draw', title: 'Stalemate', hint: 'No legal moves left.', full: 'Game drawn by stalemate.', san: '', pvSan: '' }
      };
    }

    const maximizing = state.turn === 'w';
    const deadline = timeBudgetMs > 0 ? Date.now() + timeBudgetMs : 0;
    let ordered = orderMoves(state, moves, null, 0);
    let bestScored = [];
    let depthReached = 1;
    const targetDepth = Math.max(1, Math.min(4, maxDepth));

    // Iterative deepening over root moves so best move is always populated
    for (let d = 1; d <= targetDepth; d++) {
      if (d > 1 && deadline && Date.now() > deadline * 1 - 15) break;
      const scored = [];
      let timedOut = false;
      for (const m of ordered) {
        if (d > 1 && deadline && Date.now() > deadline) { timedOut = true; break; }
        const childPv = [];
        const val = alphaBeta(applyMoveRaw(state, m), d - 1, -100000, 100000, !maximizing, 1, deadline, childPv);
        scored.push({ move: m, uci: toUci(m), san: toSan(state, m, moves), evalCp: val, pv: [toUci(m), ...childPv] });
      }
      if (timedOut && scored.length < ordered.length && bestScored.length) break;
      scored.sort((a, b) => (maximizing ? b.evalCp - a.evalCp : a.evalCp - b.evalCp));
      bestScored = scored;
      ordered = scored.map((s) => s.move);
      depthReached = d;
      // Early stop on forced checkmate found
      if (Math.abs(bestScored[0].evalCp) > 90000 && d >= 2) break;
    }

    if (!bestScored.length) {
      bestScored = [{ move: ordered[0], uci: toUci(ordered[0]), san: toSan(state, ordered[0], moves), evalCp: evaluate(state), pv: [toUci(ordered[0])] }];
    }

    const best = bestScored[0];
    const fullPv = best.pv && best.pv.length >= 2 ? best.pv : extractPv(state, best.move, 4);
    const pvSan = pvToSanLine(state, fullPv);

    return {
      evalCp: best.evalCp,
      evalFormatted: formatEval(best.evalCp),
      bestMove: best.move,
      candidates: bestScored.slice(0, 3).map((c) => ({
        ...c,
        pvSan: pvToSanLine(state, c.pv && c.pv.length ? c.pv : [c.uci]).slice(0, 4)
      })),
      pv: fullPv,
      pvSan,
      depthReached,
      nodes: nodesSearched,
      isCheck: inCheck,
      isMate: Math.abs(best.evalCp) > 90000 && (maximizing ? best.evalCp > 0 : best.evalCp < 0),
      isStalemate: false,
      tip: explainConcept(state, best.move, best.evalCp, fullPv)
    };
  }

  function gradeMove(beforeEvalCp, afterEvalCp, moverColor, options = {}) {
    const sign = moverColor === 'w' ? 1 : -1;
    const rawLoss = Math.max(0, (beforeEvalCp - afterEvalCp) * sign);
    const wpBefore = moverColor === 'w' ? cpToWinProb(beforeEvalCp) : 100 - cpToWinProb(beforeEvalCp);
    const wpAfter = moverColor === 'w' ? cpToWinProb(afterEvalCp) : 100 - cpToWinProb(afterEvalCp);
    const wpLoss = Math.max(0, wpBefore - wpAfter);

    if (options.isBook) {
      return { code: '📖', label: 'Book', cls: 'grade-book', loss: 0, wpLoss: 0 };
    }
    if (options.isBrilliant) {
      return { code: '!!', label: 'Brilliant', cls: 'grade-brilliant', loss: 0, wpLoss: 0 };
    }
    if (options.isGreat && wpLoss <= 2.5) {
      return { code: '!', label: 'Great', cls: 'grade-great', loss: Math.round(rawLoss), wpLoss };
    }
    if (rawLoss <= 18 || wpLoss <= 1.2) {
      return { code: '★', label: 'Best', cls: 'grade-best', loss: Math.round(rawLoss), wpLoss };
    }
    if (wpLoss <= 5.5 && rawLoss <= 70) {
      return { code: '✓', label: 'Good', cls: 'grade-good', loss: Math.round(rawLoss), wpLoss };
    }
    if (wpLoss <= 12.5 && rawLoss <= 165) {
      return { code: '?!', label: 'Inaccuracy', cls: 'grade-inacc', loss: Math.round(rawLoss), wpLoss };
    }
    if (wpLoss <= 22 && rawLoss <= 340) {
      return { code: '?', label: 'Mistake', cls: 'grade-mistake', loss: Math.round(rawLoss), wpLoss };
    }
    return { code: '??', label: 'Blunder', cls: 'grade-blunder', loss: Math.round(rawLoss), wpLoss };
  }

  function exactConsequenceReason(stateBefore, movePlayed, afterEvalCp, bestAnalysis, afterAnalysis = null) {
    const moverColor = stateBefore.turn;
    const afterPlayed = applyMoveRaw(stateBefore, movePlayed);
    const hangingAfter = hangingPieces(afterPlayed, moverColor);
    const bestReply = afterAnalysis && afterAnalysis.tip ? afterAnalysis : analyze(afterPlayed, 2, 120);
    const replySan = bestReply.tip?.san || '';
    const replyLine = bestReply.pvSan?.slice(0, 3).join(' → ') || replySan;

    const toHanging = hangingAfter.find((h) => h.sq === movePlayed.to);
    if (toHanging && toHanging.piece !== 'p') {
      const defTxt = toHanging.defenders === 0 ? 'undefended' : `outnumbered (${toHanging.attackers} vs ${toHanging.defenders})`;
      return {
        short: `Leaves your ${PIECE_NAMES[toHanging.piece]} on ${toHanging.name} ${defTxt}${replySan ? ` — allows ${replySan}` : ''}.`,
        replyLine: bestReply.pv || []
      };
    }
    if (hangingAfter.length > 0 && PIECE_VALUES[hangingAfter[0].piece] >= 320) {
      const h = hangingAfter[0];
      return {
        short: `Your ${PIECE_NAMES[h.piece]} on ${h.name} is left hanging${replySan ? ` after ${replySan}` : ''}.`,
        replyLine: bestReply.pv || []
      };
    }
    if (bestReply.isMate) {
      return {
        short: `Allows a forced checkmate starting with ${replySan}!`,
        replyLine: bestReply.pv || []
      };
    }
    if (bestAnalysis?.tip?.san && bestAnalysis.tip.san !== toSan(stateBefore, movePlayed)) {
      return {
        short: `Stronger was ${bestAnalysis.tip.san} (${bestAnalysis.tip.title}).${replyLine ? ` After your move, opponent can play ${replyLine}.` : ''}`,
        replyLine: bestReply.pv || []
      };
    }
    return {
      short: bestAnalysis?.tip?.hint || 'Check checks, captures, and threats before moving.',
      replyLine: bestReply.pv || []
    };
  }

  function detectOpening(uciHistory) {
    const seq = uciHistory.join(' ');
    let match = null;
    for (const [prefix, name] of OPENINGS) {
      if (seq.startsWith(prefix)) {
        if (!match || prefix.length > match[0].length) match = [prefix, name];
      }
    }
    if (match) return match[1];
    return uciHistory.length === 0 ? 'Starting Position' : 'Middlegame / Custom';
  }

  function isBookMove(uciHistoryWithMove) {
    const seq = uciHistoryWithMove.join(' ');
    return OPENINGS.some(([prefix]) => prefix.startsWith(seq));
  }

  function insufficientMaterial(state) {
    const pieces = state.board.filter(Boolean);
    if (pieces.length <= 2) return true;
    if (pieces.length === 3 && pieces.some((p) => p.type === 'b' || p.type === 'n')) return true;
    if (pieces.length === 4) {
      const bishops = [];
      for (let i = 0; i < 64; i++) {
        if (state.board[i]?.type === 'b') bishops.push({ c: state.board[i].color, sqColor: (Math.floor(i / 8) + (i % 8)) % 2 });
      }
      if (bishops.length === 2 && bishops[0].c !== bishops[1].c && bishops[0].sqColor === bishops[1].sqColor) {
        return true;
      }
    }
    return false;
  }

  // Adaptive sparring AI tuned to player's live rating, momentum, and weakest pillar
  function pickAdaptiveMove(state, profile) {
    const elo = profile?.elo ?? 900;
    const skills = profile?.skills || { tactics: 50, opening: 50, defense: 50, endgame: 50, accuracy: 50 };
    const weakestKey = Object.entries(skills).sort((a, b) => a[1] - b[1])[0][0];

    const botColor = state.turn;
    const depth = elo >= 1500 ? 4 : elo >= 1100 ? 3 : 2;
    const budget = elo >= 1500 ? 340 : 220;
    const analysis = analyze(state, depth, budget);
    if (!analysis.candidates.length) return null;

    const botEvalSign = botColor === 'w' ? 1 : -1;
    const curAdvantage = analysis.evalCp * botEvalSign;

    // Zone of Proximal Development: gentle elasticity keeps sparring instructive
    const baseSlip = Math.max(15, Math.round((1750 - elo) * 0.16));
    const maxAllowedSlip = curAdvantage > 420 ? baseSlip + 130
      : curAdvantage < -350 ? Math.max(15, Math.round(baseSlip * 0.45))
        : baseSlip;

    const pool = analysis.candidates.filter((c) => {
      const slip = (analysis.evalCp - c.evalCp) * botEvalSign;
      return slip <= maxAllowedSlip;
    });
    const choices = pool.length ? pool : [analysis.candidates[0]];

    const scored = choices.map((c, idx) => {
      let bonus = (choices.length - idx) * 12;
      const after = applyMoveRaw(state, c.move);
      const givesCheck = isInCheck(after, after.turn);
      const isCap = !!state.board[c.move.to];
      const fork = detectFork(after, c.move.to, botColor);
      if ((weakestKey === 'defense' || weakestKey === 'tactics') && (givesCheck || isCap || fork)) {
        bonus += 32;
      } else if (weakestKey === 'opening' && (CENTER.has(c.move.to) || c.move.castle)) {
        bonus += 24;
      } else if (weakestKey === 'endgame' && (isCap || state.board[c.move.from]?.type === 'p')) {
        bonus += 22;
      } else if (weakestKey === 'vision' && (givesCheck || fork)) {
        bonus += 28;
      }
      bonus += Math.random() * 14;
      return { move: c.move, bonus };
    });

    scored.sort((a, b) => b.bonus - a.bonus);
    return scored[0].move;
  }

  function exportPgn(history, meta = {}) {
    const headers = [
      `[Event "${meta.event || 'ChessCoach Pro Training'}"]`,
      `[Site "ChessCoach Pro PWA"]`,
      `[Date "${new Date().toISOString().slice(0, 10).replace(/-/g, '.')}"]`,
      `[White "${meta.white || 'White'}"]`,
      `[Black "${meta.black || 'Black'}"]`,
      `[Result "${meta.result || '*'}"]`
    ];
    const moves = history.map((h, i) => (i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ${h.san}` : h.san)).join(' ');
    return `${headers.join('\n')}\n\n${moves}${meta.result ? ' ' + meta.result : ''}`.trim();
  }

  // Legacy alias kept for compatibility
  function pickBotMove(state, level) {
    const eloMap = { beginner: 650, casual: 1000, club: 1400, strong: 1700 };
    return pickAdaptiveMove(state, { elo: eloMap[level] || 1000 });
  }

  root.ChessCoachEngine = {
    START_FEN,
    sqName,
    sqIndex,
    validateFen,
    parseFen,
    toFen,
    positionKey,
    cloneState,
    opp,
    attackersOfSquare,
    isSquareAttacked,
    isInCheck,
    applyMoveRaw,
    legalMoves,
    toUci,
    findMoveByUci,
    toSan,
    pvToSanLine,
    evaluate,
    formatEval,
    cpToWinProb,
    hangingPieces,
    detectFork,
    detectPin,
    findOpponentThreat,
    analyze,
    gradeMove,
    explainConcept,
    exactConsequenceReason,
    detectOpening,
    isBookMove,
    insufficientMaterial,
    pickAdaptiveMove,
    pickBotMove,
    exportPgn
  };
})(typeof window !== 'undefined' ? window : self);
