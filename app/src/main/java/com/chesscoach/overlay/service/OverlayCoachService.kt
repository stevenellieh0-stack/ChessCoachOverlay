package com.chesscoach.overlay.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.PixelFormat
import android.graphics.Rect
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.IBinder
import android.util.DisplayMetrics
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat
import com.chesscoach.overlay.MainActivity
import com.chesscoach.overlay.R
import com.chesscoach.overlay.capture.ScreenCaptureHelper
import com.chesscoach.overlay.chess.AnalysisResult
import com.chesscoach.overlay.chess.BoardScanner
import com.chesscoach.overlay.chess.BoardState
import com.chesscoach.overlay.chess.ChessEngine
import com.chesscoach.overlay.chess.PieceColor
import com.chesscoach.overlay.data.Prefs
import com.chesscoach.overlay.ui.CalibrationOverlayView
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.abs

class OverlayCoachService : Service() {

    private lateinit var windowManager: WindowManager
    private lateinit var overlayView: View
    private lateinit var overlayParams: WindowManager.LayoutParams

    private var calibrationView: CalibrationOverlayView? = null
    private var captureHelper: ScreenCaptureHelper? = null

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    private var isExpanded = false
    private var isCalibrating = false
    private var latestAnalysis: AnalysisResult? = null
    private var activeSide: PieceColor = PieceColor.WHITE
    private var screenWidth = 1080
    private var screenHeight = 2400

    private lateinit var bubbleIcon: ImageView
    private lateinit var coachPanel: LinearLayout
    private lateinit var evalBadge: TextView
    private lateinit var statusText: TextView
    private lateinit var conceptTitle: TextView
    private lateinit var coachText: TextView
    private lateinit var moveText: TextView
    private lateinit var btnRevealMove: Button
    private lateinit var btnCalibrate: Button

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION")
        windowManager.defaultDisplay.getRealMetrics(metrics)
        screenWidth = metrics.widthPixels
        screenHeight = metrics.heightPixels

        createNotificationChannel()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                buildNotification(),
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
            )
        } else {
            startForeground(NOTIFICATION_ID, buildNotification())
        }

        setupFloatingOverlay()
        isRunning = true
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }

        val resultCode = intent?.getIntExtra(EXTRA_RESULT_CODE, 0) ?: 0
        val resultData: Intent? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent?.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent?.getParcelableExtra(EXTRA_RESULT_DATA)
        }

        if (captureHelper == null && resultCode != 0 && resultData != null) {
            val mpm = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            val projection = mpm.getMediaProjection(resultCode, resultData)
            if (projection != null) {
                captureHelper = ScreenCaptureHelper(this, projection)
            }
        }
        return START_STICKY
    }

    private fun setupFloatingOverlay() {
        overlayView = LayoutInflater.from(this).inflate(R.layout.overlay_coach, null)
        bubbleIcon = overlayView.findViewById(R.id.bubbleIcon)
        coachPanel = overlayView.findViewById(R.id.coachPanel)
        evalBadge = overlayView.findViewById(R.id.overlayEvalBadge)
        statusText = overlayView.findViewById(R.id.overlayStatusText)
        conceptTitle = overlayView.findViewById(R.id.overlayConceptTitle)
        coachText = overlayView.findViewById(R.id.overlayCoachText)
        moveText = overlayView.findViewById(R.id.overlayMoveText)
        btnRevealMove = overlayView.findViewById(R.id.btnRevealMove)
        btnCalibrate = overlayView.findViewById(R.id.btnCalibrate)

        val panelHeader = overlayView.findViewById<LinearLayout>(R.id.panelHeader)
        val btnCollapse = overlayView.findViewById<TextView>(R.id.btnCollapse)
        val btnScan = overlayView.findViewById<Button>(R.id.btnScan)
        val btnStop = overlayView.findViewById<Button>(R.id.btnStopOverlay)

        overlayParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 24
            y = (screenHeight / 4).coerceAtLeast(dpToPx(64))
        }

        bubbleIcon.setOnTouchListener(BubbleTouchListener())
        panelHeader.setOnTouchListener(PanelDragListener())
        btnCollapse.setOnClickListener { setExpanded(false) }
        btnScan.setOnClickListener { triggerScreenScan() }
        btnCalibrate.setOnClickListener { toggleCalibrationGrid() }
        btnRevealMove.setOnClickListener { revealBestMove() }
        btnStop.setOnClickListener { stopSelf() }

        windowManager.addView(overlayView, overlayParams)
    }

    private var lastBubbleX = 24
    private var lastBubbleY = 300

    private fun dpToPx(dp: Int): Int = (dp * resources.displayMetrics.density).toInt()

    private fun setExpanded(expand: Boolean) {
        if (expand && !isExpanded) {
            lastBubbleX = overlayParams.x
            lastBubbleY = overlayParams.y
        }
        isExpanded = expand
        bubbleIcon.visibility = if (expand) View.GONE else View.VISIBLE
        coachPanel.visibility = if (expand) View.VISIBLE else View.GONE

        val margin = dpToPx(12)
        val topSafe = dpToPx(48)
        val bottomSafe = dpToPx(56)

        if (expand) {
            // Measure panel so we can clamp it strictly inside the visible screen
            val widthSpec = View.MeasureSpec.makeMeasureSpec(dpToPx(290), View.MeasureSpec.EXACTLY)
            val heightSpec = View.MeasureSpec.makeMeasureSpec(screenHeight, View.MeasureSpec.AT_MOST)
            coachPanel.measure(widthSpec, heightSpec)
            val panelW = coachPanel.measuredWidth.coerceAtLeast(dpToPx(290))
            val panelH = coachPanel.measuredHeight.coerceAtLeast(dpToPx(200))

            overlayParams.x = overlayParams.x.coerceIn(margin, (screenWidth - panelW - margin).coerceAtLeast(margin))
            overlayParams.y = overlayParams.y.coerceIn(topSafe, (screenHeight - panelH - bottomSafe).coerceAtLeast(topSafe))
        } else {
            val bubbleSize = bubbleIcon.width.takeIf { it > 0 } ?: dpToPx(56)
            overlayParams.x = lastBubbleX.coerceIn(margin, (screenWidth - bubbleSize - margin).coerceAtLeast(margin))
            overlayParams.y = lastBubbleY.coerceIn(topSafe, (screenHeight - bubbleSize - bottomSafe).coerceAtLeast(topSafe))
        }

        windowManager.updateViewLayout(overlayView, overlayParams)
    }

    private fun toggleCalibrationGrid() {
        isCalibrating = !isCalibrating
        if (isCalibrating) {
            ensureCalibrationView(interactive = true)
            btnCalibrate.text = "Lock Grid"
            statusText.text = "Drag handles to match your chessboard."
        } else {
            calibrationView?.let {
                it.isInteractive = false
                removeCalibrationViewIfNoArrow(it)
            }
            btnCalibrate.text = "Grid"
            statusText.text = "Grid locked. Tap Scan to analyze."
        }
    }

    private fun ensureCalibrationView(interactive: Boolean): CalibrationOverlayView {
        val existing = calibrationView
        if (existing != null) {
            existing.isInteractive = interactive
            return existing
        }

        val rect = Prefs.getBoardRect(this, screenWidth, screenHeight)
        val view = CalibrationOverlayView(this, rect) { updatedRect: Rect ->
            Prefs.saveBoardRect(this, updatedRect)
        }
        view.isInteractive = interactive

        val flags = if (interactive) {
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
        } else {
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            flags,
            PixelFormat.TRANSLUCENT
        )
        windowManager.addView(view, params)
        calibrationView = view
        return view
    }

    private fun removeCalibrationViewIfNoArrow(view: CalibrationOverlayView) {
        // Keep view non-touchable so arrows can still render cleanly over the board
        val params = view.layoutParams as? WindowManager.LayoutParams ?: return
        params.flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
            WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        windowManager.updateViewLayout(view, params)
    }

    private fun triggerScreenScan() {
        val helper = captureHelper
        if (helper == null) {
            statusText.text = "Screen capture permission not active. Restart from app."
            return
        }

        statusText.text = "Scanning board..."
        val wasCalibrating = isCalibrating
        if (isCalibrating) {
            calibrationView?.visibility = View.INVISIBLE
        }
        overlayView.visibility = View.INVISIBLE

        serviceScope.launch {
            delay(180L)
            helper.captureOnce { bitmap ->
                overlayView.visibility = View.VISIBLE
                if (wasCalibrating) {
                    calibrationView?.visibility = View.VISIBLE
                }

                if (bitmap == null) {
                    statusText.text = "Could not capture screen. Try again."
                    return@captureOnce
                }

                serviceScope.launch {
                    val boardRect = Prefs.getBoardRect(this@OverlayCoachService, bitmap.width, bitmap.height)
                    val scan = withContext(Dispatchers.Default) {
                        BoardScanner.scanRegion(bitmap, boardRect)
                    }
                    bitmap.recycle()

                    statusText.text = scan.summary.boardSummary
                    val sideMode = Prefs.getPlayingSideMode(this@OverlayCoachService)
                    activeSide = when (sideMode) {
                        Prefs.SIDE_BLACK -> PieceColor.BLACK
                        Prefs.SIDE_WHITE -> PieceColor.WHITE
                        else -> scan.summary.detectedSide ?: activeSide
                    }
                    val demoBoard = BoardState.startingPosition().copy(sideToMove = activeSide)
                    val analysis = withContext(Dispatchers.Default) {
                        ChessEngine.analyze(demoBoard, depth = 2)
                    }
                    latestAnalysis = analysis
                    renderAnalysis(analysis)
                }
            }
        }
    }

    private fun renderAnalysis(analysis: AnalysisResult) {
        evalBadge.text = analysis.evalFormatted
        val sideLabel = if (activeSide == PieceColor.BLACK) "Black" else "White"
        conceptTitle.text = "$sideLabel • ${analysis.tip.conceptTitle}"
        val studyMode = Prefs.isStudyMode(this)
        if (studyMode) {
            coachText.text = analysis.tip.conceptHint
            moveText.visibility = View.GONE
            btnRevealMove.visibility = View.VISIBLE
        } else {
            coachText.text = analysis.tip.fullExplanation
            showArrowAndMove(analysis)
        }
    }

    private fun revealBestMove() {
        val analysis = latestAnalysis ?: return
        coachText.text = analysis.tip.fullExplanation
        showArrowAndMove(analysis)
    }

    private fun showArrowAndMove(analysis: AnalysisResult) {
        val move = analysis.bestMove ?: return
        moveText.text = "Suggested move: ${move.toArrowLabel()}"
        moveText.visibility = View.VISIBLE
        val flipped = activeSide == PieceColor.BLACK
        val calView = ensureCalibrationView(interactive = false)
        calView.setHintArrow(move.from, move.to, flipped)
        removeCalibrationViewIfNoArrow(calView)
    }

    private inner class BubbleTouchListener : View.OnTouchListener {
        private var initialX = 0
        private var initialY = 0
        private var initialTouchX = 0f
        private var initialTouchY = 0f

        override fun onTouch(v: View, event: MotionEvent): Boolean {
            val margin = dpToPx(8)
            val topSafe = dpToPx(36)
            val bottomSafe = dpToPx(56)
            val size = bubbleIcon.width.takeIf { it > 0 } ?: dpToPx(56)

            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initialX = overlayParams.x
                    initialY = overlayParams.y
                    initialTouchX = event.rawX
                    initialTouchY = event.rawY
                    return true
                }
                MotionEvent.ACTION_MOVE -> {
                    val maxX = (screenWidth - size - margin).coerceAtLeast(margin)
                    val maxY = (screenHeight - size - bottomSafe).coerceAtLeast(topSafe)
                    overlayParams.x = (initialX + (event.rawX - initialTouchX)).toInt().coerceIn(margin, maxX)
                    overlayParams.y = (initialY + (event.rawY - initialTouchY)).toInt().coerceIn(topSafe, maxY)
                    windowManager.updateViewLayout(overlayView, overlayParams)
                    return true
                }
                MotionEvent.ACTION_UP -> {
                    val movedX = abs(event.rawX - initialTouchX)
                    val movedY = abs(event.rawY - initialTouchY)
                    if (movedX < 12f && movedY < 12f) {
                        setExpanded(true)
                    } else {
                        // Snap bubble to nearest screen edge inside safe bounds
                        val targetX = if (overlayParams.x + size / 2 < screenWidth / 2) {
                            margin
                        } else {
                            (screenWidth - size - margin).coerceAtLeast(margin)
                        }
                        overlayParams.x = targetX
                        windowManager.updateViewLayout(overlayView, overlayParams)
                    }
                    return true
                }
            }
            return false
        }
    }

    private inner class PanelDragListener : View.OnTouchListener {
        private var initialX = 0
        private var initialY = 0
        private var initialTouchX = 0f
        private var initialTouchY = 0f

        override fun onTouch(v: View, event: MotionEvent): Boolean {
            val margin = dpToPx(8)
            val topSafe = dpToPx(36)
            val bottomSafe = dpToPx(56)
            val panelW = coachPanel.width.takeIf { it > 0 } ?: dpToPx(290)
            val panelH = coachPanel.height.takeIf { it > 0 } ?: dpToPx(200)

            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initialX = overlayParams.x
                    initialY = overlayParams.y
                    initialTouchX = event.rawX
                    initialTouchY = event.rawY
                    return true
                }
                MotionEvent.ACTION_MOVE -> {
                    val maxX = (screenWidth - panelW - margin).coerceAtLeast(margin)
                    val maxY = (screenHeight - panelH - bottomSafe).coerceAtLeast(topSafe)
                    overlayParams.x = (initialX + (event.rawX - initialTouchX)).toInt().coerceIn(margin, maxX)
                    overlayParams.y = (initialY + (event.rawY - initialTouchY)).toInt().coerceIn(topSafe, maxY)
                    windowManager.updateViewLayout(overlayView, overlayParams)
                    return true
                }
            }
            return false
        }
    }

    private fun createNotificationChannel() {
        val manager = getSystemService(NotificationManager::class.java)
        val channel = NotificationChannel(
            CHANNEL_ID,
            getString(R.string.notification_channel_name),
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = getString(R.string.notification_channel_desc)
        }
        manager.createNotificationChannel(channel)
    }

    private fun buildNotification(): Notification {
        val openIntent = Intent(this, MainActivity::class.java)
        val openPending = PendingIntent.getActivity(
            this, 0, openIntent, PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, OverlayCoachService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPending = PendingIntent.getService(
            this, 1, stopIntent, PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_coach_bubble)
            .setContentTitle(getString(R.string.notification_title))
            .setContentText(getString(R.string.notification_text))
            .setContentIntent(openPending)
            .setOngoing(true)
            .addAction(0, getString(R.string.action_stop), stopPending)
            .build()
    }

    override fun onDestroy() {
        super.onDestroy()
        isRunning = false
        serviceScope.cancel()
        captureHelper?.release()
        captureHelper = null
        if (::overlayView.isInitialized) {
            try { windowManager.removeView(overlayView) } catch (_: Exception) {}
        }
        calibrationView?.let {
            try { windowManager.removeView(it) } catch (_: Exception) {}
        }
        calibrationView = null
    }

    companion object {
        const val CHANNEL_ID = "chesscoach_overlay_channel"
        const val NOTIFICATION_ID = 1001
        const val ACTION_STOP = "com.chesscoach.overlay.ACTION_STOP"
        const val EXTRA_RESULT_CODE = "extra_result_code"
        const val EXTRA_RESULT_DATA = "extra_result_data"

        @Volatile
        var isRunning: Boolean = false
            private set
    }
}
