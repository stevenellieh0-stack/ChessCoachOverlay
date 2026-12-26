package com.chesscoach.overlay.chess

import java.util.Locale
import kotlin.math.abs

/**
 * Self-contained on-device Kotlin chess engine using Alpha-Beta pruning,
 * piece-square tables, and MVV-LVA move ordering.
 */
object ChessEngine {

    private val KNIGHT_DELTAS = arrayOf(
        -2 to -1, -2 to 1, -1 to -2, -1 to 2,
        1 to -2, 1 to 2, 2 to -1, 2 to 1
    )
    private val BISHOP_DIRS = arrayOf(-1 to -1, -1 to 1, 1 to -1, 1 to 1)
    private val ROOK_DIRS = arrayOf(-1 to 0, 1 to 0, 0 to -1, 0 to 1)
    private val KING_DIRS = arrayOf(
        -1 to -1, -1 to 0, -1 to 1,
        0 to -1, 0 to 1,
        1 to -1, 1 to 0, 1 to 1
    )

    // Simple White-perspective piece-square bonuses (index 0 = a8, 63 = h1)
    private val PAWN_PST = intArrayOf(
        0, 0, 0, 0, 0, 0, 0, 0,
        50, 50, 50, 50, 50, 50, 50, 50,
        10, 10, 20, 30, 30, 20, 10, 10,
        5, 5, 10, 25, 25, 10, 5, 5,
        0, 0, 0, 22, 22, 0, 0, 0,
        5, -5, -10, 0, 0, -10, -5, 5,
        5, 10, 10, -20, -20, 10, 10, 5,
        0, 0, 0, 0, 0, 0, 0, 0
    )

    private val KNIGHT_PST = intArrayOf(
        -50, -40, -30, -30, -30, -30, -40, -50,
        -40, -20, 0, 0, 0, 0, -20, -40,
        -30, 0, 10, 15, 15, 10, 0, -30,
        -30, 5, 15, 20, 20, 15, 5, -30,
        -30, 0, 15, 20, 20, 15, 0, -30,
        -30, 5, 10, 15, 15, 10, 5, -30,
        -40, -20, 0, 5, 5, 0, -20, -40,
        -50, -40, -30, -30, -30, -30, -40, -50
    )

    private val BISHOP_PST = intArrayOf(
        -20, -10, -10, -10, -10, -10, -10, -20,
        -10, 0, 0, 0, 0, 0, 0, -10,
        -10, 0, 8, 10, 10, 8, 0, -10,
        -10, 5, 5, 10, 10, 5, 5, -10,
        -10, 0, 10, 10, 10, 10, 0, -10,
        -10, 10, 10, 10, 10, 10, 10, -10,
        -10, 5, 0, 0, 0, 0, 5, -10,
        -20, -10, -10, -10, -10, -10, -10, -20
    )

    private val ROOK_PST = intArrayOf(
        0, 0, 0, 0, 0, 0, 0, 0,
        5, 10, 10, 10, 10, 10, 10, 5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        0, 0, 0, 5, 5, 0, 0, 0
    )

    private val QUEEN_PST = intArrayOf(
        -20, -10, -10, -5, -5, -10, -10, -20,
        -10, 0, 0, 0, 0, 0, 0, -10,
        -10, 0, 5, 5, 5, 5, 0, -10,
        -5, 0, 5, 5, 5, 5, 0, -5,
        0, 0, 5, 5, 5, 5, 0, -5,
        -10, 5, 5, 5, 5, 5, 0, -10,
        -10, 0, 5, 0, 0, 0, 0, -10,
        -20, -10, -10, -5, -5, -10, -10, -20
    )

    private val KING_PST = intArrayOf(
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -20, -30, -30, -40, -40, -30, -30, -20,
        -10, -20, -20, -20, -20, -20, -20, -10,
        20, 20, 0, 0, 0, 0, 20, 20,
        20, 30, 10, 0, 0, 10, 30, 20
    )

    fun analyze(board: BoardState, depth: Int = 2): AnalysisResult {
        val legalMoves = generateLegalMoves(board)
        val inCheck = isInCheck(board, board.sideToMove)

        if (legalMoves.isEmpty()) {
            val isMate = inCheck
            val eval = if (isMate) {
                if (board.sideToMove == PieceColor.WHITE) -99000 else 99000
            } else {
                0
            }
            val tip = if (isMate) {
                CoachTip(
                    conceptTitle = "Checkmate",
                    conceptHint = "The king has no legal escapes.",
                    fullExplanation = if (board.sideToMove == PieceColor.WHITE)
                        "Black has delivered checkmate." else "White has delivered checkmate.",
                    severityLabel = "Mate"
                )
            } else {
                CoachTip(
                    conceptTitle = "Stalemate",
                    conceptHint = "No legal moves left, but not in check.",
                    fullExplanation = "The game ends in a draw by stalemate.",
                    severityLabel = "Draw"
                )
            }
            return AnalysisResult(
                evalCentipawns = eval,
                evalFormatted = formatEval(eval, isMate),
                bestMove = null,
                topCandidates = emptyList(),
                isInCheck = inCheck,
                isCheckmate = isMate,
                isStalemate = !isMate,
                tip = tip
            )
        }

        val maximizing = board.sideToMove == PieceColor.WHITE
        val ordered = orderMoves(board, legalMoves)
        val scored = ArrayList<Pair<ChessMove, Int>>(ordered.size)

        val searchDepth = depth.coerceIn(1, 3)
        for (move in ordered) {
            val next = applyMove(board, move)
            val score = alphaBeta(next, searchDepth - 1, -100000, 100000, !maximizing)
            scored.add(move to score)
        }

        scored.sortBy { if (maximizing) -it.second else it.second }
        val top = scored.take(3)
        val best = top.first()
        val bestEval = best.second
        val isMateScore = abs(bestEval) > 90000

        val tip = CoachExplainer.explainMove(board, best.first, bestEval, inCheck)

        return AnalysisResult(
            evalCentipawns = bestEval,
            evalFormatted = formatEval(bestEval, isMateScore),
            bestMove = best.first,
            topCandidates = top,
            isInCheck = inCheck,
            isCheckmate = false,
            isStalemate = false,
            tip = tip
        )
    }

    fun formatEval(evalCp: Int, isMate: Boolean = false): String {
        if (isMate) {
            return if (evalCp > 0) "+M" else "-M"
        }
        val pawns = evalCp / 100.0
        return String.format(Locale.US, "%+.2f", pawns)
    }

    fun evaluate(board: BoardState): Int {
        var score = 0
        for (i in 0 until 64) {
            val p = board.squares[i] ?: continue
            val pstIndex = if (p.color == PieceColor.WHITE) i else (7 - i / 8) * 8 + (i % 8)
            val pst = when (p.type) {
                PieceType.PAWN -> PAWN_PST[pstIndex]
                PieceType.KNIGHT -> KNIGHT_PST[pstIndex]
                PieceType.BISHOP -> BISHOP_PST[pstIndex]
                PieceType.ROOK -> ROOK_PST[pstIndex]
                PieceType.QUEEN -> QUEEN_PST[pstIndex]
                PieceType.KING -> KING_PST[pstIndex]
            }
            val value = p.type.valueCp + pst
            score += if (p.color == PieceColor.WHITE) value else -value
        }
        return score
    }

    private fun alphaBeta(
        board: BoardState,
        depth: Int,
        alphaInit: Int,
        betaInit: Int,
        maximizing: Boolean
    ): Int {
        if (depth == 0) return evaluate(board)
        val moves = generateLegalMoves(board)
        if (moves.isEmpty()) {
            return if (isInCheck(board, board.sideToMove)) {
                if (maximizing) -95000 - depth else 95000 + depth
            } else {
                0
            }
        }
        val ordered = orderMoves(board, moves)
        var alpha = alphaInit
        var beta = betaInit

        if (maximizing) {
            var maxEval = -100000
            for (m in ordered) {
                val eval = alphaBeta(applyMove(board, m), depth - 1, alpha, beta, false)
                if (eval > maxEval) maxEval = eval
                if (eval > alpha) alpha = eval
                if (beta <= alpha) break
            }
            return maxEval
        } else {
            var minEval = 100000
            for (m in ordered) {
                val eval = alphaBeta(applyMove(board, m), depth - 1, alpha, beta, true)
                if (eval < minEval) minEval = eval
                if (eval < beta) beta = eval
                if (beta <= alpha) break
            }
            return minEval
        }
    }

    private fun orderMoves(board: BoardState, moves: List<ChessMove>): List<ChessMove> {
        return moves.sortedByDescending { move ->
            var score = 0
            val target = board.squares[move.to]
            val mover = board.squares[move.from]
            if (target != null && mover != null) {
                score += target.type.valueCp * 10 - mover.type.valueCp
            }
            if (move.promotion != null) score += 800
            if (move.isCastle) score += 250
            val toRow = move.to / 8
            val toCol = move.to % 8
            if (toRow in 3..4 && toCol in 3..4) score += 35
            score
        }
    }

    fun generateLegalMoves(board: BoardState): List<ChessMove> {
        val pseudo = generatePseudoLegalMoves(board)
        val legal = ArrayList<ChessMove>(pseudo.size)
        for (move in pseudo) {
            val next = applyMove(board, move)
            if (!isInCheck(next, board.sideToMove)) {
                legal.add(move)
            }
        }
        return legal
    }

    private fun generatePseudoLegalMoves(board: BoardState): List<ChessMove> {
        val moves = ArrayList<ChessMove>(40)
        val side = board.sideToMove

        for (i in 0 until 64) {
            val p = board.squares[i] ?: continue
            if (p.color != side) continue
            val r = i / 8
            val c = i % 8

            when (p.type) {
                PieceType.PAWN -> {
                    val dir = if (side == PieceColor.WHITE) -1 else 1
                    val startRow = if (side == PieceColor.WHITE) 6 else 1
                    val promoRow = if (side == PieceColor.WHITE) 0 else 7

                    val oneR = r + dir
                    if (oneR in 0..7) {
                        val oneIdx = oneR * 8 + c
                        if (board.squares[oneIdx] == null) {
                            if (oneR == promoRow) {
                                moves.add(ChessMove(i, oneIdx, promotion = PieceType.QUEEN))
                            } else {
                                moves.add(ChessMove(i, oneIdx))
                            }
                            if (r == startRow) {
                                val twoIdx = (r + 2 * dir) * 8 + c
                                if (board.squares[twoIdx] == null) {
                                    moves.add(ChessMove(i, twoIdx))
                                }
                            }
                        }
                        for (dc in intArrayOf(-1, 1)) {
                            val nc = c + dc
                            if (nc !in 0..7) continue
                            val capIdx = oneR * 8 + nc
                            val target = board.squares[capIdx]
                            if (target != null && target.color != side) {
                                if (oneR == promoRow) {
                                    moves.add(ChessMove(i, capIdx, promotion = PieceType.QUEEN))
                                } else {
                                    moves.add(ChessMove(i, capIdx))
                                }
                            } else if (capIdx == board.enPassantSquare) {
                                moves.add(ChessMove(i, capIdx, isEnPassant = true))
                            }
                        }
                    }
                }

                PieceType.KNIGHT -> {
                    for ((dr, dc) in KNIGHT_DELTAS) {
                        val nr = r + dr
                        val nc = c + dc
                        if (nr in 0..7 && nc in 0..7) {
                            val to = nr * 8 + nc
                            val target = board.squares[to]
                            if (target == null || target.color != side) {
                                moves.add(ChessMove(i, to))
                            }
                        }
                    }
                }

                PieceType.BISHOP -> addSlidingMoves(board, i, side, BISHOP_DIRS, moves)
                PieceType.ROOK -> addSlidingMoves(board, i, side, ROOK_DIRS, moves)
                PieceType.QUEEN -> {
                    addSlidingMoves(board, i, side, BISHOP_DIRS, moves)
                    addSlidingMoves(board, i, side, ROOK_DIRS, moves)
                }

                PieceType.KING -> {
                    for ((dr, dc) in KING_DIRS) {
                        val nr = r + dr
                        val nc = c + dc
                        if (nr in 0..7 && nc in 0..7) {
                            val to = nr * 8 + nc
                            val target = board.squares[to]
                            if (target == null || target.color != side) {
                                moves.add(ChessMove(i, to))
                            }
                        }
                    }
                    // Castling
                    if (!isInCheck(board, side)) {
                        if (side == PieceColor.WHITE && i == 60) {
                            if ((board.castlingRights and BoardState.CASTLE_WK) != 0 &&
                                board.squares[61] == null && board.squares[62] == null &&
                                !isSquareAttacked(board, 61, PieceColor.BLACK) &&
                                !isSquareAttacked(board, 62, PieceColor.BLACK)
                            ) {
                                moves.add(ChessMove(60, 62, isCastle = true))
                            }
                            if ((board.castlingRights and BoardState.CASTLE_WQ) != 0 &&
                                board.squares[59] == null && board.squares[58] == null && board.squares[57] == null &&
                                !isSquareAttacked(board, 59, PieceColor.BLACK) &&
                                !isSquareAttacked(board, 58, PieceColor.BLACK)
                            ) {
                                moves.add(ChessMove(60, 58, isCastle = true))
                            }
                        } else if (side == PieceColor.BLACK && i == 4) {
                            if ((board.castlingRights and BoardState.CASTLE_BK) != 0 &&
                                board.squares[5] == null && board.squares[6] == null &&
                                !isSquareAttacked(board, 5, PieceColor.WHITE) &&
                                !isSquareAttacked(board, 6, PieceColor.WHITE)
                            ) {
                                moves.add(ChessMove(4, 6, isCastle = true))
                            }
                            if ((board.castlingRights and BoardState.CASTLE_BQ) != 0 &&
                                board.squares[3] == null && board.squares[2] == null && board.squares[1] == null &&
                                !isSquareAttacked(board, 3, PieceColor.WHITE) &&
                                !isSquareAttacked(board, 2, PieceColor.WHITE)
                            ) {
                                moves.add(ChessMove(4, 2, isCastle = true))
                            }
                        }
                    }
                }
            }
        }
        return moves
    }

    private fun addSlidingMoves(
        board: BoardState,
        from: Int,
        side: PieceColor,
        dirs: Array<Pair<Int, Int>>,
        out: MutableList<ChessMove>
    ) {
        val r0 = from / 8
        val c0 = from % 8
        for ((dr, dc) in dirs) {
            var r = r0 + dr
            var c = c0 + dc
            while (r in 0..7 && c in 0..7) {
                val to = r * 8 + c
                val target = board.squares[to]
                if (target == null) {
                    out.add(ChessMove(from, to))
                } else {
                    if (target.color != side) {
                        out.add(ChessMove(from, to))
                    }
                    break
                }
                r += dr
                c += dc
            }
        }
    }

    fun applyMove(board: BoardState, move: ChessMove): BoardState {
        val next = board.copy()
        val sq = next.squares
        val mover = sq[move.from] ?: return next

        sq[move.from] = null
        if (move.isEnPassant) {
            val capturedRow = if (mover.color == PieceColor.WHITE) (move.to / 8) + 1 else (move.to / 8) - 1
            sq[capturedRow * 8 + (move.to % 8)] = null
        }

        sq[move.to] = if (move.promotion != null) Piece(mover.color, move.promotion) else mover

        if (move.isCastle) {
            when (move.to) {
                62 -> { sq[61] = sq[63]; sq[63] = null }
                58 -> { sq[59] = sq[56]; sq[56] = null }
                6 -> { sq[5] = sq[7]; sq[7] = null }
                2 -> { sq[3] = sq[0]; sq[0] = null }
            }
        }

        var castle = next.castlingRights
        if (move.from == 60 || move.to == 60) castle = castle and (BoardState.CASTLE_WK or BoardState.CASTLE_WQ).inv()
        if (move.from == 4 || move.to == 4) castle = castle and (BoardState.CASTLE_BK or BoardState.CASTLE_BQ).inv()
        if (move.from == 63 || move.to == 63) castle = castle and BoardState.CASTLE_WK.inv()
        if (move.from == 56 || move.to == 56) castle = castle and BoardState.CASTLE_WQ.inv()
        if (move.from == 7 || move.to == 7) castle = castle and BoardState.CASTLE_BK.inv()
        if (move.from == 0 || move.to == 0) castle = castle and BoardState.CASTLE_BQ.inv()

        val ep = if (mover.type == PieceType.PAWN && abs(move.to / 8 - move.from / 8) == 2) {
            ((move.from / 8 + move.to / 8) / 2) * 8 + (move.from % 8)
        } else {
            -1
        }

        return BoardState(
            squares = sq,
            sideToMove = board.sideToMove.opposite(),
            castlingRights = castle,
            enPassantSquare = ep
        )
    }

    fun isInCheck(board: BoardState, color: PieceColor): Boolean {
        var kingIdx = -1
        for (i in 0 until 64) {
            val p = board.squares[i]
            if (p != null && p.color == color && p.type == PieceType.KING) {
                kingIdx = i
                break
            }
        }
        if (kingIdx == -1) return false
        return isSquareAttacked(board, kingIdx, color.opposite())
    }

    fun isSquareAttacked(board: BoardState, square: Int, byColor: PieceColor): Boolean {
        val r = square / 8
        val c = square % 8

        // Pawn attacks
        val pawnRow = if (byColor == PieceColor.WHITE) r + 1 else r - 1
        if (pawnRow in 0..7) {
            for (dc in intArrayOf(-1, 1)) {
                val nc = c + dc
                if (nc in 0..7) {
                    val p = board.squares[pawnRow * 8 + nc]
                    if (p != null && p.color == byColor && p.type == PieceType.PAWN) return true
                }
            }
        }

        // Knight attacks
        for ((dr, dc) in KNIGHT_DELTAS) {
            val nr = r + dr
            val nc = c + dc
            if (nr in 0..7 && nc in 0..7) {
                val p = board.squares[nr * 8 + nc]
                if (p != null && p.color == byColor && p.type == PieceType.KNIGHT) return true
            }
        }

        // Bishop / Queen diagonal attacks
        for ((dr, dc) in BISHOP_DIRS) {
            var nr = r + dr
            var nc = c + dc
            while (nr in 0..7 && nc in 0..7) {
                val p = board.squares[nr * 8 + nc]
                if (p != null) {
                    if (p.color == byColor && (p.type == PieceType.BISHOP || p.type == PieceType.QUEEN)) return true
                    break
                }
                nr += dr
                nc += dc
            }
        }

        // Rook / Queen orthogonal attacks
        for ((dr, dc) in ROOK_DIRS) {
            var nr = r + dr
            var nc = c + dc
            while (nr in 0..7 && nc in 0..7) {
                val p = board.squares[nr * 8 + nc]
                if (p != null) {
                    if (p.color == byColor && (p.type == PieceType.ROOK || p.type == PieceType.QUEEN)) return true
                    break
                }
                nr += dr
                nc += dc
            }
        }

        // King attacks
        for ((dr, dc) in KING_DIRS) {
            val nr = r + dr
            val nc = c + dc
            if (nr in 0..7 && nc in 0..7) {
                val p = board.squares[nr * 8 + nc]
                if (p != null && p.color == byColor && p.type == PieceType.KING) return true
            }
        }
        return false
    }
}
