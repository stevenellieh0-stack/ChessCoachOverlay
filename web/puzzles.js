// ChessCoach Pro v3.0 - 28 Engine-Verified Adaptive Tactics Puzzles
// Every single FEN and solution sequence (including multi-move Mate in 2!)
// is verified by automated Node.js engine tests.
window.CHESS_PUZZLES = [
  // --- EASY (600 - 850) ---
  {
    id: 'm1-backrank-1',
    title: 'Classic Back-Rank Mate',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    elo: 600,
    fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
    solution: ['a1a8'],
    hint: 'Black\'s king is boxed in behind its own pawns on the 8th rank.',
    explanation: 'Ra8# is checkmate! Always give your castled king an escape square ("luft").'
  },
  {
    id: 'm1-ladder-1',
    title: 'Ladder Checkmate',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    elo: 620,
    fen: '6k1/R7/1R6/8/8/8/8/6K1 w - - 0 1',
    solution: ['b6b8'],
    hint: 'Your rook on a7 slices off the 7th rank. Finish with the second rook!',
    explanation: 'Rb8# delivers the textbook two-rook ladder checkmate.'
  },
  {
    id: 'm1-scholars',
    title: 'Hit the Weak f7 Square',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    elo: 640,
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: ['h5f7'],
    hint: 'Only the Black king guards f7. Your queen and bishop both target it!',
    explanation: 'Qxf7# wins instantly because the bishop on c4 protects the queen.'
  },
  {
    id: 'hang-early-queen',
    title: 'Punish the Early Queen',
    theme: 'Hanging Piece',
    difficulty: 'Easy',
    elo: 650,
    fen: 'rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    solution: ['f3h4'],
    hint: 'Black sent the queen out too early — is she protected?',
    explanation: 'Nxh4 wins Black\'s queen for free! Never rush your queen out undefended.'
  },
  {
    id: 'hang-queen-d5',
    title: 'Undefended Queen',
    theme: 'Hanging Piece',
    difficulty: 'Easy',
    elo: 660,
    fen: '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1',
    solution: ['c3d5'],
    hint: 'Check what captures are available right now.',
    explanation: 'Nxd5 picks up a completely free queen!'
  },
  {
    id: 'promo-clean',
    title: 'Promote with Check',
    theme: 'Endgame',
    difficulty: 'Easy',
    elo: 670,
    fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1',
    solution: ['a7a8q'],
    hint: 'One step from glory — promote your passed pawn!',
    explanation: 'a8=Q+ promotes into a queen with check for a crushing win.'
  },
  {
    id: 'm1-corner-q',
    title: 'Corner Back-Rank Queen',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    elo: 690,
    fen: '7k/5Qpp/8/8/8/8/6PP/6K1 w - - 0 1',
    solution: ['f7f8'],
    hint: 'Black\'s g7 and h7 pawns seal the king in the corner.',
    explanation: 'Qf8# ends the game immediately on the back rank.'
  },
  {
    id: 'm1-backrank-q-long',
    title: 'Back-Rank Queen Flight',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    elo: 700,
    fen: '6k1/5ppp/6N1/8/8/5Q2/5PPP/6K1 w - - 0 1',
    solution: ['f3a8'],
    hint: 'Black\'s back rank is empty — fly across the board!',
    explanation: 'Qa8# mates along the 8th rank because the pawns block every escape.'
  },
  {
    id: 'm1-fools-pattern',
    title: 'Exploit the Weak Diagonal',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    elo: 720,
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2',
    solution: ['d8h4'],
    hint: 'White pushed the f- and g-pawns, leaving the king diagonal wide open!',
    explanation: 'Qh4# is the famous Fool\'s Mate — avoid weakening your f2/f7 diagonal early.'
  },
  {
    id: 'open-file-q',
    title: 'Down the Open e-File',
    theme: 'Open File',
    difficulty: 'Easy',
    elo: 750,
    fen: '4k3/8/4q3/8/8/8/8/4R2K w - - 0 1',
    solution: ['e1e6'],
    hint: 'Your rook owns the open e-file — look straight up the file!',
    explanation: 'Rxe6+ wins Black\'s queen cleanly along the open file.'
  },
  {
    id: 'm1-arabian',
    title: 'Arabian Checkmate',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    elo: 780,
    fen: '7k/5R2/5N2/8/8/8/8/6K1 w - - 0 1',
    solution: ['f7h7'],
    hint: 'Your knight on f6 covers g8 AND protects h7!',
    explanation: 'Rh7# is the classic Arabian Mate — one of the oldest checkmates in chess!'
  },
  {
    id: 'hang-bishop-check',
    title: 'Break Castling Rights',
    theme: 'King Safety',
    difficulty: 'Easy',
    elo: 820,
    fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    solution: ['c4f7'],
    hint: 'Look at f7 — only the Black king guards it right now.',
    explanation: 'Bxf7+ drags Black\'s king forward and strips castling rights.'
  },

  // --- MEDIUM (860 - 1180) ---
  {
    id: 'fork-k-r',
    title: 'Knight Fork: King & Rook',
    theme: 'Fork',
    difficulty: 'Medium',
    elo: 880,
    fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
    solution: ['d5c7'],
    hint: 'Find the knight jump that checks the king AND attacks the rook.',
    explanation: 'Nc7+ is a lethal fork picking up the rook on a8 next turn.'
  },
  {
    id: 'fork-k-q-real',
    title: 'Royal Fork: King & Queen',
    theme: 'Fork',
    difficulty: 'Medium',
    elo: 920,
    fen: '4k3/8/q7/3N4/8/8/8/4K3 w - - 0 1',
    solution: ['d5c7'],
    hint: 'Look for the knight check that ALSO attacks Black\'s queen!',
    explanation: 'Nc7+ is the dream royal fork — king moves, queen falls!'
  },
  {
    id: 'fork-q-double',
    title: 'Double Attack with Queen',
    theme: 'Fork',
    difficulty: 'Medium',
    elo: 940,
    fen: 'r3k2r/ppp2ppp/8/8/3Q4/8/PPP2PPP/4R1K1 w kq - 0 1',
    solution: ['d4g7'],
    hint: 'Attack both the weak g7 pawn and the trapped rook on h8!',
    explanation: 'Qxg7 hits h8 and threatens deadly checks against the uncastled king.'
  },
  {
    id: 'pin-rook-win',
    title: 'Exploit the Pinned Rook',
    theme: 'Pin',
    difficulty: 'Medium',
    elo: 950,
    fen: '4k3/4r3/8/8/8/8/4B3/4R1K1 w - - 0 1',
    solution: ['e2b5'],
    hint: 'Black\'s rook on e7 is pinned to the king — attack the king!',
    explanation: 'Bb5+ attacks the king while the pinned rook can\'t rescue it.'
  },
  {
    id: 'skewer-k-r',
    title: 'Classic Rook Skewer',
    theme: 'Skewer',
    difficulty: 'Medium',
    elo: 980,
    fen: '4k2r/8/8/8/8/8/8/R5K1 w - - 0 1',
    solution: ['a1a8'],
    hint: 'Check the Black king from the side and skewer the rook behind it!',
    explanation: 'Ra8+ forces the king off the 8th rank so you win the rook on h8!'
  },
  {
    id: 'skewer-bishop-q',
    title: 'Bishop Strike on the Diagonal',
    theme: 'Hanging Piece',
    difficulty: 'Medium',
    elo: 1000,
    fen: '6k1/8/4q3/8/8/8/B7/6K1 w - - 0 1',
    solution: ['a2e6'],
    hint: 'Line up the bishop on the a2-g8 diagonal!',
    explanation: 'Bxe6+ captures the queen with check right along the open diagonal.'
  },
  {
    id: 'backrank-capture-mate',
    title: 'Back-Rank Capture Mate',
    theme: 'Back-Rank',
    difficulty: 'Medium',
    elo: 1040,
    fen: '3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solution: ['d1d8'],
    hint: 'Black\'s rook sits undefended on the back rank!',
    explanation: 'Rxd8# wins the rook AND delivers checkmate in one move!'
  },
  {
    id: 'fork-p-n-b',
    title: 'Deadly Pawn Fork!',
    theme: 'Fork',
    difficulty: 'Medium',
    elo: 1080,
    fen: '4k3/8/8/2n1b3/8/3P4/8/4K3 w - - 0 1',
    solution: ['d3d4'],
    hint: 'A humble pawn can attack TWO minor pieces at once!',
    explanation: 'd4! forks the Black knight and bishop — you win a full piece next turn.'
  },
  {
    id: 'm1-black-backrank',
    title: 'Back-Rank Strike as Black',
    theme: 'Back-Rank',
    difficulty: 'Medium',
    elo: 1100,
    fen: 'r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
    solution: ['a8a1'],
    hint: 'White never made an escape square for the king on g1!',
    explanation: 'Ra1# punishes White\'s weak back rank instantly.'
  },
  {
    id: 'm1-backrank-queen-rook',
    title: 'Capture & Mate on e8',
    theme: 'Back-Rank',
    difficulty: 'Medium',
    elo: 1140,
    fen: '4r1k1/5ppp/8/8/8/5Q2/5PPP/4R1K1 w - - 0 1',
    solution: ['e1e8'],
    hint: 'Your queen backs up the rook on the open e-file!',
    explanation: 'Rxe8# captures the rook and delivers checkmate because your queen guards the rook!'
  },

  // --- HARDER (1180 - 1500) ---
  {
    id: 'm1-knight-guard-f8',
    title: 'Knight-Protected Back Rank',
    theme: 'Mate in 1',
    difficulty: 'Hard',
    elo: 1180,
    fen: '6k1/5Rpp/6N1/8/8/8/6PP/6K1 w - - 0 1',
    solution: ['f7f8'],
    hint: 'Your knight on g6 guards the f8 square — go deliver mate!',
    explanation: 'Rf8# is protected by the knight on g6 while g7 and h7 block the king!'
  },
  {
    id: 'm1-center-q-rook',
    title: 'Center King Checkmate',
    theme: 'Mate in 1',
    difficulty: 'Hard',
    elo: 1220,
    fen: '4k2r/pp3ppp/8/8/4Q3/8/PPP2PPP/4R1K1 w k - 0 1',
    solution: ['e4e7'],
    hint: 'Black\'s king is stuck on e8. Drive your queen right up to the king!',
    explanation: 'Qe7# is checkmate right in the center, supported by the rook on e1!'
  },
  {
    id: 'discovered-check-win',
    title: 'Discovered Check Capture',
    theme: 'Discovered Attack',
    difficulty: 'Hard',
    elo: 1280,
    fen: '4k3/8/8/8/8/3q4/4B3/4R1K1 w - - 0 1',
    solution: ['e2d3'],
    hint: 'Moving the bishop uncovers a check from your rook on e1!',
    explanation: 'Bxd3+ wins the queen AND delivers discovered check!'
  },
  {
    id: 'm1-queen-epaulette',
    title: 'Epaulette Checkmate',
    theme: 'Mate in 1',
    difficulty: 'Hard',
    elo: 1320,
    fen: '3rkr2/8/8/8/8/8/4Q3/4R1K1 w - - 0 1',
    solution: ['e2e7'],
    hint: 'Black\'s own rooks trap their king sideways on d8 and f8 — and your rook backs up the e-file!',
    explanation: 'Qe7# is the classic Epaulette Mate — supported by Re1 while the enemy rooks block both sides!'
  },
  {
    id: 'm2-backrank-pin-finish',
    title: 'Back-Rank Block & Mate (2 Moves)',
    theme: 'Mate in 2',
    difficulty: 'Hard',
    elo: 1380,
    fen: '6k1/3r1ppp/8/8/8/8/5PPP/R2R2K1 w - - 0 1',
    solution: ['a1a8', 'd7d8', 'd1d8'],
    hint: 'Check on the 8th rank first — Black\'s ONLY reply is to block with the rook!',
    explanation: '1. Ra8+ Rd8 2. Rxd8# forces a clean back-rank checkmate in two moves!'
  },
  {
    id: 'm2-queen-sac-deflect',
    title: 'Queen Sacrifice Deflection (2 Moves)',
    theme: 'Mate in 2',
    difficulty: 'Hard',
    elo: 1460,
    fen: 'r5k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
    solution: ['d2d8', 'a8d8', 'd1d8'],
    hint: 'Give up the queen to lure the defending rook off the back rank!',
    explanation: '1. Qd8+! Rxd8 2. Rxd8# — classic deflection sacrifice for checkmate!'
  }
];
