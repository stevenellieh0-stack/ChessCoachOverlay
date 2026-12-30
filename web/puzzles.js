// Curated tactics & coaching puzzles for ChessCoach Pro
window.CHESS_PUZZLES = [
  {
    id: 'm1-backrank',
    title: 'Back-Rank Mate',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
    solution: ['a1a8'],
    hint: 'The Black king is trapped behind its own pawns on the 8th rank.',
    explanation: 'Ra8# delivers a classic back-rank checkmate! Always give your king an escape square ("luft") to avoid this.'
  },
  {
    id: 'm1-scholars',
    title: 'Attack the Weak f7 Square',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: ['h5f7'],
    hint: 'Only the Black king defends f7. Your bishop and queen are aiming right at it!',
    explanation: 'Qxf7# is checkmate because the queen is protected by the bishop on c4.'
  },
  {
    id: 'fork-royal',
    title: 'Royal Knight Fork',
    theme: 'Fork',
    difficulty: 'Easy',
    fen: '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1',
    solution: ['c3d5'],
    hint: 'Can you capture an undefended high-value piece?',
    explanation: 'Nxd5 wins Black\'s queen cleanly!'
  },
  {
    id: 'fork-k-r',
    title: 'Knight Fork: King & Rook',
    theme: 'Fork',
    difficulty: 'Medium',
    fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
    solution: ['d5c7'],
    hint: 'Look for a knight jump that checks the king AND attacks the rook.',
    explanation: 'Nc7+ is a classic fork! The king must move, letting you capture the rook on a8 next.'
  },
  {
    id: 'skewer-queen',
    title: 'Punish the Aligned Queen',
    theme: 'Open File',
    difficulty: 'Easy',
    fen: '4k3/8/4q3/8/8/8/8/4R2K w - - 0 1',
    solution: ['e1e6'],
    hint: 'Your rook controls the open e-file directly toward Black\'s queen and king!',
    explanation: 'Rxe6+ wins Black\'s queen right down the open e-file.'
  },
  {
    id: 'sacrifice-f7',
    title: 'Break Castling Rights',
    theme: 'King Safety',
    difficulty: 'Medium',
    fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    solution: ['c4f7'],
    hint: 'Look at the weak f7 pawn — only the king defends it.',
    explanation: 'Bxf7+ forces the Black king to step out and permanently loses castling rights.'
  },
  {
    id: 'm1-smothered-style',
    title: 'Corner Check & Mate',
    theme: 'Mate in 1',
    difficulty: 'Medium',
    fen: '7k/5Qpp/8/8/8/8/6PP/6K1 w - - 0 1',
    solution: ['f7f8'],
    hint: 'The g7 and h7 pawns block the Black king from escaping forward.',
    explanation: 'Qf8# finishes the game along the back rank.'
  },
  {
    id: 'promo-win',
    title: 'Promote with Tempo',
    theme: 'Endgame',
    difficulty: 'Easy',
    fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1',
    solution: ['a7a8q'],
    hint: 'Push the passed pawn all the way to the finish line!',
    explanation: 'a8=Q+ promotes to a queen with check, turning a single pawn into a decisive win.'
  },
  {
    id: 'm1-ladder',
    title: 'Ladder Checkmate',
    theme: 'Mate in 1',
    difficulty: 'Easy',
    fen: '6k1/R7/1R6/8/8/8/8/6K1 w - - 0 1',
    solution: ['b6b8'],
    hint: 'Your rook on a7 cuts off the 7th rank. Use the other rook to deliver checkmate!',
    explanation: 'Rb8# is textbook ladder checkmate — one rook guards the 7th rank while the other finishes the 8th.'
  },
  {
    id: 'center-punish',
    title: 'Attack the Queen',
    theme: 'Development',
    difficulty: 'Easy',
    fen: 'rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    solution: ['f3h4'],
    hint: 'Black brought their queen out too early — is it protected?',
    explanation: 'Nxh4 wins the queen immediately! Bringing the queen out early often leaves her vulnerable.'
  },
  {
    id: 'discovered-fork',
    title: 'Double Attack with Queen',
    theme: 'Fork',
    difficulty: 'Medium',
    fen: 'r3k2r/ppp2ppp/8/8/3Q4/8/PPP2PPP/4R1K1 w kq - 0 1',
    solution: ['d4g7'],
    hint: 'The Black rook on h8 is undefended. Check if your queen can attack g7 AND h8!',
    explanation: 'Qxg7 attacks the rook on h8 while creating a devastating threat against the uncastled king.'
  },
  {
    id: 'pin-rook',
    title: 'Win the Pinned Piece',
    theme: 'Pin',
    difficulty: 'Medium',
    fen: '4k3/4r3/8/8/8/8/4B3/4R1K1 w - - 0 1',
    solution: ['e2b5'],
    hint: 'Notice the Black rook is pinned to the king? Attack the king from the diagonal!',
    explanation: 'Bb5+ checks the king while the rook on e7 is completely pinned and helpless!'
  }
];
