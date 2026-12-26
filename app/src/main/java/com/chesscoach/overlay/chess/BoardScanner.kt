package com.chesscoach.overlay.chess

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Rect
import kotlin.math.abs

/**
 * Lightweight on-device board grid scanner.
 * Analyzes a cropped screenshot region of an 8x8 chessboard to detect
 * occupied squares and piece colors (White vs Black) across any board theme.
 *
 * Note: For full 6-class piece classification from arbitrary themes,
 * plug in a TensorFlow Lite piece classifier here in Phase 2.
 */
object BoardScanner {

    data class SquareReading(
        val row: Int,
        val col: Int,
        val occupied: Boolean,
        val estimatedColor: PieceColor?
    )

    data class ScanResult(
        val boardCrop: Bitmap,
        val readings: List<SquareReading>,
        val summary: ScanConfidence
    )

    fun scanRegion(screenBitmap: Bitmap, boardRect: Rect): ScanResult {
        val safeLeft = boardRect.left.coerceIn(0, screenBitmap.width - 1)
        val safeTop = boardRect.top.coerceIn(0, screenBitmap.height - 1)
        val safeWidth = boardRect.width().coerceIn(8, screenBitmap.width - safeLeft)
        val safeHeight = boardRect.height().coerceIn(8, screenBitmap.height - safeTop)

        val crop = Bitmap.createBitmap(screenBitmap, safeLeft, safeTop, safeWidth, safeHeight)
        val cellW = crop.width / 8f
        val cellH = crop.height / 8f

        val readings = ArrayList<SquareReading>(64)
        var occupiedCount = 0
        var whiteCount = 0
        var blackCount = 0

        for (r in 0 until 8) {
            for (c in 0 until 8) {
                val left = (c * cellW).toInt()
                val top = (r * cellH).toInt()
                val width = cellW.toInt().coerceAtLeast(4)
                val height = cellH.toInt().coerceAtLeast(4)

                // Compare center patch variance & luminance against square corners (background)
                val cornerLum = sampleCornerLuminance(crop, left, top, width, height)
                val (centerMean, centerContrast) = sampleCenterStats(crop, left, top, width, height, cornerLum)

                val isOccupied = centerContrast > 24.0
                val pieceColor = if (isOccupied) {
                    if (centerMean > 135.0) PieceColor.WHITE else PieceColor.BLACK
                } else {
                    null
                }

                if (isOccupied) {
                    occupiedCount++
                    if (pieceColor == PieceColor.WHITE) whiteCount++ else blackCount++
                }
                readings.add(SquareReading(r, c, isOccupied, pieceColor))
            }
        }

        val detectedSide = detectBottomSide(readings)
        val sideText = when (detectedSide) {
            PieceColor.WHITE -> "Auto: Playing White"
            PieceColor.BLACK -> "Auto: Playing Black"
            null -> "Side unclear"
        }

        val summary = ScanConfidence(
            occupiedSquares = occupiedCount,
            whitePieces = whiteCount,
            blackPieces = blackCount,
            detectedSide = detectedSide,
            boardSummary = "$sideText • $occupiedCount pcs ($whiteCount light, $blackCount dark)"
        )
        return ScanResult(crop, readings, summary)
    }

    /**
     * Infers whether the user is playing White or Black by comparing light vs. dark
     * piece counts on the bottom ranks (rows 5..7) and top ranks (rows 0..2).
     * Returns null when there is not enough asymmetry (e.g., sparse endgame).
     */
    fun detectBottomSide(readings: List<SquareReading>): PieceColor? {
        var whiteScore = 0
        var blackScore = 0
        for (sq in readings) {
            if (!sq.occupied || sq.estimatedColor == null) continue
            val weight = when {
                sq.row >= 6 -> 3
                sq.row == 5 -> 1
                sq.row <= 1 -> -3
                sq.row == 2 -> -1
                else -> 0
            }
            if (weight == 0) continue
            if (sq.estimatedColor == PieceColor.WHITE) {
                whiteScore += weight
            } else {
                blackScore += weight
            }
        }
        val netWhiteAtBottom = whiteScore - blackScore
        return when {
            netWhiteAtBottom >= 2 -> PieceColor.WHITE
            netWhiteAtBottom <= -2 -> PieceColor.BLACK
            else -> null
        }
    }

    private fun sampleCornerLuminance(bmp: Bitmap, left: Int, top: Int, w: Int, h: Int): Double {
        val marginX = (w * 0.12f).toInt().coerceAtLeast(1)
        val marginY = (h * 0.12f).toInt().coerceAtLeast(1)
        val points = listOf(
            left + marginX to top + marginY,
            left + w - marginX - 1 to top + marginY,
            left + marginX to top + h - marginY - 1,
            left + w - marginX - 1 to top + h - marginY - 1
        )
        var sum = 0.0
        for ((x, y) in points) {
            val sx = x.coerceIn(0, bmp.width - 1)
            val sy = y.coerceIn(0, bmp.height - 1)
            sum += luminance(bmp.getPixel(sx, sy))
        }
        return sum / points.size
    }

    private fun sampleCenterStats(
        bmp: Bitmap,
        left: Int,
        top: Int,
        w: Int,
        h: Int,
        bgLum: Double
    ): Pair<Double, Double> {
        val xStart = (left + w * 0.25f).toInt().coerceIn(0, bmp.width - 1)
        val xEnd = (left + w * 0.75f).toInt().coerceIn(xStart + 1, bmp.width)
        val yStart = (top + h * 0.22f).toInt().coerceIn(0, bmp.height - 1)
        val yEnd = (top + h * 0.78f).toInt().coerceIn(yStart + 1, bmp.height)

        val stepX = ((xEnd - xStart) / 6).coerceAtLeast(1)
        val stepY = ((yEnd - yStart) / 6).coerceAtLeast(1)

        var lumSum = 0.0
        var diffSum = 0.0
        var count = 0

        var y = yStart
        while (y < yEnd) {
            var x = xStart
            while (x < xEnd) {
                val l = luminance(bmp.getPixel(x, y))
                lumSum += l
                diffSum += abs(l - bgLum)
                count++
                x += stepX
            }
            y += stepY
        }
        if (count == 0) return bgLum to 0.0
        return (lumSum / count) to (diffSum / count)
    }

    private fun luminance(color: Int): Double {
        return 0.299 * Color.red(color) + 0.587 * Color.green(color) + 0.114 * Color.blue(color)
    }
}
