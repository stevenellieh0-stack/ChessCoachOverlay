package com.chesscoach.overlay.capture

import android.content.Context
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.os.Handler
import android.os.Looper
import android.util.DisplayMetrics
import android.view.WindowManager

/**
 * Captures a single screenshot frame on demand via MediaProjection + ImageReader.
 * Triggering captures only when the user taps Scan preserves battery and privacy.
 */
class ScreenCaptureHelper(
    private val context: Context,
    private val mediaProjection: MediaProjection
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null

    fun captureOnce(onResult: (Bitmap?) -> Unit) {
        val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION")
        wm.defaultDisplay.getRealMetrics(metrics)

        val width = metrics.widthPixels.coerceAtLeast(1)
        val height = metrics.heightPixels.coerceAtLeast(1)
        val dpi = metrics.densityDpi

        cleanupDisplay()

        val reader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
        imageReader = reader

        virtualDisplay = mediaProjection.createVirtualDisplay(
            "ChessCoachCapture",
            width,
            height,
            dpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
            reader.surface,
            null,
            mainHandler
        )

        var delivered = false
        reader.setOnImageAvailableListener({ r ->
            if (delivered) return@setOnImageAvailableListener
            val image = r.acquireLatestImage() ?: return@setOnImageAvailableListener
            delivered = true
            val bitmap = try {
                val plane = image.planes[0]
                val buffer = plane.buffer
                val pixelStride = plane.pixelStride
                val rowStride = plane.rowStride
                val rowPadding = rowStride - pixelStride * width
                val raw = Bitmap.createBitmap(
                    width + rowPadding / pixelStride,
                    height,
                    Bitmap.Config.ARGB_8888
                )
                raw.copyPixelsFromBuffer(buffer)
                Bitmap.createBitmap(raw, 0, 0, width, height)
            } catch (_: Exception) {
                null
            } finally {
                image.close()
                cleanupDisplay()
            }
            mainHandler.post { onResult(bitmap) }
        }, mainHandler)

        // Safety timeout in case no frame arrives
        mainHandler.postDelayed({
            if (!delivered) {
                delivered = true
                cleanupDisplay()
                onResult(null)
            }
        }, 1500L)
    }

    private fun cleanupDisplay() {
        virtualDisplay?.release()
        virtualDisplay = null
        imageReader?.close()
        imageReader = null
    }

    fun release() {
        cleanupDisplay()
        mediaProjection.stop()
    }
}
