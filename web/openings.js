// ChessCoach Pro v3.0 - 8 Interactive Guided Opening Repertoires
window.CHESS_OPENINGS = [
  {
    id: 'italian',
    name: 'Italian Game',
    side: 'w',
    level: 'Essential',
    summary: 'Fast piece development aimed at the weak f7 square and strong central control.',
    steps: [
      { uci: 'e2e4', san: 'e4', note: 'Claim the center immediately and open lines for your queen and bishop.' },
      { uci: 'e7e5', san: 'e5', opponent: true, note: 'Black stakes an equal share of the center.' },
      { uci: 'g1f3', san: 'Nf3', note: 'Develop a knight toward the center and attack the e5 pawn right away.' },
      { uci: 'b8c6', san: 'Nc6', opponent: true, note: 'Black defends e5 naturally while bringing out a knight.' },
      { uci: 'f1c4', san: 'Bc4', note: 'Aim your bishop right at Black\'s weakest square: f7!' },
      { uci: 'f8c5', san: 'Bc5', opponent: true, note: 'Black plays symmetrically — the classic Italian setup.' },
      { uci: 'c2c3', san: 'c3', note: 'Prepares a strong push to d4 while keeping an escape square for your bishop.' }
    ]
  },
  {
    id: 'london',
    name: 'London System',
    side: 'w',
    level: 'Rock-Solid',
    summary: 'Ultra-reliable pyramid setup that works against almost anything Black plays.',
    steps: [
      { uci: 'd2d4', san: 'd4', note: 'Open with the queen pawn for a rock-solid central anchor.' },
      { uci: 'd7d5', san: 'd5', opponent: true, note: 'Black mirrors in the center.' },
      { uci: 'c1f4', san: 'Bf4', note: 'Get this dark-squared bishop OUTSIDE your pawn chain before playing e3!' },
      { uci: 'g8f6', san: 'Nf6', opponent: true, note: 'Black develops a knight toward e4.' },
      { uci: 'e2e3', san: 'e3', note: 'Lock in the classic London triangle and free your light-squared bishop.' },
      { uci: 'e7e6', san: 'e6', opponent: true, note: 'Black frees their dark-squared bishop.' },
      { uci: 'g1f3', san: 'Nf3', note: 'Develop and control e5 — next bring out the light bishop, knights, and castle!' }
    ]
  },
  {
    id: 'ruy-lopez',
    name: 'Ruy Lopez (Spanish)',
    side: 'w',
    level: 'Classic',
    summary: 'The timeless championship opening putting lasting pressure on Black\'s e5 center.',
    steps: [
      { uci: 'e2e4', san: 'e4', note: 'Stake your claim in the center.' },
      { uci: 'e7e5', san: 'e5', opponent: true, note: 'Black replies classically.' },
      { uci: 'g1f3', san: 'Nf3', note: 'Attack e5 immediately.' },
      { uci: 'b8c6', san: 'Nc6', opponent: true, note: 'Black defends e5.' },
      { uci: 'f1b5', san: 'Bb5', note: 'Pressure the knight defending e5 — a deep positional squeeze.' },
      { uci: 'a7a6', san: 'a6', opponent: true, note: 'Black kicks your bishop to ask where it wants to go.' },
      { uci: 'b5a4', san: 'Ba4', note: 'Step back safely and keep the pressure — next castle kingside and bring your rook to e1.' }
    ]
  },
  {
    id: 'queens-gambit',
    name: 'Queen\'s Gambit',
    side: 'w',
    level: 'Strategic',
    summary: 'Offer a wing pawn temporarily to seize total central dominance.',
    steps: [
      { uci: 'd2d4', san: 'd4', note: 'Control e5 and c5 firmly.' },
      { uci: 'd7d5', san: 'd5', opponent: true, note: 'Black stops e4 directly.' },
      { uci: 'c2c4', san: 'c4', note: 'Challenge Black\'s d5 pawn! If Black takes, you control the whole center.' },
      { uci: 'e7e6', san: 'e6', opponent: true, note: 'Black declines and reinforces d5 solidly.' },
      { uci: 'b1c3', san: 'Nc3', note: 'Add pressure to d5 while developing smoothly.' },
      { uci: 'g8f6', san: 'Nf6', opponent: true, note: 'Black defends d5 again.' },
      { uci: 'c1g5', san: 'Bg5', note: 'Pin the f6 knight to weaken d5 even further!' }
    ]
  },
  {
    id: 'caro-kann',
    name: 'Caro-Kann Defense',
    side: 'b',
    level: 'Black Solid',
    summary: 'A bulletproof defense against e4 that keeps your light-squared bishop free.',
    steps: [
      { uci: 'e2e4', san: 'e4', opponent: true, note: 'White opens with e4.' },
      { uci: 'c7c6', san: 'c6', note: 'Prepare pushing your d-pawn to d5 with solid pawn backup!' },
      { uci: 'd2d4', san: 'd4', opponent: true, note: 'White builds a two-pawn center.' },
      { uci: 'd7d5', san: 'd5', note: 'Strike at White\'s e4 pawn right away.' },
      { uci: 'b1c3', san: 'Nc3', opponent: true, note: 'White defends e4.' },
      { uci: 'd5e4', san: 'dxe4', note: 'Trade off White\'s center pawn and open diagonals.' },
      { uci: 'c3e4', san: 'Nxe4', opponent: true, note: 'White recaptures in the center.' },
      { uci: 'c8f5', san: 'Bf5', note: 'Bring your bishop outside the pawn chain and attack White\'s knight!' }
    ]
  },
  {
    id: 'sicilian',
    name: 'Sicilian Defense',
    side: 'b',
    level: 'Black Fighting',
    summary: 'The #1 grandmaster fighting reply to e4 creating rich winning chances.',
    steps: [
      { uci: 'e2e4', san: 'e4', opponent: true, note: 'White grabs the center with e4.' },
      { uci: 'c7c5', san: 'c5', note: 'Fight for the d4 square immediately instead of mirroring!' },
      { uci: 'g1f3', san: 'Nf3', opponent: true, note: 'White prepares d4.' },
      { uci: 'd7d6', san: 'd6', note: 'Control e5 and open your light-squared bishop.' },
      { uci: 'd2d4', san: 'd4', opponent: true, note: 'White breaks open the center!' },
      { uci: 'c5d4', san: 'cxd4', note: 'Trade a side pawn for White\'s central d-pawn — you get an extra center pawn!' }
    ]
  },
  {
    id: 'french',
    name: 'French Defense',
    side: 'b',
    level: 'Black Counter',
    summary: 'Build a sturdy center chain then counterattack White\'s d4 base with c5.',
    steps: [
      { uci: 'e2e4', san: 'e4', opponent: true, note: 'White opens e4.' },
      { uci: 'e7e6', san: 'e6', note: 'Support pushing your d-pawn to d5 and block early attacks on f7.' },
      { uci: 'd2d4', san: 'd4', opponent: true, note: 'White takes central space.' },
      { uci: 'd7d5', san: 'd5', note: 'Challenge e4 directly!' },
      { uci: 'e4e5', san: 'e5', opponent: true, note: 'White pushes forward to grab space.' },
      { uci: 'c7c5', san: 'c5', note: 'Immediately attack the base of White\'s pawn chain on d4!' }
    ]
  },
  {
    id: 'kid',
    name: 'King\'s Indian Setup',
    side: 'b',
    level: 'Black Dynamic',
    summary: 'Tuck your bishop on the long diagonal, castle quickly, then blast open the center.',
    steps: [
      { uci: 'd2d4', san: 'd4', opponent: true, note: 'White opens 1.d4.' },
      { uci: 'g8f6', san: 'Nf6', note: 'Develop flexibly and stop e4 immediately.' },
      { uci: 'c2c4', san: 'c4', opponent: true, note: 'White expands.' },
      { uci: 'g7g6', san: 'g6', note: 'Prepare to fianchetto your monster dark-squared bishop on g7.' },
      { uci: 'b1c3', san: 'Nc3', opponent: true, note: 'White supports e4.' },
      { uci: 'f8g7', san: 'Bg7', note: 'Unleash the dragon diagonal aimed straight across the board!' }
    ]
  }
];
