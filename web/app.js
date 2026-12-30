/* ChessCoach Pro - Interactive PWA Controller + Auto-Updater */
(function () {
  'use strict';

  const E = window.ChessCoachEngine;
  const PUZZLES = window.CHESS_PUZZLES || [];
  const STORAGE_KEY = 'chesscoach_pro_state_v1';

  // Crisp inline Staunton-style SVG chess pieces (standard Cburnett-inspired geometry)
  function pieceSvg(color, type) {
    const fill = color === 'w' ? '#f8f9fb' : '#1f262f';
    const stroke = color === 'w' ? '#1c242d' : '#eef2f6';
    const detail = color === 'w' ? '#1c242d' : '#dce3eb';
    const paths = {
      p: `<path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>`,
      r: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/></g><path d="M12 14h21M14 17h17M14 29.5h17" stroke="${detail}" stroke-width="1.2"/>`,
      n: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/></g><circle cx="15" cy="14.5" r="1.1" fill="${detail}"/>`,
      b: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke="${detail}" stroke-width="1.5" stroke-linecap="round"/>`,
      q: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2"/><circle cx="14" cy="9" r="2"/><circle cx="22.5" cy="8" r="2"/><circle cx="31" cy="9" r="2"/><circle cx="39" cy="12" r="2"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/></g>`,
      k: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/></g><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke="${detail}" stroke-width="1.4"/>`
    };
    return `<svg class="piece-svg" viewBox="0 0 45 45" aria-hidden="true">${paths[type]}</svg>`;
  }

  const THEMES = [
    { id: 'emerald', name: 'Classic', light: '#ebecd0', dark: '#739552' },
    { id: 'wood', name: 'Wood', light: '#f0d9b5', dark: '#b58863' },
    { id: 'slate', name: 'Slate', light: '#dee3e6', dark: '#8ca2ad' },
    { id: 'royal', name: 'Royal', light: '#eaf0f8', dark: '#5479ab' }
  ];

  // App state
  let tab = 'play';
  let state = E.parseFen(E.START_FEN);
  let history = []; // { stateBefore, move, san, uci, grade }
  let viewIndex = -1; // -1 = live position
  let selectedSq = -1;
  let lastMove = null;
  let flipped = false;
  let latestAnalysis = null;
  let arrows = []; // { from, to, color }
  let pendingPromo = null;
  let botThinking = false;
  let puzzleIdx = 0;
  let puzzleStreak = 0;
  let puzzleSolved = false;
  let deferredInstallPrompt = null;
  let currentVersion = '2.1.0';
  let waitingWorker = null;

  let settings = {
    studyMode: true,
    grading: true,
    vision: false,
    sound: true,
    legalDots: true,
    theme: 'emerald',
    botLevel: 'casual',
    playerSide: 'w'
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  // Synthesized sound effects (Web Audio API - offline, zero assets)
  let audioCtx = null;
  function playSound(kind) {
    if (!settings.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (kind === 'move') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.07);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now); osc.stop(now + 0.08);
      } else if (kind === 'capture') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.11);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now); osc.stop(now + 0.12);
      } else if (kind === 'check') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now); osc.stop(now + 0.22);
      } else if (kind === 'win') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.start(now); osc.stop(now + 0.36);
      } else if (kind === 'error') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(170, now);
        osc.frequency.setValueAtTime(135, now + 0.07);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now); osc.stop(now + 0.16);
      }
    } catch (_) {}
  }

  function loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.settings) settings = { ...settings, ...saved.settings };
      if (typeof saved.puzzleStreak === 'number') puzzleStreak = saved.puzzleStreak;
      if (typeof saved.puzzleIdx === 'number') puzzleIdx = saved.puzzleIdx % Math.max(1, PUZZLES.length);
    } catch (_) {}
  }

  function savePersisted() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings, puzzleStreak, puzzleIdx }));
    } catch (_) {}
  }

  function applyTheme(themeId) {
    settings.theme = themeId;
    document.documentElement.setAttribute('data-theme', themeId);
    document.querySelectorAll('.theme-swatch').forEach((el) => {
      el.classList.toggle('active', el.dataset.themeId === themeId);
    });
    savePersisted();
  }

  function displayedState() {
    if (viewIndex >= 0 && viewIndex < history.length) {
      return E.applyMoveRaw(history[viewIndex].stateBefore, history[viewIndex].move);
    }
    return state;
  }

  function isLive() {
    return viewIndex === -1 || viewIndex === history.length - 1;
  }

  function computeVisionSquares(s) {
    const danger = new Set(); // current side hanging/attacked undefended
    const targets = new Set(); // opponent hanging/attacked undefended
    if (!settings.vision) return { danger, targets };

    const activeMoves = E.legalMoves(s);
    const enemyState = E.cloneState(s);
    enemyState.turn = E.opp(s.turn);
    const enemyMoves = E.legalMoves(enemyState);

    const activeAttacks = new Set(activeMoves.map((m) => m.to));
    const enemyAttacks = new Set(enemyMoves.map((m) => m.to));

    for (let i = 0; i < 64; i++) {
      const p = s.board[i];
      if (!p || p.type === 'k') continue;
      if (p.color === s.turn && enemyAttacks.has(i)) {
        // Attacked by enemy
        danger.add(i);
      } else if (p.color !== s.turn && activeAttacks.has(i)) {
        // Opponent piece we can capture right now
        targets.add(i);
      }
    }
    return { danger, targets };
  }

  function updatePlayerBars(s) {
    const pieceSymbols = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛' };
    const pieceVals = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    const startCounts = { p: 8, n: 2, b: 2, r: 2, q: 1 };

    const countSide = (color) => {
      const present = { p: 0, n: 0, b: 0, r: 0, q: 0 };
      let mat = 0;
      for (const p of s.board) {
        if (p && p.color === color && pieceVals[p.type]) {
          present[p.type]++;
          mat += pieceVals[p.type];
        }
      }
      return { present, mat };
    };

    const w = countSide('w');
    const b = countSide('b');
    const matDiff = w.mat - b.mat;

    const capturedHtml = (capturedOfColor, lead) => {
      const ref = capturedOfColor === 'w' ? w.present : b.present;
      let str = '';
      for (const t of ['q', 'r', 'b', 'n', 'p']) {
        const missing = Math.max(0, startCounts[t] - ref[t]);
        str += pieceSymbols[t].repeat(missing);
      }
      if (lead > 0) str += `<span class="material-lead">+${lead}</span>`;
      return str;
    };

    const topColor = flipped ? 'w' : 'b';
    const bottomColor = flipped ? 'b' : 'w';

    const ratingMap = { beginner: 600, casual: 1000, club: 1400, strong: 1700 };
    const botElo = ratingMap[settings.botLevel] || 1000;

    if (tab === 'play' && settings.playerSide !== 'both') {
      const topIsBot = topColor !== settings.playerSide;
      $('topAvatar').textContent = topIsBot ? '🤖' : '🧑';
      $('topName').textContent = topIsBot ? 'Coach Bot' : 'You';
      $('topRating').textContent = topIsBot ? `(${botElo})` : (topColor === 'w' ? 'White' : 'Black');

      $('bottomAvatar').textContent = topIsBot ? '🧑' : '🤖';
      $('bottomName').textContent = topIsBot ? 'You' : 'Coach Bot';
      $('bottomRating').textContent = topIsBot ? (bottomColor === 'w' ? 'White' : 'Black') : `(${botElo})`;
    } else {
      $('topAvatar').textContent = topColor === 'w' ? '♙' : '♟';
      $('topName').textContent = topColor === 'w' ? 'White' : 'Black';
      $('topRating').textContent = tab === 'puzzles' ? 'Puzzle' : 'Study';

      $('bottomAvatar').textContent = bottomColor === 'w' ? '♙' : '♟';
      $('bottomName').textContent = bottomColor === 'w' ? 'White' : 'Black';
      $('bottomRating').textContent = tab === 'puzzles' ? 'Solver' : 'Study';
    }

    $('topCaptured').innerHTML = capturedHtml(bottomColor, topColor === 'w' ? matDiff : -matDiff);
    $('bottomCaptured').innerHTML = capturedHtml(topColor, bottomColor === 'w' ? matDiff : -matDiff);

    const topTurn = s.turn === topColor;
    $('topAvatar').classList.toggle('active-turn', topTurn);
    $('bottomAvatar').classList.toggle('active-turn', !topTurn);
    $('topTurnChip').textContent = topTurn ? 'To Move' : 'Waiting';
    $('topTurnChip').classList.toggle('live', topTurn);
    $('bottomTurnChip').textContent = !topTurn ? 'Your Turn' : 'Waiting';
    $('bottomTurnChip').classList.toggle('live', !topTurn);
  }

  function renderBoard() {
    const grid = $('boardGrid');
    const s = displayedState();
    const legal = isLive() ? E.legalMoves(s) : [];
    const selectedLegal = selectedSq >= 0 ? legal.filter((m) => m.from === selectedSq) : [];
    const inCheckKing = E.isInCheck(s, s.turn) ? s.board.findIndex((p) => p && p.color === s.turn && p.type === 'k') : -1;
    const shownIdx = viewIndex >= 0 && viewIndex < history.length ? viewIndex : history.length - 1;
    const shownEntry = shownIdx >= 0 ? history[shownIdx] : null;
    const shownLast = shownEntry ? shownEntry.move : lastMove;
    const vision = computeVisionSquares(s);

    let html = '';
    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flipped ? 7 - vr : vr;
        const c = flipped ? 7 - vc : vc;
        const idx = r * 8 + c;
        const isLight = (r + c) % 2 === 0;
        const piece = s.board[idx];
        const cls = ['sq', isLight ? 'light' : 'dark'];
        if (shownLast && (idx === shownLast.from || idx === shownLast.to)) cls.push('last-move');
        if (idx === selectedSq) cls.push('selected');
        if (idx === inCheckKing) cls.push('in-check');
        if (vision.danger.has(idx)) cls.push('vision-danger');
        else if (vision.targets.has(idx)) cls.push('vision-target');

        const isLegalTarget = settings.legalDots && selectedLegal.some((m) => m.to === idx);
        html += `<div class="${cls.join(' ')}" data-idx="${idx}">`;
        if (vc === 0) html += `<span class="coord-rank">${8 - r}</span>`;
        if (vr === 7) html += `<span class="coord-file">${'abcdefgh'[c]}</span>`;
        if (piece) html += pieceSvg(piece.color, piece.type);
        if (settings.grading && shownEntry && shownEntry.grade && shownEntry.move.to === idx) {
          html += `<span class="move-grade-badge ${shownEntry.grade.cls}">${shownEntry.grade.code}</span>`;
        }
        if (isLegalTarget) {
          html += piece ? `<span class="legal-ring"></span>` : `<span class="legal-dot"></span>`;
        }
        html += `</div>`;
      }
    }
    grid.innerHTML = html;

    grid.querySelectorAll('.sq').forEach((sqEl) => {
      sqEl.addEventListener('click', () => onSquareTap(parseInt(sqEl.dataset.idx, 10)));
    });

    renderArrows();
    updateStatusStrip(s);
    updatePlayerBars(s);
    renderMoveChips();
  }

  function renderArrows() {
    const svg = $('arrowsSvg');
    if (!arrows.length) { svg.innerHTML = ''; return; }
    let defs = '<defs>';
    let body = '';
    arrows.forEach((a, i) => {
      const fR = flipped ? 7 - Math.floor(a.from / 8) : Math.floor(a.from / 8);
      const fC = flipped ? 7 - (a.from % 8) : (a.from % 8);
      const tR = flipped ? 7 - Math.floor(a.to / 8) : Math.floor(a.to / 8);
      const tC = flipped ? 7 - (a.to % 8) : (a.to % 8);
      const x1 = fC * 100 + 50, y1 = fR * 100 + 50;
      const x2 = tC * 100 + 50, y2 = tR * 100 + 50;
      const color = a.color || 'rgba(129, 182, 76, 0.9)';
      defs += `<marker id="ah-${i}" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto"><polygon points="0 0, 4 2, 0 4" fill="${color}"/></marker>`;
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const ex = x2 - (dx / len) * 26;
      const ey = y2 - (dy / len) * 26;
      body += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="18" stroke-linecap="round" marker-end="url(#ah-${i})"/>`;
    });
    defs += '</defs>';
    svg.innerHTML = defs + body;
  }

  function updateStatusStrip(s) {
    const uciList = history.map((h) => h.uci);
    $('openingChip').textContent = tab === 'puzzles'
      ? `Puzzle ${puzzleIdx + 1}/${PUZZLES.length}`
      : E.detectOpening(uciList);
    $('turnBadge').textContent = s.turn === 'w' ? 'White to move' : 'Black to move';

    const cp = latestAnalysis ? latestAnalysis.evalCp : E.evaluate(s);
    const shortEval = Math.abs(cp) > 90000 ? 'M' : (Math.abs(cp) / 100).toFixed(1);
    const clamped = Math.max(-700, Math.min(700, cp));
    const pct = 50 + (clamped / 700) * 46;
    const clampedPct = Math.max(4, Math.min(96, pct));
    $('evalFillWhite').style.height = `${clampedPct}%`;
    if (cp >= 0) {
      $('evalLabelBottom').textContent = shortEval;
      $('evalLabelTop').textContent = '';
    } else {
      $('evalLabelTop').textContent = shortEval;
      $('evalLabelBottom').textContent = '';
    }
    $('fenInput').value = E.toFen(s);
  }

  function renderMoveChips() {
    const wrap = $('movesScroll');
    if (tab === 'puzzles' || !history.length) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = history.map((h, i) => {
      const num = i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : '';
      const active = (viewIndex === i || (viewIndex === -1 && i === history.length - 1)) ? 'active' : '';
      const g = h.grade ? ` ${h.grade.code}` : '';
      return `<button class="move-chip ${active}" data-mi="${i}">${num}${h.san}${g}</button>`;
    }).join('');
    wrap.querySelectorAll('.move-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        viewIndex = parseInt(btn.dataset.mi, 10);
        selectedSq = -1;
        arrows = [];
        renderBoard();
      });
    });
    wrap.scrollLeft = wrap.scrollWidth;
  }

  function updateAccuracyStats() {
    const calc = (color) => {
      const relevant = history.filter((h, i) => (color === 'w' ? i % 2 === 0 : i % 2 === 1) && h.grade);
      if (!relevant.length) return '—';
      const avgLoss = relevant.reduce((sum, h) => sum + h.grade.loss, 0) / relevant.length;
      const acc = Math.max(12, Math.min(100, Math.round(100 - avgLoss * 0.22)));
      return `${acc}%`;
    };
    $('whiteAccVal').textContent = calc('w');
    $('blackAccVal').textContent = calc('b');

    let best = 0, good = 0, inacc = 0, mistake = 0, blunder = 0;
    for (const h of history) {
      if (!h.grade) continue;
      if (h.grade.cls === 'grade-best') best++;
      else if (h.grade.cls === 'grade-good') good++;
      else if (h.grade.cls === 'grade-inacc') inacc++;
      else if (h.grade.cls === 'grade-mistake') mistake++;
      else if (h.grade.cls === 'grade-blunder') blunder++;
    }
    $('cntBest').textContent = best;
    $('cntGood').textContent = good;
    $('cntInacc').textContent = inacc;
    $('cntMistake').textContent = mistake;
    $('cntBlunder').textContent = blunder;
  }

  function setCoachCard(badge, title, text, badgeCls = '') {
    const b = $('coachBadge');
    b.textContent = badge;
    b.className = `coach-badge ${badgeCls}`;
    $('coachTitle').textContent = title;
    $('coachText').textContent = text;
  }

  function onSquareTap(idx) {
    if (botThinking) return;
    if (!isLive()) {
      viewIndex = -1;
      renderBoard();
      return;
    }
    if (tab === 'play' && settings.playerSide !== 'both' && state.turn !== settings.playerSide) {
      return;
    }
    const piece = state.board[idx];
    if (selectedSq === -1) {
      if (piece && piece.color === state.turn) {
        selectedSq = idx;
        renderBoard();
      }
      return;
    }
    if (selectedSq === idx) {
      selectedSq = -1;
      renderBoard();
      return;
    }

    const moves = E.legalMoves(state);
    const matching = moves.filter((m) => m.from === selectedSq && m.to === idx);
    if (matching.length > 0) {
      if (matching.length > 1 && matching[0].promo) {
        openPromoModal(matching);
      } else {
        commitMove(matching[0]);
      }
      return;
    }
    if (piece && piece.color === state.turn) {
      selectedSq = idx;
    } else {
      selectedSq = -1;
    }
    renderBoard();
  }

  function openPromoModal(moves) {
    pendingPromo = moves;
    const modal = $('promoModal');
    const grid = $('promoGrid');
    const color = state.turn;
    grid.innerHTML = ['q', 'r', 'b', 'n'].map((t) =>
      `<button class="promo-btn" data-p="${t}">${pieceSvg(color, t)}</button>`
    ).join('');
    grid.querySelectorAll('.promo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = pendingPromo.find((m) => m.promo === btn.dataset.p) || pendingPromo[0];
        pendingPromo = null;
        modal.classList.add('hidden');
        commitMove(chosen);
      });
    });
    modal.classList.remove('hidden');
  }

  function commitMove(move, isBot = false) {
    if (tab === 'puzzles') {
      handlePuzzleMove(move);
      return;
    }

    const beforeState = E.cloneState(state);
    const uci = E.toUci(move);
    const san = E.toSan(state, move);
    const isCap = !!state.board[move.to] || !!move.ep;

    // Fast pre-eval for move grading + Adaptive Coach Brain habit tracking
    let grade = null;
    if (settings.grading && !isBot) {
      const beforeAnalysis = E.analyze(state, 2);
      const afterState = E.applyMoveRaw(state, move);
      const afterEval = E.analyze(afterState, 1).evalCp;
      grade = E.gradeMove(beforeAnalysis.evalCp, afterEval, state.turn);
      if (window.CoachBrain) {
        window.CoachBrain.recordPlayerMove(beforeState, move, san, grade, beforeAnalysis, E);
      }
    }

    state = E.applyMoveRaw(state, move);
    history.push({ stateBefore: beforeState, move, san, uci, grade });
    viewIndex = -1;
    lastMove = move;
    selectedSq = -1;
    arrows = [];

    const check = E.isInCheck(state, state.turn);
    playSound(check ? 'check' : isCap ? 'capture' : 'move');

    latestAnalysis = null;
    renderBoard();
    updateAccuracyStats();

    if (grade) {
      const advice = grade.loss <= 55
        ? `Nice move! ${san} keeps your position strong.`
        : `You played ${san} (${grade.label}). Tap Hint or Reveal Arrow to see stronger ideas.`;
      setCoachCard(`${grade.code} ${grade.label}`, `${san}`, advice, grade.cls);
    }

    // Check game end
    const nextMoves = E.legalMoves(state);
    if (nextMoves.length === 0 || E.insufficientMaterial(state) || state.halfmove >= 100) {
      const isMate = nextMoves.length === 0 && check;
      const title = isMate ? (state.turn === 'w' ? 'Black Wins by Checkmate!' : 'White Wins by Checkmate!')
        : nextMoves.length === 0 ? 'Stalemate Draw' : 'Draw';
      playSound('win');
      $('gameOverTitle').textContent = title;
      $('gameOverText').textContent = `Moves played: ${history.length} • White Acc: ${$('whiteAccVal').textContent} • Black Acc: ${$('blackAccVal').textContent}`;
      $('gameOverModal').classList.remove('hidden');
      return;
    }

    // Bot reply in Play mode
    if (tab === 'play' && !isBot && settings.playerSide !== 'both' && state.turn !== settings.playerSide) {
      botThinking = true;
      setCoachCard('Thinking', 'Coach Bot is replying...', 'Watch how the coach develops pieces and protects the king.');
      setTimeout(() => {
        const botMove = E.pickBotMove(state, settings.botLevel);
        botThinking = false;
        if (botMove) {
          commitMove(botMove, true);
        }
      }, 360);
    }
  }

  function runCoachScan(showArrows = true) {
    const s = displayedState();
    const res = E.analyze(s, 2);
    latestAnalysis = res;
    if (showArrows && res.candidates.length) {
      arrows = res.candidates.slice(0, 2).map((c, i) => ({
        from: c.move.from,
        to: c.move.to,
        color: i === 0 ? 'rgba(46, 204, 113, 0.9)' : 'rgba(245, 176, 65, 0.65)'
      }));
    } else if (!showArrows) {
      arrows = [];
    }
    setCoachCard(
      res.tip.badge,
      res.tip.title,
      settings.studyMode && !showArrows ? res.tip.hint : res.tip.full,
      res.isMate ? 'grade-best' : ''
    );
    renderBoard();
  }

  function resetGame() {
    state = E.parseFen(E.START_FEN);
    history = [];
    viewIndex = -1;
    selectedSq = -1;
    lastMove = null;
    latestAnalysis = null;
    arrows = [];
    botThinking = false;
    flipped = settings.playerSide === 'b';
    updateAccuracyStats();
    setCoachCard('Coach Ready', 'New game started', 'Play a move or tap Hint for an opening principle.');
    renderBoard();

    if (tab === 'play' && settings.playerSide === 'b') {
      botThinking = true;
      setTimeout(() => {
        const m = E.pickBotMove(state, settings.botLevel);
        botThinking = false;
        if (m) commitMove(m, true);
      }, 350);
    }
  }

  // Puzzles
  function loadPuzzle(idx) {
    if (!PUZZLES.length) return;
    puzzleIdx = (idx + PUZZLES.length) % PUZZLES.length;
    puzzleSolved = false;
    const p = PUZZLES[puzzleIdx];
    state = E.parseFen(p.fen);
    history = [];
    viewIndex = -1;
    selectedSq = -1;
    lastMove = null;
    arrows = [];
    flipped = state.turn === 'b';
    $('puzzleThemeBadge').textContent = `${p.theme} • ${p.difficulty}`;
    $('puzzleStreakBadge').textContent = `Streak: ${puzzleStreak} 🔥`;
    $('puzzleTitle').textContent = p.title;
    $('puzzleStatus').textContent = `${state.turn === 'w' ? 'White' : 'Black'} to move — find the winning tactic!`;
    setCoachCard('Puzzle Mode', p.title, 'Solve the tactic on the board or tap Clue for a concept hint.');
    savePersisted();
    renderBoard();
  }

  let activeMistakeReplay = null;

  function loadMistakeReplay(mistake) {
    activeMistakeReplay = mistake;
    tab = 'puzzles';
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === 'puzzles');
    });
    $('boardWorkspace').classList.remove('hidden');
    $('coachView').classList.add('hidden');
    $('settingsView').classList.add('hidden');
    $('playStatsCard').classList.add('hidden');
    $('analyzeCard').classList.add('hidden');
    $('puzzleCard').classList.remove('hidden');

    puzzleSolved = false;
    state = E.parseFen(mistake.fen);
    history = [];
    viewIndex = -1;
    selectedSq = -1;
    lastMove = null;
    arrows = [];
    flipped = state.turn === 'b';
    $('puzzleThemeBadge').textContent = `Mistake Replay • ${mistake.categoryLabel}`;
    $('puzzleStreakBadge').textContent = `You played: ${mistake.playedSan}`;
    $('puzzleTitle').textContent = 'Fix Your Mistake';
    $('puzzleStatus').textContent = `Can you find the stronger move than ${mistake.playedSan}?`;
    setCoachCard('Replay', 'Fix your real game move', mistake.reason, 'grade-mistake');
    renderBoard();
  }

  function handlePuzzleMove(move) {
    if (puzzleSolved) return;
    const uci = E.toUci(move);

    if (activeMistakeReplay) {
      if (uci === activeMistakeReplay.bestUci) {
        puzzleSolved = true;
        state = E.applyMoveRaw(state, move);
        lastMove = move;
        selectedSq = -1;
        arrows = [{ from: move.from, to: move.to, color: 'rgba(129, 182, 76, 0.92)' }];
        playSound('win');
        window.CoachBrain?.markMistakeMastered(activeMistakeReplay.id);
        $('puzzleStatus').textContent = `✅ Mastered! ${activeMistakeReplay.bestSan} fixes it. ${activeMistakeReplay.reason}`;
        setCoachCard('★ Mastered', 'Mistake Fixed!', activeMistakeReplay.reason, 'grade-best');
        activeMistakeReplay = null;
        renderBoard();
      } else {
        selectedSq = -1;
        playSound('error');
        $('puzzleStatus').textContent = `Not quite! Hint: ${activeMistakeReplay.reason}`;
        setCoachCard('Try Again', 'Keep looking', activeMistakeReplay.reason, 'grade-inacc');
        renderBoard();
      }
      return;
    }

    const p = PUZZLES[puzzleIdx];
    if (p.solution.includes(uci)) {
      puzzleSolved = true;
      puzzleStreak += 1;
      state = E.applyMoveRaw(state, move);
      lastMove = move;
      selectedSq = -1;
      arrows = [{ from: move.from, to: move.to, color: 'rgba(129, 182, 76, 0.92)' }];
      playSound('win');
      window.CoachBrain?.recordPuzzleResult(true, p.theme);
      $('puzzleStreakBadge').textContent = `Streak: ${puzzleStreak} 🔥`;
      $('puzzleStatus').textContent = '✅ Solved! ' + p.explanation;
      setCoachCard('★ Solved', 'Great tactic!', p.explanation, 'grade-best');
      savePersisted();
      renderBoard();
    } else {
      puzzleStreak = 0;
      selectedSq = -1;
      playSound('error');
      window.CoachBrain?.recordPuzzleResult(false, p.theme);
      $('puzzleStreakBadge').textContent = `Streak: 0`;
      $('puzzleStatus').textContent = 'Not quite! Look again or tap Clue.';
      setCoachCard('Try Again', 'Not the best move', p.hint, 'grade-inacc');
      savePersisted();
      renderBoard();
    }
  }

  function renderCoachDashboard() {
    const B = window.CoachBrain;
    if (!B) return;
    const p = B.load();
    $('coachEloVal').textContent = p.elo;
    $('coachStatusLabel').textContent = p.calibrated ? 'ESTIMATED RATING' : 'CALIBRATING RATING';
    $('coachCalibrationText').textContent = p.calibrated
      ? `${p.movesAnalyzed} moves & ${p.placementDone} puzzles analyzed`
      : `Diagnostic progress: ${Math.min(5, p.placementDone)}/5 puzzles`;

    const labels = [
      ['tactics', 'Tactics'],
      ['opening', 'Openings'],
      ['defense', 'Defense'],
      ['endgame', 'Endgame'],
      ['accuracy', 'Accuracy']
    ];
    $('skillBarsList').innerHTML = labels.map(([k, lbl]) => {
      const val = p.skills[k] || 50;
      const cls = val < 42 ? 'low' : val < 68 ? 'mid' : '';
      return `<div class="skill-row">
        <div class="skill-head"><span>${lbl}</span><span>${val}/100</span></div>
        <div class="skill-track"><div class="skill-fill ${cls}" style="width:${val}%"></div></div>
      </div>`;
    }).join('');

    const weakest = B.getWeakestArea(p);
    const habit = B.getTopHabit(p);
    $('planFocusBadge').textContent = habit ? `Habit: ${habit.label}` : `Focus: ${weakest.title}`;
    $('planHabitCount').textContent = habit ? `${habit.count}x seen` : `${p.movesAnalyzed} moves`;
    $('planTitle').textContent = weakest.title;
    $('planBody').textContent = habit ? `${habit.advice} ${weakest.plan}` : weakest.plan;

    // Tune bot recommendation to player's level
    const rec = B.recommendedBotLevel(p);
    if (settings.botLevel !== rec && p.calibrated) {
      $('botLevelSelect').value = rec;
    }

    $('mistakesCountLabel').textContent = `${p.mistakes.length} saved`;
    const list = $('mistakesList');
    if (!p.mistakes.length) {
      list.innerHTML = `<div class="card-text-light" style="margin-top:8px; font-style:italic;">No mistakes saved yet — play a game against Coach Bot and I'll catch every blunder for you!</div>`;
    } else {
      list.innerHTML = p.mistakes.slice(0, 8).map((m) => `
        <div class="mistake-item ${m.mastered ? 'mastered' : ''}">
          <div class="mistake-meta">
            <div class="mistake-title">${m.mastered ? '✅ ' : '⚠ '}${m.categoryLabel} (${m.playedSan})</div>
            <div class="mistake-sub">${m.reason}</div>
          </div>
          <button class="pill-btn ${m.mastered ? '' : 'emerald'}" data-mid="${m.id}">${m.mastered ? 'Replay' : 'Fix'}</button>
        </div>
      `).join('');
      list.querySelectorAll('button[data-mid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = p.mistakes.find((x) => x.id === btn.dataset.mid);
          if (item) loadMistakeReplay(item);
        });
      });
    }
  }

  function switchTab(nextTab) {
    tab = nextTab;
    activeMistakeReplay = null;
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === nextTab);
    });
    const isSettings = nextTab === 'settings';
    const isCoach = nextTab === 'coach';
    $('boardWorkspace').classList.toggle('hidden', isSettings || isCoach);
    $('coachView').classList.toggle('hidden', !isCoach);
    $('settingsView').classList.toggle('hidden', !isSettings);
    $('playStatsCard').classList.toggle('hidden', nextTab !== 'play');
    $('puzzleCard').classList.toggle('hidden', nextTab !== 'puzzles');
    $('analyzeCard').classList.toggle('hidden', nextTab !== 'analyze');

    if (isCoach) {
      renderCoachDashboard();
    } else if (nextTab === 'puzzles') {
      loadPuzzle(puzzleIdx);
    } else if (nextTab === 'analyze') {
      renderBoard();
      runCoachScan(true);
    } else if (nextTab === 'play') {
      resetGame();
    }
  }

  // Auto-Updater (100% Zero-Tap: Service Worker + version.json + foreground check)
  const BUILD_STORAGE_KEY = 'chesscoach_active_build';
  const SNAPSHOT_KEY = 'chesscoach_reload_snapshot';
  let autoReloadScheduled = false;

  function saveReloadSnapshot() {
    try {
      sessionStorage.setItem(SNAPSHOT_KEY, JSON.stringify({
        tab,
        fen: E.toFen(state),
        flipped,
        lastMove,
        puzzleIdx
      }));
    } catch (_) {}
  }

  function restoreReloadSnapshot() {
    try {
      const raw = sessionStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return false;
      sessionStorage.removeItem(SNAPSHOT_KEY);
      const snap = JSON.parse(raw);
      if (snap.fen) state = E.parseFen(snap.fen);
      if (typeof snap.flipped === 'boolean') flipped = snap.flipped;
      if (snap.lastMove) lastMove = snap.lastMove;
      if (typeof snap.puzzleIdx === 'number') puzzleIdx = snap.puzzleIdx;
      if (snap.tab && snap.tab !== 'play') switchTab(snap.tab);
      return true;
    } catch (_) {
      return false;
    }
  }

  function showUpdateBanner(msg) {
    $('updateBannerText').textContent = msg;
    $('updateBanner').classList.remove('hidden');
  }

  function applyUpdateAutomatically(newLabel, newBuild) {
    if (autoReloadScheduled) return;
    autoReloadScheduled = true;
    if (newBuild) {
      try { localStorage.setItem(BUILD_STORAGE_KEY, newBuild); } catch (_) {}
    }
    saveReloadSnapshot();
    showUpdateBanner(`Auto-updating to ${newLabel}...`);
    setTimeout(() => {
      if (waitingWorker) {
        waitingWorker.postMessage('SKIP_WAITING');
      } else {
        window.location.reload();
      }
    }, 350);
  }

  async function checkForUpdates(manual = false) {
    const statusEl = $('settingsUpdateStatus');
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Offline');
      const info = await res.json();
      const label = `v${info.version} (${info.build})`;
      $('settingsVersionText').textContent = label;
      $('versionLabel').textContent = `v${info.version} • Auto-Updating`;

      const storedBuild = localStorage.getItem(BUILD_STORAGE_KEY);
      if (!storedBuild) {
        // First run: record current live build
        localStorage.setItem(BUILD_STORAGE_KEY, info.build);
        currentVersion = info.build;
        if (manual) statusEl.textContent = `You're on the latest version (${label}).`;
      } else if (info.build && info.build !== storedBuild) {
        // New GitHub Pages deploy detected — update automatically with zero taps!
        statusEl.textContent = `Updating automatically to ${label}...`;
        applyUpdateAutomatically(label, info.build);
        return;
      } else {
        currentVersion = info.build || currentVersion;
        if (manual) statusEl.textContent = `You're on the latest version (${label}).`;
      }
    } catch (_) {
      if (manual) statusEl.textContent = 'Currently offline — app continues working normally.';
    }
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.getRegistration().then((reg) => reg && reg.update());
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update().catch(() => {});
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            waitingWorker = nw;
            applyUpdateAutomatically('latest version', null);
          }
        });
      });
    }).catch(() => {});

    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return;
      reloaded = true;
      saveReloadSnapshot();
      window.location.reload();
    });
  }

  function wireEvents() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('btnHint').addEventListener('click', () => runCoachScan(false));
    $('btnReveal').addEventListener('click', () => runCoachScan(true));
    $('btnBestMove').addEventListener('click', () => {
      if (tab === 'puzzles') {
        const p = PUZZLES[puzzleIdx];
        const move = E.legalMoves(state).find((m) => p.solution.includes(E.toUci(m)));
        if (move) {
          arrows = [{ from: move.from, to: move.to, color: 'rgba(46, 204, 113, 0.9)' }];
          renderArrows();
        }
        return;
      }
      const res = E.analyze(state, 2);
      if (res.bestMove) commitMove(res.bestMove, false);
    });

    $('btnUndo').addEventListener('click', () => {
      if (!history.length) return;
      const steps = (tab === 'play' && settings.playerSide !== 'both' && history.length >= 2) ? 2 : 1;
      for (let i = 0; i < steps; i++) {
        const popped = history.pop();
        if (popped) state = popped.stateBefore;
      }
      viewIndex = -1;
      lastMove = history.length ? history[history.length - 1].move : null;
      arrows = [];
      selectedSq = -1;
      updateAccuracyStats();
      renderBoard();
    });

    const syncVisionUi = () => {
      $('btnVisionToggle').classList.toggle('active', settings.vision);
      $('btnVisionQuick').classList.toggle('active', settings.vision);
      $('toggleVision').checked = settings.vision;
    };

    const toggleVisionMode = () => {
      settings.vision = !settings.vision;
      savePersisted();
      syncVisionUi();
      renderBoard();
      if (settings.vision) {
        setCoachCard('Vision ON', 'Tactical X-Ray Active', 'Red rings mark your attacked pieces. Gold rings mark enemy pieces you can capture right now.');
      }
    };

    $('btnFlip').addEventListener('click', () => { flipped = !flipped; renderBoard(); });
    $('btnVisionToggle').addEventListener('click', toggleVisionMode);
    $('btnVisionQuick').addEventListener('click', toggleVisionMode);
    $('btnJumpMistake').addEventListener('click', () => {
      if (!history.length) { runCoachScan(true); return; }
      let worstIdx = -1;
      let worstLoss = 0;
      history.forEach((h, i) => {
        if (h.grade && h.grade.loss > worstLoss) {
          worstLoss = h.grade.loss;
          worstIdx = i;
        }
      });
      if (worstIdx >= 0 && worstLoss > 55) {
        viewIndex = worstIdx;
        selectedSq = -1;
        arrows = [];
        const entry = history[worstIdx];
        const better = E.analyze(entry.stateBefore, 2);
        if (better.bestMove) {
          arrows = [{ from: better.bestMove.from, to: better.bestMove.to, color: 'rgba(129, 182, 76, 0.92)' }];
        }
        setCoachCard(
          `${entry.grade.code} ${entry.grade.label}`,
          `Review ${entry.san}`,
          `Better was ${better.tip.san || 'another move'}. ${better.tip.hint}`,
          entry.grade.cls
        );
        renderBoard();
      } else {
        setCoachCard('★ Clean Game', 'No major mistakes yet!', 'Great vision! Keep pressing or run a hint for the next idea.', 'grade-best');
        runCoachScan(true);
      }
    });
    $('btnReset').addEventListener('click', () => (tab === 'puzzles' ? loadPuzzle(puzzleIdx) : resetGame()));
    $('btnNewGameTop').addEventListener('click', () => (tab === 'puzzles' ? loadPuzzle(puzzleIdx + 1) : resetGame()));

    $('btnPuzzleHint').addEventListener('click', () => {
      const p = PUZZLES[puzzleIdx];
      $('puzzleStatus').textContent = `💡 Clue: ${p.hint}`;
    });
    $('btnNextPuzzle').addEventListener('click', () => loadPuzzle(puzzleIdx + 1));

    $('botLevelSelect').value = settings.botLevel;
    $('botLevelSelect').addEventListener('change', (e) => { settings.botLevel = e.target.value; savePersisted(); updatePlayerBars(displayedState()); });

    $('playerSideSelect').value = settings.playerSide;
    $('playerSideSelect').addEventListener('change', (e) => { settings.playerSide = e.target.value; savePersisted(); resetGame(); });

    $('btnLoadFen').addEventListener('click', () => {
      const fen = $('fenInput').value.trim();
      if (!fen) return;
      state = E.parseFen(fen);
      history = [];
      viewIndex = -1;
      lastMove = null;
      selectedSq = -1;
      arrows = [];
      runCoachScan(true);
    });

    $('btnCopyFen').addEventListener('click', () => {
      navigator.clipboard?.writeText(E.toFen(displayedState()));
      setCoachCard('Copied', 'FEN copied to clipboard', E.toFen(displayedState()), 'grade-best');
    });

    $('btnCopyPgn').addEventListener('click', () => {
      const pgn = history.map((h, i) => (i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ${h.san}` : h.san)).join(' ');
      navigator.clipboard?.writeText(pgn || '');
      setCoachCard('Copied', 'PGN copied to clipboard', pgn || '(No moves yet)', 'grade-best');
    });

    // Settings
    $('toggleStudyMode').checked = settings.studyMode;
    $('toggleStudyMode').addEventListener('change', (e) => { settings.studyMode = e.target.checked; savePersisted(); });
    $('toggleGrading').checked = settings.grading;
    $('toggleGrading').addEventListener('change', (e) => { settings.grading = e.target.checked; savePersisted(); renderBoard(); });
    $('toggleVision').checked = settings.vision;
    $('toggleVision').addEventListener('change', (e) => { settings.vision = e.target.checked; savePersisted(); syncVisionUi(); renderBoard(); });
    $('toggleSound').checked = settings.sound;
    $('toggleSound').addEventListener('change', (e) => { settings.sound = e.target.checked; savePersisted(); });
    $('toggleLegalDots').checked = settings.legalDots;
    $('toggleLegalDots').addEventListener('change', (e) => { settings.legalDots = e.target.checked; savePersisted(); renderBoard(); });
    syncVisionUi();

    // Themes
    $('themeGrid').innerHTML = THEMES.map((t) =>
      `<button class="theme-swatch" data-theme-id="${t.id}">
        <div class="theme-preview">
          <div style="background:${t.light}"></div>
          <div style="background:${t.dark}"></div>
        </div>
        <div class="theme-name">${t.name}</div>
      </button>`
    ).join('');
    document.querySelectorAll('.theme-swatch').forEach((el) => {
      el.addEventListener('click', () => applyTheme(el.dataset.themeId));
    });

    $('btnCheckUpdates').addEventListener('click', () => checkForUpdates(true));
    $('btnApplyUpdate').addEventListener('click', () => {
      if (waitingWorker) waitingWorker.postMessage('SKIP_WAITING');
      else window.location.reload(true);
    });

    $('btnGameOverNew').addEventListener('click', () => { $('gameOverModal').classList.add('hidden'); resetGame(); });
    $('btnGameOverClose').addEventListener('click', () => $('gameOverModal').classList.add('hidden'));

    $('btnStartPlacement')?.addEventListener('click', () => {
      switchTab('puzzles');
      loadPuzzle(0);
      setCoachCard('Diagnostic', 'Placement Test (1/5)', 'Solve 5 quick puzzles so I can map your rating and weakest skills!');
    });

    $('btnTrainWeakness')?.addEventListener('click', () => {
      const B = window.CoachBrain;
      if (!B) { switchTab('puzzles'); return; }
      const p = B.load();
      const unmastered = p.mistakes.find((m) => !m.mastered);
      if (unmastered) {
        loadMistakeReplay(unmastered);
      } else {
        const rec = B.recommendedBotLevel(p);
        settings.botLevel = rec;
        savePersisted();
        $('botLevelSelect').value = rec;
        switchTab('puzzles');
      }
    });

    $('btnResetProfile')?.addEventListener('click', () => {
      window.CoachBrain?.resetProfile();
      renderCoachDashboard();
    });

    // Install to Home Screen prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('btnInstallApp').classList.remove('hidden');
    });

    const triggerInstall = async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        $('btnInstallApp').classList.add('hidden');
      } else {
        $('settingsUpdateStatus').textContent = 'In Chrome on Android: tap ⋮ menu → "Add to Home screen" or "Install app".';
      }
    };
    $('btnInstallApp').addEventListener('click', triggerInstall);
    $('btnInstallSettings').addEventListener('click', triggerInstall);
  }

  // Boot
  loadPersisted();
  applyTheme(settings.theme);
  wireEvents();
  restoreReloadSnapshot();
  registerServiceWorker();
  renderBoard();
  checkForUpdates(false);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkForUpdates(false);
    }
  });
  setInterval(() => checkForUpdates(false), 120000);
})();
