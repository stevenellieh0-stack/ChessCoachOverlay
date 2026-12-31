/* ChessCoach Pro v3.0 - Adaptive GM Trainer Controller
 * Zero-tap auto-updater, off-thread Web Worker engine, drag-and-drop + tap moves,
 * Blunder Guard, Opponent Threat Arrow, animated Show Line PV replay,
 * Smart Vision X-Ray, Multi-move Puzzles, Guided Openings, Endgame Drills,
 * 30s Coordinate Vision Trainer, SM-2 Coach Brain Dashboard, Post-Game Eval Graph Report.
 */
(function () {
  'use strict';

  const E = window.ChessCoachEngine;
  const B = window.CoachBrain;
  const PUZZLES = window.CHESS_PUZZLES || [];
  const OPENINGS = window.CHESS_OPENINGS || [];
  const ENDGAMES = window.CHESS_ENDGAMES || [];
  const STORAGE_KEY = 'chesscoach_pro_state_v3';

  // Crisp Staunton SVG pieces
  function pieceSvg(color, type) {
    const fill = color === 'w' ? '#f8f9fb' : '#1e242b';
    const stroke = color === 'w' ? '#1c242d' : '#eef2f6';
    const detail = color === 'w' ? '#1c242d' : '#dbe2ea';
    const paths = {
      p: `<path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>`,
      r: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/></g><path d="M12 14h21M14 17h17M14 29.5h17" stroke="${detail}" stroke-width="1.2"/>`,
      n: `<g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/></g><circle cx="15" cy="14.5" r="1.2" fill="${detail}"/>`,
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
    { id: 'royal', name: 'Royal', light: '#eaf0f8', dark: '#4f73a3' },
    { id: 'obsidian', name: 'Obsidian', light: '#9ca3af', dark: '#374151' }
  ];

  // Settings (v5.0: NO red opponent threat spoiler arrows by default)
  let settings = {
    blunderGuard: true,
    threatArrow: false,
    studyMode: true,
    grading: true,
    vision: false,
    visionMode: 'hanging', // 'hanging' | 'all'
    sound: true,
    haptics: true,
    legalDots: true,
    timerMode: 'stopwatch', // 'stopwatch' | 'soft30' | 'blitz5' | 'rapid10'
    theme: 'emerald',
    pieceStyle: 'classic',
    playerSide: 'w'
  };

  // App state
  let tab = 'play'; // 'play' | 'coach' | 'train' | 'analyze' | 'settings'
  let trainMode = 'puzzles'; // 'puzzles' | 'openings' | 'endgames' | 'vision'
  let state = E.parseFen(E.START_FEN);
  let history = []; // { stateBefore, move, san, uci, grade, evalCp, moveTimeMs }
  let positionCounts = new Map();
  let viewIndex = -1;
  let selectedSq = -1;
  let lastMove = null;
  let arriveSq = -1;
  let flipped = false;
  let latestAnalysis = null;
  let currentThreat = null;
  let arrows = []; // { from, to, color }
  let activeShowLine = null; // { fen, uciLine }
  let showLineTimer = null;
  let pendingPromo = null;
  let pendingBlunderMove = null;
  let botThinking = false;
  let gameEnded = false;
  let gameEpoch = 0; // monotonic counter to ignore stale async workers across games/tabs
  let playerEvalSeq = 0;
  let playerCommentUrgent = false;
  let lastAutoVoiceErrorTs = 0;
  let gamePlayerTimes = [];
  let gameFastMoves = 0;
  let gameBlunders = 0;
  let skipNextSlide = false;

  const EVAL_THEMES = [
    { label: 'Opening & Focus • 5:00', short: 'Opening & Focus', voice: 'opening instincts, center control, and calm pacing' },
    { label: 'Tactics & Defense • 5:00', short: 'Tactics & Defense', voice: 'tactical alertness, defense, and zero free pieces' },
    { label: 'Strategy & Endgame • 5:00', short: 'Strategy & Endgame', voice: 'strategic planning, conversion, and strong mentality' }
  ];

  // Train states
  let puzzleIdx = 0;
  let puzzleStep = 0;
  let puzzleStreak = 0;
  let puzzleSolved = false;
  let solvedPuzzleIds = [];
  let activeMistakeReplay = null;
  let activeOpening = null;
  let openingStep = 0;
  let activeEndgame = null;

  // Vision Speed Drill state
  let visionRunning = false;
  let visionTargetSq = -1;
  let visionScore = 0;
  let visionAttempts = 0;
  let visionTimeLeft = 30;
  let visionInterval = null;

  // Clocks & think timing
  let turnStartTs = Date.now();
  let clockWhiteMs = 300000;
  let clockBlackMs = 300000;
  let clockInterval = null;

  // Drag-and-drop state
  let dragState = null; // { from, piece, ghostEl, startX, startY, dragging }

  // Report drill target & Replay My 3 Mistakes queue (v16.0)
  let reportTurningPoint = null;
  let mistakeQueue = [];
  let mistakeQueueIdx = 0;
  let mistakeWrongTries = 0;
  let mistakeHintSq = -1;
  let lastGameReviewText = '';
  let castleCelebrated = false;
  let castleNudgeShown = false;

  // Auto-updater
  let deferredInstallPrompt = null;
  let waitingWorker = null;
  let autoReloadScheduled = false;
  const BUILD_STORAGE_KEY = 'chesscoach_active_build';
  const SNAPSHOT_KEY = 'chesscoach_reload_snapshot';
  const V5_MIGRATE_KEY = 'chesscoach_v5_migrated';

  const $ = (id) => document.getElementById(id);

  // Off-thread Web Worker wrapper (with instant sync fallback)
  let worker = null;
  let workerSeq = 0;
  const workerCbs = new Map();

  function initWorker() {
    if (window.StockfishClient) {
      window.StockfishClient.onStatus((st) => {
        const badge = $('engineBadge');
        const setTxt = $('settingsEngineStatus');
        if (badge) {
          badge.classList.remove('loading', 'fallback');
          if (st === 'sf19') {
            badge.textContent = 'SF19';
            badge.title = 'Stockfish 19 Lite NNUE WASM active';
          } else if (st === 'loading') {
            badge.classList.add('loading');
            badge.textContent = 'SF19…';
            badge.title = 'Loading Stockfish 19 grandmaster engine...';
          } else {
            badge.classList.add('fallback');
            badge.textContent = 'JS';
            badge.title = 'Built-in JS engine active (offline fallback)';
          }
        }
        if (setTxt) {
          setTxt.textContent = st === 'sf19'
            ? 'Stockfish 19 Lite (Active • WASM)'
            : st === 'loading'
              ? 'Stockfish 19 Lite (Loading...)'
              : 'Built-in JS Engine (Fallback)';
        }
      });
      window.StockfishClient.init();
    }

    if (typeof Worker === 'undefined') return;
    try {
      worker = new Worker('./engine-worker.js');
      worker.onmessage = (ev) => {
        const { id, ok, result } = ev.data || {};
        const cb = workerCbs.get(id);
        if (cb) {
          workerCbs.delete(id);
          cb(ok ? result : null);
        }
      };
      worker.onerror = () => { worker = null; };
    } catch (_) {
      worker = null;
    }
  }

  async function workerCall(type, payload) {
    const SF = window.StockfishClient;
    if (SF && SF.isReady() && payload?.fen) {
      try {
        if (type === 'analyze') {
          return await SF.analyze(payload.fen, {
            depth: payload.depth ? Math.max(9, payload.depth * 3 + 2) : 11,
            movetime: Math.max(220, payload.timeBudgetMs || 260),
            multipv: 2
          });
        }
        if (type === 'evaluateMove') {
          const res = await SF.evaluateMove(payload.fen, payload.uci, {
            isBook: !!payload.isBook,
            depth: 10,
            movetime: Math.max(220, payload.timeBudgetMs || 240)
          });
          if (res) return res;
        }
        if (type === 'adaptiveMove') {
          const res = await SF.pickAdaptiveMove(payload.fen, payload.profile || null);
          if (res) return res;
        }
      } catch (_) {
        // Gracefully fall through to built-in JS engine worker
      }
    }

    return new Promise((resolve) => {
      if (!worker) {
        try {
          const s = E.parseFen(payload.fen);
          if (type === 'analyze') return resolve(E.analyze(s, payload.depth || 3, payload.timeBudgetMs || 220));
          if (type === 'adaptiveMove') {
            const m = E.pickAdaptiveMove(s, payload.profile || null);
            return resolve(m ? { move: m, uci: E.toUci(m) } : null);
          }
          if (type === 'threat') return resolve(E.findOpponentThreat(s));
          if (type === 'evaluateMove') {
            const before = E.analyze(s, payload.depth || 2, 160);
            const mv = E.findMoveByUci(s, payload.uci);
            if (!mv) return resolve(null);
            const afterS = E.applyMoveRaw(s, mv);
            const after = E.analyze(afterS, 2, 120);
            const grade = E.gradeMove(before.evalCp, after.evalCp, s.turn, { isBook: !!payload.isBook });
            const consequence = grade.loss >= 65 ? E.exactConsequenceReason(s, mv, after.evalCp, before) : null;
            const threat = E.findOpponentThreat(afterS);
            return resolve({ before, after, grade, consequence, threat });
          }
        } catch (_) { return resolve(null); }
      }
      const id = ++workerSeq;
      workerCbs.set(id, resolve);
      worker.postMessage({ id, type, payload });
      setTimeout(() => {
        if (workerCbs.has(id)) {
          workerCbs.delete(id);
          resolve(null);
        }
      }, 2800);
    });
  }

  // Rich Web Audio API sound effects + Android haptic pulse
  let audioCtx = null;
  function buzz(pattern) {
    if (!settings.haptics) return;
    try { navigator.vibrate?.(pattern); } catch (_) {}
  }

  function playSound(kind) {
    if (kind === 'capture') buzz(22);
    else if (kind === 'check') buzz([25, 35, 25]);
    else if (kind === 'blunder') buzz([45, 30, 45]);
    else if (kind === 'win') buzz([20, 30, 20, 30, 40]);

    if (!settings.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      const playTone = (freqStart, freqEnd, dur, type, vol, delay = 0) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now + delay);
        if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(freqEnd, now + delay + dur);
        gain.gain.setValueAtTime(vol, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur + 0.01);
      };
      if (kind === 'move') {
        playTone(260, 115, 0.065, 'triangle', 0.16);
      } else if (kind === 'capture') {
        playTone(200, 58, 0.10, 'sawtooth', 0.15);
        playTone(420, 180, 0.05, 'triangle', 0.09);
      } else if (kind === 'castle') {
        playTone(250, 120, 0.06, 'triangle', 0.14, 0);
        playTone(280, 130, 0.06, 'triangle', 0.14, 0.09);
      } else if (kind === 'check') {
        playTone(620, 880, 0.13, 'sine', 0.13);
      } else if (kind === 'blunder') {
        playTone(220, 140, 0.15, 'square', 0.08, 0);
        playTone(165, 115, 0.18, 'square', 0.07, 0.14);
      } else if (kind === 'error') {
        playTone(180, 130, 0.10, 'square', 0.07);
      } else if (kind === 'brilliant' || kind === 'win') {
        playTone(523.25, 523.25, 0.12, 'triangle', 0.13, 0);
        playTone(659.25, 659.25, 0.12, 'triangle', 0.13, 0.09);
        playTone(783.99, 783.99, 0.24, 'triangle', 0.15, 0.18);
      } else if (kind === 'tick') {
        playTone(900, 900, 0.03, 'sine', 0.05);
      }
    } catch (_) {}
  }

  function loadPersisted() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved.settings) settings = { ...settings, ...saved.settings };
        if (typeof saved.puzzleStreak === 'number') puzzleStreak = saved.puzzleStreak;
        if (Array.isArray(saved.solvedPuzzleIds)) solvedPuzzleIds = saved.solvedPuzzleIds;
      }
      // One-time v5 migration: remove red spoiler arrows & X-Ray clutter without touching API key or CoachBrain!
      if (!localStorage.getItem(V5_MIGRATE_KEY)) {
        settings.threatArrow = false;
        settings.vision = false;
        localStorage.setItem(V5_MIGRATE_KEY, '1');
        savePersisted();
      }
      // One-time v7.1 migration: guarantee autoSpeak is ON without touching user's API key
      if (!localStorage.getItem('chesscoach_v71_autovoice')) {
        const VC = window.VoiceCoach;
        if (VC) {
          const curPrefs = VC.getPrefs();
          if (curPrefs.autoSpeak === false) VC.savePrefs({ ...curPrefs, autoSpeak: true });
        }
        localStorage.setItem('chesscoach_v71_autovoice', '1');
      }
    } catch (_) {}
  }

  function savePersisted() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings, puzzleStreak, solvedPuzzleIds }));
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

  function applyPieceStyle(style) {
    settings.pieceStyle = style;
    document.body.classList.toggle('piece-style-bold', style === 'bold');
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

  function stopShowLine() {
    if (showLineTimer) {
      clearInterval(showLineTimer);
      showLineTimer = null;
    }
    if (activeShowLine) {
      activeShowLine = null;
      renderBoard();
    }
  }

  function playShowLine(fen, uciLine) {
    if (!uciLine || !uciLine.length) return;
    stopShowLine();
    let cur = E.parseFen(fen);
    const savedState = state;
    const savedView = viewIndex;
    const savedArrows = arrows.slice();
    activeShowLine = { fen, uciLine };

    let step = 0;
    const advance = () => {
      if (!activeShowLine || step >= Math.min(5, uciLine.length)) {
        clearInterval(showLineTimer);
        showLineTimer = null;
        setTimeout(() => {
          state = savedState;
          viewIndex = savedView;
          arrows = savedArrows;
          activeShowLine = null;
          renderBoard();
        }, 700);
        return;
      }
      const m = E.findMoveByUci(cur, uciLine[step]);
      if (!m) { step = 99; advance(); return; }
      const san = E.toSan(cur, m);
      cur = E.applyMoveRaw(cur, m);
      state = cur;
      arriveSq = m.to;
      arrows = [{ from: m.from, to: m.to, color: step === 0 ? 'rgba(129, 182, 76, 0.92)' : 'rgba(247, 198, 49, 0.8)' }];
      playSound('move');
      $('showLinePreview').textContent = `Step ${step + 1}: ${humanizeChessText(san)}`;
      renderBoard();
      step++;
    };
    advance();
    showLineTimer = setInterval(advance, 950);
  }

  function setShowLineBar(fen, uciLine, modeLabel = 'See Why', onTryBetter = null) {
    const bar = $('showLineBar');
    const tryBtn = $('btnTryBetterMove');
    if (!uciLine || !uciLine.length) {
      bar.classList.add('hidden');
      $('btnShowLine').onclick = null;
      if (tryBtn) {
        tryBtn.classList.add('hidden');
        tryBtn.onclick = null;
      }
      return;
    }
    const sanLine = E.pvToSanLine(E.parseFen(fen), uciLine.slice(0, 3)).map((s) => humanizeChessText(s)).join(' → ');
    const btn = $('btnShowLine');
    if (btn) btn.textContent = `▶ ${modeLabel}`;
    $('showLinePreview').textContent = sanLine;
    bar.classList.remove('hidden');
    $('btnShowLine').onclick = () => playShowLine(fen, uciLine);
    if (tryBtn) {
      if (typeof onTryBetter === 'function') {
        tryBtn.classList.remove('hidden');
        tryBtn.onclick = onTryBetter;
      } else {
        tryBtn.classList.add('hidden');
        tryBtn.onclick = null;
      }
    }
  }

  function showTeachingArrowFromUci(uci, color = 'rgba(129, 182, 76, 0.94)') {
    if (!uci || uci.length < 4) return;
    const files = 'abcdefgh';
    const fc = files.indexOf(uci[0]);
    const fr = 8 - parseInt(uci[1], 10);
    const tc = files.indexOf(uci[2]);
    const tr = 8 - parseInt(uci[3], 10);
    if (fc < 0 || tc < 0 || fr < 0 || fr > 7 || tr < 0 || tr > 7) return;
    arrows = [{ from: fr * 8 + fc, to: tr * 8 + tc, color }];
    renderArrows();
  }

  // Clocks & think timing
  function getIncrementMs() {
    if (settings.timerMode === 'blitz5p3' || settings.timerMode === 'rapid7p3') return 3000;
    return 0;
  }

  function resetClocks() {
    turnStartTs = Date.now();
    if (settings.timerMode === 'blitz5' || settings.timerMode === 'blitz5p3') { clockWhiteMs = 300000; clockBlackMs = 300000; }
    else if (settings.timerMode === 'rapid7p3') { clockWhiteMs = 420000; clockBlackMs = 420000; }
    else if (settings.timerMode === 'rapid10') { clockWhiteMs = 600000; clockBlackMs = 600000; }
    else if (settings.timerMode === 'soft30') { clockWhiteMs = 30000; clockBlackMs = 30000; }
    else { clockWhiteMs = 0; clockBlackMs = 0; }
    updateClockDom();
  }

  function isCountdownClock() {
    return settings.timerMode === 'blitz5' || settings.timerMode === 'blitz5p3' || settings.timerMode === 'rapid7p3' || settings.timerMode === 'rapid10';
  }

  function formatMs(ms, showTenths = false) {
    const total = Math.max(0, ms);
    if (settings.timerMode === 'stopwatch') {
      const secs = total / 1000;
      if (secs < 60) return `${secs.toFixed(1)}s`;
      const m = Math.floor(secs / 60);
      const s = Math.floor(secs % 60);
      return `${m}:${String(s).padStart(2, '0')}`;
    }
    const s = Math.ceil(total / 1000);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function updateClockDom() {
    const topColor = flipped ? 'w' : 'b';
    const bottomColor = flipped ? 'b' : 'w';
    const topEl = $('topClock');
    const botEl = $('bottomClock');
    if (tab === 'train' && trainMode === 'vision') {
      topEl.textContent = `${visionTimeLeft}s`;
      botEl.textContent = `${visionScore} pts`;
      topEl.className = `clock-box ${visionRunning && visionTimeLeft <= 8 ? 'low' : ''}`;
      botEl.className = 'clock-box live';
      return;
    }

    const elapsed = Date.now() - turnStartTs;
    const isTopTurn = state.turn === topColor && !gameEnded && isLive() && tab === 'play';
    const isBotTurn = state.turn === bottomColor && !gameEnded && isLive() && tab === 'play';

    let topVal, botVal;
    if (settings.timerMode === 'stopwatch') {
      topVal = isTopTurn ? elapsed : 0;
      botVal = isBotTurn ? elapsed : 0;
    } else if (settings.timerMode === 'soft30') {
      topVal = isTopTurn ? Math.max(0, 30000 - elapsed) : 30000;
      botVal = isBotTurn ? Math.max(0, 30000 - elapsed) : 30000;
    } else {
      topVal = topColor === 'w' ? clockWhiteMs : clockBlackMs;
      botVal = bottomColor === 'w' ? clockWhiteMs : clockBlackMs;
    }

    topEl.textContent = formatMs(topVal);
    botEl.textContent = formatMs(botVal);
    topEl.className = `clock-box ${isTopTurn ? 'live' : ''} ${settings.timerMode !== 'stopwatch' && topVal < 15000 && isTopTurn ? 'low' : ''}`;
    botEl.className = `clock-box ${isBotTurn ? 'live' : ''} ${settings.timerMode !== 'stopwatch' && botVal < 15000 && isBotTurn ? 'low' : ''}`;
  }

  function startClockLoop() {
    if (clockInterval) clearInterval(clockInterval);
    clockInterval = setInterval(() => {
      if (tab === 'play' && !gameEnded && isLive() && !botThinking && !pendingBlunderMove) {
        if (isCountdownClock()) {
          if (state.turn === 'w') clockWhiteMs = Math.max(0, clockWhiteMs - 100);
          else clockBlackMs = Math.max(0, clockBlackMs - 100);
          const activeMs = state.turn === 'w' ? clockWhiteMs : clockBlackMs;
          if (activeMs <= 0) {
            finishGame(state.turn === settings.playerSide ? 'loss' : 'win', 'Time Out');
          }
        }
      }
      updateClockDom();
    }, 100);
  }

  // Smart Vision X-Ray (exact hanging pieces vs all attacked)
  function computeVisionSquares(s) {
    const danger = new Set();
    const targets = new Set();
    if (!settings.vision) return { danger, targets };
    if (settings.visionMode === 'hanging') {
      E.hangingPieces(s, s.turn).forEach((h) => danger.add(h.sq));
      E.hangingPieces(s, E.opp(s.turn)).forEach((h) => targets.add(h.sq));
    } else {
      const myMoves = E.legalMoves(s);
      const enMoves = E.legalMoves({ ...E.cloneState(s), turn: E.opp(s.turn) });
      const mySet = new Set(myMoves.map((m) => m.to));
      const enSet = new Set(enMoves.map((m) => m.to));
      for (let i = 0; i < 64; i++) {
        const p = s.board[i];
        if (!p || p.type === 'k') continue;
        if (p.color === s.turn && enSet.has(i)) danger.add(i);
        else if (p.color !== s.turn && mySet.has(i)) targets.add(i);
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

    const showFullCaptured = tab === 'play' || (tab === 'train' && trainMode === 'openings');
    const capturedHtml = (capturedOfColor, lead) => {
      let str = '';
      if (showFullCaptured) {
        const ref = capturedOfColor === 'w' ? w.present : b.present;
        for (const t of ['q', 'r', 'b', 'n', 'p']) {
          str += pieceSymbols[t].repeat(Math.max(0, startCounts[t] - ref[t]));
        }
      }
      if (lead > 0) str += `<span class="material-lead">+${lead}</span>`;
      return str;
    };

    const topColor = flipped ? 'w' : 'b';
    const bottomColor = flipped ? 'b' : 'w';
    const profile = B.load();
    const weakest = B.getWeakestArea(profile);
    $('adaptiveStatusVal').textContent = `~${profile.elo} • ${weakest.title.split(' ')[0]}`;

    if (tab === 'play' && settings.playerSide !== 'both') {
      const topIsBot = topColor !== settings.playerSide;
      $('topAvatar').textContent = topIsBot ? '🧠' : '🧑';
      $('topName').textContent = topIsBot ? 'Adaptive AI' : 'You';
      $('topRating').textContent = topIsBot ? `(~${profile.elo})` : (topColor === 'w' ? 'White' : 'Black');

      $('bottomAvatar').textContent = topIsBot ? '🧑' : '🧠';
      $('bottomName').textContent = topIsBot ? 'You' : 'Adaptive AI';
      $('bottomRating').textContent = topIsBot ? (bottomColor === 'w' ? 'White' : 'Black') : `(~${profile.elo})`;
    } else if (tab === 'train' && trainMode === 'endgames' && activeEndgame) {
      $('topAvatar').textContent = '🧠';
      $('topName').textContent = 'Defender AI';
      $('topRating').textContent = activeEndgame.goal;
      $('bottomAvatar').textContent = '🧑';
      $('bottomName').textContent = 'You';
      $('bottomRating').textContent = 'Drill';
    } else {
      $('topAvatar').textContent = topColor === 'w' ? '♙' : '♟';
      $('topName').textContent = topColor === 'w' ? 'White' : 'Black';
      $('topRating').textContent = tab === 'analyze' ? 'Review' : trainMode === 'vision' ? 'Speed' : 'Trainer';
      $('bottomAvatar').textContent = bottomColor === 'w' ? '♙' : '♟';
      $('bottomName').textContent = bottomColor === 'w' ? 'White' : 'Black';
      $('bottomRating').textContent = tab === 'analyze' ? 'Review' : trainMode === 'vision' ? 'Tap' : 'You';
    }

    $('topCaptured').innerHTML = capturedHtml(bottomColor, topColor === 'w' ? matDiff : -matDiff);
    $('bottomCaptured').innerHTML = capturedHtml(topColor, bottomColor === 'w' ? matDiff : -matDiff);

    const topTurn = s.turn === topColor;
    $('topAvatar').classList.toggle('active-turn', topTurn);
    $('bottomAvatar').classList.toggle('active-turn', !topTurn);
    updateClockDom();
  }

  function renderBoard() {
    const grid = $('boardGrid');
    const s = displayedState();
    const isVisionMode = tab === 'train' && trainMode === 'vision';
    const legal = isLive() && !isVisionMode ? E.legalMoves(s) : [];
    const selectedLegal = selectedSq >= 0 ? legal.filter((m) => m.from === selectedSq) : [];
    const inCheckKing = E.isInCheck(s, s.turn) ? s.board.findIndex((p) => p && p.color === s.turn && p.type === 'k') : -1;
    const shownIdx = viewIndex >= 0 && viewIndex < history.length ? viewIndex : history.length - 1;
    const shownEntry = shownIdx >= 0 ? history[shownIdx] : null;
    const shownLast = activeShowLine ? null : (shownEntry ? shownEntry.move : lastMove);
    const vision = isVisionMode ? { danger: new Set(), targets: new Set() } : computeVisionSquares(s);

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
        if (idx === mistakeHintSq && !activeShowLine && tab === 'train') cls.push('hint-piece');
        if (vision.danger.has(idx)) cls.push('vision-danger');
        else if (vision.targets.has(idx)) cls.push('vision-target');

        const isLegalTarget = settings.legalDots && selectedLegal.some((m) => m.to === idx);
        html += `<div class="${cls.join(' ')}" data-idx="${idx}">`;
        if (!isVisionMode) {
          if (vc === 0) html += `<span class="coord-rank">${8 - r}</span>`;
          if (vr === 7) html += `<span class="coord-file">${'abcdefgh'[c]}</span>`;
        }
        if (piece) {
          const svgHtml = pieceSvg(piece.color, piece.type);
          html += idx === arriveSq ? svgHtml.replace('class="piece-svg"', 'class="piece-svg piece-arrive"') : svgHtml;
        }
        if (!isVisionMode && settings.grading && shownEntry && shownEntry.grade && shownEntry.move.to === idx && !activeShowLine) {
          html += `<span class="move-grade-badge ${shownEntry.grade.cls}">${shownEntry.grade.code}</span>`;
        }
        if (isLegalTarget) {
          html += piece ? `<span class="legal-ring"></span>` : `<span class="legal-dot"></span>`;
        }
        html += `</div>`;
      }
    }
    grid.innerHTML = html;
    arriveSq = -1;

    grid.querySelectorAll('.sq').forEach((sqEl) => {
      sqEl.addEventListener('pointerdown', onSquarePointerDown);
    });

    renderArrows();
    updateStatusStrip(s);
    updatePlayerBars(s);
    renderMoveChips();

    // Update top Resign button visibility
    $('btnResignGame').classList.toggle('hidden', !(tab === 'play' && history.length > 0 && !gameEnded));
  }

  function renderArrows() {
    const svg = $('arrowsSvg');
    const drawList = [...arrows];
    if (settings.threatArrow && currentThreat && !activeShowLine && isLive() && (tab === 'play' || tab === 'analyze')) {
      drawList.push({
        from: currentThreat.move.from,
        to: currentThreat.move.to,
        color: 'rgba(220, 53, 50, 0.72)'
      });
    }
    if (!drawList.length) { svg.innerHTML = ''; return; }
    let defs = '<defs>';
    let body = '';
    drawList.forEach((a, i) => {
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
    if (tab === 'train') {
      if (trainMode === 'puzzles') {
        $('openingChip').textContent = activeMistakeReplay ? 'Mistake Vault' : `Puzzle ${puzzleIdx + 1}/${PUZZLES.length}`;
      } else if (trainMode === 'openings') {
        $('openingChip').textContent = activeOpening ? activeOpening.name : 'Openings';
      } else if (trainMode === 'endgames') {
        $('openingChip').textContent = activeEndgame ? activeEndgame.title : 'Endgames';
      } else {
        $('openingChip').textContent = 'Vision Speed';
      }
    } else {
      const detected = E.detectOpening(uciList);
      if (detected === 'Middlegame / Custom') {
        const pieceCount = s.board.filter(Boolean).length;
        $('openingChip').textContent = history.length === 0
          ? 'Starting Position'
          : pieceCount <= 12
            ? 'Endgame'
            : history.length <= 14
              ? 'Opening Phase'
              : 'Middlegame';
      } else {
        $('openingChip').textContent = detected;
      }
    }

    $('turnBadge').textContent = s.turn === 'w' ? 'White to move' : 'Black to move';
    const cp = latestAnalysis ? latestAnalysis.evalCp : E.evaluate(s);
    const shortEval = Math.abs(cp) > 90000 ? 'M' : (Math.abs(cp) / 100).toFixed(1);
    const clamped = Math.max(-700, Math.min(700, cp));
    const pct = Math.max(4, Math.min(96, 50 + (clamped / 700) * 46));
    $('evalFillWhite').style.height = `${pct}%`;
    if (cp >= 0) {
      $('evalLabelBottom').textContent = shortEval;
      $('evalLabelTop').textContent = '';
    } else {
      $('evalLabelTop').textContent = shortEval;
      $('evalLabelBottom').textContent = '';
    }
    const fenInput = $('fenInput');
    if (fenInput && document.activeElement !== fenInput) fenInput.value = E.toFen(s);
  }

  function renderMoveChips() {
    const wrap = $('movesScroll');
    if (tab === 'train' || !history.length) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = history.map((h, i) => {
      const num = i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : '';
      const active = (viewIndex === i || (viewIndex === -1 && i === history.length - 1)) ? 'active' : '';
      const g = h.grade ? ` ${h.grade.code}` : '';
      return `<button class="move-chip ${active}" data-mi="${i}">${num}${h.san}${g}</button>`;
    }).join('');
    wrap.querySelectorAll('.move-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopShowLine();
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
      const rel = history.filter((h, i) => (color === 'w' ? i % 2 === 0 : i % 2 === 1) && h.grade && h.grade.cls !== 'grade-book');
      if (!rel.length) return '—';
      const avgWpLoss = rel.reduce((sum, h) => sum + (h.grade.wpLoss ?? Math.min(25, h.grade.loss * 0.08)), 0) / rel.length;
      const acc = Math.max(15, Math.min(100, Math.round(103.1668 * Math.exp(-0.04354 * avgWpLoss) - 3.1669)));
      return `${acc}%`;
    };
    $('whiteAccVal').textContent = calc('w');
    $('blackAccVal').textContent = calc('b');

    let bril = 0, best = 0, good = 0, inacc = 0, mist = 0, blnd = 0;
    for (const h of history) {
      if (!h.grade) continue;
      if (h.grade.cls === 'grade-brilliant' || h.grade.cls === 'grade-great') bril++;
      else if (h.grade.cls === 'grade-best') best++;
      else if (h.grade.cls === 'grade-good' || h.grade.cls === 'grade-book') good++;
      else if (h.grade.cls === 'grade-inacc') inacc++;
      else if (h.grade.cls === 'grade-mistake') mist++;
      else if (h.grade.cls === 'grade-blunder') blnd++;
    }
    $('cntBrilliant').textContent = bril;
    $('cntBest').textContent = best;
    $('cntGood').textContent = good;
    $('cntInacc').textContent = inacc;
    $('cntMistake').textContent = mist;
    $('cntBlunder').textContent = blnd;
  }

  function getCoachName() {
    const p = window.VoiceCoach?.getPersona?.();
    return p?.name || 'Coach Leo';
  }

  function updateEvalProgressUi() {
    const bar = $('evalProgressBar');
    if (!bar) return;
    const p = B.load();
    const ev = p.evaluation;
    const show = tab === 'play' && ev && ev.active;
    bar.classList.toggle('hidden', !show);
    if (!show) return;
    const cfg = B.getEvalGameConfig(p);
    $('evalGameTag').textContent = `EVAL ${cfg.gameNum}/3`;
    $('evalThemeText').textContent = `${cfg.short} • ${cfg.timerLabel}`;
    const dots = $('evalDots');
    if (dots) {
      dots.innerHTML = [0, 1, 2].map((i) => {
        if (i < (ev.games?.length || 0)) return '<span class="eval-dot done"></span>';
        if (i === (ev.games?.length || 0)) return '<span class="eval-dot active"></span>';
        return '<span class="eval-dot"></span>';
      }).join('');
    }
  }

  function animateSlideMove(fromIdx, toIdx, piece) {
    const layer = $('slideLayer');
    if (!layer || !piece || fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
    const fR = flipped ? 7 - Math.floor(fromIdx / 8) : Math.floor(fromIdx / 8);
    const fC = flipped ? 7 - (fromIdx % 8) : (fromIdx % 8);
    const tR = flipped ? 7 - Math.floor(toIdx / 8) : Math.floor(toIdx / 8);
    const tC = flipped ? 7 - (toIdx % 8) : (toIdx % 8);

    const destSqEl = $('boardGrid')?.querySelector(`[data-idx="${toIdx}"]`);
    if (destSqEl) destSqEl.classList.add('slide-dest-hide');

    const el = document.createElement('div');
    el.className = 'piece-sliding';
    el.style.left = `${tC * 12.5}%`;
    el.style.top = `${tR * 12.5}%`;
    el.style.transform = `translate(${(fC - tC) * 100}%, ${(fR - tR) * 100}%)`;
    el.innerHTML = pieceSvg(piece.color, piece.type);
    layer.appendChild(el);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.transform = 'translate(0%, 0%)';
      });
    });

    setTimeout(() => {
      el.remove();
      const sqNow = $('boardGrid')?.querySelector(`[data-idx="${toIdx}"]`);
      if (sqNow) sqNow.classList.remove('slide-dest-hide');
    }, 205);
  }

  // Convert cryptic algebraic notation into friendly plain English for beginners
  function humanizeChessText(raw) {
    if (!raw) return '';
    const pieceNames = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
    return String(raw)
      .replace(/\bO-O-O([+#]?)(?=$|[^A-Za-z0-9])/g, (_, sym) => `castle queenside${sym === '#' ? ' (checkmate)' : sym === '+' ? ' (check)' : ''}`)
      .replace(/\bO-O([+#]?)(?=$|[^A-Za-z0-9])/g, (_, sym) => `castle kingside${sym === '#' ? ' (checkmate)' : sym === '+' ? ' (check)' : ''}`)
      .replace(/\b([KQRBN])([a-h]?[1-8]?)(x?)([a-h][1-8])([+#]?)(?=$|[^A-Za-z0-9])/g, (_, p, from, cap, sq, sym) => {
        return `${pieceNames[p]} ${cap ? 'takes' : 'to'} ${sq}${sym === '#' ? ' (checkmate)' : sym === '+' ? ' (check)' : ''}`;
      })
      .replace(/\b([a-h])x([a-h][1-8])([+#]?)(?=$|[^A-Za-z0-9])/g, (_, file, sq, sym) => {
        return `${file}-pawn takes ${sq}${sym === '#' ? ' (checkmate)' : sym === '+' ? ' (check)' : ''}`;
      })
      .replace(/\s*\+\s*$/g, ' (check)')
      .replace(/\s*#\s*$/g, ' (checkmate)');
  }

  // Turn engine analysis into a crystal-clear, beginner-friendly "Better move + WHY" lesson
  function buildBestMoveLesson(beforeRes, playedUci) {
    if (!beforeRes || !beforeRes.bestMove || !beforeRes.tip) return null;
    const bestUci = E.toUci(beforeRes.bestMove);
    if (bestUci && playedUci && bestUci === playedUci) return null;
    const bestSan = beforeRes.tip.san || '';
    const bestPlain = humanizeChessText(bestSan);
    if (!bestPlain) return null;

    let why = String(beforeRes.tip.hint || '')
      .replace(/\[.*?\]/g, '')
      .replace(/Black\/White/g, 'your opponent')
      .replace(/\s+/g, ' ')
      .trim();
    if (why) {
      why = why.charAt(0).toLowerCase() + why.slice(1);
    }
    const sentence = why
      ? `Better was ${bestPlain} — ${why}`
      : `Better was ${bestPlain}.`;
    return { bestSan, bestPlain, why, sentence, pv: beforeRes.pv || [bestUci] };
  }

  let lastBeforeGuideKey = '';

  // Proactive BEFORE-YOU-MOVE coach: real chess-smart thinking guide BEFORE the player touches a piece!
  function buildBeforeMoveGuide(curState, plyCount, lastAiSan = '', threatObj = null) {
    const color = curState.turn;
    const pWord = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
    const aiTxt = lastAiSan ? humanizeChessText(lastAiSan) : '';
    const inCheck = E.isInCheck(curState, color);

    if (inCheck) {
      lastBeforeGuideKey = 'check';
      return {
        badge: '⚠ Check',
        title: 'Save your king first!',
        text: `Your king is in check${aiTxt ? ` after ${aiTxt}` : ''}. Take the attacker, block the line, or step your king to safety.`,
        cls: 'grade-blunder',
        alert: true,
        urgent: true,
        quality: 'check'
      };
    }

    if (plyCount === 0 && color === 'w') {
      lastBeforeGuideKey = 'start_w';
      return {
        badge: 'Your Plan',
        title: 'Own the center first',
        text: 'Start with a middle pawn — e4 or d4. It fights for the center and opens your queen and bishop right away.',
        cls: 'grade-book',
        alert: false,
        urgent: true,
        quality: 'plan'
      };
    }

    const hangingYours = E.hangingPieces(curState, color)
      .filter((h) => h.piece !== 'p' || h.severity >= 100)
      .sort((a, b) => b.severity - a.severity);
    if (hangingYours.length) {
      const h = hangingYours[0];
      lastBeforeGuideKey = `hang_you_${h.name}`;
      return {
        badge: '⚠ Watch Out',
        title: `Your ${pWord[h.piece] || 'piece'} on ${h.name} is exposed`,
        text: `${aiTxt ? `After ${aiTxt}, ` : ''}your ${pWord[h.piece] || 'piece'} on ${h.name} is undefended. Save it, defend it, or trade it!`,
        cls: 'grade-mistake',
        alert: true,
        urgent: true,
        quality: 'mistake'
      };
    }

    const enemyColor = color === 'w' ? 'b' : 'w';
    const hangingEnemy = E.hangingPieces(curState, enemyColor)
      .filter((h) => h.piece !== 'p' && h.severity >= 280)
      .sort((a, b) => b.severity - a.severity);
    if (hangingEnemy.length) {
      const h = hangingEnemy[0];
      lastBeforeGuideKey = `hang_opp_${h.name}`;
      return {
        badge: '💡 Spot It',
        title: 'Free piece check!',
        text: `Look at their ${pWord[h.piece] || 'piece'} on ${h.name}. Is it really defended?`,
        cls: 'grade-great',
        alert: false,
        urgent: true,
        quality: 'plan'
      };
    }

    if (threatObj && threatObj.label) {
      lastBeforeGuideKey = `threat_${threatObj.label}`;
      return {
        badge: '💡 Watch Out',
        title: 'Read the threat first',
        text: `${aiTxt ? `After ${aiTxt}, ` : ''}watch what they aim at: ${humanizeChessText(threatObj.label)}. Scan before you move.`,
        cls: 'grade-inacc',
        alert: false,
        urgent: true,
        quality: 'plan'
      };
    }

    const moveNum = Math.floor(plyCount / 2) + 1;
    const homeRank = color === 'w' ? 7 : 0;
    const kingHome = color === 'w' ? 60 : 4;
    const kingOnHome = curState.board[kingHome]?.type === 'k' && curState.board[kingHome]?.color === color;

    if (plyCount <= 14) {
      // Real opening logic: notice opponent's move first!
      const uciSoFar = history.map((h) => h.uci).join(' ');
      if (uciSoFar === 'e2e4 e7e5' && color === 'w') {
        lastBeforeGuideKey = 'e4e5';
        return {
          badge: 'Next Idea',
          title: 'Attack e5 with your knight',
          text: 'Great center fight! Now bring out your kingside knight (g1) — it develops a piece AND attacks their e5 pawn.',
          cls: 'grade-book',
          alert: false,
          urgent: true,
          quality: 'plan'
        };
      }
      if (uciSoFar === 'e2e4 e7e5 g1f3 b8c6' && color === 'w') {
        lastBeforeGuideKey = 'italian';
        return {
          badge: 'Italian Game',
          title: 'Aim at their weak f7',
          text: 'They defended e5. Bring out your light bishop (f1 to c4) to aim straight at their weakest square, f7!',
          cls: 'grade-book',
          alert: false,
          urgent: true,
          quality: 'plan'
        };
      }
      if (plyCount <= 10 && /^[fgah][36]$/.test(lastAiSan || '')) {
        lastBeforeGuideKey = `weak_${lastAiSan}`;
        return {
          badge: 'Spot It',
          title: 'They moved a side pawn!',
          text: `Opponent played ${aiTxt}, which doesn't fight for the center and weakens squares near their king. Keep developing or push in the middle!`,
          cls: 'grade-great',
          alert: false,
          urgent: true,
          quality: 'plan'
        };
      }

      if (moveNum === 1 && color === 'b') {
        lastBeforeGuideKey = 'start_b';
        return {
          badge: 'Your Plan',
          title: 'Fight back in the center',
          text: `${aiTxt ? `Opponent opened ${aiTxt}. ` : ''}Challenge the middle right away with your e- or d-pawn, or bring out a knight.`,
          cls: 'grade-book',
          alert: false,
          urgent: true,
          quality: 'plan'
        };
      }

      // Smart priority order: kingside knight -> kingside bishop -> castle -> queenside knight -> queenside bishop
      const rankNum = color === 'w' ? 1 : 8;
      const gN = curState.board[homeRank * 8 + 6];
      const fB = curState.board[homeRank * 8 + 5];
      const bN = curState.board[homeRank * 8 + 1];
      const cB = curState.board[homeRank * 8 + 2];
      const candidates = [];
      if (gN && gN.color === color && gN.type === 'n') candidates.push({ key: 'gN', title: 'Bring out your kingside knight', text: `Your knight on g${rankNum} is still asleep — developing it also clears the way to castle.` });
      if (fB && fB.color === color && fB.type === 'b') candidates.push({ key: 'fB', title: 'Develop your kingside bishop', text: `Get your bishop on f${rankNum} into the game so your king can castle safely soon.` });
      if (kingOnHome && !(gN && gN.color === color && gN.type === 'n') && !(fB && fB.color === color && fB.type === 'b')) {
        candidates.push({ key: 'castle', title: 'Time to protect your king!', text: 'Your kingside is clear — castling soon hides your king behind pawns and brings your rook out.' });
      }
      if (bN && bN.color === color && bN.type === 'n') candidates.push({ key: 'bN', title: 'Wake up your other knight', text: `Develop your knight on b${rankNum} toward the center so both knights work together.` });
      if (cB && cB.color === color && cB.type === 'b') candidates.push({ key: 'cB', title: 'Free your last minor piece', text: `Look for a safe active diagonal for your bishop on c${rankNum} — then connect your rooks.` });

      const fresh = candidates.find((c) => c.key !== lastBeforeGuideKey) || candidates[0];
      if (fresh) {
        lastBeforeGuideKey = fresh.key;
        return {
          badge: 'Before You Move',
          title: fresh.title,
          text: `${aiTxt ? `Opponent played ${aiTxt}. ` : ''}${fresh.text}`,
          cls: 'grade-book',
          alert: false,
          urgent: moveNum <= 5,
          quality: 'plan'
        };
      }
    }

    const tips = [
      { key: 'cct', title: 'Run the 2-second scan', text: 'Check Checks, Captures, and Threats before picking a quiet move.' },
      { key: 'worst', title: 'Improve your quietest piece', text: 'Find the piece doing the least work right now and bring it into the game.' },
      { key: 'safe', title: 'Double-check hanging pieces', text: 'Make sure every knight, bishop, rook, and queen has a protector before attacking.' },
      { key: 'center', title: 'Control the middle', text: 'Pieces in the center attack more squares — stay active and look for weak enemy pawns.' }
    ];
    const pick = tips.find((t, i) => i === plyCount % tips.length && t.key !== lastBeforeGuideKey)
      || tips[(plyCount + 1) % tips.length];
    lastBeforeGuideKey = pick.key;
    return {
      badge: 'Think First',
      title: pick.title,
      text: `${aiTxt ? `Opponent played ${aiTxt}. ` : ''}${pick.text}`,
      cls: '',
      alert: false,
      urgent: false,
      quality: 'plan'
    };
  }

  // Catch classic beginner opening mistakes even before the opponent punishes them
  function detectOpeningPrincipleMistake(beforeState, move, san, hist) {
    if (tab !== 'play' || hist.length > 12) return null;
    const piece = beforeState.board[move.from];
    if (!piece) return null;
    const color = beforeState.turn;
    const toFile = move.to % 8;
    const toRank = Math.floor(move.to / 8);
    const fromRank = Math.floor(move.from / 8);
    const isCapture = !!beforeState.board[move.to] || !!move.ep;
    const inCheck = E.isInCheck(beforeState, color);
    if (inCheck || isCapture) return null;

    // 1. Fool's Mate / f-pawn & g-pawn king exposure
    const fFile = 5;
    const gFile = 6;
    const kingHome = color === 'w' ? 60 : 4;
    const kingOnHome = beforeState.board[kingHome]?.type === 'k' && beforeState.board[kingHome]?.color === color;
    const fPawnMovedAlready = hist.some((h) => h.stateBefore.turn === color && h.stateBefore.board[h.move.from]?.type === 'p' && (h.move.from % 8) === fFile);

    if (kingOnHome && piece.type === 'p' && (move.from % 8) === gFile && Math.abs(toRank - fromRank) >= 1 && hist.length <= 8) {
      if (fPawnMovedAlready || Math.abs(toRank - fromRank) === 2) {
        return {
          badge: '⚠ King Danger',
          title: 'Your king is wide open!',
          text: fPawnMovedAlready
            ? 'Pushing both your f- and g-pawns opens a direct checkmate highway to your king (Fool\'s Mate!). Bring out a knight or bishop and castle instead.'
            : 'Pushing your g-pawn early leaves holes around your king. Keep those pawns protecting your king and fight for the middle squares first.',
          cls: 'grade-blunder',
          severe: true
        };
      }
    }
    if (kingOnHome && piece.type === 'p' && (move.from % 8) === fFile && hist.length <= 10) {
      return {
        badge: '⚠ Principle',
        title: 'Don\'t move your f-pawn early',
        text: 'That pawn is your king\'s shield. Opening it early lets the enemy queen or bishop attack straight at your king. Move your middle pawns (e or d) or a knight instead.',
        cls: 'grade-mistake',
        severe: false
      };
    }

    // 2. Side pawn (a/h) pushed too early
    if (piece.type === 'p' && (toFile === 0 || toFile === 7) && hist.length <= 6) {
      return {
        badge: '💡 Principle',
        title: 'Control the center first',
        text: 'Side pawns don\'t help fight for the middle of the board. Start with your e- or d-pawn, then wake up your knights and bishops.',
        cls: 'grade-inacc',
        severe: false
      };
    }

    // 3. Early Queen raid while minor pieces sleep
    if (piece.type === 'q' && hist.length <= 8) {
      const minorHomeRank = color === 'w' ? 7 : 0;
      const minorsStillHome = [1, 2, 5, 6].filter((f) => {
        const p = beforeState.board[minorHomeRank * 8 + f];
        return p && p.color === color && (p.type === 'n' || p.type === 'b');
      }).length;
      if (minorsStillHome >= 3) {
        return {
          badge: '⚠ Principle',
          title: 'Queen out too early',
          text: 'Your queen is super valuable — bringing her out before your knights and bishops lets your opponent chase her around and get ahead for free.',
          cls: 'grade-inacc',
          severe: false
        };
      }
    }

    // 4. Moving the same minor piece twice in the opening
    if ((piece.type === 'n' || piece.type === 'b') && hist.length <= 10) {
      const movedSameBefore = hist.some((h) => h.stateBefore.turn === color && h.move.to === move.from && h.stateBefore.board[h.move.from]?.type === piece.type);
      const minorHomeRank = color === 'w' ? 7 : 0;
      const minorsStillHome = [1, 2, 5, 6].filter((f) => {
        const p = beforeState.board[minorHomeRank * 8 + f];
        return p && p.color === color && (p.type === 'n' || p.type === 'b');
      }).length;
      if (movedSameBefore && minorsStillHome >= 2) {
        return {
          badge: '💡 Principle',
          title: 'Wake up your whole team',
          text: 'Try not to move the same piece twice while your other knights and bishops are still asleep at home. Bring out a new helper!',
          cls: 'grade-inacc',
          severe: false
        };
      }
    }

    return null;
  }

  function setCoachCard(badge, title, text, badgeCls = '', alert = false) {
    const b = $('coachBadge');
    b.textContent = badge || getCoachName();
    b.className = `coach-badge ${badgeCls}`;
    $('coachTitle').textContent = title;
    $('coachText').textContent = text;
    $('coachAvatar').classList.toggle('alert', alert);
    $('coachAvatar').innerHTML = alert ? '🚨' : (window.VoiceCoach?.getPersona?.()?.id === 'sharp' ? '⚡' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>');
  }

  // Pointer Drag-and-Drop + Tap-to-Move
  function squareIndexFromPoint(clientX, clientY) {
    const rect = $('boardGrid').getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return -1;
    const vc = Math.floor((x / rect.width) * 8);
    const vr = Math.floor((y / rect.height) * 8);
    const r = flipped ? 7 - vr : vr;
    const c = flipped ? 7 - vc : vc;
    return r * 8 + c;
  }

  function kickAiIfItsTurn() {
    if (tab !== 'play' || gameEnded || botThinking || settings.playerSide === 'both') return;
    if (state.turn === settings.playerSide) return;
    if (!$('evalWelcomeScreen')?.classList.contains('hidden')) return;
    const epoch = gameEpoch;
    botThinking = true;
    setTimeout(async () => {
      try {
        const res = await workerCall('adaptiveMove', { fen: E.toFen(state), profile: B.load() });
        botThinking = false;
        if (epoch !== gameEpoch || gameEnded || state.turn === settings.playerSide) return;
        if (res && res.uci) {
          const mv = E.findMoveByUci(state, res.uci);
          if (mv) commitMove(mv, true, 0);
        }
      } catch (_) {
        botThinking = false;
      }
    }, 260);
  }

  function onPointerCancel() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    if (!dragState) return;
    const ds = dragState;
    dragState = null;
    if (ds.ghostEl) ds.ghostEl.remove();
    const originSq = $('boardGrid')?.querySelector(`[data-idx="${ds.from}"]`);
    if (originSq) originSq.classList.remove('drag-origin');
    skipNextSlide = false;
  }

  function onSquarePointerDown(e) {
    const idx = parseInt(e.currentTarget.dataset.idx, 10);
    if (tab === 'train' && trainMode === 'vision') {
      handleVisionSquareTap(idx, e.currentTarget);
      return;
    }
    if (botThinking || (tab === 'play' && gameEnded) || activeShowLine) return;
    if (!isLive()) { viewIndex = -1; renderBoard(); return; }
    if (tab === 'play' && settings.playerSide !== 'both' && state.turn !== settings.playerSide) {
      kickAiIfItsTurn();
      return;
    }
    if (tab === 'train' && trainMode === 'endgames' && state.turn !== 'w') return;

    const piece = state.board[idx];
    if (piece && piece.color === state.turn && e.button !== 2) {
      selectedSq = idx;
      dragState = {
        from: idx,
        piece,
        startX: e.clientX,
        startY: e.clientY,
        dragging: false,
        ghostEl: null
      };
      renderBoard();
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp, { once: true });
      window.addEventListener('pointercancel', onPointerCancel, { once: true });
    } else if (selectedSq >= 0) {
      attemptMove(selectedSq, idx);
    }
  }

  function onPointerMove(e) {
    if (!dragState) return;
    const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    if (!dragState.dragging && dist > 8) {
      dragState.dragging = true;
      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.innerHTML = pieceSvg(dragState.piece.color, dragState.piece.type);
      document.body.appendChild(ghost);
      dragState.ghostEl = ghost;
      const originSq = $('boardGrid').querySelector(`[data-idx="${dragState.from}"]`);
      if (originSq) originSq.classList.add('drag-origin');
    }
    if (dragState.dragging && dragState.ghostEl) {
      dragState.ghostEl.style.left = `${e.clientX}px`;
      dragState.ghostEl.style.top = `${e.clientY}px`;
    }
  }

  function onPointerUp(e) {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointercancel', onPointerCancel);
    if (!dragState) return;
    const ds = dragState;
    dragState = null;
    if (ds.ghostEl) ds.ghostEl.remove();
    const originSq = $('boardGrid').querySelector(`[data-idx="${ds.from}"]`);
    if (originSq) originSq.classList.remove('drag-origin');

    if (ds.dragging) {
      const targetIdx = squareIndexFromPoint(e.clientX, e.clientY);
      if (targetIdx >= 0 && targetIdx !== ds.from) {
        skipNextSlide = true;
        attemptMove(ds.from, targetIdx);
      } else {
        renderBoard();
      }
    }
  }

  function attemptMove(from, to) {
    const moves = E.legalMoves(state);
    const matching = moves.filter((m) => m.from === from && m.to === to);
    if (!matching.length) {
      skipNextSlide = false;
      selectedSq = -1;
      renderBoard();
      return;
    }
    if (matching.length > 1 && matching[0].promo) {
      skipNextSlide = false;
      openPromoModal(matching);
      return;
    }
    handlePlayerChosenMove(matching[0]);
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
        handlePlayerChosenMove(chosen);
      });
    });
    modal.classList.remove('hidden');
  }

  async function handlePlayerChosenMove(move) {
    if (tab === 'train') {
      if (trainMode === 'puzzles') return handlePuzzleMove(move);
      if (trainMode === 'openings') return handleOpeningMove(move);
      return commitMove(move, false, 0);
    }

    const moveTimeMs = Date.now() - turnStartTs;

    // Blunder Guard: pause BEFORE committing an obvious blunder in live Play mode
    if (tab === 'play' && settings.blunderGuard && settings.playerSide !== 'both' && state.turn === settings.playerSide) {
      const quickBefore = E.evaluate(state);
      const afterState = E.applyMoveRaw(state, move);
      const hangingNow = E.hangingPieces(afterState, state.turn);
      const hungMoved = hangingNow.find((h) => h.sq === move.to && h.piece !== 'p');
      const evalDropRes = E.analyze(afterState, 2, 95);
      const sign = state.turn === 'w' ? 1 : -1;
      const drop = (quickBefore - evalDropRes.evalCp) * sign;

      if ((hungMoved && hungMoved.severity >= 320) || evalDropRes.isMate || drop >= 240) {
        skipNextSlide = false;
        pendingBlunderMove = { move, moveTimeMs };
        const pWord = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
        const msg = evalDropRes.isMate
          ? `Wait! That walks straight into checkmate (${humanizeChessText(evalDropRes.tip.san)}). Protect your king first.`
          : hungMoved
            ? `Hold on! Your ${pWord[hungMoved.piece] || 'piece'} on ${hungMoved.name} is left undefended — your opponent can take it for free.`
            : `Careful! That gives your opponent a huge shot (${humanizeChessText(evalDropRes.tip.san)}). Look for a safer move.`;
        $('blunderGuardText').textContent = msg;
        $('blunderGuardModal').classList.remove('hidden');
        playSound('blunder');
        return;
      }
    }

    commitMove(move, false, moveTimeMs);
  }

  async function commitMove(move, isBot = false, moveTimeMs = 0) {
    stopShowLine();
    const epoch = gameEpoch;
    const beforeState = E.cloneState(state);
    const movedPiece = beforeState.board[move.from];
    const uci = E.toUci(move);
    const san = E.toSan(state, move);
    const isCap = !!state.board[move.to] || !!move.ep;
    const isCastle = !!move.castle;
    const uciSeq = [...history.map((h) => h.uci), uci];
    const isBook = tab === 'play' && history.length < 12 && E.isBookMove(uciSeq);
    const openingName = E.detectOpening(uciSeq);

    if (!isBot && tab === 'play' && moveTimeMs > 0 && moveTimeMs < 180000) {
      gamePlayerTimes.push(moveTimeMs);
      if (moveTimeMs < 2500) gameFastMoves += 1;
    }

    const doSlide = !skipNextSlide;
    skipNextSlide = false;

    state = E.applyMoveRaw(state, move);
    const incMs = getIncrementMs();
    if (incMs > 0 && tab === 'play') {
      if (beforeState.turn === 'w') clockWhiteMs += incMs;
      else clockBlackMs += incMs;
    }
    const entry = { stateBefore: beforeState, move, san, uci, isPlayerMove: !isBot, grade: null, evalCp: E.evaluate(state), moveTimeMs };
    history.push(entry);
    const pKey = E.positionKey(state);
    positionCounts.set(pKey, (positionCounts.get(pKey) || 0) + 1);

    const hadThreat = !!currentThreat;
    viewIndex = -1;
    lastMove = move;
    arriveSq = doSlide ? -1 : move.to;
    selectedSq = -1;
    if (!isBot) arrows = [];
    currentThreat = null;
    turnStartTs = Date.now();

    const check = E.isInCheck(state, state.turn);
    playSound(check ? 'check' : isCastle ? 'castle' : isCap ? 'capture' : 'move');
    renderBoard();
    if (doSlide && movedPiece) {
      animateSlideMove(move.from, move.to, move.promo ? { color: movedPiece.color, type: move.promo } : movedPiece);
    }

    // Check game termination
    const nextMoves = E.legalMoves(state);
    const reps = positionCounts.get(pKey) || 0;
    if (nextMoves.length === 0 || E.insufficientMaterial(state) || state.halfmove >= 100 || reps >= 3) {
      const isMate = nextMoves.length === 0 && check;
      entry.evalCp = isMate ? (state.turn === 'w' ? -94999 : 94999) : 0;
      const reason = isMate ? 'Checkmate' : nextMoves.length === 0 ? 'Stalemate' : reps >= 3 ? 'Threefold Repetition' : state.halfmove >= 100 ? '50-Move Rule' : 'Insufficient Material';
      const result = isMate
        ? ((state.turn !== settings.playerSide || (tab === 'train' && trainMode === 'endgames' && state.turn === 'b')) ? 'win' : 'loss')
        : 'draw';

      if (result === 'win') {
        const bf = $('boardFrame');
        if (bf) {
          bf.classList.remove('victory-pulse');
          void bf.offsetWidth;
          bf.classList.add('victory-pulse');
        }
      }

      if (tab === 'train' && trainMode === 'endgames' && activeEndgame && result === 'win') {
        B.recordEndgameComplete(activeEndgame.id);
        renderEndgamesList();
      }
      finishGame(result, reason);
      return;
    }

    // Async deep evaluation & proactive coaching feedback off the UI thread
    if (settings.grading && !isBot && tab !== 'train') {
      const evalSeq = ++playerEvalSeq;
      const beforeFen = E.toFen(beforeState);
      const afterFen = E.toFen(state);
      const plyCount = history.length;
      const isOpeningPhase = plyCount <= 10;
      const rushed = moveTimeMs > 0 && moveTimeMs < 2500 && plyCount >= 4;

      workerCall('evaluateMove', { fen: beforeFen, uci, depth: 3, isBook, timeBudgetMs: 220 }).then((res) => {
        if (!res || epoch !== gameEpoch) return;
        entry.grade = res.grade;
        entry.evalCp = res.after.evalCp;
        entry.beforeBestUci = res.before?.bestMove ? E.toUci(res.before.bestMove) : '';
        entry.beforeBestSan = res.before?.tip?.san || '';
        entry.beforeHint = res.before?.tip?.hint || '';
        entry.beforePv = res.before?.pv || [];
        entry.consequenceShort = res.consequence?.short || '';
        entry.evalEngine = res.engine || res.before?.engine || 'js';
        const consequenceText = res.consequence?.short || '';
        const alert = res.grade.cls === 'grade-blunder' || res.grade.cls === 'grade-mistake';
        if (alert && tab === 'play') gameBlunders += 1;

        const pNames = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
        const bestLesson = buildBestMoveLesson(res.before, uci);
        const bestMvObj = res.before?.bestMove || null;
        const bestPiece = bestMvObj ? beforeState.board[bestMvObj.from] : null;
        const pieceClue = bestPiece && bestMvObj
          ? `Look at your ${pNames[bestPiece.type] || 'piece'} on ${E.sqName(bestMvObj.from)}.`
          : '';
        const cleanHumanConseq = humanizeChessText(consequenceText)
          .replace(/Stronger was [^.]+\.\s*/gi, '')
          .replace(/\s+/g, ' ')
          .trim();
        const combinedReason = bestLesson
          ? (cleanHumanConseq ? `${cleanHumanConseq} ${bestLesson.sentence}` : bestLesson.sentence)
          : cleanHumanConseq;

        if (tab === 'play') {
          const prevTopId = B.load().mistakes?.[0]?.id || '';
          const updated = B.recordPlayerMove(beforeState, move, san, res.grade, res.before, E, {
            moveTimeMs,
            hadThreat,
            consequenceText: cleanHumanConseq || consequenceText,
            humanReason: combinedReason,
            moveNum: Math.floor((plyCount - 1) / 2) + 1,
            playedPlain: humanizeChessText(san),
            bestPlain: bestLesson?.bestPlain || '',
            clue: bestLesson?.why || res.before?.tip?.hint || '',
            pieceClue
          });
          const nextTop = updated?.mistakes?.[0];
          if (nextTop && nextTop.id !== prevTopId) {
            entry.vaultId = nextTop.id;
          }
        }

        if (evalSeq === playerEvalSeq) {
          latestAnalysis = res.after;
          const principle = detectOpeningPrincipleMistake(beforeState, move, san, history.slice(0, -1));
          const paceNote = rushed && res.grade.loss >= 100
            ? ` (You moved in ${(moveTimeMs / 1000).toFixed(1)}s — take a breath next turn!)` : '';

          let cardBadge = `${res.grade.code} ${res.grade.label}`;
          let cardTitle = humanizeChessText(san);
          let cardCls = res.grade.cls;
          let cardAlert = alert;
          let text = '';

          if (isCastle && !castleCelebrated && res.grade.loss < 140) {
            castleCelebrated = true;
            cardBadge = '★ King Safety';
            cardTitle = 'King tucked safe!';
            cardCls = 'grade-great';
            text = 'Awesome — castling hides your king behind pawns and brings your rook into the fight.';
          } else if (principle && res.grade.loss < 220) {
            cardBadge = principle.badge;
            cardTitle = principle.title;
            cardCls = principle.cls;
            cardAlert = principle.severe;
            const betterNote = bestLesson ? ` ${bestLesson.sentence}` : '';
            text = principle.text + betterNote + paceNote;
          } else if (res.grade.loss <= 55) {
            const kingHomeSq = beforeState.turn === 'w' ? 60 : 4;
            const kingStillHome = state.board[kingHomeSq]?.type === 'k' && state.board[kingHomeSq]?.color === beforeState.turn;
            if (!castleNudgeShown && !castleCelebrated && kingStillHome && plyCount >= 14 && plyCount <= 20) {
              castleNudgeShown = true;
              text = `${humanizeChessText(san)} looks solid — reminder: get your king castled soon before the center opens up!`;
            } else {
              text = isBook
                ? ((openingName && openingName !== 'Middlegame / Custom' && openingName !== 'Starting Position')
                  ? `Solid opening move in the ${openingName}. Keep developing knights and bishops toward the center!`
                  : `Strong start — fighting for the middle of the board!`)
                : rushed ? `${humanizeChessText(san)} looks fine — just pause a second before moving so fast.` : `${humanizeChessText(san)} keeps you in a good spot.`;
            }
          } else {
            const betterNote = bestLesson ? ` ${bestLesson.sentence}` : '';
            text = `${cleanHumanConseq}${cleanHumanConseq && betterNote ? ' ' : ''}${betterNote.trim()}${paceNote}`;
          }

          if (cardAlert) playSound('blunder');
          if (res.grade.cls === 'grade-brilliant') playSound('brilliant');
          setCoachCard(cardBadge, cardTitle, text, cardCls, cardAlert);

          // Always draw the green teaching arrow on the board AND give 1-tap Try Good Move on any mistake or principle slip
          if (bestLesson && bestLesson.pv?.length && (res.grade.loss >= 55 || principle)) {
            const goodUci = bestLesson.pv[0];
            showTeachingArrowFromUci(goodUci);
            const canRetry = tab === 'play' && !gameEnded && (res.grade.loss >= 75 || !!principle) && history.length >= 1;
            const retryFn = canRetry ? () => {
              // Step back ONLY the wrong move (+ AI reply if it already fired) to let the student play the good move
              stopShowLine();
              while (history.length > 0) {
                const last = history.pop();
                if (last && last.isPlayerMove) break;
              }
              gameEpoch += 1;
              playerEvalSeq += 1;
              botThinking = false;
              gameEnded = false;
              state = E.parseFen(beforeFen);
              viewIndex = -1;
              lastMove = history.length ? { from: history[history.length - 1].from, to: history[history.length - 1].to } : null;
              selectedSq = -1;
              showTeachingArrowFromUci(goodUci);
              setShowLineBar('', []);
              const retryMsg = `Try this instead: ${bestLesson.sentence}`;
              setCoachCard('Try Good Move', `Play ${bestLesson.bestPlain}`, retryMsg, 'grade-best', false);
              renderBoard();
              if (window.VoiceCoach?.getPrefs?.().autoSpeak !== false) {
                runVoiceCoach('moveComment', retryMsg, true, '', {
                  lastMoveSan: san,
                  moveQuality: 'mistake'
                });
              }
            } : null;
            setShowLineBar(beforeFen, bestLesson.pv, 'Better Move', retryFn);
          } else if (res.consequence?.replyLine?.length && res.grade.loss >= 60) {
            setShowLineBar(afterFen, res.consequence.replyLine, 'See Why');
          } else {
            arrows = [];
            renderArrows();
            setShowLineBar('', []);
          }

          const isGreat = res.grade.cls === 'grade-brilliant' || res.grade.cls === 'grade-great';
          if (cardAlert || !!principle || isGreat) {
            playerCommentUrgent = true;
          }

          // 3-Moment Quota-Smart Voice Policy:
          // Live play speaks ONLY on true danger (blunder, severe king exposure, check) — written card + SF19 arrow ALWAYS update!
          const autoVoice = !!window.VoiceCoach && window.VoiceCoach.getPrefs().autoSpeak !== false;
          const liveOn = !!window.LiveVoice?.isConnected?.();
          if ((autoVoice || liveOn) && !gameEnded) {
            const sharpRushed = moveTimeMs > 0 && moveTimeMs < 2200 && plyCount >= 6 && res.grade.loss >= 100;
            const shouldSpeakMove = cardAlert || !!principle || isGreat || res.grade.loss >= 110 || check || sharpRushed || isCastle;
            if (shouldSpeakMove) {
              const moveQuality = (res.grade.cls === 'grade-blunder' || (principle && principle.severe)) ? 'blunder'
                : (cardAlert || principle) ? 'mistake'
                  : res.grade.cls === 'grade-brilliant' ? 'brilliant'
                    : res.grade.cls === 'grade-great' ? 'great' : 'good';
              runVoiceCoach('moveComment', text, true, '', {
                lastMoveSan: san,
                moveQuality,
                isOpening: isOpeningPhase,
                rushed: sharpRushed,
                moveTimeSec: moveTimeMs > 0 ? (moveTimeMs / 1000).toFixed(1) : ''
              });
            }
          }
        }

        updateAccuracyStats();
        renderBoard();
      });
    }

    // Adaptive AI Reply (Play or Endgame Drills)
    const shouldAiPlay = !isBot && !gameEnded && (
      (tab === 'play' && settings.playerSide !== 'both' && state.turn !== settings.playerSide) ||
      (tab === 'train' && trainMode === 'endgames' && state.turn === 'b')
    );

    if (shouldAiPlay) {
      botThinking = true;
      const profile = B.load();
      const fenNow = E.toFen(state);
      const [aiRes] = await Promise.all([
        workerCall('adaptiveMove', { fen: fenNow, profile }),
        new Promise((r) => setTimeout(r, 340))
      ]);
      botThinking = false;
      if (epoch !== gameEpoch || gameEnded) return;
      if (aiRes && aiRes.uci) {
        const mv = E.findMoveByUci(state, aiRes.uci);
        if (mv) {
          const aiSan = E.toSan(state, mv);
          const aiCap = !!state.board[mv.to] || !!mv.ep;
          await commitMove(mv, true, 0);
          if (epoch !== gameEpoch || gameEnded) return;

          // Silent threat awareness for Coach brain (NO red arrow drawn unless user turned toggle ON!)
          const threat = await workerCall('threat', { fen: E.toFen(state) });
          if (epoch !== gameEpoch || gameEnded) return;
          currentThreat = threat || null;
          if (settings.threatArrow && currentThreat) {
            renderArrows();
          }

          // Proactive BEFORE-YOU-MOVE guide right when it becomes the player's turn (NO red spoiler arrows!)
          const aiCheck = E.isInCheck(state, state.turn);
          const aiPly = history.length;
          const guide = buildBeforeMoveGuide(state, aiPly, aiSan, currentThreat);

          if (tab === 'play' && (!playerCommentUrgent || aiCheck) && guide) {
            arrows = [];
            renderArrows();
            setShowLineBar('', []);
            setCoachCard(guide.badge, guide.title, guide.text, guide.cls, guide.alert);
          }

          const autoVoice = !!window.VoiceCoach && window.VoiceCoach.getPrefs().autoSpeak !== false;
          if (tab === 'play' && autoVoice && (!playerCommentUrgent || aiCheck)) {
            const shouldSpeakBeforeMove = guide && (guide.urgent || aiCheck || aiCap || aiPly <= 12);
            if (shouldSpeakBeforeMove) {
              runVoiceCoach('opponentMove', guide.text, true, '', {
                lastMoveSan: aiSan,
                moveQuality: guide.quality
              });
            }
          }
          playerCommentUrgent = false;
        }
      }
    }
  }

  function finishGame(result, reason) {
    gameEnded = true;
    playSound(result === 'win' ? 'win' : 'blunder');

    const accStr = settings.playerSide === 'b' ? $('blackAccVal').textContent : $('whiteAccVal').textContent;
    const accNum = parseInt(accStr, 10) || 68;
    const profile = B.load();
    const perfRating = Math.max(400, Math.min(2400, profile.elo + (result === 'win' ? 110 : result === 'loss' ? -110 : 0) + Math.round((accNum - 70) * 3)));

    // Collect the top 3 biggest player mistakes (uses Stockfish's real best move when available!)
    const rawMistakes = [];
    history.forEach((h, i) => {
      if (!h.isPlayerMove || !h.grade || h.grade.loss < 70) return;
      if (h.beforeBestUci && h.uci === h.beforeBestUci) return;
      const mvNum = Math.floor(i / 2) + 1;
      const fenBefore = E.toFen(h.stateBefore);
      let bestUci = h.beforeBestUci || '';
      let bestSan = h.beforeBestSan || '';
      let hint = h.beforeHint || '';
      let pv = h.beforePv || [];
      if (!bestUci) {
        const quick = E.analyze(h.stateBefore, 2, 110);
        bestUci = quick.bestMove ? E.toUci(quick.bestMove) : '';
        bestSan = quick.tip?.san || '';
        hint = quick.tip?.hint || '';
        pv = quick.pv || [];
      }
      if (!bestUci || bestUci === h.uci) return;
      const pieceNames = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
      const bestMvObj = E.findMoveByUci(h.stateBefore, bestUci);
      const bestPiece = bestMvObj ? h.stateBefore.board[bestMvObj.from] : null;
      const pieceClue = bestPiece && bestMvObj
        ? `Look at your ${pieceNames[bestPiece.type] || 'piece'} on ${E.sqName(bestMvObj.from)}.`
        : 'Look for the most active forcing move.';
      const whyPlain = String(hint || 'Improves your position and keeps pieces safe.')
        .replace(/\[.*?\]/g, '').replace(/Black\/White/g, 'your opponent').trim();
      const shortConseq = h.consequenceShort ? humanizeChessText(h.consequenceShort) : '';
      const cleanConseq = shortConseq
        .replace(/Stronger was [^.]+\.\s*/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      const whyLower = whyPlain.charAt(0).toLowerCase() + whyPlain.slice(1);
      const bestDisp = humanizeChessText(bestSan);
      const isMateLoss = h.grade.loss >= 50000;
      rawMistakes.push({
        id: `gm_${Date.now()}_${i}`,
        vaultId: h.vaultId || '',
        index: i,
        moveNum: mvNum,
        fen: fenBefore,
        playedSan: h.san,
        playedPlain: humanizeChessText(h.san),
        bestUci,
        bestSan,
        bestPlain: bestDisp,
        loss: h.grade.loss,
        isMateLoss,
        label: h.grade.label,
        categoryLabel: isMateLoss ? 'Mate Missed' : h.grade.loss >= 200 ? 'Blunder' : 'Mistake',
        clue: whyPlain,
        pieceClue,
        reason: cleanConseq
          ? `${cleanConseq} Better was ${bestDisp} — ${whyLower}`
          : `Better was ${bestDisp} — ${whyLower}`,
        pv,
        source: h.evalEngine || 'js'
      });
    });

    const top3 = rawMistakes
      .sort((a, b) => b.loss - a.loss)
      .slice(0, 3)
      .sort((a, b) => a.index - b.index);
    mistakeQueue = top3;
    mistakeQueueIdx = 0;

    // Biggest single turning point (worst drop)
    const worstMistake = rawMistakes.length ? rawMistakes.reduce((a, b) => (b.loss > a.loss ? b : a)) : null;
    reportTurningPoint = worstMistake || null;

    const evals = history.map((h) => h.evalCp ?? 0);
    const topHabit = B.getTopHabit(profile);
    const focusHabit = topHabit ? `${topHabit.label}: ${topHabit.advice}` : 'Keep scanning Checks, Captures & Threats before every move.';
    const avgMoveMs = gamePlayerTimes.length
      ? Math.round(gamePlayerTimes.reduce((s, t) => s + t, 0) / gamePlayerTimes.length)
      : 0;

    // Build ONE sharp 20-second spoken review covering the exact 3 deciding moments
    const resWord = result === 'win' ? 'Great win' : result === 'draw' ? 'Solid draw' : 'Tough game, great lesson';
    const paceBit = avgMoveMs > 0 && avgMoveMs < 2200 ? ' You moved very fast, so pause two seconds on big turns.' : '';
    const momentBit = top3.length
      ? `Here are the ${top3.length === 1 ? 'key moment' : `${top3.length} key moments`}: ` +
        top3.map((m) => `move ${m.moveNum}, you played ${m.playedPlain} instead of ${m.bestPlain}`).join('; ') + '.'
      : 'No big blunders — you kept your pieces safe all game.';
    lastGameReviewText = `${resWord}. Accuracy ${accNum} percent.${paceBit} ${momentBit} Tap Replay My Mistakes to lock them into your brain!`;

    const summary = {
      result,
      side: settings.playerSide,
      opening: E.detectOpening(history.map((h) => h.uci)),
      accuracy: accNum,
      perfRating,
      moves: history.length,
      avgMoveMs,
      fastMoves: gameFastMoves,
      totalPlayerMoves: gamePlayerTimes.length,
      blunders: gameBlunders,
      turningPoint: reportTurningPoint,
      keyMistakes: top3,
      reviewText: lastGameReviewText,
      evals,
      focusHabit,
      pgn: E.exportPgn(history, { result: result === 'win' ? (settings.playerSide === 'b' ? '0-1' : '1-0') : result === 'loss' ? (settings.playerSide === 'b' ? '1-0' : '0-1') : '1/2-1/2' })
    };

    const wasEvalActive = !!(profile.evaluation && profile.evaluation.active);
    let updatedProfile = profile;
    if (tab === 'play' && history.length >= 2) {
      updatedProfile = B.recordCompletedGame(summary);
      if (wasEvalActive) {
        updatedProfile = B.recordEvaluationGame(summary);
      }
    }
    updateEvalProgressUi();

    const evalJustFinished = wasEvalActive && updatedProfile.evaluation && updatedProfile.evaluation.completed;
    const evalNextNum = (wasEvalActive && updatedProfile.evaluation && updatedProfile.evaluation.active)
      ? updatedProfile.evaluation.games.length + 1
      : 0;

    if (evalJustFinished) {
      showEvalCompleteModal(updatedProfile, true);
      return;
    }

    showGameReport(summary, reason, evalNextNum);

    if (window.VoiceCoach?.hasKey() && window.VoiceCoach.getPrefs().autoSpeak) {
      runVoiceCoach('gameOver', lastGameReviewText, true, '', {
        result,
        reason,
        accuracy: accNum
      });
    }
  }

  function startMistakeQueueAt(idx = 0) {
    if (!mistakeQueue.length) return;
    mistakeQueueIdx = Math.max(0, Math.min(mistakeQueue.length - 1, idx));
    $('gameOverModal').classList.add('hidden');
    loadMistakeReplay(mistakeQueue[mistakeQueueIdx], mistakeQueueIdx, mistakeQueue.length);
  }

  function showGameReport(summary, reasonLabel = 'Game Complete', evalNextNum = 0) {
    $('gameOverBadge').textContent = evalNextNum
      ? `Eval ${evalNextNum - 1}/3 Done • ${summary.result.toUpperCase()}`
      : `${reasonLabel} • ${summary.result.toUpperCase()}`;
    $('gameOverBadge').className = `coach-badge ${summary.result === 'win' ? 'grade-best' : summary.result === 'draw' ? 'grade-inacc' : 'grade-blunder'}`;
    $('gameOverTitle').textContent = evalNextNum
      ? `Game ${evalNextNum - 1} Complete!`
      : summary.result === 'win' ? 'Victory!' : summary.result === 'draw' ? 'Draw Game' : 'Lesson Learned';
    $('reportAccVal').textContent = `${summary.accuracy}%`;
    $('reportPerfVal').textContent = summary.perfRating;

    const keyList = Array.isArray(summary.keyMistakes) ? summary.keyMistakes : [];
    mistakeQueue = keyList.slice();
    mistakeQueueIdx = 0;
    if (summary.reviewText) {
      lastGameReviewText = summary.reviewText;
    } else if (keyList.length) {
      lastGameReviewText = `Game accuracy ${summary.accuracy} percent. Key moments: ` +
        keyList.map((m) => `move ${m.moveNum}, ${m.playedPlain} instead of ${m.bestPlain}`).join('; ') + '.';
    } else {
      lastGameReviewText = `Game accuracy ${summary.accuracy} percent. Clean game with no major blunders.`;
    }

    renderEvalGraph(summary.evals || [], keyList);
    const tpHtml = keyList.length
      ? `<strong>${keyList.length} move${keyList.length > 1 ? 's' : ''} decided this game</strong> — replay ${keyList.length > 1 ? 'them' : 'it'} right now to train your brain!<br/>`
      : `<strong>Clean game!</strong> No big blunders found.<br/>`;
    const nextCfg = evalNextNum ? B.getEvalGameConfig(B.load()) : null;
    const cleanShort = nextCfg ? nextCfg.short.replace(/\s*\((White|Black)\)\s*/g, '').trim() : '';
    const nextLine = nextCfg
      ? `<br/><strong>Next:</strong> Game ${nextCfg.gameNum}/3 as ${nextCfg.side === 'b' ? 'Black' : 'White'} (${nextCfg.timerLabel}) — ${cleanShort}.`
      : '';
    $('gameOverText').innerHTML = `${tpHtml}<strong>Focus:</strong> ${summary.focusHabit}${nextLine}`;

    const kmWrap = $('reviewKeyMoves');
    if (kmWrap) {
      if (keyList.length) {
        kmWrap.innerHTML = keyList.map((m, idx) => `
          <div class="review-key-item ${m.loss < 200 ? 'sev-mistake' : ''}" data-mkidx="${idx}">
            <div class="review-key-meta">
              <div class="review-key-title">Move ${m.moveNum}: ${m.playedPlain}</div>
              <div class="review-key-sub">Tap to find the better move yourself (${m.categoryLabel})</div>
            </div>
            <div class="review-key-drop">${m.isMateLoss ? 'Mate!' : `-${(m.loss / 100).toFixed(1)}`}</div>
          </div>
        `).join('');
        kmWrap.querySelectorAll('.review-key-item').forEach((el) => {
          el.addEventListener('click', () => startMistakeQueueAt(parseInt(el.dataset.mkidx, 10) || 0));
        });
        kmWrap.classList.remove('hidden');
      } else {
        kmWrap.innerHTML = '';
        kmWrap.classList.add('hidden');
      }
    }

    const drillBtn = $('btnReportDrill');
    if (drillBtn) {
      drillBtn.classList.toggle('hidden', !keyList.length);
      drillBtn.textContent = keyList.length === 1
        ? '🎯 Replay My Mistake'
        : `🎯 Replay My ${keyList.length} Mistakes`;
    }
    $('btnGameOverNew').textContent = evalNextNum ? `Game ${evalNextNum}/3 →` : 'Next Match →';
    reportTurningPoint = summary.turningPoint || null;
    $('gameOverModal').classList.remove('hidden');
  }

  function showEvalCompleteModal(profile, speakAuto = false) {
    const s = B.getEvaluationSummary(profile || B.load());
    $('verdictMentality').textContent = s.mentality;
    $('verdictMentalityNote').textContent = s.mentalityNote;
    $('verdictElo').textContent = s.estimatedElo;
    $('verdictAcc').textContent = `${s.avgAccuracy}%`;
    $('verdictPace').textContent = s.avgMoveSec === '—' ? '—' : `${s.avgMoveSec}s`;
    $('verdictStrength').textContent = s.topStrength;
    $('verdictLeak').textContent = s.topLeak;
    $('verdictPlanList').innerHTML = s.plan.map((item, i) => `<div class="verdict-plan-item"><strong>${i + 1}.</strong> ${item}</div>`).join('');
    $('evalCompleteModal').classList.remove('hidden');

    if (speakAuto && window.VoiceCoach?.hasKey()) {
      runVoiceCoach('evalReport', s.mentalityNote, true, '', {
        mentality: s.mentality,
        elo: s.estimatedElo,
        accuracy: s.avgAccuracy,
        strength: s.topStrength,
        leak: s.topLeak,
        planText: s.plan.join(' ')
      });
    }
  }

  function renderEvalGraph(evals, keyMistakes = []) {
    const svg = $('reportEvalGraph');
    if (!evals.length) {
      svg.innerHTML = `<line x1="0" y1="44" x2="320" y2="44" stroke="#555" stroke-dasharray="4 4"/>`;
      return;
    }
    const coords = evals.map((cp, i) => {
      const x = evals.length === 1 ? 160 : (i / (evals.length - 1)) * 320;
      const clamped = Math.max(-700, Math.min(700, cp));
      const y = 44 - (clamped / 700) * 38;
      return { x, y };
    });
    const pts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`);
    const area = `0,44 ${pts.join(' ')} 320,44`;
    const dots = (keyMistakes || []).map((m, idx) => {
      const pt = coords[Math.min(coords.length - 1, Math.max(0, m.index ?? 0))];
      if (!pt) return '';
      const fill = m.loss >= 200 || m.isMateLoss ? '#ef6360' : '#f7c631';
      return `<circle class="eval-graph-dot" data-mkidx="${idx}" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.8" fill="${fill}"><title>Move ${m.moveNum}: ${m.playedPlain}</title></circle>`;
    }).join('');

    svg.innerHTML = `
      <defs>
        <clipPath id="evClipTop"><rect x="0" y="0" width="320" height="44"/></clipPath>
        <clipPath id="evClipBot"><rect x="0" y="44" width="320" height="44"/></clipPath>
      </defs>
      <polygon points="${area}" fill="rgba(240, 244, 232, 0.34)" clip-path="url(#evClipTop)"/>
      <polygon points="${area}" fill="rgba(224, 90, 86, 0.28)" clip-path="url(#evClipBot)"/>
      <line x1="0" y1="44" x2="320" y2="44" stroke="#57534d" stroke-width="1" stroke-dasharray="3 3"/>
      <polyline points="${pts.join(' ')}" fill="none" stroke="#81b64c" stroke-width="2.4" stroke-linejoin="round"/>
      ${dots}
    `;
    svg.querySelectorAll('.eval-graph-dot').forEach((dot) => {
      dot.addEventListener('click', () => startMistakeQueueAt(parseInt(dot.dataset.mkidx, 10) || 0));
    });
  }

  async function runCoachScan(showArrows = true) {
    const s = displayedState();
    setCoachCard('Analyzing', 'Deep Engine Scan...', 'Searching PV lines and tactical motifs...');
    const res = await workerCall('analyze', { fen: E.toFen(s), depth: 3, timeBudgetMs: 320 });
    if (!res) return;
    latestAnalysis = res;
    if (showArrows && res.candidates.length) {
      arrows = res.candidates.slice(0, 2).map((c, i) => ({
        from: c.move.from,
        to: c.move.to,
        color: i === 0 ? 'rgba(129, 182, 76, 0.92)' : 'rgba(247, 198, 49, 0.68)'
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
    setShowLineBar(E.toFen(s), res.pv);

    // Update Review tab Top 3 Lines list
    if ($('pvLinesList')) {
      $('analyzerMeta').textContent = `Depth ${res.depthReached} • ${res.nodes.toLocaleString()} nodes • Tap any line to replay`;
      $('pvLinesList').innerHTML = res.candidates.map((c, i) => `
        <div class="pv-row" data-pvi="${i}">
          <span class="pv-eval">${E.formatEval(c.evalCp)}</span>
          <span class="pv-line">${(c.pvSan || [c.san]).join(' ')}</span>
          <span class="mono">▶</span>
        </div>
      `).join('');
      $('pvLinesList').querySelectorAll('.pv-row').forEach((el) => {
        el.addEventListener('click', () => {
          const cand = res.candidates[parseInt(el.dataset.pvi, 10)];
          if (cand) playShowLine(E.toFen(s), cand.pv || [cand.uci]);
        });
      });
    }
    renderBoard();
  }

  function resetGame(opts = {}) {
    stopShowLine();
    if (!opts.keepVoice) window.VoiceCoach?.stopAudio?.();
    gameEpoch += 1;
    playerEvalSeq += 1;
    playerCommentUrgent = false;
    gamePlayerTimes = [];
    gameFastMoves = 0;
    gameBlunders = 0;
    castleCelebrated = false;
    castleNudgeShown = false;
    mistakeHintSq = -1;
    skipNextSlide = false;
    state = E.parseFen(E.START_FEN);
    history = [];
    positionCounts = new Map([[E.positionKey(state), 1]]);
    viewIndex = -1;
    selectedSq = -1;
    lastMove = null;
    latestAnalysis = null;
    currentThreat = null;
    arrows = [];
    botThinking = false;
    gameEnded = false;
    pendingBlunderMove = null;
    flipped = settings.playerSide === 'b';
    resetClocks();
    updateAccuracyStats();
    updateEvalProgressUi();
    setShowLineBar('', []);

    const p = B.load();
    const isEval = tab === 'play' && p.evaluation && p.evaluation.active;
    const evalCfg = isEval ? B.getEvalGameConfig(p) : null;
    if (isEval && evalCfg) {
      const startGuide = evalCfg.side === 'w'
        ? "We're White, so we start! Take the center first — push your king's pawn from e2 to e4 (green arrow) to open lines for your queen and bishop."
        : 'I play first as White. Stay calm, watch the center, and fight back with your e- or d-pawn.';
      setCoachCard(`Eval ${evalCfg.gameNum}/3`, `${evalCfg.short} • ${evalCfg.timerLabel}`, startGuide, 'grade-book');
      if (evalCfg.side === 'w') showTeachingArrowFromUci('e2e4');
    } else if (opts.session) {
      const startTip = settings.playerSide === 'w' ? " We're White — push e2 to e4 (green arrow) to take the center first!" : '';
      setCoachCard(getCoachName(), opts.session.title, `${opts.session.subtitle}${startTip}`, 'grade-book');
      if (settings.playerSide === 'w') showTeachingArrowFromUci('e2e4');
    } else {
      const startGuide = buildBeforeMoveGuide(state, 0);
      setCoachCard(startGuide.badge, startGuide.title, startGuide.text, startGuide.cls);
      if (settings.playerSide === 'w' && history.length === 0) showTeachingArrowFromUci('e2e4');
    }
    renderBoard();

    if (opts.speakWelcome && window.VoiceCoach?.hasKey() && window.VoiceCoach.getPrefs().autoSpeak) {
      runVoiceCoach('welcome', '', true, '', {
        evalGameNum: evalCfg ? evalCfg.gameNum : 0,
        evalTheme: evalCfg ? evalCfg.voice : (opts.session?.voiceGoal || '')
      });
    }

    if (tab === 'play' && settings.playerSide === 'b') {
      const epoch = gameEpoch;
      botThinking = true;
      setTimeout(async () => {
        const res = await workerCall('adaptiveMove', { fen: E.toFen(state), profile: B.load() });
        botThinking = false;
        if (epoch !== gameEpoch) return;
        if (res && res.uci) {
          const mv = E.findMoveByUci(state, res.uci);
          if (mv) commitMove(mv, true, 0);
        }
      }, 320);
    }
  }

  // --- TRAIN: PUZZLES (Adaptive + Multi-move Mate in 2) ---
  function loadPuzzle(idx) {
    stopShowLine();
    gameEpoch += 1;
    gameEnded = false;
    botThinking = false;
    mistakeHintSq = -1;
    activeMistakeReplay = null;
    if (!PUZZLES.length) return;
    puzzleIdx = (idx + PUZZLES.length) % PUZZLES.length;
    puzzleStep = 0;
    puzzleSolved = false;
    const p = PUZZLES[puzzleIdx];
    state = E.parseFen(p.fen);
    history = [];
    viewIndex = -1;
    selectedSq = -1;
    lastMove = null;
    latestAnalysis = null;
    arrows = [];
    currentThreat = null;
    flipped = state.turn === 'b';
    setShowLineBar('', []);
    $('puzzleThemeBadge').textContent = `${p.theme} • ${p.elo || 900}`;
    $('puzzleStreakBadge').textContent = `Streak: ${puzzleStreak} 🔥`;
    $('puzzleTitle').textContent = p.title;
    $('puzzleStatus').textContent = `${state.turn === 'w' ? 'White' : 'Black'} to move — find the best tactic!`;
    $('btnPuzzleShowAnswer')?.classList.add('hidden');
    $('btnNextPuzzle').textContent = 'Next Puzzle →';
    setCoachCard('Puzzle', p.title, 'Look for Checks, Captures, and Threats first.');
    renderBoard();
  }

  function loadMistakeReplay(mistake, queuePos = -1, queueTotal = 0) {
    stopShowLine();
    gameEpoch += 1;
    gameEnded = false;
    botThinking = false;
    mistakeHintSq = -1;
    tab = 'train';
    trainMode = 'puzzles';
    syncNavUi();
    syncTrainSubUi();
    activeMistakeReplay = mistake;
    mistakeWrongTries = 0;
    puzzleSolved = false;
    state = E.parseFen(mistake.fen);
    history = [];
    viewIndex = -1;
    selectedSq = -1;
    lastMove = null;
    latestAnalysis = null;
    arrows = [];
    currentThreat = null;
    flipped = state.turn === 'b';
    const isQueue = queuePos >= 0 && queueTotal > 0;
    const playedDisp = mistake.playedPlain || humanizeChessText(mistake.playedSan);
    $('puzzleThemeBadge').textContent = isQueue
      ? `Mistake ${queuePos + 1}/${queueTotal} • ${mistake.categoryLabel}`
      : `Vault • ${mistake.categoryLabel}`;
    $('puzzleStreakBadge').textContent = mistake.moveNum
      ? `Move ${mistake.moveNum}: ${playedDisp}`
      : `Played: ${playedDisp}`;
    $('puzzleTitle').textContent = isQueue ? 'Fix Your Real Game' : 'Fix Your Mistake';
    $('puzzleStatus').textContent = `You played ${playedDisp}. Find the stronger move yourself!`;
    $('btnPuzzleShowAnswer')?.classList.add('hidden');
    $('btnAiNextStep')?.classList.add('hidden');
    $('btnNextPuzzle').textContent = isQueue && queuePos + 1 < queueTotal
      ? `Skip to ${queuePos + 2}/${queueTotal} →`
      : 'Next Puzzle →';
    setShowLineBar('', []);
    const startMsg = mistake.clue
      ? `Don't peek yet — think! Goal: ${mistake.clue.toLowerCase().replace(/^./, (c) => c.toUpperCase())}`
      : `You played ${playedDisp}. Scan checks, captures, and threats to find a stronger move.`;
    setCoachCard(isQueue ? `Replay ${queuePos + 1}/${queueTotal}` : 'Replay', 'Find the Better Move', startMsg, 'grade-mistake', true);
    renderBoard();
  }

  function handlePuzzleMove(move) {
    if (puzzleSolved) return;
    const uci = E.toUci(move);

    if (activeMistakeReplay) {
      const testAfter = E.applyMoveRaw(state, move);
      const isAltMate = E.isInCheck(testAfter, testAfter.turn) && E.legalMoves(testAfter).length === 0;
      if (uci === activeMistakeReplay.bestUci || isAltMate) {
        const solved = activeMistakeReplay;
        const solvedFen = solved.fen;
        puzzleSolved = true;
        mistakeHintSq = -1;
        state = testAfter;
        lastMove = move; arriveSq = move.to; selectedSq = -1;
        arrows = [{ from: move.from, to: move.to, color: 'rgba(129, 182, 76, 0.92)' }];
        playSound('win');
        const vaultId = solved.vaultId || ((solved.id && !String(solved.id).startsWith('gm_') && !String(solved.id).startsWith('tp_')) ? solved.id : '');
        if (vaultId) {
          B.recordMistakeReview(vaultId, true);
        }
        const bestDisp = isAltMate ? humanizeChessText(E.toSan(E.parseFen(solvedFen), move)) : (solved.bestPlain || humanizeChessText(solved.bestSan));
        const isMateDrop = solved.isMateLoss || (solved.loss >= 50000);
        const dropTxt = isMateDrop
          ? ' (avoids forced checkmate!)'
          : solved.loss ? ` (saves ~${(solved.loss / 100).toFixed(1)} pawns!)` : '';
        $('puzzleStatus').textContent = `✅ Nailed it! ${bestDisp}${dropTxt}`;
        setCoachCard('★ Fixed!', `${bestDisp} — nice find!`, isAltMate ? 'Checkmate found! Even better than surviving.' : solved.reason, 'grade-best');
        $('btnPuzzleShowAnswer')?.classList.add('hidden');
        if (!isAltMate && solved.pv?.length) {
          setShowLineBar(solvedFen, solved.pv, 'See Line');
        }

        const hasNextInQueue = mistakeQueue.length > 0 && mistakeQueueIdx + 1 < mistakeQueue.length;
        if (hasNextInQueue) {
          $('btnNextPuzzle').textContent = `Next Mistake (${mistakeQueueIdx + 2}/${mistakeQueue.length}) →`;
          $('btnAiNextStep').classList.add('hidden');
        } else {
          $('btnNextPuzzle').textContent = 'Next Puzzle →';
          $('btnAiNextStep').textContent = mistakeQueue.length > 1
            ? `All ${mistakeQueue.length} Fixed! Continue →`
            : 'Continue with Coach →';
          $('btnAiNextStep').classList.remove('hidden');
          mistakeQueue = [];
        }
        activeMistakeReplay = null;
        renderBoard();
      } else {
        mistakeWrongTries += 1;
        selectedSq = -1;
        playSound('error');
        const vaultId = activeMistakeReplay.vaultId || ((activeMistakeReplay.id && !String(activeMistakeReplay.id).startsWith('gm_') && !String(activeMistakeReplay.id).startsWith('tp_')) ? activeMistakeReplay.id : '');
        if (vaultId) {
          B.recordMistakeReview(vaultId, false);
        }
        const bestMv = E.findMoveByUci(E.parseFen(activeMistakeReplay.fen), activeMistakeReplay.bestUci);
        if (mistakeWrongTries === 1) {
          mistakeHintSq = -1;
          const hint = activeMistakeReplay.clue || 'Scan checks, captures, and threats first.';
          $('puzzleStatus').textContent = `Not quite — clue: ${hint}`;
          setCoachCard('Try Again (1)', 'Think deeper', hint, 'grade-inacc');
        } else if (mistakeWrongTries === 2) {
          mistakeHintSq = bestMv ? bestMv.from : -1;
          const pClue = activeMistakeReplay.pieceClue || 'Watch the glowing gold piece — find its best square!';
          $('puzzleStatus').textContent = `Hint: ${pClue}`;
          setCoachCard('Hint (2)', 'Almost there', `${pClue} Or tap Show Move below.`, 'grade-inacc');
          $('btnPuzzleShowAnswer')?.classList.remove('hidden');
        } else {
          mistakeHintSq = -1;
          if (bestMv) arrows = [{ from: bestMv.from, to: bestMv.to, color: 'rgba(129, 182, 76, 0.92)' }];
          const bestDisp = activeMistakeReplay.bestPlain || humanizeChessText(activeMistakeReplay.bestSan);
          $('puzzleStatus').textContent = `Follow the green arrow: play ${bestDisp}!`;
          setCoachCard('Show Answer', `Play ${bestDisp}`, activeMistakeReplay.reason, 'grade-book');
          $('btnPuzzleShowAnswer')?.classList.remove('hidden');
        }
        renderBoard();
      }
      return;
    }

    const p = PUZZLES[puzzleIdx];
    if (p.solution[puzzleStep] === uci) {
      state = E.applyMoveRaw(state, move);
      lastMove = move; arriveSq = move.to; selectedSq = -1;
      puzzleStep += 1;

      if (puzzleStep >= p.solution.length) {
        puzzleSolved = true;
        puzzleStreak += 1;
        if (!solvedPuzzleIds.includes(p.id)) solvedPuzzleIds.push(p.id);
        arrows = [{ from: move.from, to: move.to, color: 'rgba(129, 182, 76, 0.92)' }];
        playSound('win');
        B.recordPuzzleResult(true, p.theme, p.elo || 950);
        $('puzzleStreakBadge').textContent = `Streak: ${puzzleStreak} 🔥`;
        $('puzzleStatus').textContent = '✅ Solved! ' + p.explanation;
        setCoachCard('★ Solved', 'Nice tactic!', p.explanation, 'grade-best');
        $('btnAiNextStep').textContent = 'Continue with Coach →';
        $('btnAiNextStep').classList.remove('hidden');
        savePersisted();
        renderBoard();
      } else {
        // Multi-move puzzle auto-plays forced opponent reply!
        playSound('move');
        renderBoard();
        const replyUci = p.solution[puzzleStep];
        setTimeout(() => {
          const reply = E.findMoveByUci(state, replyUci);
          if (reply) {
            state = E.applyMoveRaw(state, reply);
            lastMove = reply; arriveSq = reply.to;
            puzzleStep += 1;
            playSound('move');
            $('puzzleStatus').textContent = 'Good! Now finish the combination!';
            renderBoard();
          }
        }, 420);
      }
    } else {
      puzzleStreak = 0;
      selectedSq = -1;
      playSound('error');
      B.recordPuzzleResult(false, p.theme, p.elo || 950);
      $('puzzleStreakBadge').textContent = `Streak: 0`;
      $('puzzleStatus').textContent = 'Not quite! Tap Clue or scan Checks & Captures.';
      setCoachCard('Try Again', 'Missed it', p.hint, 'grade-inacc');
      savePersisted();
      renderBoard();
    }
  }

  // --- TRAIN: OPENINGS ---
  function renderOpeningsList() {
    const p = B.load();
    $('openingsList').innerHTML = OPENINGS.map((op) => {
      const m = p.openingMastery?.[op.id]?.mastered || 0;
      const isActive = activeOpening?.id === op.id;
      return `<div class="catalog-item ${isActive ? 'active' : ''}" data-oid="${op.id}">
        <div class="catalog-meta">
          <div class="catalog-title">${op.side === 'w' ? '♙' : '♟'} ${op.name}</div>
          <div class="catalog-sub">${op.summary}</div>
        </div>
        <span class="coach-badge ${m > 0 ? 'grade-best' : 'grade-great'}">${m > 0 ? `${m}x ✓` : op.level}</span>
      </div>`;
    }).join('');
    $('openingsList').querySelectorAll('.catalog-item').forEach((el) => {
      el.addEventListener('click', () => startOpeningDrill(OPENINGS.find((o) => o.id === el.dataset.oid)));
    });
  }

  function startOpeningDrill(op) {
    if (!op) return;
    stopShowLine();
    activeOpening = op;
    openingStep = 0;
    state = E.parseFen(E.START_FEN);
    history = [];
    viewIndex = -1;
    selectedSq = -1;
    lastMove = null;
    latestAnalysis = null;
    currentThreat = null;
    flipped = op.side === 'b';
    renderOpeningsList();
    advanceOpeningAuto();
  }

  function advanceOpeningAuto() {
    if (!activeOpening) return;
    if (openingStep >= activeOpening.steps.length) {
      B.recordOpeningComplete(activeOpening.id);
      playSound('win');
      $('openingStepLabel').textContent = 'Complete!';
      $('openingCoachNote').textContent = `✅ You mastered the ${activeOpening.name} core setup!`;
      const doneMsg = `You just learned the ${activeOpening.name}! Center pawn, knight, bishop aimed at f7, and solid backup. Ready to play it in a real game?`;
      setCoachCard('★ Mastered', activeOpening.name, doneMsg, 'grade-best');
      $('btnAiNextStep').textContent = 'Continue with Coach →';
      $('btnAiNextStep').classList.remove('hidden');
      renderOpeningsList();
      arrows = [];
      renderBoard();
      return;
    }
    const step = activeOpening.steps[openingStep];
    const humanSan = humanizeChessText(step.san);
    $('openingStepLabel').textContent = `Step ${openingStep + 1}/${activeOpening.steps.length}`;
    if (step.opponent) {
      $('openingCoachNote').textContent = step.note;
      setTimeout(() => {
        const m = E.findMoveByUci(state, step.uci);
        if (m) {
          state = E.applyMoveRaw(state, m);
          lastMove = m; arriveSq = m.to; openingStep++;
          playSound('move');
          renderBoard();
          advanceOpeningAuto();
        }
      }, 450);
    } else {
      const m = E.findMoveByUci(state, step.uci);
      arrows = m ? [{ from: m.from, to: m.to, color: 'rgba(129, 182, 76, 0.90)' }] : [];
      $('openingCoachNote').textContent = `Play ${humanSan}: ${step.note}`;
      setCoachCard('Best Opening', `${activeOpening.name}: play ${humanSan}`, step.note, 'grade-book');
      renderBoard();
    }
  }

  function handleOpeningMove(move) {
    if (!activeOpening || openingStep >= activeOpening.steps.length) return;
    const step = activeOpening.steps[openingStep];
    if (E.toUci(move) === step.uci) {
      state = E.applyMoveRaw(state, move);
      lastMove = move; arriveSq = move.to; selectedSq = -1; arrows = [];
      openingStep++;
      playSound('move');
      renderBoard();
      advanceOpeningAuto();
    } else {
      const humanSan = humanizeChessText(step.san);
      const m = E.findMoveByUci(state, step.uci);
      arrows = m ? [{ from: m.from, to: m.to, color: 'rgba(129, 182, 76, 0.90)' }] : [];
      selectedSq = -1;
      playSound('error');
      setCoachCard('Try Again', `Play ${humanSan}`, `${step.note} Follow the green arrow!`, 'grade-inacc');
      renderBoard();
    }
  }

  // --- TRAIN: ENDGAMES ---
  function renderEndgamesList() {
    const p = B.load();
    const doneCount = ENDGAMES.filter((eg) => p.endgameDone?.[eg.id]).length;
    $('endgameMasteredLabel').textContent = `${doneCount}/${ENDGAMES.length}`;
    $('endgamesList').innerHTML = ENDGAMES.map((eg) => {
      const done = !!p.endgameDone?.[eg.id];
      const active = activeEndgame?.id === eg.id;
      return `<div class="catalog-item ${active ? 'active' : ''}" data-eid="${eg.id}">
        <div class="catalog-meta">
          <div class="catalog-title">${done ? '✅ ' : '♟ '}${eg.title}</div>
          <div class="catalog-sub">${eg.tip}</div>
        </div>
        <span class="coach-badge ${done ? 'grade-best' : 'grade-great'}">${eg.goal}</span>
      </div>`;
    }).join('');
    $('endgamesList').querySelectorAll('.catalog-item').forEach((el) => {
      el.addEventListener('click', () => startEndgameDrill(ENDGAMES.find((x) => x.id === el.dataset.eid)));
    });
  }

  function startEndgameDrill(eg) {
    if (!eg) return;
    stopShowLine();
    activeEndgame = eg;
    state = E.parseFen(eg.fen);
    history = [];
    positionCounts = new Map([[E.positionKey(state), 1]]);
    viewIndex = -1;
    selectedSq = -1;
    lastMove = null;
    arrows = [];
    currentThreat = null;
    gameEnded = false;
    flipped = false;
    $('endgameTipNote').textContent = eg.tip;
    setCoachCard('Endgame', eg.title, eg.tip, 'grade-great');
    renderEndgamesList();
    renderBoard();
  }

  // --- TRAIN: COORDINATE VISION SPEED DRILL ---
  function nextVisionTarget() {
    visionTargetSq = Math.floor(Math.random() * 64);
    $('visionTargetPrompt').textContent = E.sqName(visionTargetSq);
  }

  function stopVisionDrill() {
    visionRunning = false;
    if (visionInterval) { clearInterval(visionInterval); visionInterval = null; }
    $('visionBanner').classList.add('hidden');
    $('btnStartVision').textContent = '▶ Start 30s Drill';
  }

  function startVisionDrill() {
    stopVisionDrill();
    visionRunning = true;
    visionScore = 0;
    visionAttempts = 0;
    visionTimeLeft = 30;
    $('visionScoreVal').textContent = '0';
    $('visionTimerText').textContent = '30s';
    $('visionStatus').textContent = 'Tap the named square as fast as you can!';
    $('btnStartVision').textContent = 'Stop Drill';
    $('visionBanner').classList.remove('hidden');
    nextVisionTarget();
    renderBoard();
    visionInterval = setInterval(() => {
      visionTimeLeft -= 1;
      $('visionTimerText').textContent = `${visionTimeLeft}s`;
      if (visionTimeLeft <= 5 && visionTimeLeft > 0) playSound('tick');
      if (visionTimeLeft <= 0) {
        stopVisionDrill();
        const acc = visionAttempts ? Math.round((visionScore / visionAttempts) * 100) : 0;
        const p = B.recordVisionScore(visionScore, acc);
        $('visionBestVal').textContent = p.visionBest;
        $('visionStatus').textContent = `Time! You hit ${visionScore} squares (${acc}% accuracy). Best: ${p.visionBest}`;
        playSound('win');
      }
      updateClockDom();
    }, 1000);
  }

  function handleVisionSquareTap(idx, sqEl) {
    if (!visionRunning) return;
    visionAttempts += 1;
    if (idx === visionTargetSq) {
      visionScore += 1;
      sqEl.classList.add('vision-hit-flash');
      playSound('move');
      $('visionScoreVal').textContent = visionScore;
      nextVisionTarget();
    } else {
      sqEl.classList.add('vision-miss-flash');
      playSound('error');
    }
    setTimeout(() => sqEl.classList.remove('vision-hit-flash', 'vision-miss-flash'), 300);
  }

  // --- COACH DASHBOARD ---
  function renderCoachDashboard() {
    const p = B.load();
    const rank = B.getRank(p);
    $('coachEloVal').textContent = p.elo;
    $('coachStatusLabel').textContent = p.calibrated ? 'ADAPTIVE RATING' : 'CALIBRATING RATING';
    $('coachCalibrationText').textContent = `${p.movesAnalyzed} moves • ${p.placementDone} puzzles • ${p.gamesPlayed} games`;
    $('coachRankBadge').textContent = `${rank.badge} ${rank.name}`;
    $('coachStreakBadge').textContent = `🔥 ${p.daily.streak}d streak`;
    $('coachXpLabel').textContent = rank.next ? `${rank.xp} / ${rank.next.minXp} XP` : `${rank.xp} XP (MAX)`;
    $('coachConfLabel').textContent = `Confidence ${p.eloConfidence}%`;
    $('coachXpFill').style.width = `${rank.pct}%`;

    const missions = B.getDailyMissions(p);
    $('dailyMissionsList').innerHTML = missions.map((m) => `
      <div class="mission-row ${m.done ? 'done' : ''}" data-go="${m.go}">
        <span style="font-size:12.5px; font-weight:700;">${m.done ? '✅' : '○'} ${m.title}</span>
        <span class="mono">${m.progress}/${m.target}</span>
      </div>
    `).join('');
    $('dailyMissionsList').querySelectorAll('.mission-row').forEach((el) => {
      el.addEventListener('click', () => {
        const go = el.dataset.go;
        if (go === 'puzzles') { tab = 'train'; trainMode = 'puzzles'; syncNavUi(); syncTrainSubUi(); loadPuzzle(B.pickNextPuzzle(p, PUZZLES, solvedPuzzleIds)); }
        else if (go === 'vision') { tab = 'train'; trainMode = 'vision'; syncNavUi(); syncTrainSubUi(); renderBoard(); }
        else if (go === 'mistakes') { const m = B.getDueMistakes(p)[0]; if (m) loadMistakeReplay(m); }
        else { switchTab('play'); }
      });
    });

    const labels = [
      ['tactics', 'Tactics'],
      ['opening', 'Openings'],
      ['defense', 'Defense'],
      ['endgame', 'Endgame'],
      ['vision', 'Vision'],
      ['accuracy', 'Accuracy']
    ];
    $('skillBarsList').innerHTML = labels.map(([k, lbl]) => {
      const val = p.skills[k] ?? 50;
      const cls = val < 42 ? 'low' : val < 68 ? 'mid' : '';
      return `<div>
        <div class="skill-head"><span>${lbl}</span><span>${val}/100</span></div>
        <div class="skill-track"><div class="skill-fill ${cls}" style="width:${val}%"></div></div>
      </div>`;
    }).join('');

    const weakest = B.getWeakestArea(p);
    const habit = B.getTopHabit(p);
    $('planFocusBadge').textContent = habit ? `Habit: ${habit.label}` : `Focus: ${weakest.title}`;
    $('planHabitCount').textContent = habit ? `${habit.count}× spotted` : `${p.movesAnalyzed} moves`;
    $('planTitle').textContent = weakest.title;
    $('planBody').textContent = habit ? `${habit.advice} ${weakest.plan}` : weakest.plan;
    $('speedInsightText').textContent = B.getSpeedInsight(p);

    const due = B.getDueMistakes(p);
    $('mistakesCountLabel').textContent = `${due.length} due • ${p.mistakes.length} total`;
    const evalCard = $('evalSummaryCard');
    if (evalCard) {
      const doneEval = !!(p.evaluation && p.evaluation.completed && (p.evaluation.games?.length || 0) > 0);
      evalCard.classList.toggle('hidden', !doneEval);
      if (doneEval) {
        const es = B.getEvaluationSummary(p);
        $('evalCardMentality').textContent = `${es.mentality} • ~${es.estimatedElo}`;
        $('evalCardBody').textContent = `${es.wins}W/${es.draws}D/${es.losses}L • Avg Acc ${es.avgAccuracy}% • Avg Pace ${es.avgMoveSec}s. Strength: ${es.topStrength}. Top leak: ${es.topLeak}.`;
      }
    }
    const mList = $('mistakesList');
    if (!p.mistakes.length) {
      mList.innerHTML = `<div class="card-text-light" style="font-style:italic; margin-top:6px;">No mistakes saved yet — play a game and I'll catch every blunder for spaced review!</div>`;
    } else {
      mList.innerHTML = p.mistakes.slice(0, 10).map((m) => `
        <div class="mistake-item ${m.mastered ? 'mastered' : ''}">
          <div class="mistake-meta">
            <div class="mistake-title">${m.mastered ? '✅ ' : '⚠ '}${m.categoryLabel} (${m.playedPlain || humanizeChessText(m.playedSan)})${m.isMateLoss ? ' • Mate!' : ''}</div>
            <div class="mistake-sub">${m.reason}${m.intervalDays ? ` • Next in ${m.intervalDays}d` : ''}</div>
          </div>
          <button class="pill-btn ${m.mastered ? '' : 'emerald'}" data-mid="${m.id}">${m.mastered ? 'Replay' : 'Fix'}</button>
        </div>
      `).join('');
      mList.querySelectorAll('button[data-mid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = p.mistakes.find((x) => x.id === btn.dataset.mid);
          if (item) loadMistakeReplay(item);
        });
      });
    }

    $('gamesCountLabel').textContent = `${p.games.length} saved`;
    const gList = $('gameHistoryList');
    if (!p.games.length) {
      gList.innerHTML = `<div class="card-text-light" style="font-style:italic; margin-top:6px;">Finish an Adaptive AI game to see your momentum graph & turning point here.</div>`;
    } else {
      gList.innerHTML = p.games.slice(0, 8).map((g, i) => `
        <div class="mistake-item" data-gi="${i}" style="cursor:pointer;">
          <div class="mistake-meta">
            <div class="mistake-title">${g.result === 'win' ? '🏆 Win' : g.result === 'draw' ? '🤝 Draw' : '📘 Loss'} • ${g.opening}</div>
            <div class="mistake-sub">${g.moves} moves • Acc ${g.accuracy}% • Perf ${g.perfRating}</div>
          </div>
          <span class="mono">Report ›</span>
        </div>
      `).join('');
      gList.querySelectorAll('[data-gi]').forEach((el) => {
        el.addEventListener('click', () => showGameReport(p.games[parseInt(el.dataset.gi, 10)], 'Saved Game'));
      });
    }
  }

  // Tab & UI Sync (v6.0 pure AI Director mode)
  function syncNavUi() {
    const inDrawer = tab === 'settings' || tab === 'coach';
    $('boardWorkspace').classList.toggle('hidden', inDrawer);
    $('coachView').classList.toggle('hidden', tab !== 'coach');
    $('settingsView').classList.toggle('hidden', tab !== 'settings');
    $('drawerBackBar').classList.toggle('hidden', !inDrawer);
    $('trainSegTabs').classList.add('hidden');
    $('playStatsCard').classList.add('hidden');
    $('analyzeCard').classList.toggle('hidden', tab !== 'analyze');
    $('coachCard').classList.toggle('hidden', tab === 'train' && trainMode === 'vision');
    $('movesScroll').classList.toggle('hidden', tab === 'train' || inDrawer);
    $('btnVisionToggle').classList.add('hidden');
    $('btnResignGame').classList.toggle('hidden', !(tab === 'play' && history.length > 0 && !gameEnded));
    const dCoach = $('btnDrawerCoachTab');
    const dSett = $('btnDrawerSettingsTab');
    if (dCoach) dCoach.classList.toggle('emerald', tab === 'coach');
    if (dSett) dSett.classList.toggle('emerald', tab === 'settings');
    updateEvalProgressUi();
  }

  function syncTrainSubUi() {
    $('puzzleCard').classList.toggle('hidden', !(tab === 'train' && trainMode === 'puzzles'));
    $('openingsCard').classList.toggle('hidden', !(tab === 'train' && trainMode === 'openings'));
    $('endgamesCard').classList.toggle('hidden', !(tab === 'train' && trainMode === 'endgames'));
    $('visionTrainerCard').classList.toggle('hidden', !(tab === 'train' && trainMode === 'vision'));
    $('coachCard').classList.toggle('hidden', tab === 'train' && trainMode === 'vision');
    $('btnVisionToggle').classList.add('hidden');
    if (trainMode !== 'vision') stopVisionDrill();
    else { arrows = []; currentThreat = null; latestAnalysis = null; setShowLineBar('', []); }
  }

  function switchTab(nextTab) {
    stopShowLine();
    stopVisionDrill();
    gameEpoch += 1;
    tab = nextTab;
    activeMistakeReplay = null;
    syncNavUi();
    syncTrainSubUi();

    if (tab === 'coach') {
      renderCoachDashboard();
    } else if (tab === 'train') {
      if (trainMode === 'puzzles') loadPuzzle(B.pickNextPuzzle(B.load(), PUZZLES, solvedPuzzleIds));
      else if (trainMode === 'openings') { renderOpeningsList(); if (!activeOpening) startOpeningDrill(OPENINGS[0]); }
      else if (trainMode === 'endgames') { renderEndgamesList(); if (!activeEndgame) startEndgameDrill(ENDGAMES[0]); }
      else if (trainMode === 'vision') { $('visionBestVal').textContent = B.load().visionBest || 0; state = E.parseFen(E.START_FEN); renderBoard(); }
    } else if (tab === 'analyze') {
      renderBoard();
      runCoachScan(true);
    } else if (tab === 'play') {
      if (!history.length) resetGame();
      else renderBoard();
    }
  }

  // Zero-Tap Silent Auto-Updater
  function saveReloadSnapshot() {
    try {
      sessionStorage.setItem(SNAPSHOT_KEY, JSON.stringify({
        tab,
        fen: E.toFen(state),
        historyUcis: history.map((h) => h.uci),
        flipped,
        lastMove,
        trainMode,
        playerSide: settings.playerSide,
        timerMode: settings.timerMode,
        clockWhiteMs,
        clockBlackMs
      }));
    } catch (_) {}
  }

  function restoreReloadSnapshot() {
    try {
      const raw = sessionStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return false;
      sessionStorage.removeItem(SNAPSHOT_KEY);
      const snap = JSON.parse(raw);
      if (snap.playerSide) settings.playerSide = snap.playerSide;
      if (snap.timerMode) settings.timerMode = snap.timerMode;
      if (Array.isArray(snap.historyUcis) && snap.historyUcis.length > 0 && (snap.tab === 'play' || !snap.tab)) {
        let cur = E.parseFen(E.START_FEN);
        const rebuilt = [];
        for (const u of snap.historyUcis) {
          const mv = E.findMoveByUci(cur, u);
          if (!mv) break;
          const san = E.toSan(cur, mv);
          const before = E.cloneState(cur);
          cur = E.applyMoveRaw(cur, mv);
          rebuilt.push({
            stateBefore: before,
            move: mv,
            san,
            uci: u,
            isPlayerMove: snap.playerSide === 'both' ? true : before.turn === snap.playerSide,
            grade: null,
            evalCp: E.evaluate(cur),
            moveTimeMs: 0
          });
        }
        if (rebuilt.length) {
          state = cur;
          history = rebuilt;
          positionCounts = new Map();
          let pc = E.parseFen(E.START_FEN);
          positionCounts.set(E.positionKey(pc), 1);
          for (const h of rebuilt) {
            pc = E.applyMoveRaw(pc, h.move);
            const k = E.positionKey(pc);
            positionCounts.set(k, (positionCounts.get(k) || 0) + 1);
          }
          lastMove = rebuilt[rebuilt.length - 1].move;
        }
      } else if (snap.fen && E.validateFen(snap.fen).ok) {
        state = E.parseFen(snap.fen);
      }
      if (typeof snap.flipped === 'boolean') flipped = snap.flipped;
      if (snap.lastMove && !lastMove) lastMove = snap.lastMove;
      if (typeof snap.clockWhiteMs === 'number') clockWhiteMs = snap.clockWhiteMs;
      if (typeof snap.clockBlackMs === 'number') clockBlackMs = snap.clockBlackMs;
      if (snap.trainMode) trainMode = snap.trainMode;
      if (snap.tab && snap.tab !== 'play') { tab = snap.tab; syncNavUi(); syncTrainSubUi(); }
      return (snap.fen && snap.fen !== E.START_FEN) || (history.length > 0) || (snap.tab && snap.tab !== 'play');
    } catch (_) { return false; }
  }

  function applyUpdateAutomatically(label, newBuild) {
    if (autoReloadScheduled) return;
    autoReloadScheduled = true;
    if (newBuild) { try { localStorage.setItem(BUILD_STORAGE_KEY, newBuild); } catch (_) {} }
    saveReloadSnapshot();
    $('updateBannerText').textContent = `Auto-updating to ${label}...`;
    $('updateBanner').classList.remove('hidden');
    setTimeout(() => {
      if (waitingWorker) waitingWorker.postMessage('SKIP_WAITING');
      else window.location.reload();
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
      $('versionLabel').textContent = `v${info.version} • Live AI Coach`;
      const stored = localStorage.getItem(BUILD_STORAGE_KEY);
      if (!stored) {
        localStorage.setItem(BUILD_STORAGE_KEY, info.build);
        if (manual) statusEl.textContent = `Latest version (${label}) active.`;
      } else if (info.build && info.build !== stored) {
        applyUpdateAutomatically(label, info.build);
        return;
      } else if (manual) {
        statusEl.textContent = `Already on latest (${label}).`;
      }
    } catch (_) {
      if (manual) statusEl.textContent = 'Offline — app works fully offline.';
    }
    if (navigator.serviceWorker?.controller) {
      navigator.serviceWorker.getRegistration().then((reg) => reg?.update());
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const hadController = !!navigator.serviceWorker.controller;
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
      if (!hadController || reloaded) return;
      reloaded = true;
      saveReloadSnapshot();
      window.location.reload();
    });
  }

  let lastDirectorKind = '';
  let previousPlayTab = 'play';

  function launchDirectorSession(forcedLastKind = null, keepVoice = false) {
    window.VoiceCoach?.unlockAudio?.();
    const p = B.load();
    const session = B.pickNextSession(p, forcedLastKind !== null ? forcedLastKind : lastDirectorKind);
    lastDirectorKind = (session.kind === 'evalGame' || session.kind === 'game') ? 'game' : session.kind;
    $('btnAiNextStep').classList.add('hidden');

    if (session.kind === 'evalGame' || session.kind === 'game') {
      settings.timerMode = session.timerMode;
      settings.playerSide = session.side;
      settings.threatArrow = false;
      savePersisted();
      if ($('timerModeSelect')) $('timerModeSelect').value = session.timerMode;
      if ($('playerSideSelect')) $('playerSideSelect').value = session.side;
      if ($('toggleThreat')) $('toggleThreat').checked = false;
      tab = 'play';
      syncNavUi();
      syncTrainSubUi();
      resetGame({ keepVoice, speakWelcome: !keepVoice, session });
    } else if (session.kind === 'mistake' && session.mistake) {
      loadMistakeReplay(session.mistake);
      setCoachCard(getCoachName(), session.title, session.subtitle);
    } else if (session.kind === 'opening') {
      tab = 'train'; trainMode = 'openings';
      syncNavUi(); syncTrainSubUi();
      renderOpeningsList();
      startOpeningDrill(OPENINGS[p.gamesPlayed % OPENINGS.length]);
    } else if (session.kind === 'endgame') {
      tab = 'train'; trainMode = 'endgames';
      syncNavUi(); syncTrainSubUi();
      renderEndgamesList();
      startEndgameDrill(ENDGAMES[p.gamesPlayed % ENDGAMES.length]);
    } else {
      tab = 'train'; trainMode = 'puzzles';
      syncNavUi(); syncTrainSubUi();
      loadPuzzle(B.pickNextPuzzle(p, PUZZLES, solvedPuzzleIds));
    }
  }

  function startEvaluationFlow() {
    window.VoiceCoach?.unlockAudio?.();
    B.startEvaluation();
    $('evalWelcomeScreen').classList.add('hidden');
    const keepVoice = window.VoiceCoach?.isSpeaking?.() || window.VoiceCoach?.getPhase?.() === 'thinking';
    launchDirectorSession('', keepVoice);
  }

  function wireEvents() {
    // Global first-gesture audio unlock so Android Chrome permits async auto-speak
    const unlockOnce = () => { window.VoiceCoach?.unlockAudio?.(); };
    document.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
    document.addEventListener('click', unlockOnce, { once: true, passive: true });

    // Subtle single gear drawer navigation
    $('btnOpenDrawer').addEventListener('click', () => {
      if (tab !== 'coach' && tab !== 'settings') previousPlayTab = tab;
      switchTab('coach');
    });
    $('btnBackToCoach').addEventListener('click', () => {
      switchTab(previousPlayTab || 'play');
    });
    $('btnDrawerCoachTab').addEventListener('click', () => switchTab('coach'));
    $('btnDrawerSettingsTab').addEventListener('click', () => switchTab('settings'));
    $('btnAiNextStep').addEventListener('click', () => launchDirectorSession());

    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        trainMode = btn.dataset.train;
        syncTrainSubUi();
        if (trainMode === 'puzzles') loadPuzzle(B.pickNextPuzzle(B.load(), PUZZLES, solvedPuzzleIds));
        else if (trainMode === 'openings') { renderOpeningsList(); if (!activeOpening) startOpeningDrill(OPENINGS[0]); }
        else if (trainMode === 'endgames') { renderEndgamesList(); if (!activeEndgame) startEndgameDrill(ENDGAMES[0]); }
        else if (trainMode === 'vision') { $('visionBestVal').textContent = B.load().visionBest || 0; state = E.parseFen(E.START_FEN); renderBoard(); }
      });
    });

    const syncPills = () => {
      $('btnVisionToggle').classList.toggle('active', settings.vision);
      $('toggleVisionSettings').checked = settings.vision;
      $('toggleThreat').checked = settings.threatArrow;
    };
    syncPills();

    $('btnVisionToggle').addEventListener('click', () => {
      settings.vision = !settings.vision;
      savePersisted(); syncPills(); renderBoard();
      if (settings.vision) setCoachCard('X-Ray ON', settings.visionMode === 'hanging' ? 'True Hanging Pieces' : 'All Attacked Pieces', 'Red highlights your vulnerable pieces. Gold highlights enemy targets.');
    });

    $('btnNewGameTop').addEventListener('click', () => launchDirectorSession());
    $('btnResignGame').addEventListener('click', () => finishGame('loss', 'Resigned'));

    $('playerSideSelect').value = settings.playerSide;
    $('playerSideSelect').addEventListener('change', (e) => { settings.playerSide = e.target.value; savePersisted(); resetGame({ speakWelcome: true }); });

    $('btnPuzzleHint').addEventListener('click', () => {
      if (activeMistakeReplay) {
        const clue = mistakeWrongTries >= 1
          ? (activeMistakeReplay.pieceClue || activeMistakeReplay.clue)
          : (activeMistakeReplay.clue || activeMistakeReplay.pieceClue);
        $('puzzleStatus').textContent = `💡 Clue: ${clue || 'Scan checks, captures, and threats.'}`;
        $('btnPuzzleShowAnswer')?.classList.remove('hidden');
      } else {
        const hint = PUZZLES[puzzleIdx]?.hint;
        $('puzzleStatus').textContent = `💡 Clue: ${hint}`;
        $('btnPuzzleShowAnswer')?.classList.remove('hidden');
      }
    });
    $('btnPuzzleShowAnswer')?.addEventListener('click', () => {
      let targetUci = '';
      let msg = '';
      if (activeMistakeReplay) {
        targetUci = activeMistakeReplay.bestUci;
        msg = `Follow the green arrow: ${activeMistakeReplay.bestPlain || humanizeChessText(activeMistakeReplay.bestSan)}. ${activeMistakeReplay.reason}`;
      } else {
        const p = PUZZLES[puzzleIdx];
        targetUci = p?.solution?.[puzzleStep] || '';
        msg = p?.explanation || 'Follow the green arrow!';
      }
      const mv = targetUci ? E.findMoveByUci(state, targetUci) : null;
      if (mv) {
        arrows = [{ from: mv.from, to: mv.to, color: 'rgba(129, 182, 76, 0.92)' }];
        $('puzzleStatus').textContent = `Follow the green arrow!`;
        setCoachCard('Show Move', humanizeChessText(E.toSan(state, mv)), msg, 'grade-book');
        renderBoard();
      }
    });
    $('btnNextPuzzle').addEventListener('click', () => {
      if (mistakeQueue.length > 0 && mistakeQueueIdx + 1 < mistakeQueue.length) {
        startMistakeQueueAt(mistakeQueueIdx + 1);
      } else {
        mistakeQueue = [];
        launchDirectorSession('puzzle');
      }
    });
    $('btnStartVision').addEventListener('click', () => (visionRunning ? stopVisionDrill() : startVisionDrill()));

    $('btnLoadFen').addEventListener('click', () => {
      const raw = $('fenInput').value.trim();
      const check = E.validateFen(raw);
      if (!check.ok) {
        setCoachCard('Invalid FEN', 'Check FEN format', check.error, 'grade-blunder', true);
        return;
      }
      gameEpoch += 1;
      state = check.state;
      history = []; viewIndex = -1; lastMove = null; selectedSq = -1; arrows = []; currentThreat = null; latestAnalysis = null;
      runCoachScan(true);
    });
    $('btnCopyFen').addEventListener('click', () => {
      const fen = E.toFen(displayedState());
      navigator.clipboard?.writeText(fen);
      setCoachCard('Copied', 'FEN copied', fen, 'grade-best');
    });
    $('btnCopyPgn').addEventListener('click', () => {
      const pgn = E.exportPgn(history);
      navigator.clipboard?.writeText(pgn);
      setCoachCard('Copied', 'PGN copied', pgn.split('\n').pop() || 'No moves yet', 'grade-best');
    });

    // Blunder Guard modal actions
    $('btnBgRetry').addEventListener('click', () => {
      pendingBlunderMove = null;
      $('blunderGuardModal').classList.add('hidden');
      selectedSq = -1;
      renderBoard();
    });
    $('btnBgProceed').addEventListener('click', () => {
      const pend = pendingBlunderMove;
      pendingBlunderMove = null;
      $('blunderGuardModal').classList.add('hidden');
      if (pend) commitMove(pend.move, false, pend.moveTimeMs);
    });

    // Report modal actions — Replay My 3 Mistakes + 20s Review + AI Director next step
    $('btnGameOverNew').addEventListener('click', () => {
      $('gameOverModal').classList.add('hidden');
      launchDirectorSession();
    });
    $('btnGameOverClose').addEventListener('click', () => $('gameOverModal').classList.add('hidden'));
    $('btnReportVoice')?.addEventListener('click', () => {
      window.VoiceCoach?.unlockAudio?.();
      if (!lastGameReviewText) return;
      if (window.VoiceCoach?.hasKey()) {
        runVoiceCoach('gameOver', lastGameReviewText, false);
      } else {
        $('gameOverText').innerHTML = `${lastGameReviewText}`;
      }
    });
    $('btnReportDrill').addEventListener('click', () => {
      if (mistakeQueue.length) {
        startMistakeQueueAt(0);
        return;
      }
      const tp = reportTurningPoint;
      $('gameOverModal').classList.add('hidden');
      if (tp) {
        loadMistakeReplay(tp);
      }
    });

    // 15-Minute 3-Game Evaluation Welcome & Verdict Actions
    $('btnStartEvaluation').addEventListener('click', startEvaluationFlow);
    $('btnSkipEvaluation').addEventListener('click', () => {
      window.VoiceCoach?.unlockAudio?.();
      B.dismissEvaluation();
      $('evalWelcomeScreen').classList.add('hidden');
      updateEvalProgressUi();
      if (window.VoiceCoach?.hasKey() && window.VoiceCoach.getPrefs().autoSpeak) {
        runVoiceCoach('welcome', '', true);
      }
    });
    $('btnWelcomeVoiceSetup').addEventListener('click', () => openVoiceModal());
    $('btnOpenEvalWelcome').addEventListener('click', () => {
      syncVoiceStatusUi();
      $('evalWelcomeScreen').classList.remove('hidden');
    });
    $('btnReplayEvalVerdict').addEventListener('click', () => {
      window.VoiceCoach?.unlockAudio?.();
      showEvalCompleteModal(B.load(), true);
    });
    $('btnVerdictSpeak').addEventListener('click', () => {
      window.VoiceCoach?.unlockAudio?.();
      const s = B.getEvaluationSummary(B.load());
      runVoiceCoach('evalReport', s.mentalityNote, false, '', {
        mentality: s.mentality,
        elo: s.estimatedElo,
        accuracy: s.avgAccuracy,
        strength: s.topStrength,
        leak: s.topLeak,
        planText: s.plan.join(' ')
      });
    });
    $('btnVerdictTrain').addEventListener('click', () => {
      $('evalCompleteModal').classList.add('hidden');
      $('btnTrainWeakness').click();
    });
    $('btnVerdictClose').addEventListener('click', () => $('evalCompleteModal').classList.add('hidden'));

    // Coach dashboard actions
    $('btnStartPlacement').addEventListener('click', () => {
      tab = 'train'; trainMode = 'puzzles'; syncNavUi(); syncTrainSubUi();
      loadPuzzle(B.pickNextPuzzle(B.load(), PUZZLES, solvedPuzzleIds));
      setCoachCard('Diagnostic', 'Adaptive Placement', 'Solve 5 puzzles to calibrate your exact rating & habits!');
    });
    $('btnTrainWeakness').addEventListener('click', () => {
      const p = B.load();
      const due = B.getDueMistakes(p)[0];
      if (due) return loadMistakeReplay(due);
      const w = B.getWeakestArea(p).key;
      tab = 'train';
      trainMode = w === 'opening' ? 'openings' : w === 'endgame' ? 'endgames' : w === 'vision' ? 'vision' : 'puzzles';
      syncNavUi(); syncTrainSubUi();
      if (trainMode === 'openings') { renderOpeningsList(); startOpeningDrill(OPENINGS[0]); }
      else if (trainMode === 'endgames') { renderEndgamesList(); startEndgameDrill(ENDGAMES[0]); }
      else if (trainMode === 'vision') { $('visionBestVal').textContent = p.visionBest || 0; renderBoard(); }
      else loadPuzzle(B.pickNextPuzzle(p, PUZZLES, solvedPuzzleIds));
    });
    $('btnResetProfile').addEventListener('click', () => { B.resetProfile(); solvedPuzzleIds = []; savePersisted(); renderCoachDashboard(); });

    // Settings controls
    $('toggleBlunderGuard').checked = settings.blunderGuard;
    $('toggleBlunderGuard').addEventListener('change', (e) => { settings.blunderGuard = e.target.checked; savePersisted(); });
    $('toggleThreat').checked = settings.threatArrow;
    $('toggleThreat').addEventListener('change', (e) => { settings.threatArrow = e.target.checked; savePersisted(); syncPills(); renderArrows(); });
    $('toggleVisionSettings').checked = settings.vision;
    $('toggleVisionSettings').addEventListener('change', (e) => { settings.vision = e.target.checked; savePersisted(); syncPills(); renderBoard(); });
    $('toggleStudyMode').checked = settings.studyMode;
    $('toggleStudyMode').addEventListener('change', (e) => { settings.studyMode = e.target.checked; savePersisted(); });
    $('toggleGrading').checked = settings.grading;
    $('toggleGrading').addEventListener('change', (e) => { settings.grading = e.target.checked; savePersisted(); renderBoard(); });
    $('toggleSound').checked = settings.sound;
    $('toggleSound').addEventListener('change', (e) => { settings.sound = e.target.checked; savePersisted(); });
    $('toggleHaptics').checked = settings.haptics;
    $('toggleHaptics').addEventListener('change', (e) => { settings.haptics = e.target.checked; savePersisted(); });
    $('toggleLegalDots').checked = settings.legalDots;
    $('toggleLegalDots').addEventListener('change', (e) => { settings.legalDots = e.target.checked; savePersisted(); renderBoard(); });
    $('visionModeSelect').value = settings.visionMode;
    $('visionModeSelect').addEventListener('change', (e) => { settings.visionMode = e.target.value; savePersisted(); renderBoard(); });
    $('timerModeSelect').value = settings.timerMode;
    $('timerModeSelect').addEventListener('change', (e) => { settings.timerMode = e.target.value; savePersisted(); resetClocks(); });
    $('pieceStyleSelect').value = settings.pieceStyle;
    $('pieceStyleSelect').addEventListener('change', (e) => applyPieceStyle(e.target.value));

    $('themeGrid').innerHTML = THEMES.map((t) =>
      `<button class="theme-swatch" data-theme-id="${t.id}">
        <div class="theme-preview"><div style="background:${t.light}"></div><div style="background:${t.dark}"></div></div>
        <div class="theme-name">${t.name}</div>
      </button>`
    ).join('');
    document.querySelectorAll('.theme-swatch').forEach((el) => {
      el.addEventListener('click', () => applyTheme(el.dataset.themeId));
    });

    $('btnCheckUpdates').addEventListener('click', () => checkForUpdates(true));
    $('btnApplyUpdate').addEventListener('click', () => {
      if (waitingWorker) waitingWorker.postMessage('SKIP_WAITING');
      else window.location.reload();
    });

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
        $('settingsUpdateStatus').textContent = 'Chrome Android: tap ⋮ → "Add to Home screen" or "Install app".';
      }
    };
    $('btnInstallApp').addEventListener('click', triggerInstall);
    $('btnInstallSettings').addEventListener('click', triggerInstall);

    // --- Live AI Voice Coach v5.0 (Coach Leo & Coach Maya) ---
    const VC = window.VoiceCoach;
    const syncVoiceStatusUi = () => {
      if (!VC) return;
      const ready = VC.hasKey();
      const prefs = VC.getPrefs();
      const persona = VC.getPersona();
      $('voiceStatusLabel').textContent = ready ? `${persona.name} • ${persona.voice}` : 'Setup needed';
      $('voiceApiKeyInput').value = VC.getApiKey();
      $('voicePersonaSelect').value = prefs.persona;
      $('voiceCustomIdInput').value = prefs.customVoiceId || '';
      $('toggleVoiceAutoSpeak').checked = !!prefs.autoSpeak;
      $('toggleVoiceStudio').checked = !!prefs.studioQuality;

      const hp = $('btnHeaderVoiceState');
      if (hp) {
        hp.classList.toggle('ready', ready);
        $('headerVoiceLabel').textContent = ready ? persona.name : 'Voice off';
      }
      const wb = $('welcomeVoiceBar');
      if (wb) {
        wb.classList.toggle('ready', ready);
        $('welcomeVoiceStatus').textContent = ready
          ? `🎙 ${persona.name} is ready (${prefs.autoSpeak ? 'auto-speak ON' : 'auto-speak OFF'})`
          : '🎙 Connect your Gemini key for live human voice';
        $('btnWelcomeVoiceSetup').textContent = ready ? 'Voice ✓' : 'Voice Key';
      }
    };

    const openVoiceModal = (msg = '') => {
      window.VoiceCoach?.unlockAudio?.();
      syncVoiceStatusUi();
      $('voiceModalFeedback').textContent = msg;
      $('voiceSetupModal').classList.remove('hidden');
    };

    if (VC) {
      VC.onSpeakingChange((active, phase) => {
        const isThinking = phase === 'thinking';
        const isQueued = phase === 'queued';
        const pill = $('btnHeaderVoiceState');
        $('coachAvatar').classList.toggle('speaking', active);
        $('coachAvatar').classList.toggle('thinking', isThinking || isQueued);
        $('coachWave').classList.toggle('hidden', !active);
        $('headerVoiceWave').classList.toggle('hidden', !active);
        if (pill) {
          pill.classList.toggle('speaking', active);
          pill.classList.toggle('thinking', isThinking);
          pill.classList.toggle('queued', isQueued);
          pill.classList.toggle('error', false);
          $('headerVoiceLabel').textContent = active ? 'Speaking' : isQueued ? 'Tap to hear' : isThinking ? 'Thinking...' : (VC.hasKey() ? VC.getPersona().name : 'Voice off');
        }
        $('btnCoachSpeakInline').classList.toggle('speaking', active);
        $('btnCoachSpeakInline').textContent = active ? '■ Stop' : isQueued ? '▶ Play' : isThinking ? '...' : '🔊 Voice';
        document.querySelectorAll('.voice-chip-btn').forEach((el) => el.classList.toggle('speaking', active));
      });
    }

    $('btnHeaderVoiceState').addEventListener('click', () => {
      window.VoiceCoach?.unlockAudio?.();
      if (VC?.isSpeaking()) { VC.stopAudio(); return; }
      openVoiceModal(VC?.getLastError() ? `Last issue: ${VC.getLastError()}` : '');
    });
    $('btnOpenVoiceSetup').addEventListener('click', () => openVoiceModal());
    $('btnCloseVoiceModal').addEventListener('click', () => $('voiceSetupModal').classList.add('hidden'));

    const saveVoiceModalFields = () => {
      if (!VC) return;
      VC.setApiKey($('voiceApiKeyInput').value);
      VC.savePrefs({
        persona: $('voicePersonaSelect').value,
        customVoiceId: $('voiceCustomIdInput').value.trim(),
        autoSpeak: $('toggleVoiceAutoSpeak').checked,
        studioQuality: $('toggleVoiceStudio').checked
      });
      syncVoiceStatusUi();
    };

    $('btnSaveVoiceKey').addEventListener('click', () => {
      window.VoiceCoach?.unlockAudio?.();
      saveVoiceModalFields();
      if (!VC?.hasKey()) {
        $('voiceModalFeedback').textContent = 'Paste a valid Gemini API key from Google AI Studio first.';
        return;
      }
      $('voiceModalFeedback').textContent = `${VC.getPersona().name} enabled! Tap Hear Sample to verify.`;
      setTimeout(() => $('voiceSetupModal').classList.add('hidden'), 650);
    });

    const handleTestVoice = async (feedbackEl) => {
      window.VoiceCoach?.unlockAudio?.();
      saveVoiceModalFields();
      if (!VC?.hasKey()) { openVoiceModal('Paste your Gemini API key first to hear the real voice!'); return; }
      if (feedbackEl) feedbackEl.textContent = 'Generating realistic human voice...';
      try {
        await VC.testVoiceSample();
        if (feedbackEl) feedbackEl.textContent = `Playing ${VC.getPersona().name} via Gemini 3.8 TTS!`;
      } catch (err) {
        if (feedbackEl) feedbackEl.textContent = `Voice error: ${err.message}`;
        const pill = $('btnHeaderVoiceState');
        if (pill) pill.classList.add('error');
      }
    };
    $('btnTestVoiceSample').addEventListener('click', () => handleTestVoice($('voiceModalFeedback')));
    $('btnSettingsTestVoice').addEventListener('click', () => handleTestVoice(null));

    $('btnCoachSpeakInline').addEventListener('click', async () => {
      window.VoiceCoach?.unlockAudio?.();
      if (!VC) return;
      if (VC.isSpeaking()) { VC.stopAudio(); return; }
      const txt = `${$('coachTitle').textContent}. ${$('coachText').textContent}`;
      if (!VC.hasKey()) {
        if (!VC.speakBackupVoice?.(txt)) openVoiceModal();
        return;
      }
      try {
        await VC.speakText(txt);
      } catch (err) {
        if (!VC.speakBackupVoice?.(txt)) {
          setCoachCard('Voice Error', 'Could not play voice', err.message, 'grade-inacc', true);
        }
      }
    });

    $('btnAskThink').addEventListener('click', () => { window.VoiceCoach?.unlockAudio?.(); runVoiceCoach('think'); });
    $('btnAskOpening').addEventListener('click', () => { window.VoiceCoach?.unlockAudio?.(); runVoiceCoach('opening'); });
    $('btnAskExplain').addEventListener('click', () => { window.VoiceCoach?.unlockAudio?.(); runVoiceCoach('explain'); });

    const submitCoachChat = () => {
      window.VoiceCoach?.unlockAudio?.();
      const q = $('coachQuestionInput').value.trim();
      if (!q) return;
      $('coachQuestionInput').value = '';
      runVoiceCoach('chat', '', false, q);
    };
    $('btnAskSend').addEventListener('click', submitCoachChat);
    $('coachQuestionInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitCoachChat();
    });

    // --- Live Two-Way Voice Call (Gemini Live 1 WebSocket) ---
    const LV = window.LiveVoice;
    const micBtn = $('btnLiveMic');
    if (LV && micBtn) {
      LV.onEvent((st, extra = {}) => {
        micBtn.classList.toggle('connecting', st === 'connecting');
        micBtn.classList.toggle('live', st === 'live');
        if (st === 'live') {
          if (extra.speaking === true) {
            $('coachAvatar').classList.add('speaking');
            $('coachWave').classList.remove('hidden');
            $('headerVoiceWave').classList.remove('hidden');
            $('headerVoiceLabel').textContent = 'Live';
          } else if (extra.speaking === false) {
            $('coachAvatar').classList.remove('speaking');
            $('coachWave').classList.add('hidden');
            $('headerVoiceWave').classList.add('hidden');
            $('headerVoiceLabel').textContent = 'Listening';
          }
          if (extra.transcript && extra.source === 'model') {
            setCoachCard(`${getCoachName()} • LIVE`, 'Live Coaching', extra.transcript, 'grade-best');
          }
        } else if (st === 'connecting') {
          $('headerVoiceLabel').textContent = 'Connecting...';
        } else {
          $('coachAvatar').classList.remove('speaking');
          $('coachWave').classList.add('hidden');
          $('headerVoiceWave').classList.add('hidden');
          $('headerVoiceLabel').textContent = VC?.hasKey() ? VC.getPersona().name : 'Voice off';
        }
      });

      micBtn.addEventListener('click', async () => {
        VC?.unlockAudio?.();
        if (LV.isConnected() || LV.getStatus() === 'connecting') {
          LV.disconnect();
          return;
        }
        if (!VC?.hasKey()) {
          openVoiceModal('Connect your Gemini API key first to talk live with Coach!');
          return;
        }
        VC?.stopAudio?.();
        const profile = B.load();
        const mem = B.getCoachMemoryBrief(profile);
        try {
          await LV.connect({
            memoryBrief: mem,
            initialGreeting: `The student just opened a live voice call. Current opening: ${E.detectOpening(history.map((h) => h.uci))}, turn: ${state.turn === 'w' ? 'White' : 'Black'}. Say a quick, warm 1-sentence hello ready to coach!`
          });
        } catch (err) {
          setCoachCard('Live Voice', 'Mic / Live unavailable', err.message, 'grade-inacc', true);
        }
      });
    }

    syncVoiceStatusUi();
  }

  async function runVoiceCoach(mode, alertText = '', isAuto = false, userQuestion = '', extra = {}) {
    const VC = window.VoiceCoach;
    if (!VC) return;
    if (VC.isSpeaking() && !isAuto) { VC.stopAudio(); return; }
    if (!VC.hasKey()) {
      if (!isAuto && (mode === 'chat' || mode === 'think' || mode === 'opening' || mode === 'explain')) {
        try {
          const sLocal = displayedState();
          const localAna = await workerCall('analyze', { fen: E.toFen(sLocal), depth: 3, timeBudgetMs: 220 });
          const lesson = buildBestMoveLesson(localAna, '');
          if (lesson) {
            setCoachCard('Coach Idea', lesson.bestPlain, lesson.sentence, 'grade-best', false);
            setShowLineBar(E.toFen(sLocal), lesson.pv, 'Best Move');
            VC.speakBackupVoice?.(lesson.sentence);
            return lesson.sentence;
          }
        } catch (_) {}
      }
      if (isAuto && VC.getPrefs().autoSpeak !== false) {
        const spokenTxt = alertText || $('coachText').textContent;
        if (VC.speakBackupVoice?.(spokenTxt)) {
          const pillEl = $('btnHeaderVoiceState');
          if (pillEl) $('headerVoiceLabel').textContent = 'Backup voice';
          return spokenTxt;
        }
      }
      if (!isAuto) {
        $('voiceModalFeedback').textContent = 'Connect your free Gemini key once inside the app (never share it in chat!)';
        $('voiceSetupModal').classList.remove('hidden');
      }
      return;
    }

    const epoch = gameEpoch;
    const s = displayedState();
    const profile = B.load();
    const weakest = B.getWeakestArea(profile);
    const habit = B.getTopHabit(profile);
    const hanging = E.hangingPieces(s, s.turn).map((h) => `${h.piece} on ${h.name}`).join(', ');
    const recentMoves = history.slice(-6).map((h) => h.san).join(' ');
    const opening = E.detectOpening(history.map((h) => h.uci));
    const memoryBrief = B.getCoachMemoryBrief(profile);

    // If Live two-way voice is connected, push the sharp moment straight in (<1s instant voice!)
    if (window.LiveVoice?.isConnected?.()) {
      const livePrompt = mode === 'chat'
        ? `Student asks: "${userQuestion}". Board FEN: ${E.toFen(s)}, opening: ${opening}.`
        : mode === 'moveComment'
          ? `Student played ${extra.lastMoveSan || ''} (${extra.moveQuality || 'move'}, ${extra.moveTimeSec || '?'}s). ${alertText || ''}. Give a sharp 1-sentence coaching reaction — no spoiler move list.`
          : mode === 'opponentMove'
            ? `Opponent played ${extra.lastMoveSan || ''}. Hint at the real danger or plan conceptually in 1 sentence.`
            : mode === 'gameOver'
              ? `Game just ended (${extra.result || ''}, ${extra.reason || ''}, accuracy ${extra.accuracy || '?'}%). Give a sharp 2-sentence wrap-up.`
              : mode === 'evalReport'
                ? `3-game evaluation finished! Mentality: ${extra.mentality}. Rating ~${extra.elo}. Avg acc ${extra.accuracy}%. Plan: ${extra.planText}. Read their verdict warmly in 3 short sentences.`
                : `Board update (${opening}, ${s.turn === 'w' ? 'White' : 'Black'} to move). ${alertText || ''}`;
      window.LiveVoice.sendText(livePrompt);
      return;
    }

    if (!isAuto) {
      setCoachCard('Thinking', `${getCoachName()} reading the board...`, 'Analyzing your position, habits, and question...');
    }

    try {
      const skipAnalyze = mode === 'welcome' || mode === 'gameOver' || mode === 'evalReport';
      const analysis = skipAnalyze ? null : (latestAnalysis || await workerCall('analyze', { fen: E.toFen(s), depth: 2, timeBudgetMs: 180 }));
      if (epoch !== gameEpoch && mode !== 'evalReport' && mode !== 'gameOver') return;

      const personaName = getCoachName();
      const badgeLbl = mode === 'opening' ? 'Opening Plan'
        : mode === 'think' ? 'Think First'
          : mode === 'chat' ? personaName
            : mode === 'welcome' ? personaName
              : mode === 'opponentMove' ? 'Read the Board'
                : mode === 'evalReport' ? 'Verdict'
                  : mode === 'gameOver' ? 'Wrap-Up'
                    : personaName;

      const fallbackText = mode === 'welcome'
        ? (extra.evalGameNum
          ? `Hey, I'm ${personaName}. Welcome to evaluation game ${extra.evalGameNum} of three. Take a breath, play calm, and show me your real game.`
          : `Hey, I'm ${personaName}. Stay calm, watch the center, and play smart chess.`)
        : mode === 'moveComment'
          ? (alertText || `${extra.lastMoveSan || 'Nice move'}. Take a calm second to scan checks and threats.`)
          : mode === 'opponentMove'
            ? (alertText || `Opponent played ${humanizeChessText(extra.lastMoveSan || '')}. Take a moment to check what they're attacking before you move.`)
            : mode === 'evalReport'
              ? `Evaluation complete. You played like a ${extra.mentality || 'focused player'}, around rating ${extra.elo || 900} with ${extra.accuracy || 65} percent accuracy. ${extra.planText || ''}`
              : mode === 'gameOver'
                ? (alertText || `Game over. Your accuracy was ${extra.accuracy || 65} percent. Stay calm and focus on one lesson next game.`)
                : (alertText || $('coachText').textContent);

      // Use real Gemini 4 Hydrogen coaching on moves, opponent turns, questions & verdict so the coach EXPLAINS WHY!
      // Reserve 1-call direct TTS for instant welcome & cached 20s post-game summary replay.
      const useDirectTts = (mode === 'welcome' || mode === 'gameOver') && !!alertText;

      const spoken = await VC.generateAndSpeak({
        mode,
        directText: useDirectTts ? fallbackText : '',
        userQuestion,
        opening,
        turn: s.turn,
        playerSide: settings.playerSide,
        fen: E.toFen(s),
        recentMoves,
        evalText: analysis?.evalFormatted || E.formatEval(E.evaluate(s)),
        bestSan: analysis?.tip?.san || '',
        bestConcept: analysis?.tip?.title || '',
        pvLine: analysis?.pvSan?.slice(0, 4).join(' ') || '',
        threatText: currentThreat?.label || 'none urgent',
        hangingText: hanging || 'none',
        elo: profile.elo,
        weakestSkill: weakest.title,
        topHabit: habit ? `${habit.label} (${habit.count}x)` : 'none yet',
        alertText: alertText || $('coachText').textContent,
        fallbackText,
        memoryBrief,
        ...extra
      }, (readyText) => {
        if (epoch !== gameEpoch && mode !== 'evalReport' && mode !== 'gameOver') return;
        const heading = mode === 'chat' ? "Here's how to think:"
          : mode === 'welcome' ? (extra.evalGameNum ? `Eval Game ${extra.evalGameNum}/3` : `Let's play smart`)
            : mode === 'opponentMove' ? `Opponent played ${humanizeChessText(extra.lastMoveSan || '')}`
              : mode === 'moveComment' ? (humanizeChessText(extra.lastMoveSan || '') || personaName)
                : mode === 'evalReport' ? (extra.mentality || 'Your Verdict')
                  : (opening !== 'Starting Position' ? opening : 'Coach Advice');
        const cls = (extra.moveQuality === 'blunder' || extra.moveQuality === 'mistake') ? 'grade-mistake' : 'grade-best';
        setCoachCard(badgeLbl, heading, readyText, cls, extra.moveQuality === 'blunder');
      });
      return spoken;
    } catch (err) {
      const now = Date.now();
      const pill = $('btnHeaderVoiceState');
      // Never leave the coach dead silent: speak via device backup voice while Gemini is paused/failing!
      const backupSpoken = VC?.speakBackupVoice?.(alertText || $('coachText').textContent);
      if (pill) {
        pill.classList.add('error');
        const waitSec = VC?.getQuotaWaitSec?.() || 0;
        const isQuota = err?.isCooldown || err?.status === 429;
        const isKeyErr = err?.status === 401 || err?.status === 403;
        const hasKey = !!VC?.hasKey?.();
        const reason = !hasKey ? 'No key' : isQuota ? '429 limit' : isKeyErr ? 'Key err' : 'API err';
        $('headerVoiceLabel').textContent = backupSpoken ? `Phone (${reason})` : reason;
      }
      // If a beginner asks a question while voice/quota is paused, STILL teach them instantly from the local engine!
      if (!isAuto && (mode === 'chat' || mode === 'think' || mode === 'opening' || mode === 'explain')) {
        try {
          const localAna = await workerCall('analyze', { fen: E.toFen(s), depth: 3, timeBudgetMs: 220 });
          const lesson = buildBestMoveLesson(localAna, '');
          if (lesson) {
            setCoachCard('Coach Idea', lesson.bestPlain, `${lesson.sentence} (Using backup voice: ${err.message})`, 'grade-best', false);
            setShowLineBar(E.toFen(s), lesson.pv, 'Best Move');
            VC?.speakBackupVoice?.(lesson.sentence);
            return lesson.sentence;
          }
        } catch (_) {}
      }
      if (!isAuto || now - lastAutoVoiceErrorTs > 12000) {
        lastAutoVoiceErrorTs = now;
        if (!isAuto && !backupSpoken) {
          setCoachCard('Voice Error', 'Voice coach issue', err.message, 'grade-inacc', true);
        }
      }
    }
  }

  // Intro splash controller: preloads real Gemini voice during animation, speaks immediately on tap
  function initIntroSplash(restored) {
    const splash = $('introSplash');
    if (!splash) return;
    if (restored) {
      splash.classList.add('hidden');
      return;
    }

    const VC = window.VoiceCoach;
    const tagline = $('introTagline');
    const pill = $('introTapPill');
    const bootProfile = B.load();
    const session = B.pickNextSession(bootProfile, '');
    const personaName = getCoachName();
    const directWelcome = session.evalGameNum
      ? `Hey, I'm ${personaName}. Welcome to game ${session.evalGameNum} of three. Take a breath, play calm, and start by controlling the center with e4 or d4.`
      : `Hey, I'm ${personaName}. Before you move, remember: center first, knights and bishops out, then castle.`;

    if (VC?.hasKey() && VC.getPrefs().autoSpeak) {
      if (tagline) tagline.textContent = `${personaName} is warming up his voice...`;
      if (pill) pill.textContent = `Tap anywhere to start with ${personaName}`;
      VC.preloadIntro({
        mode: 'welcome',
        evalGameNum: session.evalGameNum || 0,
        directText: directWelcome
      }).then((item) => {
        if (item && !splash.classList.contains('leaving') && !splash.classList.contains('hidden')) {
          if (tagline) tagline.textContent = `${personaName} is ready to speak`;
          if (pill) pill.textContent = `▶ Tap anywhere — ${personaName} will talk`;
        }
      });
    } else {
      if (tagline) tagline.textContent = 'No menus. No clutter. Just real AI coaching.';
      if (pill) pill.textContent = '▶ Tap anywhere to begin';
    }

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      VC?.unlockAudio?.();
      splash.classList.add('leaving');
      setTimeout(() => splash.classList.add('hidden'), 430);

      // Immediately speak preloaded Gemini voice, or fall back to device voice so user ALWAYS hears Coach!
      if (VC?.hasKey() && VC.getPrefs().autoSpeak) {
        const pre = VC.consumePreloadedIntro();
        if (pre) {
          setCoachCard(personaName, session.evalGameNum ? `Eval Game ${session.evalGameNum}/3` : 'Welcome Back', pre.displayText, 'grade-best');
          VC.playPreloaded(pre).catch(() => VC.speakBackupVoice?.(directWelcome));
        } else {
          setCoachCard(personaName, session.evalGameNum ? `Eval Game ${session.evalGameNum}/3` : 'Welcome Back', directWelcome, 'grade-best');
          VC.speakText(directWelcome).catch((err) => {
            const pillEl = $('btnHeaderVoiceState');
            if (pillEl) {
              pillEl.classList.add('error');
              const isQuota = err?.isCooldown || err?.status === 429;
              const isKeyErr = err?.status === 401 || err?.status === 403;
              $('headerVoiceLabel').textContent = isQuota ? 'Phone (429)' : isKeyErr ? 'Phone (Key)' : 'Phone voice';
            }
            VC.speakBackupVoice?.(directWelcome);
          });
        }
      } else if (VC?.speakBackupVoice) {
        setCoachCard(personaName, session.evalGameNum ? `Eval Game ${session.evalGameNum}/3` : 'Welcome', directWelcome, 'grade-best');
        VC.speakBackupVoice(directWelcome);
      }
    };

    splash.addEventListener('pointerdown', dismiss, { once: true });
    splash.addEventListener('click', dismiss, { once: true });
    splash.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') dismiss();
    });
  }

  // Boot
  loadPersisted();
  applyTheme(settings.theme);
  applyPieceStyle(settings.pieceStyle);
  initWorker();
  wireEvents();
  positionCounts.set(E.positionKey(state), 1);
  const restored = restoreReloadSnapshot();
  resetClocks();
  startClockLoop();
  registerServiceWorker();
  syncNavUi();
  renderBoard();

  // One-time v21 migration: ensure always-on voice fallback (Gemini 3.8 TTS always tries first with zero 30s lockout)
  try {
    if (!localStorage.getItem('chesscoach_v21_always_voice')) {
      localStorage.setItem('chesscoach_v21_always_voice', '1');
      if (window.VoiceCoach) {
        const p = window.VoiceCoach.getPrefs();
        window.VoiceCoach.savePrefs({ ...p, allowBackupVoice: true, autoSpeak: true });
      }
    }
  } catch (_) {}

  // One-time clean reset back to the 3-Game AI Evaluation (preserves Gemini API key!)
  let v15FreshReset = false;
  try {
    if (!localStorage.getItem('chesscoach_v15_fresh_eval_reset')) {
      localStorage.setItem('chesscoach_v15_fresh_eval_reset', '1');
      sessionStorage.removeItem(SNAPSHOT_KEY);
      localStorage.removeItem(SNAPSHOT_KEY);
      B.resetProfile();
      v15FreshReset = true;
    }
  } catch (_) {}

  // Always show the 3-Game AI Evaluation Welcome Screen first on a fresh profile so the AI reads your real level!
  const bootProfile = B.load();
  const ev = bootProfile.evaluation || {};
  if (v15FreshReset || (!restored && !ev.started && !ev.completed)) {
    tab = 'play';
    trainMode = null;
    settings.playerSide = 'w';
    flipped = false;
    savePersisted();
    syncNavUi();
    renderBoard();
    $('evalWelcomeScreen').classList.remove('hidden');
  } else {
    flipped = tab === 'play' ? settings.playerSide === 'b' : flipped;
    renderBoard();
    kickAiIfItsTurn();
  }

  // Always launch the cinematic intro animation on fresh open
  initIntroSplash(restored && !v15FreshReset);

  // Close open modals cleanly with Escape key (accessibility / desktop)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    ['gameOverModal', 'voiceSetupModal', 'blunderGuardModal'].forEach((id) => {
      const el = $(id);
      if (el && !el.classList.contains('hidden')) el.classList.add('hidden');
    });
  });

  checkForUpdates(false);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdates(false);
  });
  setInterval(() => checkForUpdates(false), 120000);
})();
