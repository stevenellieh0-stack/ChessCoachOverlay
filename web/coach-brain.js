/* ChessCoach Pro v3.0 - Adaptive Coach Brain
 * Rating calibration (ELO + provisional confidence), 6-skill profile, 7 habit detectors,
 * Speed-vs-Accuracy rushing analytics, SM-2 Spaced-Repetition Mistakes Vault,
 * XP / Rank Tiers, Daily Missions & Streak, Opening & Endgame mastery,
 * Adaptive Puzzle Selector, and Saved Game History with Turning Points.
 */
(function (root) {
  'use strict';

  const KEY = 'chesscoach_brain_v2';
  const LEGACY_KEY = 'chesscoach_brain_v1';

  const RANKS = [
    { minXp: 0, name: 'Novice', badge: '🌱' },
    { minXp: 150, name: 'Apprentice', badge: '♟️' },
    { minXp: 400, name: 'Tactician', badge: '⚔️' },
    { minXp: 800, name: 'Strategist', badge: '🧭' },
    { minXp: 1400, name: 'Club Player', badge: '🛡️' },
    { minXp: 2200, name: 'Candidate', badge: '👑' },
    { minXp: 3500, name: 'Master Mind', badge: '🏆' }
  ];

  const HABIT_META = {
    hanging: {
      label: 'Hanging Pieces',
      advice: 'Pause 2 seconds before releasing a piece: check attackers vs defenders on the target square.'
    },
    missedTactic: {
      label: 'Missed Tactics',
      advice: 'Scan every Check, Capture, and Threat (CCT) before choosing a quiet move.'
    },
    kingSafety: {
      label: 'King Safety',
      advice: 'Castle within your first 8 moves and create "luft" (escape square) before attacking.'
    },
    openingDrift: {
      label: 'Opening Habits',
      advice: 'Control the center, develop knights & bishops once each, and avoid early queen raids.'
    },
    endgameSlip: {
      label: 'Endgame Technique',
      advice: 'Activate your king in endgames and escort passed pawns with king/rook support.'
    },
    rushing: {
      label: 'Rushing Moves',
      advice: 'You drop accuracy sharply when moving under 2.5 seconds — breathe and do a 1-second blunder check.'
    },
    missedThreat: {
      label: 'Missed Threats',
      advice: 'Ask "What did my opponent just threaten?" after every single move they play.'
    }
  };

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function defaultProfile() {
    return {
      calibrated: false,
      elo: 900,
      eloConfidence: 20, // 0..100
      xp: 0,
      gamesPlayed: 0,
      movesAnalyzed: 0,
      placementDone: 0,
      skills: {
        tactics: 50,
        opening: 50,
        defense: 50,
        endgame: 50,
        vision: 50,
        accuracy: 50
      },
      habits: {
        hanging: 0,
        missedTactic: 0,
        kingSafety: 0,
        openingDrift: 0,
        endgameSlip: 0,
        rushing: 0,
        missedThreat: 0
      },
      speed: {
        fastMoves: 0,
        fastBlunders: 0,
        slowMoves: 0,
        slowBlunders: 0,
        goodTimeSum: 0,
        goodTimeCnt: 0,
        blunderTimeSum: 0,
        blunderTimeCnt: 0
      },
      daily: {
        date: todayStr(),
        streak: 0,
        lastActiveDate: '',
        puzzlesToday: 0,
        mistakesFixedToday: 0,
        visionBestToday: 0,
        gamesToday: 0
      },
      visionBest: 0,
      openingMastery: {}, // { openingId: { attempts, mastered } }
      endgameDone: {}, // { endgameId: true }
      mistakes: [], // SM-2 entries
      games: [], // last 15 saved game summaries
      evaluation: {
        active: false,
        started: false,
        completed: false,
        targetGames: 3,
        timePerGameMs: 300000,
        startedAt: 0,
        completedAt: 0,
        games: []
      }
    };
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function load() {
    try {
      let raw = localStorage.getItem(KEY);
      if (!raw) {
        // Migrate smoothly from v1 if present
        raw = localStorage.getItem(LEGACY_KEY);
      }
      if (!raw) return defaultProfile();
      const d = defaultProfile();
      const p = JSON.parse(raw);
      const merged = {
        ...d,
        ...p,
        skills: { ...d.skills, ...(p.skills || {}) },
        habits: { ...d.habits, ...(p.habits || {}) },
        speed: { ...d.speed, ...(p.speed || {}) },
        daily: { ...d.daily, ...(p.daily || {}) },
        evaluation: {
          ...d.evaluation,
          ...(p.evaluation || {}),
          games: Array.isArray(p.evaluation?.games) ? p.evaluation.games : []
        },
        openingMastery: p.openingMastery || {},
        endgameDone: p.endgameDone || {},
        mistakes: Array.isArray(p.mistakes) ? p.mistakes : [],
        games: Array.isArray(p.games) ? p.games : []
      };
      // Roll over daily counters when day changes
      const today = todayStr();
      if (merged.daily.date !== today) {
        const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        if (merged.daily.lastActiveDate !== yest && merged.daily.lastActiveDate !== today) {
          merged.daily.streak = 0;
        }
        merged.daily.date = today;
        merged.daily.puzzlesToday = 0;
        merged.daily.mistakesFixedToday = 0;
        merged.daily.visionBestToday = 0;
        merged.daily.gamesToday = 0;
      }
      return merged;
    } catch (_) {
      return defaultProfile();
    }
  }

  function save(profile) {
    try {
      localStorage.setItem(KEY, JSON.stringify(profile));
    } catch (_) {}
  }

  function touchDaily(p) {
    const today = todayStr();
    if (p.daily.lastActiveDate !== today) {
      const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      p.daily.streak = (p.daily.lastActiveDate === yest) ? p.daily.streak + 1 : 1;
      p.daily.lastActiveDate = today;
    }
  }

  function clamp(v, min = 0, max = 100) {
    return Math.max(min, Math.min(max, Math.round(v)));
  }

  function addXp(p, amount) {
    p.xp = Math.max(0, (p.xp || 0) + amount);
  }

  function getRank(profile) {
    const xp = profile.xp || 0;
    let idx = 0;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) idx = i;
    }
    const cur = RANKS[idx];
    const next = RANKS[idx + 1] || null;
    const pct = next ? clamp(((xp - cur.minXp) / (next.minXp - cur.minXp)) * 100) : 100;
    return { ...cur, xp, next, pct };
  }

  function classifyWeakness(stateBefore, movePlayed, bestMove, engine, hadThreat, moveTimeMs) {
    const pieceCount = stateBefore.board.filter(Boolean).length;
    const isEndgame = pieceCount <= 12;
    const isOpening = stateBefore.fullmove <= 8;

    const afterPlayed = engine.applyMoveRaw(stateBefore, movePlayed);
    const hanging = engine.hangingPieces(afterPlayed, stateBefore.turn);
    const leftMovedHanging = hanging.some((h) => h.sq === movePlayed.to && h.piece !== 'p');

    if (engine.isInCheck(stateBefore, stateBefore.turn)) return 'kingSafety';
    if (leftMovedHanging) return 'hanging';
    if (moveTimeMs && moveTimeMs < 2500) return 'rushing';
    if (hadThreat) return 'missedThreat';
    if (bestMove && (stateBefore.board[bestMove.to] || bestMove.promo)) return 'missedTactic';
    if (bestMove && bestMove.castle) return 'kingSafety';
    if (isEndgame) return 'endgameSlip';
    if (isOpening) return 'openingDrift';
    if (hanging.length > 0 && hanging[0].severity >= 300) return 'hanging';
    return 'missedTactic';
  }

  function recordPlayerMove(stateBefore, movePlayed, playedSan, grade, bestAnalysis, engine, meta = {}) {
    const p = load();
    touchDaily(p);
    p.movesAnalyzed += 1;
    p.eloConfidence = Math.min(100, p.eloConfidence + 2);

    const moveTimeMs = Number(meta.moveTimeMs || 0);
    const isBlunderOrMistake = grade.loss >= 140 || (grade.wpLoss || 0) >= 12;
    const isFast = moveTimeMs > 0 && moveTimeMs < 2500;

    if (moveTimeMs > 0 && moveTimeMs < 180000) {
      if (isFast) {
        p.speed.fastMoves += 1;
        if (isBlunderOrMistake) p.speed.fastBlunders += 1;
      } else {
        p.speed.slowMoves += 1;
        if (isBlunderOrMistake) p.speed.slowBlunders += 1;
      }
      if (isBlunderOrMistake) {
        p.speed.blunderTimeSum += moveTimeMs;
        p.speed.blunderTimeCnt += 1;
      } else {
        p.speed.goodTimeSum += moveTimeMs;
        p.speed.goodTimeCnt += 1;
      }
    }

    const wpScore = typeof grade.wpLoss === 'number'
      ? Math.max(0, Math.min(100, 100 - grade.wpLoss * 3.8))
      : Math.max(0, Math.min(100, 100 - grade.loss * 0.25));
    p.skills.accuracy = clamp(p.skills.accuracy * 0.86 + wpScore * 0.14);

    const isOpening = stateBefore.fullmove <= 8;
    const isEndgame = stateBefore.board.filter(Boolean).length <= 12;

    if (!isBlunderOrMistake && grade.loss <= 60) {
      const bonus = grade.cls === 'grade-brilliant' ? 12 : grade.cls === 'grade-great' ? 7 : grade.loss <= 18 ? 4 : 2;
      p.elo = Math.min(2400, p.elo + bonus);
      addXp(p, bonus * 2);
      if (isOpening) p.skills.opening = clamp(p.skills.opening + 2);
      else if (isEndgame) p.skills.endgame = clamp(p.skills.endgame + 2);
      else p.skills.tactics = clamp(p.skills.tactics + 2);
      p.skills.defense = clamp(p.skills.defense + 1);
    } else {
      const pen = grade.loss > 260 ? 6 : grade.loss > 130 ? 4 : 2;
      p.elo = Math.max(400, p.elo - (pen * 2));
      const bestMove = bestAnalysis?.bestMove || null;
      const category = classifyWeakness(stateBefore, movePlayed, bestMove, engine, !!meta.hadThreat, moveTimeMs);
      p.habits[category] = (p.habits[category] || 0) + 1;

      if (category === 'hanging' || category === 'kingSafety' || category === 'missedThreat') {
        p.skills.defense = clamp(p.skills.defense - pen);
      }
      if (category === 'missedTactic') p.skills.tactics = clamp(p.skills.tactics - pen);
      if (category === 'openingDrift') p.skills.opening = clamp(p.skills.opening - pen);
      if (category === 'endgameSlip') p.skills.endgame = clamp(p.skills.endgame - pen);
      if (category === 'rushing') p.habits.rushing += 0; // already tracked above

      if (bestMove && grade.loss >= 70) {
        const metaInfo = HABIT_META[category];
        const reason = meta.humanReason || meta.consequenceText || bestAnalysis?.tip?.hint || metaInfo.advice;
        const isMateLoss = grade.loss >= 50000;
        const entry = {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fen: engine.toFen(stateBefore),
          playedUci: engine.toUci(movePlayed),
          playedSan,
          playedPlain: meta.playedPlain || playedSan,
          moveNum: meta.moveNum || stateBefore.fullmove || 1,
          bestUci: engine.toUci(bestMove),
          bestSan: bestAnalysis?.tip?.san || engine.toSan(stateBefore, bestMove),
          bestPlain: meta.bestPlain || (bestAnalysis?.tip?.san || ''),
          bestLine: bestAnalysis?.pv || [engine.toUci(bestMove)],
          pv: bestAnalysis?.pv || [engine.toUci(bestMove)],
          clue: meta.clue || bestAnalysis?.tip?.hint || metaInfo.advice,
          pieceClue: meta.pieceClue || '',
          category,
          categoryLabel: isMateLoss ? 'Mate Missed' : metaInfo.label,
          reason,
          loss: Math.round(grade.loss),
          isMateLoss,
          moveTimeMs,
          mastered: false,
          streak: 0,
          intervalDays: 0,
          nextReviewTs: Date.now(),
          attempts: 0,
          ts: Date.now()
        };
        p.mistakes.unshift(entry);
        if (p.mistakes.length > 40) p.mistakes = p.mistakes.slice(0, 40);
      }
    }

    if (p.movesAnalyzed >= 10 || p.placementDone >= 5) p.calibrated = true;
    save(p);
    return p;
  }

  function recordPuzzleResult(solved, theme = '', puzzleElo = 950) {
    const p = load();
    touchDaily(p);
    p.placementDone += 1;
    p.eloConfidence = Math.min(100, p.eloConfidence + 5);
    const t = theme.toLowerCase();

    // Elo-scaled rating change
    const expected = 1 / (1 + Math.pow(10, (puzzleElo - p.elo) / 400));
    const delta = Math.round(28 * ((solved ? 1 : 0) - expected));
    p.elo = Math.max(400, Math.min(2400, p.elo + (solved ? Math.max(6, delta) : Math.min(-6, delta))));

    if (solved) {
      p.daily.puzzlesToday += 1;
      addXp(p, 15);
      p.skills.tactics = clamp(p.skills.tactics + 4);
      if (t.includes('endgame')) p.skills.endgame = clamp(p.skills.endgame + 5);
      if (t.includes('king') || t.includes('back-rank')) p.skills.defense = clamp(p.skills.defense + 4);
      if (t.includes('fork') || t.includes('pin') || t.includes('skewer')) p.skills.vision = clamp(p.skills.vision + 3);
    } else {
      p.skills.tactics = clamp(p.skills.tactics - 3);
    }
    if (p.placementDone >= 5) p.calibrated = true;
    save(p);
    return p;
  }

  function recordMistakeReview(id, solved) {
    const p = load();
    touchDaily(p);
    const m = p.mistakes.find((x) => x.id === id);
    if (m) {
      m.attempts = (m.attempts || 0) + 1;
      if (solved) {
        m.streak = (m.streak || 0) + 1;
        // SM-2 spaced repetition intervals: 1d -> 3d -> 7d -> 14d
        const intervals = [1, 3, 7, 14];
        const days = intervals[Math.min(intervals.length - 1, m.streak - 1)];
        m.intervalDays = days;
        m.nextReviewTs = Date.now() + days * 86400000;
        if (m.streak >= 1) m.mastered = true;
        p.daily.mistakesFixedToday += 1;
        p.elo = Math.min(2400, p.elo + 8);
        p.skills.defense = clamp(p.skills.defense + 3);
        p.skills.tactics = clamp(p.skills.tactics + 2);
        addXp(p, 20);
      } else {
        m.streak = 0;
        m.intervalDays = 0;
        m.mastered = false;
        m.nextReviewTs = Date.now();
      }
    }
    save(p);
    return p;
  }

  function markMistakeMastered(id) {
    return recordMistakeReview(id, true);
  }

  function recordOpeningComplete(openingId) {
    const p = load();
    touchDaily(p);
    const prev = p.openingMastery[openingId] || { attempts: 0, mastered: 0 };
    prev.attempts += 1;
    prev.mastered += 1;
    p.openingMastery[openingId] = prev;
    p.skills.opening = clamp(p.skills.opening + 5);
    addXp(p, 25);
    save(p);
    return p;
  }

  function recordEndgameComplete(endgameId) {
    const p = load();
    touchDaily(p);
    p.endgameDone[endgameId] = true;
    p.skills.endgame = clamp(p.skills.endgame + 6);
    addXp(p, 30);
    save(p);
    return p;
  }

  function recordVisionScore(score, accuracyPct) {
    const p = load();
    touchDaily(p);
    if (score > (p.visionBest || 0)) p.visionBest = score;
    if (score > (p.daily.visionBestToday || 0)) p.daily.visionBestToday = score;
    const visionSignal = clamp(score * 3.5 + (accuracyPct || 50) * 0.45);
    p.skills.vision = clamp(p.skills.vision * 0.65 + visionSignal * 0.35);
    addXp(p, Math.min(40, Math.max(8, score * 2)));
    save(p);
    return p;
  }

  function recordCompletedGame(summary) {
    const p = load();
    touchDaily(p);
    p.gamesPlayed += 1;
    p.daily.gamesToday += 1;
    addXp(p, summary.result === 'win' ? 50 : summary.result === 'draw' ? 30 : 20);
    p.games.unshift({
      id: `g_${Date.now()}`,
      date: new Date().toISOString(),
      result: summary.result, // 'win' | 'loss' | 'draw'
      side: summary.side,
      opening: summary.opening || 'Game',
      accuracy: summary.accuracy || 0,
      perfRating: summary.perfRating || p.elo,
      moves: summary.moves || 0,
      turningPoint: summary.turningPoint || null,
      keyMistakes: Array.isArray(summary.keyMistakes) ? summary.keyMistakes.slice(0, 3) : [],
      reviewText: summary.reviewText || '',
      evals: summary.evals || [],
      focusHabit: summary.focusHabit || '',
      pgn: summary.pgn || ''
    });
    if (p.games.length > 15) p.games = p.games.slice(0, 15);
    save(p);
    return p;
  }

  function getDueMistakes(profile) {
    const now = Date.now();
    return (profile.mistakes || []).filter((m) => !m.mastered || (m.nextReviewTs && m.nextReviewTs <= now));
  }

  function getSpeedInsight(profile) {
    const sp = profile.speed || {};
    if ((sp.fastMoves || 0) + (sp.slowMoves || 0) < 4) {
      return 'Play a few moves to unlock your Speed vs. Accuracy insight.';
    }
    const fastRate = sp.fastMoves ? Math.round((sp.fastBlunders / sp.fastMoves) * 100) : 0;
    const slowRate = sp.slowMoves ? Math.round((sp.slowBlunders / sp.slowMoves) * 100) : 0;
    const avgGood = sp.goodTimeCnt ? (sp.goodTimeSum / sp.goodTimeCnt / 1000).toFixed(1) : '—';
    const avgBad = sp.blunderTimeCnt ? (sp.blunderTimeSum / sp.blunderTimeCnt / 1000).toFixed(1) : '—';
    if (sp.fastMoves >= 3 && fastRate > slowRate + 10) {
      return `Rushing alert: you blunder ${fastRate}% of fast moves (<2.5s) vs ${slowRate}% when thinking (avg good ${avgGood}s).`;
    }
    return `Good moves avg ${avgGood}s • mistakes avg ${avgBad}s. Keep scanning checks, captures & threats.`;
  }

  function getWeakestArea(profile) {
    const entries = Object.entries(profile.skills);
    entries.sort((a, b) => a[1] - b[1]);
    const [key, score] = entries[0];
    const map = {
      tactics: { title: 'Tactics & Patterns', plan: 'Drill checks, forks & pins in Train → Puzzles.' },
      opening: { title: 'Opening Principles', plan: 'Run 1 guided opening line in Train → Openings.' },
      defense: { title: 'Blunder Prevention', plan: 'Enable Blunder Guard & Threat Arrows for your next sparring game.' },
      endgame: { title: 'Endgame Conversion', plan: 'Complete a King+Rook or Opposition drill in Train → Endgames.' },
      vision: { title: 'Board Vision Speed', plan: 'Run one 30-second round in Train → Vision to sharpen square instincts.' },
      accuracy: { title: 'Move Consistency', plan: 'Slow down 2 seconds per move and clear your Due Mistakes vault.' }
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

  function getDailyMissions(profile) {
    const d = profile.daily || {};
    const dueCount = Math.min(2, Math.max(0, getDueMistakes(profile).length));
    return [
      { id: 'puzzles', title: 'Solve 3 adaptive puzzles', progress: Math.min(3, d.puzzlesToday || 0), target: 3, done: (d.puzzlesToday || 0) >= 3, go: 'puzzles' },
      { id: 'vision', title: 'Score 8+ in Vision Speed', progress: Math.min(8, d.visionBestToday || 0), target: 8, done: (d.visionBestToday || 0) >= 8, go: 'vision' },
      dueCount > 0
        ? { id: 'mistakes', title: `Fix ${dueCount} mistake${dueCount > 1 ? 's' : ''} in Vault`, progress: Math.min(dueCount, d.mistakesFixedToday || 0), target: dueCount, done: (d.mistakesFixedToday || 0) >= dueCount, go: 'mistakes' }
        : { id: 'game', title: 'Play 1 Adaptive AI game', progress: Math.min(1, d.gamesToday || 0), target: 1, done: (d.gamesToday || 0) >= 1, go: 'play' }
    ];
  }

  function pickNextPuzzle(profile, puzzles, solvedIds = []) {
    if (!puzzles || !puzzles.length) return 0;
    const elo = profile?.elo || 900;
    const weakest = getWeakestArea(profile || defaultProfile()).key;
    const solvedSet = new Set(solvedIds);

    let bestIdx = 0;
    let bestScore = -99999;
    for (let i = 0; i < puzzles.length; i++) {
      const pz = puzzles[i];
      const eloDist = Math.abs((pz.elo || 950) - elo);
      let sc = -eloDist * 0.25;
      if (!solvedSet.has(pz.id)) sc += 220;
      const th = (pz.theme || '').toLowerCase();
      if (weakest === 'defense' && (th.includes('back') || th.includes('king') || th.includes('hanging'))) sc += 80;
      if (weakest === 'endgame' && th.includes('endgame')) sc += 90;
      if (weakest === 'tactics' && (th.includes('fork') || th.includes('pin') || th.includes('skewer') || th.includes('mate'))) sc += 80;
      sc += Math.random() * 25;
      if (sc > bestScore) { bestScore = sc; bestIdx = i; }
    }
    return bestIdx;
  }

  function recommendedBotLevel(profile) {
    if (profile.elo < 750) return 'beginner';
    if (profile.elo < 1150) return 'casual';
    if (profile.elo < 1550) return 'club';
    return 'strong';
  }

  function startEvaluation() {
    const p = load();
    touchDaily(p);
    p.evaluation = {
      active: true,
      started: true,
      completed: false,
      targetGames: 3,
      timePerGameMs: 300000,
      startedAt: Date.now(),
      completedAt: 0,
      games: []
    };
    save(p);
    return p;
  }

  function dismissEvaluation() {
    const p = load();
    p.evaluation = {
      ...(p.evaluation || defaultProfile().evaluation),
      active: false,
      started: true
    };
    save(p);
    return p;
  }

  function recordEvaluationGame(gameSummary) {
    const p = load();
    if (!p.evaluation || !p.evaluation.active) return p;
    p.evaluation.games.push({
      result: gameSummary.result || 'loss',
      accuracy: Number(gameSummary.accuracy || 65),
      perfRating: Number(gameSummary.perfRating || p.elo),
      moves: Number(gameSummary.moves || 0),
      avgMoveMs: Number(gameSummary.avgMoveMs || 0),
      fastMoves: Number(gameSummary.fastMoves || 0),
      totalPlayerMoves: Number(gameSummary.totalPlayerMoves || 0),
      blunders: Number(gameSummary.blunders || 0),
      opening: gameSummary.opening || 'Game',
      focusHabit: gameSummary.focusHabit || '',
      side: gameSummary.side || 'w',
      ts: Date.now()
    });
    if (p.evaluation.games.length >= (p.evaluation.targetGames || 3)) {
      p.evaluation.active = false;
      p.evaluation.completed = true;
      p.evaluation.completedAt = Date.now();
      p.calibrated = true;
      p.eloConfidence = Math.min(100, Math.max(p.eloConfidence || 0, 75));
      addXp(p, 120);
    }
    save(p);
    return p;
  }

  function getEvaluationSummary(profile) {
    const p = profile || load();
    const games = p.evaluation?.games || [];
    const n = games.length;
    const wins = games.filter((g) => g.result === 'win').length;
    const draws = games.filter((g) => g.result === 'draw').length;
    const losses = games.filter((g) => g.result === 'loss').length;
    const avgAccuracy = n ? Math.round(games.reduce((s, g) => s + (g.accuracy || 65), 0) / n) : 0;
    const avgPerf = n ? Math.round(games.reduce((s, g) => s + (g.perfRating || p.elo), 0) / n) : p.elo;
    const totalBlunders = games.reduce((s, g) => s + (g.blunders || 0), 0);
    const totalFast = games.reduce((s, g) => s + (g.fastMoves || 0), 0);
    const totalPMoves = games.reduce((s, g) => s + (g.totalPlayerMoves || 0), 0);
    const fastRatePct = totalPMoves ? Math.round((totalFast / totalPMoves) * 100) : 0;
    const validTimes = games.filter((g) => g.avgMoveMs > 0);
    const avgMoveSec = validTimes.length
      ? (validTimes.reduce((s, g) => s + g.avgMoveMs, 0) / validTimes.length / 1000).toFixed(1)
      : '—';

    const weakest = getWeakestArea(p);
    const topHabit = getTopHabit(p);
    const skillEntries = Object.entries(p.skills || {}).sort((a, b) => b[1] - a[1]);
    const skillNames = {
      tactics: 'Tactical Vision',
      opening: 'Opening Instincts',
      defense: 'Defensive Resilience',
      endgame: 'Endgame Technique',
      vision: 'Board Awareness',
      accuracy: 'Move Consistency'
    };
    const topStrength = skillEntries.length ? (skillNames[skillEntries[0][0]] || 'Fighting Spirit') : 'Fighting Spirit';
    const topLeak = topHabit ? `${topHabit.label}` : weakest.title;

    let mentality = 'Calm Strategist';
    let mentalityNote = 'You stay composed under pressure and look for solid plans before moving.';
    const avgSecNum = avgMoveSec === '—' ? 99 : parseFloat(avgMoveSec);
    if ((fastRatePct >= 50 || avgSecNum < 2.2) && n >= 1) {
      mentality = 'Impulsive Rusher';
      mentalityNote = 'Your instinct is quick, but moving too fast costs you free pieces and winning chances. Pause 3 seconds every turn.';
    } else if (fastRatePct >= 40 && totalBlunders >= 2) {
      mentality = 'Impulsive Rusher';
      mentalityNote = 'Your instinct is quick, but moving too fast costs you free pieces and winning chances. Pause 3 seconds every turn.';
    } else if (wins >= 2 && totalBlunders >= 2) {
      mentality = 'Bold Attacker';
      mentalityNote = 'You play with fearless energy and create real pressure — tighten your defense to crush stronger opponents.';
    } else if (avgAccuracy >= 76 && fastRatePct < 35) {
      mentality = 'Calm Strategist';
      mentalityNote = 'Disciplined pacing and steady decision-making. Now layer sharper calculation and forcing moves on top.';
    } else if (totalBlunders <= 1 && n >= 2) {
      mentality = 'Solid Grinder';
      mentalityNote = 'You protect your pieces well and refuse to collapse easily. Practice active threats to turn equal games into wins.';
    } else {
      mentality = 'Tactical Fighter';
      mentalityNote = 'You stay in the fight and keep looking for shots. Building a calm blunder-check habit will jump your rating fast.';
    }

    const step2 = (topHabit && topHabit.key !== 'rushing')
      ? `Fix "${topHabit.label}": ${topHabit.advice}`
      : `Sharpen ${weakest.title}: ${weakest.plan}`;
    const plan = [
      fastRatePct >= 35 || avgSecNum < 2.5
        ? 'Pause 3 full seconds before releasing a piece — kill rushed blunders.'
        : 'Scan Checks, Captures & Threats (CCT) after every opponent move.',
      step2,
      'Replay your Mistakes Vault and drill 1 guided opening line each day.'
    ];

    return {
      gamesPlayed: n,
      wins,
      draws,
      losses,
      avgAccuracy,
      estimatedElo: Math.max(400, Math.min(2400, Math.round(p.elo * 0.55 + avgPerf * 0.45))),
      avgMoveSec,
      fastRatePct,
      totalBlunders,
      mentality,
      mentalityNote,
      topStrength,
      topLeak,
      plan
    };
  }

  function getEvalGameConfig(profile) {
    const p = profile || load();
    const games = p.evaluation?.games || [];
    const idx = games.length; // 0, 1, 2
    if (idx === 0) {
      return {
        gameNum: 1,
        side: 'w',
        timerMode: 'rapid10',
        timerLabel: '10+0',
        short: 'Baseline (White)',
        voice: 'calm baseline as White with ten minutes on the clock — take your time, control the center, and play your natural game'
      };
    }
    if (idx === 1) {
      return {
        gameNum: 2,
        side: 'b',
        timerMode: 'rapid10',
        timerLabel: '10+0',
        short: 'Defense (Black)',
        voice: 'defense test as Black with ten minutes — read my plans carefully and stay solid'
      };
    }
    // Game 3 adapts automatically based on Games 1–2!
    const g1 = games[0] || {};
    const g2 = games[1] || {};
    const totalFast = (g1.fastMoves || 0) + (g2.fastMoves || 0);
    const totalMoves = (g1.totalPlayerMoves || 0) + (g2.totalPlayerMoves || 0);
    const fastRate = totalMoves ? totalFast / totalMoves : 0;
    const avgAcc = ((g1.accuracy || 65) + (g2.accuracy || 65)) / 2;

    if (fastRate >= 0.42 && avgAcc < 72) {
      return {
        gameNum: 3,
        side: 'w',
        timerMode: 'rapid7p3',
        timerLabel: '7+3',
        short: 'Patience Test (7+3)',
        voice: 'patience check as White with seven minutes plus three seconds per move — you rushed a bit earlier, so breathe before every move'
      };
    }
    return {
      gameNum: 3,
      side: 'w',
      timerMode: 'blitz5p3',
      timerLabel: '5+3',
      short: 'Pressure Test (5+3)',
      voice: 'pressure test as White with five minutes plus three seconds per move — lets compare your fast instinct with your calm games'
    };
  }

  /**
   * The AI Director brain: decides automatically what the player should do next
   * (no manual tabs or menus needed).
   */
  function pickNextSession(profile, lastType = '') {
    const p = profile || load();
    const ev = p.evaluation || {};

    // Phase 1: First-time 3-game smart evaluation (10+0 W -> 10+0 B -> adaptive 5+3 or 7+3)
    if (ev.active || (!ev.completed && (ev.games?.length || 0) < 3 && p.gamesPlayed < 3)) {
      const cfg = getEvalGameConfig(p);
      return {
        kind: 'evalGame',
        side: cfg.side,
        timerMode: cfg.timerMode,
        timerLabel: cfg.timerLabel,
        evalGameNum: cfg.gameNum,
        title: `Eval Game ${cfg.gameNum}/3 • ${cfg.short}`,
        subtitle: `${cfg.timerLabel} • I picked ${cfg.side === 'b' ? 'Black' : 'White'} and this clock for you.`,
        voiceGoal: cfg.voice
      };
    }

    // Phase 2: Post-evaluation autonomous coaching loop
    const dueMistakes = getDueMistakes(p);
    if (dueMistakes.length > 0 && lastType !== 'mistake') {
      return {
        kind: 'mistake',
        mistake: dueMistakes[0],
        title: 'Fix Your Mistake',
        subtitle: 'Spot the better move from your own game.',
        voiceGoal: `replay a key mistake from your last game (${dueMistakes[0].categoryLabel})`
      };
    }

    const weakest = getWeakestArea(p);
    if (lastType === 'game') {
      if (weakest.key === 'opening') {
        return {
          kind: 'opening',
          title: 'Opening Focus',
          subtitle: 'Quick guided line to sharpen your weakest phase.',
          voiceGoal: 'sharpen your opening instincts with a quick guided repertoire drill'
        };
      }
      if (weakest.key === 'endgame') {
        return {
          kind: 'endgame',
          title: 'Endgame Focus',
          subtitle: 'Convert this winning endgame cleanly.',
          voiceGoal: 'sharpen your endgame technique so you convert winning positions cleanly'
        };
      }
      return {
        kind: 'puzzle',
        title: 'Tactical Sharpening',
        subtitle: `Adaptive puzzle matched to ~${p.elo}.`,
        voiceGoal: 'sharpen your tactical vision with one quick puzzle before the next match'
      };
    }

    // Default: launch an adaptive sparring game with AI-chosen side & time control
    const sp = p.speed || {};
    const fastRate = sp.fastMoves && (sp.fastMoves + sp.slowMoves) >= 6
      ? sp.fastBlunders / Math.max(1, sp.fastMoves)
      : 0;
    const timerMode = fastRate > 0.35 ? 'rapid10' : (p.elo >= 1150 ? 'blitz5p3' : 'rapid7p3');
    const timerLabel = timerMode === 'rapid10' ? '10+0' : timerMode === 'blitz5p3' ? '5+3' : '7+3';
    const side = (p.gamesPlayed % 2 === 0) ? 'w' : 'b';
    const reason = timerMode === 'rapid10'
      ? 'Picked 10+0 so you slow down and stop rushing.'
      : timerMode === 'blitz5p3'
        ? 'Picked 5+3 to sharpen instincts under pressure.'
        : 'Picked 7+3 for balanced calculation and flow.';
    return {
      kind: 'game',
      side,
      timerMode,
      timerLabel,
      title: `Sparring Match • ${timerLabel}`,
      subtitle: `${reason} Playing ${side === 'b' ? 'Black' : 'White'}.`,
      voiceGoal: reason
    };
  }

  function getCoachMemoryBrief(profile) {
    const p = profile || load();
    const parts = [];
    const last = (p.games || [])[0];
    if (last) {
      parts.push(`Last game: ${last.result} (${last.accuracy}% acc, ${last.opening || 'game'}).`);
      if (last.turningPoint?.san) {
        const tpDrop = last.turningPoint.loss >= 50000
          ? 'allowed a forced checkmate'
          : `dropped ~${(last.turningPoint.loss / 100).toFixed(1)} pawns`;
        parts.push(`Last big turning point: ${last.turningPoint.san} ${tpDrop}.`);
      }
    }
    const habit = getTopHabit(p);
    if (habit) parts.push(`Top repeated habit: ${habit.label} (${habit.count}x).`);
    const sp = p.speed || {};
    if (sp.fastMoves >= 3) {
      const fastRate = Math.round((sp.fastBlunders / sp.fastMoves) * 100);
      const avgGood = sp.goodTimeCnt ? (sp.goodTimeSum / sp.goodTimeCnt / 1000).toFixed(1) : '?';
      parts.push(`Speed vs mistakes: ${fastRate}% blunder rate on fast moves (<2.5s), avg good move ${avgGood}s.`);
    }
    const weakest = getWeakestArea(p);
    parts.push(`Weakest skill: ${weakest.title} (${weakest.score}/100).`);
    return parts.join(' ');
  }

  function resetProfile() {
    const fresh = defaultProfile();
    save(fresh);
    try { localStorage.removeItem(LEGACY_KEY); } catch (_) {}
    return fresh;
  }

  root.CoachBrain = {
    HABIT_META,
    load,
    save,
    getRank,
    recordPlayerMove,
    recordPuzzleResult,
    recordMistakeReview,
    markMistakeMastered,
    recordOpeningComplete,
    recordEndgameComplete,
    recordVisionScore,
    recordCompletedGame,
    getDueMistakes,
    getSpeedInsight,
    getWeakestArea,
    getTopHabit,
    getDailyMissions,
    pickNextPuzzle,
    recommendedBotLevel,
    startEvaluation,
    dismissEvaluation,
    recordEvaluationGame,
    getEvaluationSummary,
    getEvalGameConfig,
    pickNextSession,
    getCoachMemoryBrief,
    resetProfile
  };
})(typeof window !== 'undefined' ? window : self);
