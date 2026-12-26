package com.chesscoach.overlay.data

import android.content.Context
import android.graphics.Rect
import com.chesscoach.overlay.chess.PieceColor

object Prefs {
    private const val PREF_NAME = "chesscoach_prefs"
    private const val KEY_STUDY_MODE = "study_mode"
    private const val KEY_SIDE = "playing_side"
    private const val KEY_BOARD_LEFT = "board_left"
    private const val KEY_BOARD_TOP = "board_top"
    private const val KEY_BOARD_RIGHT = "board_right"
    private const val KEY_BOARD_BOTTOM = "board_bottom"

    fun isStudyMode(context: Context): Boolean {
        return context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_STUDY_MODE, true)
    }

    fun setStudyMode(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_STUDY_MODE, enabled).apply()
    }

    const val SIDE_AUTO = "AUTO"
    const val SIDE_WHITE = "WHITE"
    const val SIDE_BLACK = "BLACK"

    fun getPlayingSideMode(context: Context): String {
        return context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getString(KEY_SIDE, SIDE_AUTO) ?: SIDE_AUTO
    }

    fun setPlayingSideMode(context: Context, mode: String) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit().putString(KEY_SIDE, mode).apply()
    }

    fun getPlayingSide(context: Context): PieceColor {
        return if (getPlayingSideMode(context) == SIDE_BLACK) PieceColor.BLACK else PieceColor.WHITE
    }

    fun setPlayingSide(context: Context, color: PieceColor) {
        setPlayingSideMode(context, color.name)
    }

    fun getBoardRect(context: Context, screenWidth: Int, screenHeight: Int): Rect {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        if (prefs.contains(KEY_BOARD_LEFT)) {
            return Rect(
                prefs.getInt(KEY_BOARD_LEFT, 0),
                prefs.getInt(KEY_BOARD_TOP, 0),
                prefs.getInt(KEY_BOARD_RIGHT, screenWidth),
                prefs.getInt(KEY_BOARD_BOTTOM, screenWidth)
            )
        }
        val size = (screenWidth * 0.92f).toInt()
        val left = (screenWidth - size) / 2
        val top = (screenHeight - size) / 2
        return Rect(left, top, left + size, top + size)
    }

    fun saveBoardRect(context: Context, rect: Rect) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putInt(KEY_BOARD_LEFT, rect.left)
            .putInt(KEY_BOARD_TOP, rect.top)
            .putInt(KEY_BOARD_RIGHT, rect.right)
            .putInt(KEY_BOARD_BOTTOM, rect.bottom)
            .apply()
    }
}
