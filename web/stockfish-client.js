/* ChessCoach Pro v16.0 - Stockfish 19 Lite NNUE WASM Client
 * Runs single-threaded Stockfish 19 in a dedicated Web Worker (zero COOP/COEP headers required).
 * Combines grandmaster-level Stockfish 19 evaluations & MultiPV lines with ChessCoachEngine's
 * plain-English tactic/principle explanations. Falls back cleanly if WASM fails to load.
 */
(function (root) {
  'use strict';

  const E = root.ChessCoachEngine;

  let worker = null;
  let ready = false;
  let failed = false;
  let status = 'loading'; // 'loading' | 'sf19' | 'fallback'
  let statusListeners = [];
  let initTimer = null;

  let activeJob = null;
  const queue = [];
  let curMultiPv = 2;
  let curLimitStrength = false;
  let curElo = 1500;

  function setStatus(next) {
    status = next;
    statusListeners.forEach((fn) => {
      try { fn(status); } catch (_) {}
    });
  }

  function onStatus(fn) {
    statusListeners.push(fn);
    try { fn(status); } catch (_) {}
  }

  function toEngineCp(scoreType, scoreVal, turn) {
    const sign = turn === 'w' ? 1 : -1;
    if (scoreType === 'mate') {
      const m = parseInt(scoreVal, 10);
      if (m === 0) return 0;
      const absMoves = Math.abs(m);
      // Match ChessCoachEngine.formatEval mate encoding: plies = 95000 - |cp|, mateIn = ceil(plies/2)
      const mag = Math.max(91000, 95000 - (absMoves * 2 - 1));
      const sideSign = m > 0 ? 1 : -1;
      return mag * sideSign * sign;
    }
    const cp = parseInt(scoreVal, 10) || 0;
    return cp * sign;
  }

  function handleLine(raw) {
    const line = String(raw || '').trim();
    if (!line) return;

    if (!ready) {
      if (line === 'uciok') {
        worker.postMessage('setoption name Hash value 16');
        worker.postMessage('setoption name MultiPV value 2');
        worker.postMessage('setoption name UCI_LimitStrength value false');
        worker.postMessage('isready');
      } else if (line === 'readyok') {
        clearTimeout(initTimer);
        ready = true;
        setStatus('sf19');
        pumpQueue();
      }
      return;
    }

    if (!activeJob) return;

    if (line.startsWith('info ') && line.includes(' pv ') && line.includes(' score ')) {
      const depthM = line.match(/\bdepth (\d+)/);
      const mpvM = line.match(/\bmultipv (\d+)/);
      const scoreM = line.match(/\bscore (cp|mate) (-?\d+)/);
      const nodesM = line.match(/\bnodes (\d+)/);
      const pvM = line.match(/\bpv (.+)$/);
      if (!depthM || !scoreM || !pvM) return;

      const depth = parseInt(depthM[1], 10);
      const mpv = mpvM ? parseInt(mpvM[1], 10) : 1;
      const scoreType = scoreM[1];
      const scoreVal = parseInt(scoreM[2], 10);
      const pvTokens = pvM[1].trim().split(/\s+/).filter((t) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(t));
      if (!pvTokens.length) return;

      const prev = activeJob.lines.get(mpv);
      if (!prev || depth >= prev.depth) {
        activeJob.lines.set(mpv, {
          depth,
          scoreType,
          scoreVal,
          evalCp: toEngineCp(scoreType, scoreVal, activeJob.turn),
          isMate: scoreType === 'mate',
          uci: pvTokens[0],
          pv: pvTokens
        });
      }
      if (nodesM) activeJob.nodes = parseInt(nodesM[1], 10) || activeJob.nodes;
      if (depth > activeJob.depthReached) activeJob.depthReached = depth;
      return;
    }

    if (line.startsWith('bestmove')) {
      const m = line.match(/^bestmove\s+(\S+)/);
      const bestUci = m && m[1] !== '(none)' ? m[1] : null;
      const job = activeJob;
      activeJob = null;
      clearTimeout(job.timer);
      job.resolve({
        bestUci,
        lines: job.lines,
        depthReached: job.depthReached,
        nodes: job.nodes
      });
      pumpQueue();
    }
  }

  function pumpQueue() {
    if (!ready || failed || activeJob || !queue.length) return;
    const job = queue.shift();
    activeJob = job;

    const wantMpv = job.multipv || 2;
    if (wantMpv !== curMultiPv) {
      worker.postMessage(`setoption name MultiPV value ${wantMpv}`);
      curMultiPv = wantMpv;
    }
    const wantLimit = !!job.limitStrength;
    const wantElo = job.uciElo || 1500;
    if (wantLimit !== curLimitStrength) {
      worker.postMessage(`setoption name UCI_LimitStrength value ${wantLimit ? 'true' : 'false'}`);
      curLimitStrength = wantLimit;
    }
    if (wantLimit && wantElo !== curElo) {
      worker.postMessage(`setoption name UCI_Elo value ${wantElo}`);
      curElo = wantElo;
    }

    worker.postMessage(`position fen ${job.fen}`);
    worker.postMessage(job.goCmd);

    job.timer = setTimeout(() => {
      if (activeJob === job) {
        try { worker.postMessage('stop'); } catch (_) {}
        setTimeout(() => {
          if (activeJob === job) {
            activeJob = null;
            job.resolve({
              bestUci: job.lines.get(1)?.uci || null,
              lines: job.lines,
              depthReached: job.depthReached,
              nodes: job.nodes
            });
            pumpQueue();
          }
        }, 250);
      }
    }, job.timeoutMs || 2600);
  }

  function failAll(reason) {
    failed = true;
    ready = false;
    clearTimeout(initTimer);
    setStatus('fallback');
    if (activeJob) {
      clearTimeout(activeJob.timer);
      activeJob.reject(new Error(reason || 'Stockfish unavailable'));
      activeJob = null;
    }
    while (queue.length) {
      queue.shift().reject(new Error(reason || 'Stockfish unavailable'));
    }
    if (worker) {
      try { worker.terminate(); } catch (_) {}
      worker = null;
    }
  }

  function init() {
    if (worker || failed) return;
    if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
      failAll('WASM/Worker unsupported');
      return;
    }
    try {
      setStatus('loading');
      worker = new Worker('./stockfish-19-lite-single.js');
      worker.onmessage = (ev) => handleLine(ev.data);
      worker.onerror = () => failAll('Stockfish worker failed');
      initTimer = setTimeout(() => {
        if (!ready) failAll('Stockfish load timeout');
      }, 12000);
      worker.postMessage('uci');
    } catch (_) {
      failAll('Stockfish init failed');
    }
  }

  function runSearch(fen, goCmd, opts = {}) {
    if (failed) return Promise.reject(new Error('Stockfish unavailable'));
    if (!worker) init();
    const state = E.parseFen(fen);
    return new Promise((resolve, reject) => {
      if (opts.priority) {
        // Keep queue snappy: drop stale non-priority searches if waiting > 2
        while (queue.length > 2) {
          const stale = queue.shift();
          stale.reject(new Error('Superseded'));
        }
      }
      queue.push({
        fen,
        turn: state.turn,
        goCmd,
        multipv: opts.multipv || 2,
        limitStrength: !!opts.limitStrength,
        uciElo: opts.uciElo || 1500,
        timeoutMs: opts.timeoutMs || 2600,
        lines: new Map(),
        depthReached: 0,
        nodes: 0,
        timer: null,
        resolve,
        reject
      });
      pumpQueue();
    });
  }

  function terminalAnalysis(state) {
    const inCheck = E.isInCheck(state, state.turn);
    const evalCp = inCheck ? (state.turn === 'w' ? -94999 : 94999) : 0;
    return {
      engine: 'sf19',
      evalCp,
      isMate: inCheck,
      evalFormatted: inCheck ? (state.turn === 'w' ? '-M0' : '+M0') : '0.00',
      bestMove: null,
      candidates: [],
      pv: [],
      pvSan: [],
      depthReached: 0,
      nodes: 0,
      tip: {
        badge: inCheck ? 'Mate' : 'Draw',
        title: inCheck ? 'Checkmate' : 'Stalemate',
        hint: inCheck ? 'No legal moves left — game over.' : 'No legal moves left, king is safe — draw.',
        san: '',
        pvSan: ''
      }
    };
  }

  async function analyze(fen, opts = {}) {
    const state = E.parseFen(fen);
    const legal = E.legalMoves(state);
    if (!legal.length) return terminalAnalysis(state);

    const depth = opts.depth || 12;
    const movetime = opts.movetime || 340;
    const multipv = Math.min(opts.multipv || 2, legal.length);
    const goCmd = opts.depthOnly ? `go depth ${depth}` : `go depth ${depth} movetime ${movetime}`;

    const raw = await runSearch(fen, goCmd, {
      multipv,
      limitStrength: false,
      timeoutMs: Math.max(1800, movetime + 1800),
      priority: opts.priority
    });

    const candidates = [];
    for (let k = 1; k <= multipv; k++) {
      const info = raw.lines.get(k);
      if (!info) continue;
      const mv = E.findMoveByUci(state, info.uci);
      if (!mv) continue;
      candidates.push({
        move: mv,
        uci: info.uci,
        san: E.toSan(state, mv),
        evalCp: info.evalCp,
        isMate: info.isMate,
        pv: info.pv,
        pvSan: E.pvToSanLine(state, info.pv.slice(0, 4))
      });
    }

    if (!candidates.length && raw.bestUci) {
      const mv = E.findMoveByUci(state, raw.bestUci);
      if (mv) {
        const evalCp = E.evaluate(E.applyMoveRaw(state, mv));
        candidates.push({
          move: mv,
          uci: raw.bestUci,
          san: E.toSan(state, mv),
          evalCp,
          isMate: false,
          pv: [raw.bestUci],
          pvSan: [E.toSan(state, mv)]
        });
      }
    }

    if (!candidates.length) return E.analyze(state, 3, 200);

    const best = candidates[0];
    const tip = typeof E.explainConcept === 'function'
      ? E.explainConcept(state, best.move, best.evalCp, best.pv)
      : { badge: 'Plan', title: 'Best Move', hint: 'Improves your position.', san: best.san, pvSan: best.pvSan.join(' ') };

    return {
      engine: 'sf19',
      evalCp: best.evalCp,
      isMate: best.isMate,
      evalFormatted: E.formatEval(best.evalCp),
      bestMove: best.move,
      candidates,
      pv: best.pv,
      pvSan: best.pvSan,
      depthReached: raw.depthReached,
      nodes: raw.nodes,
      tip
    };
  }

  async function evaluateMove(fen, uci, opts = {}) {
    const state = E.parseFen(fen);
    const move = E.findMoveByUci(state, uci);
    if (!move) return null;

    const before = await analyze(fen, {
      depth: opts.depth || 11,
      movetime: opts.movetime || 260,
      multipv: 2
    });

    const afterState = E.applyMoveRaw(state, move);
    const afterFen = E.toFen(afterState);
    const playedBest = before.bestMove && E.toUci(before.bestMove) === uci;

    let after;
    if (playedBest && E.legalMoves(afterState).length > 0 && before.pv?.length > 1) {
      // Player matched Stockfish's #1 move — reuse eval immediately (2× faster!)
      const nextPv = before.pv.slice(1);
      const nextMv = E.findMoveByUci(afterState, nextPv[0]);
      after = {
        engine: 'sf19',
        evalCp: before.evalCp,
        isMate: before.isMate,
        evalFormatted: before.evalFormatted,
        bestMove: nextMv || null,
        candidates: nextMv ? [{ move: nextMv, uci: nextPv[0], san: E.toSan(afterState, nextMv), evalCp: before.evalCp, pv: nextPv, pvSan: E.pvToSanLine(afterState, nextPv.slice(0, 4)) }] : [],
        pv: nextPv,
        pvSan: E.pvToSanLine(afterState, nextPv.slice(0, 4)),
        depthReached: before.depthReached,
        nodes: before.nodes,
        tip: nextMv && typeof E.explainConcept === 'function'
          ? E.explainConcept(afterState, nextMv, before.evalCp, nextPv)
          : { badge: 'Plan', title: 'Keep Focusing', hint: 'Stay sharp and watch threats.', san: '', pvSan: '' }
      };
    } else {
      after = await analyze(afterFen, {
        depth: Math.max(8, (opts.depth || 11) - 2),
        movetime: Math.max(150, Math.round((opts.movetime || 260) * 0.7)),
        multipv: 1
      });
    }

    const isBook = !!opts.isBook;
    const movingPiece = state.board[move.from];
    const target = state.board[move.to];
    const afterHanging = E.hangingPieces(afterState, state.turn).some((h) => h.sq === move.to);
    const sign = state.turn === 'w' ? 1 : -1;
    const isBrilliant = !isBook && afterHanging && movingPiece && movingPiece.type !== 'p' &&
      !target &&
      (after.evalCp - before.evalCp) * sign >= -20 &&
      (after.evalCp * sign) > 150;
    const secondBest = before.candidates?.[1];
    const isGreat = !!secondBest && before.candidates[0]?.uci === uci &&
      Math.abs(before.candidates[0].evalCp - secondBest.evalCp) >= 140;

    const grade = E.gradeMove(before.evalCp, after.evalCp, state.turn, { isBook, isBrilliant, isGreat });
    const consequence = grade.loss >= 65
      ? E.exactConsequenceReason(state, move, after.evalCp, before, after)
      : null;
    const threat = E.findOpponentThreat(afterState);

    return { engine: 'sf19', before, after, grade, consequence, threat };
  }

  async function pickAdaptiveMove(fen, profile) {
    const state = E.parseFen(fen);
    const legal = E.legalMoves(state);
    if (!legal.length) return null;
    if (legal.length === 1) return { move: legal[0], uci: E.toUci(legal[0]), engine: 'sf19' };

    const elo = Math.max(400, Math.min(2600, Number(profile?.elo || 900)));

    // Above Stockfish's minimum UCI_Elo (1320), let Stockfish calibrate itself natively!
    if (elo >= 1320) {
      const clampedElo = Math.min(2600, Math.round(elo));
      const raw = await runSearch(fen, 'go movetime 240', {
        multipv: 1,
        limitStrength: true,
        uciElo: clampedElo,
        timeoutMs: 2200
      });
      if (raw.bestUci) {
        const mv = E.findMoveByUci(state, raw.bestUci);
        if (mv) return { move: mv, uci: raw.bestUci, engine: 'sf19' };
      }
    }

    // For beginners (400–1319), sample human-like moves from Stockfish MultiPV so games are winnable & educational
    const mpv = Math.min(legal.length, elo < 800 ? 4 : elo < 1100 ? 3 : 2);
    const depth = elo < 800 ? 5 : elo < 1100 ? 6 : 8;
    const raw = await runSearch(fen, `go depth ${depth} movetime 170`, {
      multipv: mpv,
      limitStrength: false,
      timeoutMs: 2000
    });

    const cands = [];
    for (let k = 1; k <= mpv; k++) {
      const info = raw.lines.get(k);
      if (info) {
        const mv = E.findMoveByUci(state, info.uci);
        if (mv) cands.push({ mv, uci: info.uci, cp: info.evalCp });
      }
    }
    if (!cands.length && raw.bestUci) {
      const mv = E.findMoveByUci(state, raw.bestUci);
      if (mv) return { move: mv, uci: raw.bestUci, engine: 'sf19' };
    }
    if (!cands.length) {
      const fb = E.pickAdaptiveMove(state, profile);
      return fb ? { move: fb, uci: E.toUci(fb), engine: 'js' } : null;
    }

    // Weighted pick so lower-rated players face fair mistakes rather than instant perfection
    const r = Math.random();
    let pick = cands[0];
    if (elo < 800) {
      if (r > 0.45 && cands[1]) pick = cands[1];
      if (r > 0.72 && cands[2]) pick = cands[2];
      if (r > 0.88 && cands[3]) pick = cands[3];
    } else if (elo < 1100) {
      if (r > 0.62 && cands[1]) pick = cands[1];
      if (r > 0.86 && cands[2]) pick = cands[2];
    } else {
      if (r > 0.80 && cands[1]) pick = cands[1];
    }
    return { move: pick.mv, uci: pick.uci, engine: 'sf19' };
  }

  root.StockfishClient = {
    init,
    onStatus,
    isReady: () => ready && !failed,
    getStatus: () => status,
    analyze,
    evaluateMove,
    pickAdaptiveMove
  };
})(typeof window !== 'undefined' ? window : self);
