package com.chesscoach.overlay.chess

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ChessEngineTest {

    @Test
    fun startingPositionHas20LegalMoves() {
        val board = BoardState.startingPosition()
        val moves = ChessEngine.generateLegalMoves(board)
        assertEquals(20, moves.size)
    }

    @Test
    fun fenRoundTripMatchesStartingPosition() {
        val board = BoardState.startingPosition()
        assertEquals(BoardState.STARTING_FEN, board.toFen())
    }

    @Test
    fun detectsFoolsMateCheckmate() {
        val mateFen = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3"
        val board = BoardState.fromFen(mateFen)
        val result = ChessEngine.analyze(board, depth = 1)
        assertTrue(result.isCheckmate)
        assertTrue(result.isInCheck)
        assertEquals("Checkmate", result.tip.conceptTitle)
    }

    @Test
    fun findsFreeQueenCaptureAndExplainsMaterialGain() {
        // White knight on c3 can capture undefended Black queen on d5
        val fen = "4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1"
        val board = BoardState.fromFen(fen)
        val result = ChessEngine.analyze(board, depth = 2)
        assertNotNull(result.bestMove)
        assertEquals("c3d5", result.bestMove!!.toUci())
        assertEquals("Win Material", result.tip.conceptTitle)
    }

    @Test
    fun autoDetectsPlayingWhiteWhenLightPiecesAtBottom() {
        val readings = (0..7).flatMap { r ->
            (0..7).map { c ->
                when (r) {
                    0, 1 -> BoardScanner.SquareReading(r, c, true, PieceColor.BLACK)
                    6, 7 -> BoardScanner.SquareReading(r, c, true, PieceColor.WHITE)
                    else -> BoardScanner.SquareReading(r, c, false, null)
                }
            }
        }
        assertEquals(PieceColor.WHITE, BoardScanner.detectBottomSide(readings))
    }

    @Test
    fun autoDetectsPlayingBlackWhenDarkPiecesAtBottom() {
        val readings = (0..7).flatMap { r ->
            (0..7).map { c ->
                when (r) {
                    0, 1 -> BoardScanner.SquareReading(r, c, true, PieceColor.WHITE)
                    6, 7 -> BoardScanner.SquareReading(r, c, true, PieceColor.BLACK)
                    else -> BoardScanner.SquareReading(r, c, false, null)
                }
            }
        }
        assertEquals(PieceColor.BLACK, BoardScanner.detectBottomSide(readings))
    }
}
