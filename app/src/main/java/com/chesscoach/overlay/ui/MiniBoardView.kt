package com.chesscoach.overlay.ui

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.util.AttributeSet
import android.view.MotionEvent
import android.view.View
import com.chesscoach.overlay.chess.BoardState
import com.chesscoach.overlay.chess.ChessMove
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * Interactive 8x8 practice chessboard used inside the main app so users can
 * test the coaching engine, tap to move pieces, and see live concept explanations.
 */
class MiniBoardView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null
) : View(context, attrs) {

    var board: BoardState = BoardState.startingPosition()
        set(value) {
            field = value
            invalidate()
        }

    var selectedSquare: Int = -1
        set(value) {
            field = value
            invalidate()
        }

    var bestMoveArrow: ChessMove? = null
        set(value) {
            field = value
            invalidate()
        }

    var onSquareTapped: ((Int) -> Unit)? = null

    private val lightSquarePaint = Paint().apply { color = Color.parseColor("#E8E0CE") }
    private val darkSquarePaint = Paint().apply { color = Color.parseColor("#729269") }
    private val selectedPaint = Paint().apply { color = Color.parseColor("#88F5B041") }
    private val piecePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.CENTER
        color = Color.parseColor("#11161C")
    }
    private val coordPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textSize = 20f
        isFakeBoldText = true
    }
    private val arrowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#CC2ECC71")
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
    }
    private val arrowHeadPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#CC2ECC71")
        style = Paint.Style.FILL
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val w = MeasureSpec.getSize(widthMeasureSpec)
        val size = min(w, MeasureSpec.getSize(heightMeasureSpec).takeIf { it > 0 } ?: w)
        setMeasuredDimension(size, size)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val boardSize = min(width, height).toFloat()
        val cell = boardSize / 8f
        piecePaint.textSize = cell * 0.76f
        coordPaint.textSize = cell * 0.22f
        arrowPaint.strokeWidth = cell * 0.14f

        for (r in 0 until 8) {
            for (c in 0 until 8) {
                val left = c * cell
                val top = r * cell
                val isLight = (r + c) % 2 == 0
                canvas.drawRect(left, top, left + cell, top + cell, if (isLight) lightSquarePaint else darkSquarePaint)

                val idx = r * 8 + c
                if (idx == selectedSquare) {
                    canvas.drawRect(left, top, left + cell, top + cell, selectedPaint)
                }

                // Rank & file labels
                coordPaint.color = if (isLight) darkSquarePaint.color else lightSquarePaint.color
                if (c == 0) {
                    canvas.drawText((8 - r).toString(), left + cell * 0.08f, top + cell * 0.26f, coordPaint)
                }
                if (r == 7) {
                    canvas.drawText(('a' + c).toString(), left + cell * 0.78f, top + cell * 0.92f, coordPaint)
                }

                val piece = board.squares[idx]
                if (piece != null) {
                    val fontMetrics = piecePaint.fontMetrics
                    val textY = top + cell / 2f - (fontMetrics.ascent + fontMetrics.descent) / 2f
                    canvas.drawText(piece.unicode(), left + cell / 2f, textY, piecePaint)
                }
            }
        }

        val move = bestMoveArrow
        if (move != null) {
            val sx = (move.from % 8 + 0.5f) * cell
            val sy = (move.from / 8 + 0.5f) * cell
            val ex = (move.to % 8 + 0.5f) * cell
            val ey = (move.to / 8 + 0.5f) * cell
            drawArrow(canvas, sx, sy, ex, ey, cell * 0.34f)
        }
    }

    private fun drawArrow(canvas: Canvas, sx: Float, sy: Float, ex: Float, ey: Float, headLen: Float) {
        val angle = atan2((ey - sy).toDouble(), (ex - sx).toDouble())
        val lineEndX = ex - (headLen * 0.6f * cos(angle)).toFloat()
        val lineEndY = ey - (headLen * 0.6f * sin(angle)).toFloat()
        canvas.drawLine(sx, sy, lineEndX, lineEndY, arrowPaint)

        val path = Path().apply {
            moveTo(ex, ey)
            lineTo(
                ex - (headLen * cos(angle - 0.5)).toFloat(),
                ey - (headLen * sin(angle - 0.5)).toFloat()
            )
            lineTo(
                ex - (headLen * cos(angle + 0.5)).toFloat(),
                ey - (headLen * sin(angle + 0.5)).toFloat()
            )
            close()
        }
        canvas.drawPath(path, arrowHeadPaint)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (event.action == MotionEvent.ACTION_UP) {
            val boardSize = min(width, height).toFloat()
            val cell = boardSize / 8f
            val col = (event.x / cell).toInt()
            val row = (event.y / cell).toInt()
            if (row in 0..7 && col in 0..7) {
                onSquareTapped?.invoke(row * 8 + col)
            }
            return true
        }
        return true
    }
}
