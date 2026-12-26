package com.chesscoach.overlay

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.chesscoach.overlay.chess.BoardState
import com.chesscoach.overlay.chess.ChessEngine
import com.chesscoach.overlay.chess.PieceColor
import com.chesscoach.overlay.data.Prefs
import com.chesscoach.overlay.databinding.ActivityMainBinding
import com.chesscoach.overlay.service.OverlayCoachService
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    private var practiceBoard: BoardState = BoardState.startingPosition()

    private val overlayPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        updatePermissionUi()
    }

    private val notificationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) {
        requestScreenCaptureAndStart()
    }

    private val screenCaptureLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK && result.data != null) {
            startOverlayService(result.resultCode, result.data!!)
        } else {
            Toast.makeText(this, "Screen capture permission is required to scan boards.", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        setupControls()
        setupPracticeBoard()
        updatePermissionUi()
    }

    override fun onResume() {
        super.onResume()
        updatePermissionUi()
    }

    private fun setupControls() {
        binding.switchStudyMode.isChecked = Prefs.isStudyMode(this)
        binding.switchStudyMode.setOnCheckedChangeListener { _, checked ->
            Prefs.setStudyMode(this, checked)
        }

        when (Prefs.getPlayingSideMode(this)) {
            Prefs.SIDE_BLACK -> binding.radioBlack.isChecked = true
            Prefs.SIDE_WHITE -> binding.radioWhite.isChecked = true
            else -> binding.radioAuto.isChecked = true
        }

        binding.radioSide.setOnCheckedChangeListener { _, checkedId ->
            val mode = when (checkedId) {
                R.id.radioBlack -> Prefs.SIDE_BLACK
                R.id.radioWhite -> Prefs.SIDE_WHITE
                else -> Prefs.SIDE_AUTO
            }
            Prefs.setPlayingSideMode(this, mode)
        }

        binding.btnGrantOverlay.setOnClickListener {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:$packageName")
            )
            overlayPermissionLauncher.launch(intent)
        }

        binding.btnToggleCoach.setOnClickListener {
            if (OverlayCoachService.isRunning) {
                stopService(Intent(this, OverlayCoachService::class.java))
                binding.btnToggleCoach.postDelayed({ updatePermissionUi() }, 250L)
            } else {
                startCoachFlow()
            }
        }
    }

    private fun startCoachFlow() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Please grant Draw over other apps first.", Toast.LENGTH_SHORT).show()
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            return
        }
        requestScreenCaptureAndStart()
    }

    private fun requestScreenCaptureAndStart() {
        val mpm = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        screenCaptureLauncher.launch(mpm.createScreenCaptureIntent())
    }

    private fun startOverlayService(resultCode: Int, data: Intent) {
        val intent = Intent(this, OverlayCoachService::class.java).apply {
            putExtra(OverlayCoachService.EXTRA_RESULT_CODE, resultCode)
            putExtra(OverlayCoachService.EXTRA_RESULT_DATA, data)
        }
        ContextCompat.startForegroundService(this, intent)
        binding.btnToggleCoach.text = "Stop Floating Coach"
        Toast.makeText(this, "ChessCoach bubble is now active!", Toast.LENGTH_SHORT).show()
    }

    private fun updatePermissionUi() {
        val hasOverlay = Settings.canDrawOverlays(this)
        if (hasOverlay) {
            binding.overlayPermBadge.text = "Ready"
            binding.overlayPermBadge.setBackgroundResource(R.drawable.bg_chip_ok)
            binding.overlayPermBadge.setTextColor(getColor(R.color.accent_emerald))
            binding.btnGrantOverlay.text = "Overlay Permission Granted"
            binding.btnGrantOverlay.isEnabled = false
        } else {
            binding.overlayPermBadge.text = "Grant"
            binding.overlayPermBadge.setBackgroundResource(R.drawable.bg_chip_pending)
            binding.overlayPermBadge.setTextColor(getColor(R.color.accent_gold))
            binding.btnGrantOverlay.text = "Open Overlay Permission"
            binding.btnGrantOverlay.isEnabled = true
        }

        binding.btnToggleCoach.text = if (OverlayCoachService.isRunning) {
            "Stop Floating Coach"
        } else {
            "Start Floating Coach"
        }
    }

    private fun setupPracticeBoard() {
        binding.miniBoard.board = practiceBoard
        binding.miniBoard.onSquareTapped = { tappedIndex ->
            handleBoardTap(tappedIndex)
        }

        binding.btnPracticeAnalyze.setOnClickListener {
            analyzePracticeBoard()
        }

        binding.btnPracticeReset.setOnClickListener {
            practiceBoard = BoardState.startingPosition()
            binding.miniBoard.board = practiceBoard
            binding.miniBoard.selectedSquare = -1
            binding.miniBoard.bestMoveArrow = null
            binding.practiceEvalBadge.text = "+0.00"
            binding.practiceTurnText.text = "White to move — tap a piece to play."
            binding.practiceCoachTitle.text = "Ready to coach"
            binding.practiceCoachBody.text = "Press Analyze to see the best principle and move arrow."
        }
    }

    private fun handleBoardTap(index: Int) {
        val selected = binding.miniBoard.selectedSquare
        val tappedPiece = practiceBoard.squares[index]

        if (selected == -1) {
            if (tappedPiece != null && tappedPiece.color == practiceBoard.sideToMove) {
                binding.miniBoard.selectedSquare = index
            }
            return
        }

        if (selected == index) {
            binding.miniBoard.selectedSquare = -1
            return
        }

        val legalMoves = ChessEngine.generateLegalMoves(practiceBoard)
        val matchingMove = legalMoves.firstOrNull { it.from == selected && it.to == index }
        if (matchingMove != null) {
            practiceBoard = ChessEngine.applyMove(practiceBoard, matchingMove)
            binding.miniBoard.board = practiceBoard
            binding.miniBoard.selectedSquare = -1
            binding.miniBoard.bestMoveArrow = null
            val sideName = if (practiceBoard.sideToMove == PieceColor.WHITE) "White" else "Black"
            binding.practiceTurnText.text = "$sideName to move — press Analyze for a coaching tip."
        } else if (tappedPiece != null && tappedPiece.color == practiceBoard.sideToMove) {
            binding.miniBoard.selectedSquare = index
        } else {
            binding.miniBoard.selectedSquare = -1
        }
    }

    private fun analyzePracticeBoard() {
        binding.practiceCoachTitle.text = "Thinking..."
        binding.practiceCoachBody.text = "Evaluating legal moves on-device."
        lifecycleScope.launch {
            val result = withContext(Dispatchers.Default) {
                ChessEngine.analyze(practiceBoard, depth = 2)
            }
            binding.practiceEvalBadge.text = result.evalFormatted
            binding.practiceCoachTitle.text = "${result.tip.severityLabel} • ${result.tip.conceptTitle}"
            binding.practiceCoachBody.text = result.tip.fullExplanation
            binding.miniBoard.bestMoveArrow = result.bestMove
        }
    }
}
