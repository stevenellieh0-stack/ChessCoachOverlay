// ChessCoach Pro v3.0 - 8 Essential Endgame Drills vs Adaptive AI
window.CHESS_ENDGAMES = [
  {
    id: 'eg-kq-k',
    title: 'Queen & King Mate',
    goal: 'Checkmate Black',
    level: 'Must-Know',
    fen: '4k3/8/8/8/8/4K3/3Q4/8 w - - 0 1',
    tip: 'Keep the queen a knight\'s jump from the enemy king to box it toward the edge — careful of stalemate!'
  },
  {
    id: 'eg-kr-k',
    title: 'Rook & King Mate',
    goal: 'Checkmate Black',
    level: 'Essential',
    fen: '4k3/8/8/8/8/4K3/R7/8 w - - 0 1',
    tip: 'Use your rook to cut off ranks, march your king up to face Black\'s king (opposition), then push the king to the edge.'
  },
  {
    id: 'eg-2r-ladder',
    title: 'Two-Rook Ladder',
    goal: 'Checkmate Black',
    level: 'Beginner',
    fen: '4k3/8/8/8/8/8/R6R/4K3 w - - 0 1',
    tip: 'Roll the rooks up rank by rank like a ladder, cutting off the king\'s escape each move.'
  },
  {
    id: 'eg-opp-win',
    title: 'King & Pawn Opposition',
    goal: 'Promote & Win',
    level: 'Core Concept',
    fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1',
    tip: 'Keep your king IN FRONT of your pawn! Take the opposition to escort the pawn safely to e8.'
  },
  {
    id: 'eg-passed-race',
    title: 'Outside Passed Pawn',
    goal: 'Convert Win',
    level: 'Intermediate',
    fen: '6k1/8/6K1/P7/8/8/8/8 w - - 0 1',
    tip: 'Push the outside passed pawn to promote cleanly before Black can reach a8.'
  },
  {
    id: 'eg-rook-behind',
    title: 'Rook Behind the Pawn',
    goal: 'Promote & Win',
    level: 'Intermediate',
    fen: '4k3/P7/8/8/8/8/8/R3K3 w - - 0 1',
    tip: 'Tarrasch\'s Rule: keep your rook behind passed pawns so it supports every square all the way to promotion.'
  },
  {
    id: 'eg-q-vs-p',
    title: 'Stop the Enemy Pawn',
    goal: 'Win as White',
    level: 'Defense',
    fen: '8/8/8/8/8/4k3/p3Q3/6K1 w - - 0 1',
    tip: 'Use checks to force the Black king right in front of the pawn, then step your own king closer!'
  },
  {
    id: 'eg-2b-check',
    title: 'Two Bishops Squeeze',
    goal: 'Checkmate Black',
    level: 'Advanced',
    fen: '4k3/8/8/8/3BB3/4K3/8/8 w - - 0 1',
    tip: 'Keep both bishops side-by-side forming a diagonal barrier and use your king to drive Black to a corner.'
  }
];
