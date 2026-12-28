package com.studyontv.tv

import android.content.Context
import android.media.MediaPlayer
import android.media.PlaybackParams
import android.os.Build
import android.os.Handler
import android.os.Looper

/**
 * Offline Vietnamese voice clip queue player (Hoai My MP3 clips in assets/web/assets/audio/clips/).
 * Plays clip sequences smoothly with 25ms inter-clip gap and optional speed rate (API 23+).
 */
object ClipAudioPlayer {
    private val CLIP_NAME_PATTERN = Regex("^[a-z0-9_]{1,40}$")
    private val handler = Handler(Looper.getMainLooper())
    private val queue = ArrayList<String>()
    private var player: MediaPlayer? = null
    private var clipRate: Float = 1.0f
    private var onComplete: (() -> Unit)? = null

    fun isValidClipName(name: String): Boolean = CLIP_NAME_PATTERN.matches(name)

    fun play(
        context: Context,
        clips: List<String>,
        rate: Float = 1.0f,
        onDone: (() -> Unit)? = null
    ) {
        val appCtx = context.applicationContext
        val clean = ArrayList<String>(clips.size)
        for (raw in clips) {
            val token = raw.trim()
            if (token.isEmpty()) continue
            if (token.startsWith("tts:") || isValidClipName(token)) clean.add(token)
        }
        handler.post {
            stopInternal()
            if (clean.isEmpty()) {
                onDone?.invoke()
                return@post
            }
            clipRate = if (rate in 0.5f..2.0f) rate else 1.0f
            onComplete = onDone
            queue.addAll(clean)
            playNext(appCtx)
        }
    }

    fun stop() {
        handler.post { stopInternal() }
    }

    private fun stopInternal() {
        handler.removeCallbacksAndMessages(null)
        queue.clear()
        clipRate = 1.0f
        onComplete = null
        releasePlayer()
    }

    private fun releasePlayer() {
        val mp = player ?: return
        player = null
        try { mp.stop() } catch (_: Exception) { }
        try { mp.release() } catch (_: Exception) { }
    }

    private fun playNext(context: Context) {
        if (queue.isEmpty()) {
            val cb = onComplete
            onComplete = null
            handler.postDelayed({ cb?.invoke() }, 40L)
            return
        }
        val next = queue.removeAt(0)
        releasePlayer()
        if (next.startsWith("tts:")) {
            val text = next.removePrefix("tts:").trim()
            if (text.isNotEmpty()) {
                try { SpeechReader.read(context, text, "vi-VN") } catch (_: Exception) { }
            }
            handler.postDelayed({ playNext(context) }, 1100L)
            return
        }
        try {
            val afd = context.assets.openFd("web/assets/audio/clips/$next.mp3")
            val mp = MediaPlayer()
            try {
                mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
            } finally {
                try { afd.close() } catch (_: Exception) { }
            }
            mp.setOnCompletionListener { finished ->
                try { finished.release() } catch (_: Exception) { }
                if (player == finished) player = null
                handler.postDelayed({ playNext(context) }, 25L)
            }
            mp.setOnErrorListener { failed, _, _ ->
                try { failed.release() } catch (_: Exception) { }
                if (player == failed) player = null
                handler.postDelayed({ playNext(context) }, 25L)
                true
            }
            mp.prepare()
            if (clipRate != 1.0f && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                try {
                    mp.playbackParams = PlaybackParams().setSpeed(clipRate)
                } catch (_: Exception) { }
            }
            mp.start()
            player = mp
        } catch (_: Exception) {
            handler.postDelayed({ playNext(context) }, 25L)
        }
    }
}
