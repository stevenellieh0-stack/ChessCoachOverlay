package com.chesscoach.overlay.chess

enum class PieceColor {
    WHITE, BLACK;

    fun opposite(): PieceColor = if (this == WHITE) BLACK else WHITE
}

enum class PieceType(val symbol: Char, val valueCp: Int, val label: String) {
    PAWN('p', 100, "pawn"),
    KNIGHT('n', 320, "knight"),
    BISHOP('b', 330, "bishop"),
    ROOK('r', 500, "rook"),
    QUEEN('q', 900, "queen"),
    KING('k', 20000, "king")
}

data class Piece(val color: PieceColor, val type: PieceType) {
    fun toFenChar(): Char = if (color == PieceColor.WHITE) type.symbol.uppercaseChar() else type.symbol

    fun unicode(): String = when (color) {
        PieceColor.WHITE -> when (type) {
            PieceType.KING -> "♔"
            PieceType.QUEEN -> "♕"
            PieceType.ROOK -> "♖"
            PieceType.BISHOP -> "♗"
            PieceType.KNIGHT -> "♘"
            PieceType.PAWN -> "♙"
        }
        PieceColor.BLACK -> when (type) {
            PieceType.KING -> "♚"
            PieceType.QUEEN -> "♛"
            PieceType.ROOK -> "♜"
            PieceType.BISHOP -> "♝"
            PieceType.KNIGHT -> "♞"
            PieceType.PAWN -> "♟"
        }
    }

    companion object {
        fun fromFenChar(c: Char): Piece? {
            val color = if (c.isUpperCase()) PieceColor.WHITE else PieceColor.BLACK
            val type = when (c.lowercaseChar()) {
                'p' -> PieceType.PAWN
                'n' -> PieceType.KNIGHT
                'b' -> PieceType.BISHOP
                'r' -> PieceType.ROOK
                'q' -> PieceType.QUEEN
                'k' -> PieceType.KING
                else -> return null
            }
            return Piece(color, type)
        }
    }
}

data class ChessMove(
    val from: Int, // 0..63 where 0 = a8, 63 = h1
    val to: Int,
    val promotion: PieceType? = null,
    val isCastle: Boolean = false,
    val isEnPassant: Boolean = false
) {
    fun toUci(): String {
        val f = squareName(from)
        val t = squareName(to)
        val p = promotion?.symbol?.toString().orEmpty()
        return "$f$t$p"
    }

    fun toArrowLabel(): String = "${squareName(from)} → ${squareName(to)}"

    companion object {
        fun squareName(index: Int): String {
            val file = 'a' + (index % 8)
            val rank = '8' - (index / 8)
            return "$file$rank"
        }

        fun indexOf(row: Int, col: Int): Int = row * 8 + col
    }
}

data class BoardState(
    val squares: Array<Piece?>,
    val sideToMove: PieceColor = PieceColor.WHITE,
    val castlingRights: Int = CASTLE_ALL,
    val enPassantSquare: Int = -1
) {
    fun copy(): BoardState = BoardState(
        squares = squares.copyOf(),
        sideToMove = sideToMove,
        castlingRights = castlingRights,
        enPassantSquare = enPassantSquare
    )

    fun toFen(): String {
        val sb = StringBuilder()
        for (r in 0 until 8) {
            var empty = 0
            for (c in 0 until 8) {
                val p = squares[r * 8 + c]
                if (p == null) {
                    empty++
                } else {
                    if (empty > 0) {
                        sb.append(empty)
                        empty = 0
                    }
                    sb.append(p.toFenChar())
                }
            }
            if (empty > 0) sb.append(empty)
            if (r < 7) sb.append('/')
        }
        sb.append(if (sideToMove == PieceColor.WHITE) " w " else " b ")
        val castle = buildString {
            if ((castlingRights and CASTLE_WK) != 0) append('K')
            if ((castlingRights and CASTLE_WQ) != 0) append('Q')
            if ((castlingRights and CASTLE_BK) != 0) append('k')
            if ((castlingRights and CASTLE_BQ) != 0) append('q')
        }
        sb.append(if (castle.isEmpty()) "-" else castle)
        sb.append(' ')
        sb.append(if (enPassantSquare in 0..63) ChessMove.squareName(enPassantSquare) else "-")
        sb.append(" 0 1")
        return sb.toString()
    }

    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (other !is BoardState) return false
        return sideToMove == other.sideToMove &&
            castlingRights == other.castlingRights &&
            enPassantSquare == other.enPassantSquare &&
            squares.contentEquals(other.squares)
    }

    override fun hashCode(): Int {
        var result = squares.contentHashCode()
        result = 31 * result + sideToMove.hashCode()
        result = 31 * result + castlingRights
        result = 31 * result + enPassantSquare
        return result
    }

    companion object {
        const val CASTLE_WK = 1
        const val CASTLE_WQ = 2
        const val CASTLE_BK = 4
        const val CASTLE_BQ = 8
        const val CASTLE_ALL = CASTLE_WK or CASTLE_WQ or CASTLE_BK or CASTLE_BQ

        const val STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"

        fun startingPosition(): BoardState = fromFen(STARTING_FEN)

        fun fromFen(fen: String): BoardState {
            val parts = fen.trim().split(Regex("\\s+"))
            val squares = arrayOfNulls<Piece>(64)
            val rows = parts[0].split('/')
            for (r in 0 until minOf(8, rows.size)) {
                var c = 0
                for (ch in rows[r]) {
                    if (ch.isDigit()) {
                        c += ch - '0'
                    } else if (c < 8) {
                        squares[r * 8 + c] = Piece.fromFenChar(ch)
                        c++
                    }
                }
            }
            val side = if (parts.getOrNull(1) == "b") PieceColor.BLACK else PieceColor.WHITE
            val castleStr = parts.getOrNull(2).orEmpty()
            var castle = 0
            if ('K' in castleStr) castle = castle or CASTLE_WK
            if ('Q' in castleStr) castle = castle or CASTLE_WQ
            if ('k' in castleStr) castle = castle or CASTLE_BK
            if ('q' in castleStr) castle = castle or CASTLE_BQ
            val epStr = parts.getOrNull(3)
            val ep = if (epStr != null && epStr.length == 2 && epStr[0] in 'a'..'h' && epStr[1] in '1'..'8') {
                val col = epStr[0] - 'a'
                val row = '8' - epStr[1]
                row * 8 + col
            } else {
                -1
            }
            return BoardState(squares, side, castle, ep)
        }
    }
}

data class CoachTip(
    val conceptTitle: String,
    val conceptHint: String,
    val fullExplanation: String,
    val severityLabel: String
)

data class AnalysisResult(
    val evalCentipawns: Int, // Positive favors White
    val evalFormatted: String,
    val bestMove: ChessMove?,
    val topCandidates: List<Pair<ChessMove, Int>>,
    val isInCheck: Boolean,
    val isCheckmate: Boolean,
    val isStalemate: Boolean,
    val tip: CoachTip
)

data class ScanConfidence(
    val occupiedSquares: Int,
    val whitePieces: Int,
    val blackPieces: Int,
    val detectedSide: PieceColor?,
    val boardSummary: String
)
