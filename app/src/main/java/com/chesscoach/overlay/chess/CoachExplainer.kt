package com.chesscoach.overlay.chess

/**
 * Translates raw chess engine evaluations and moves into concise, concept-first coaching tips.
 */
object CoachExplainer {

    private val CENTER_SQUARES = setOf(
        ChessMove.indexOf(3, 3), // d5
        ChessMove.indexOf(3, 4), // e5
        ChessMove.indexOf(4, 3), // d4
        ChessMove.indexOf(4, 4)  // e4
    )

    fun explainMove(
        board: BoardState,
        move: ChessMove,
        evalAfterCp: Int,
        currentlyInCheck: Boolean
    ): CoachTip {
        val mover = board.squares[move.from]
        val captured = board.squares[move.to]
        val after = ChessEngine.applyMove(board, move)
        val givesCheck = ChessEngine.isInCheck(after, after.sideToMove)
        val fromName = ChessMove.squareName(move.from)
        val toName = ChessMove.squareName(move.to)
        val sideLabel = if (board.sideToMove == PieceColor.WHITE) "White" else "Black"

        val conceptTitle: String
        val conceptHint: String
        val severity: String

        when {
            currentlyInCheck -> {
                conceptTitle = "Escape Check"
                conceptHint = "Your king is under attack. Focus on blocking, capturing, or stepping to safety."
                severity = "Urgent"
            }
            move.promotion != null -> {
                conceptTitle = "Pawn Promotion"
                conceptHint = "You can promote a pawn to create decisive material advantage."
                severity = "Winning"
            }
            givesCheck && captured != null -> {
                conceptTitle = "Capture with Check"
                conceptHint = "Look for a forcing capture that also attacks the opponent's king."
                severity = "Tactic"
            }
            captured != null && mover != null && captured.type.valueCp > mover.type.valueCp -> {
                conceptTitle = "Win Material"
                conceptHint = "An opponent's higher-value piece is vulnerable. Trade up!"
                severity = "Tactic"
            }
            captured != null -> {
                conceptTitle = "Tactical Capture"
                conceptHint = "Removing a key defender or loose ${captured.type.label} improves your position."
                severity = "Tactic"
            }
            move.isCastle -> {
                conceptTitle = "King Safety"
                conceptHint = "Castling tucks your king away and connects your rooks."
                severity = "Principle"
            }
            givesCheck -> {
                conceptTitle = "Forcing Check"
                conceptHint = "A check limits your opponent's replies and keeps the initiative."
                severity = "Active"
            }
            mover?.type in listOf(PieceType.KNIGHT, PieceType.BISHOP) &&
                isBackRank(move.from, board.sideToMove) -> {
                conceptTitle = "Develop a Piece"
                conceptHint = "Bring an inactive minor piece toward the center before starting attacks."
                severity = "Opening"
            }
            move.to in CENTER_SQUARES -> {
                conceptTitle = "Control the Center"
                conceptHint = "Fighting for d4, e4, d5, and e5 gives all your pieces more scope."
                severity = "Principle"
            }
            else -> {
                conceptTitle = "Improve Position"
                conceptHint = "Look for a square that activates a piece or prepares a threat."
                severity = "Plan"
            }
        }

        val actionText = when {
            move.isCastle -> "$sideLabel castles ($fromName → $toName)"
            captured != null -> "$sideLabel moves ${mover?.type?.label ?: "piece"} $fromName → $toName, capturing ${captured.type.label}"
            move.promotion != null -> "$sideLabel promotes $fromName → $toName to a queen"
            else -> "$sideLabel moves ${mover?.type?.label ?: "piece"} $fromName → $toName"
        }

        val evalText = ChessEngine.formatEval(evalAfterCp)
        val full = "$actionText. $conceptHint (Eval: $evalText)"

        return CoachTip(
            conceptTitle = conceptTitle,
            conceptHint = conceptHint,
            fullExplanation = full,
            severityLabel = severity
        )
    }

    private fun isBackRank(index: Int, color: PieceColor): Boolean {
        val row = index / 8
        return if (color == PieceColor.WHITE) row == 7 else row == 0
    }
}
