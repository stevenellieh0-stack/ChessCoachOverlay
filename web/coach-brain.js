/* ChessCoach Pro - Adaptive Coach Brain
 * Diagnoses level, tracks real habits & blunder patterns,
 * builds a personalized training plan, and stores mistakes for replay.
 */
(function (global) {
  'use strict';

  const KEY = 'chesscoach_brain_v1';

  const DEFAULT_PROFILE = {
    calibrated: false,
    elo: 900,
    gamesAnalyzed: 0,
    movesAnalyzed: 0,
    skills: {
      tactics: 50,
      opening: 50,
      defense: 50,
      endgame: 50,
      accuracy: 50
    },
    habits: {
      hanging: 0,
      missedTactic: 0,
      kingSafety: 0,
      openingDrift: 0,
      endgameSlip: 0
    },
    mistakes: [], // { id, fen, playedSan, bestUci, bestSan, category, reason, mastered, ts }
    placementDone: 0
  };

  const HABIT_META = {
    hanging: { label: 'Hanging Pieces', advice: 'Pause 2 seconds before moving: ask "is this square attacked?"' },
    missedTactic: { label: 'Missed Tactics', advice: 'Always scan Checks, Captures, and Threats before picking a quiet move.' },
    kingSafety: { label: 'King Safety', advice: 'Castle early (within 8–10 moves) and protect your king before attacking.' },
    openingDrift: { label: 'Opening Habits', advice: 'Control the center and develop knights & bishops once each before attacking.' },
    endgameSlip: { label: 'Endgame Technique', advice: 'In endgames, activate your king and push passed pawns aggressively.' }
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT_PROFILE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_PROFILE),
        ...parsed,
        skills: { ...DEFAULT_PROFILE.skills, ...(parsed.skills || {}) },
        habits: { ...DEFAULT_PROFILE.habits, ...(parsed.habits || {}) },
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : []
      };
    } catch (_) {
      return structuredClone(DEFAULT_PROFILE);
    }
  }

  function save(profile) {
    try {
      localStorage.setItem(KEY, JSON.stringify(profile));
    } catch (_) {}
  }

  function clamp(v, min = 0, max = 100) {
    return Math.max(min, Math.min(max, Math.round(v)));
  }

  function classifyWeakness(stateBefore, movePlayed, bestMove, engine) {
    const pieceCount = stateBefore.board.filter(Boolean).length;
    const isEndgame = pieceCount <= 12;
    const isOpening = stateBefore.fullmove <= 8;

    const afterPlayed = engine.applyMoveRaw(stateBefore, movePlayed);
    const enemyState = engine.cloneState(afterPlayed);
    const enemyLegal = engine.legalMoves(enemyState);
    const playedToAttacked = enemyLegal.some((m) => m.to === movePlayed.to);
    const movedPiece = stateBefore.board[movePlayed.from];

    if (engine.isInCheck(stateBefore, stateBefore.turn)) {
      return 'kingSafety';
    }
    if (playedToAttacked && movedPiece && movedPiece.type !== 'p') {
      return 'hanging';
    }
    if (bestMove && (stateBefore.board[bestMove.to] || bestMove.promo)) {
      return 'missedTactic';
    }
    if (bestMove && bestMove.castle) {
      return 'kingSafety';
    }
    if (isEndgame) return 'endgameSlip';
    if (isOpening) return 'openingDrift';
    return 'missedTactic';
  }

  function recordPlayerMove(stateBefore, movePlayed, playedSan, grade, bestAnalysis, engine) {
    const p = load();
    p.movesAnalyzed += 1;

    // Smooth rolling accuracy & ELO nudge
    const moveScore = Math.max(0, Math.min(100, 100 - grade.loss * 0.25));
    p.skills.accuracy = clamp(p.skills.accuracy * 0.85 + moveScore * 0.15);

    const isOpening = stateBefore.fullmove <= 8;
    const isEndgame = stateBefore.board.filter(Boolean).length <= 12;

    if (grade.loss <= 55) {
      // Reward good play
      p.elo = Math.min(2400, p.elo + (grade.loss <= 15 ? 4 : 2));
      if (isOpening) p.skills.opening = clamp(p.skills.opening + 2);
      else if (isEndgame) p.skills.endgame = clamp(p.skills.endgame + 2);
      else p.skills.tactics = clamp(p.skills.tactics + 2);
      p.skills.defense = clamp(p.skills.defense + 1);
    } else {
      // Diagnose mistake habit & store into Mistake Vault
      const penalty = grade.loss > 250 ? 6 : grade.loss > 120 ? 4 : 2;
      p.elo = Math.max(400, p.elo - (penalty * 2));

      const bestMove = bestAnalysis?.bestMove || null;
      const category = classifyWeakness(stateBefore, movePlayed, bestMove, engine);
      p.habits[category] = (p.habits[category] || 0) + 1;

      if (category === 'hanging' || category === 'kingSafety') p.skills.defense = clamp(p.skills.defense - penalty);
      if (category === 'missedTactic') p.skills.tactics = clamp(p.skills.tactics - penalty);
      if (category === 'openingDrift') p.skills.opening = clamp(p.skills.opening - penalty);
      if (category === 'endgameSlip') p.skills.endgame = clamp(p.skills.endgame - penalty);

      if (bestMove && grade.loss >= 90) {
        const meta = HABIT_META[category];
        const entry = {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fen: engine.toFen(stateBefore),
          playedSan,
          bestUci: engine.toUci(bestMove),
          bestSan: bestAnalysis.tip?.san || engine.toSan(stateBefore, bestMove),
          category,
          categoryLabel: meta.label,
          reason: bestAnalysis.tip?.hint || meta.advice,
          loss: Math.round(grade.loss),
          mastered: false,
          ts: Date.now()
        };
        p.mistakes.unshift(entry);
        if (p.mistakes.length > 25) p.mistakes = p.mistakes.slice(0, 25);
      }
    }

    save(p);
    return p;
  }

  function recordPuzzleResult(solved, theme = '') {
    const p = load();
    p.placementDone += 1;
    const t = theme.toLowerCase();
    if (solved) {
      p.elo = Math.min(2400, p.elo + 18);
      p.skills.tactics = clamp(p.skills.tactics + 5);
      if (t.includes('endgame')) p.skills.endgame = clamp(p.skills.endgame + 5);
      if (t.includes('king') || t.includes('safety')) p.skills.defense = clamp(p.skills.defense + 4);
      if (t.includes('opening') || t.includes('development')) p.skills.opening = clamp(p.skills.opening + 5);
    } else {
      p.elo = Math.max(400, p.elo - 12);
      p.skills.tactics = clamp(p.skills.tactics - 4);
    }
    if (p.placementDone >= 5) p.calibrated = true;
    save(p);
    return p;
  }

  function markMistakeMastered(id) {
    const p = load();
    const m = p.mistakes.find((x) => x.id === id);
    if (m) {
      m.mastered = true;
      p.elo = Math.min(2400, p.elo + 10);
      p.skills.defense = clamp(p.skills.defense + 3);
      p.skills.tactics = clamp(p.skills.tactics + 3);
    }
    save(p);
    return p;
  }

  function getWeakestArea(profile) {
    const entries = Object.entries(profile.skills);
    entries.sort((a, b) => a[1] - b[1]);
    const [key, score] = entries[0];
    const map = {
      tactics: { title: 'Tactics & Patterns', plan: 'Run 3 quick puzzles looking for checks, captures, and forks first.' },
      opening: { title: 'Opening Principles', plan: 'Focus on center pawns, knights/bishops out, and castling early.' },
      defense: { title: 'Blunder Prevention', plan: 'Turn on Vision X-Ray for 1 game and double-check every attacked piece.' },
      endgame: { title: 'Endgame Conversions', plan: 'Bring your king forward and push passed pawns with support.' },
      accuracy: { title: 'Move Consistency', plan: 'Play slower moves and replay your saved mistakes below.' }
    };
    return { key, score, ...map[key] };
  }

  function getTopHabit(profile) {
    const entries = Object.entries(profile.habits).filter(([, n]) => n > 0);
    if (!entries.length) return null;
    entries.sort((a, b) => b[1] - a[1]);
    const [key, count] = entries[0];
    return { key, count, ...HABIT_META[key] };
  }

  function recommendedBotLevel(profile) {
    if (profile.elo < 750) return 'beginner';
    if (profile.elo < 1150) return 'casual';
    if (profile.elo < 1550) return 'club';
    return 'strong';
  }

  function resetProfile() {
    const fresh = structuredClone(DEFAULT_PROFILE);
    save(fresh);
    return fresh;
  }

  global.CoachBrain = {
    load,
    save,
    recordPlayerMove,
    recordPuzzleResult,
    markMistakeMastered,
    getWeakestArea,
    getTopHabit,
    recommendedBotLevel,
    resetProfile
  };
})(window);
