/* Off-thread Web Worker for ChessCoach Pro Engine v3.0 */
importScripts('./chess-engine.js');

const E = self.ChessCoachEngine;

self.onmessage = function (ev) {
  const { id, type, payload } = ev.data || {};
  try {
    const state = E.parseFen(payload.fen);
    let result = null;
    if (type === 'analyze') {
      result = E.analyze(state, payload.depth || 3, payload.timeBudgetMs || 280);
    } else if (type === 'adaptiveMove') {
      const m = E.pickAdaptiveMove(state, payload.profile || null);
      result = m ? { move: m, uci: E.toUci(m) } : null;
    } else if (type === 'evaluateMove') {
      const before = E.analyze(state, payload.depth || 3, payload.timeBudgetMs || 220);
      const move = E.findMoveByUci(state, payload.uci);
      if (move) {
        const afterState = E.applyMoveRaw(state, move);
        const after = E.analyze(afterState, 2, 140);
        const isBook = !!payload.isBook;
        const movingPiece = state.board[move.from];
        const target = state.board[move.to];
        const afterHanging = E.hangingPieces(afterState, state.turn).some((h) => h.sq === move.to);
        const sign = state.turn === 'w' ? 1 : -1;
        const isBrilliant = !isBook && afterHanging && movingPiece && movingPiece.type !== 'p' &&
          !target &&
          (after.evalCp - before.evalCp) * sign >= -20 &&
          (after.evalCp * sign) > 150;
        const secondBest = before.candidates?.[1];
        const isGreat = !!secondBest && before.candidates[0].uci === payload.uci &&
          Math.abs(before.candidates[0].evalCp - secondBest.evalCp) >= 140;

        const grade = E.gradeMove(before.evalCp, after.evalCp, state.turn, { isBook, isBrilliant, isGreat });
        const consequence = grade.loss >= 65
          ? E.exactConsequenceReason(state, move, after.evalCp, before, after)
          : null;
        const threat = E.findOpponentThreat(afterState);
        result = { before, after, grade, consequence, threat };
      }
    } else if (type === 'threat') {
      result = E.findOpponentThreat(state);
    }
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err) });
  }
};
