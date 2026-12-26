package com.chesscoach.overlay.ui

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.DashPathEffect
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.view.MotionEvent
import android.view.View
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

/**
 * Fullscreen translucent overlay that lets the user align an 8x8 calibration grid
 * over any chessboard app and renders move hint arrows directly on top of the board.
 */
class CalibrationOverlayView(
    context: Context,
    initialRect: Rect,
    private val onRectChanged: (Rect) -> Unit
) : View(context) {

    var boardRect: Rect = Rect(initialRect)
        set(value) {
            field = Rect(value)
            invalidate()
        }

    var isInteractive: Boolean = true
        set(value) {
            field = value
            invalidate()
        }

    private var arrowFrom: Pair<Int, Int>? = null
    private var arrowTo: Pair<Int, Int>? = null

    private val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#2ECC71")
        style = Paint.Style.STROKE
        strokeWidth = 6f
    }

    private val gridPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#882ECC71")
        style = Paint.Style.STROKE
        strokeWidth = 2f
        pathEffect = DashPathEffect(floatArrayOf(10f, 8f), 0f)
    }

    private val handlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#F5B041")
        style = Paint.Style.FILL
    }

    private val scrimPaint = Paint().apply {
        color = Color.parseColor("#40000000")
        style = Paint.Style.FILL
    }

    private val arrowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#DD2ECC71")
        style = Paint.Style.STROKE
        strokeWidth = 14f
        strokeCap = Paint.Cap.ROUND
    }

    private val arrowHeadPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#DD2ECC71")
        style = Paint.Style.FILL
    }

    private val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.WHITE
        textSize = 36f
        textAlign = Paint.Align.CENTER
        isFakeBoldText = true
        setShadowLayer(6f, 0f, 2f, Color.BLACK)
    }

    private var activeDragMode = DRAG_NONE
    private var lastTouchX = 0f
    private var lastTouchY = 0f

    fun setHintArrow(fromIndex: Int?, toIndex: Int?, flipped: Boolean = false) {
        if (fromIndex == null || toIndex == null) {
            arrowFrom = null
            arrowTo = null
        } else {
            val fRow = fromIndex / 8
            val fCol = fromIndex % 8
            val tRow = toIndex / 8
            val tCol = toIndex % 8
            arrowFrom = if (flipped) (7 - fRow) to (7 - fCol) else fRow to fCol
            arrowTo = if (flipped) (7 - tRow) to (7 - tCol) else tRow to tCol
        }
        invalidate()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val r = boardRect

        if (isInteractive) {
            canvas.drawRect(r, scrimPaint)
            canvas.drawRect(r, borderPaint)

            val cellW = r.width() / 8f
            val cellH = r.height() / 8f
            for (i in 1..7) {
                val x = r.left + i * cellW
                val y = r.top + i * cellH
                canvas.drawLine(x, r.top.toFloat(), x, r.bottom.toFloat(), gridPaint)
                canvas.drawLine(r.left.toFloat(), y, r.right.toFloat(), y, gridPaint)
            }

            // Corner resize handles
            val hr = 24f
            canvas.drawCircle(r.left.toFloat(), r.top.toFloat(), hr, handlePaint)
            canvas.drawCircle(r.right.toFloat(), r.top.toFloat(), hr, handlePaint)
            canvas.drawCircle(r.left.toFloat(), r.bottom.toFloat(), hr, handlePaint)
            canvas.drawCircle(r.right.toFloat(), r.bottom.toFloat(), hr, handlePaint)

            canvas.drawText(
                "Align grid over board",
                r.exactCenterX(),
                (r.top - 22f).coerceAtLeast(48f),
                labelPaint
            )
        }

        val from = arrowFrom
        val to = arrowTo
        if (from != null && to != null) {
            val cellW = r.width() / 8f
            val cellH = r.height() / 8f
            val startX = r.left + (from.second + 0.5f) * cellW
            val startY = r.top + (from.first + 0.5f) * cellH
            val endX = r.left + (to.second + 0.5f) * cellW
            val endY = r.top + (to.first + 0.5f) * cellH
            drawArrow(canvas, startX, startY, endX, endY)
        }
    }

    private fun drawArrow(canvas: Canvas, sx: Float, sy: Float, ex: Float, ey: Float) {
        val angle = atan2((ey - sy).toDouble(), (ex - sx).toDouble())
        val headLen = 36f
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
        if (!isInteractive) return false
        val x = event.x
        val y = event.y

        when (event.action) {
            MotionEvent.ACTION_DOWN -> {
                activeDragMode = hitTest(x, y)
                lastTouchX = x
                lastTouchY = y
                return activeDragMode != DRAG_NONE
            }
            MotionEvent.ACTION_MOVE -> {
                val dx = (x - lastTouchX).toInt()
                val dy = (y - lastTouchY).toInt()
                lastTouchX = x
                lastTouchY = y

                val minSize = 240
                when (activeDragMode) {
                    DRAG_MOVE -> boardRect.offset(dx, dy)
                    DRAG_BR -> {
                        val size = maxOf(minSize, boardRect.width() + dx, boardRect.height() + dy)
                        boardRect.right = (boardRect.left + size).coerceAtMost(width)
                        boardRect.bottom = (boardRect.top + size).coerceAtMost(height)
                    }
                    DRAG_TL -> {
                        val delta = (dx + dy) / 2
                        val newLeft = (boardRect.left + delta).coerceIn(0, boardRect.right - minSize)
                        val newTop = (boardRect.top + delta).coerceIn(0, boardRect.bottom - minSize)
                        boardRect.left = newLeft
                        boardRect.top = newTop
                    }
                }
                invalidate()
                return true
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                if (activeDragMode != DRAG_NONE) {
                    onRectChanged(Rect(boardRect))
                    activeDragMode = DRAG_NONE
                    return true
                }
            }
        }
        return false
    }

    private fun hitTest(x: Float, y: Float): Int {
        val threshold = 64f
        if (hypot(x - boardRect.right, y - boardRect.bottom) < threshold) return DRAG_BR
        if (hypot(x - boardRect.left, y - boardRect.top) < threshold) return DRAG_TL
        if (boardRect.contains(x.toInt(), y.toInt())) return DRAG_MOVE
        return DRAG_NONE
    }

    companion object {
        private const val DRAG_NONE = 0
        private const val DRAG_MOVE = 1
        private const val DRAG_TL = 2
        private const val DRAG_BR = 3
    }
}
