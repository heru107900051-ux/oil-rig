import JSZip from 'jszip';
import {
  AnalyzerConfig,
  ArrowDirection,
  DEFAULT_DISPLAY_SETTINGS,
  DisplaySettings,
} from '../types/vision';

export interface AndroidProjectFile {
  path: string;
  language: 'kotlin' | 'xml' | 'yaml' | 'properties';
  content: string;
}

const f = (n: number): string => `${n.toFixed(3)}f`;

export function generateAndroidProjectFiles(
  config: AnalyzerConfig,
  displaySettings: DisplaySettings = DEFAULT_DISPLAY_SETTINGS,
): AndroidProjectFile[] {
  const androidManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.Material3.DayNight.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".OilClickerAccessibilityService"
            android:exported="true"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/accessibility_service_config" />
        </service>

        <service
            android:name=".OilOverlayService"
            android:exported="false"
            android:foregroundServiceType="mediaProjection" />

    </application>
</manifest>
`;

  const accessibilityConfig = `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityFlags="flagDefault"
    android:canPerformGestures="true"
    android:description="@string/accessibility_description"
    android:notificationTimeout="50" />
`;

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">OilRP AI Clicker</string>
    <string name="accessibility_description">Menjalankan ketukan dan tahan otomatis pada minigame OilRP berdasarkan analisis visual layar.</string>
</resources>
`;

  const oilVisionAnalyzerKt = `package com.example.oilrpai

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.PointF
import kotlin.math.max
import kotlin.math.min

enum class ArrowDirection {
    UP, DOWN, LEFT, RIGHT
}

sealed class MinigameDecision {
    data object HoldStart : MinigameDecision()
    data object HoldRelease : MinigameDecision()
    data object TapNow : MinigameDecision()
    data class PressArrow(val direction: ArrowDirection) : MinigameDecision()
    data object Idle : MinigameDecision()
}

data class VisionConfig(
    val holdX: Float = ${f(config.holdButtonPos.x)},
    val holdY: Float = ${f(config.holdButtonPos.y)},
    val tapX: Float = ${f(config.tapButtonPos.x)},
    val tapY: Float = ${f(config.tapButtonPos.y)},
    val upX: Float = ${f(config.arrowButtons[ArrowDirection.UP].x)},
    val upY: Float = ${f(config.arrowButtons[ArrowDirection.UP].y)},
    val downX: Float = ${f(config.arrowButtons[ArrowDirection.DOWN].x)},
    val downY: Float = ${f(config.arrowButtons[ArrowDirection.DOWN].y)},
    val leftX: Float = ${f(config.arrowButtons[ArrowDirection.LEFT].x)},
    val leftY: Float = ${f(config.arrowButtons[ArrowDirection.LEFT].y)},
    val rightX: Float = ${f(config.arrowButtons[ArrowDirection.RIGHT].x)},
    val rightY: Float = ${f(config.arrowButtons[ArrowDirection.RIGHT].y)},
    val barLeft: Float = ${f(config.scanBarRect.left)},
    val barTop: Float = ${f(config.scanBarRect.top)},
    val barRight: Float = ${f(config.scanBarRect.right)},
    val barBottom: Float = ${f(config.scanBarRect.bottom)},
    val hueMin: Float = ${f(config.hueMin)},
    val hueMax: Float = ${f(config.hueMax)},
    val satMin: Float = ${f(config.satMin)},
    val valMin: Float = ${f(config.valMin)},
    val stage1GreenThreshold: Int = ${config.stage1GreenThreshold},
    val stage2WhiteThreshold: Int = ${config.stage2WhiteThreshold},
    val stage2GreenThreshold: Int = ${config.stage2GreenThreshold},
    val tapDurationMs: Long = ${Math.round(config.tapDurationMs)}L,
    val holdDurationMs: Long = ${Math.round(config.holdDurationMs)}L,
    val actionCooldownMs: Long = ${Math.round(config.actionCooldownMs)}L,
    val floatingEnabled: Boolean = ${displaySettings.androidFloatingOverlay},
    val floatingCompact: Boolean = ${displaySettings.androidCompactOverlay},
    val floatingOpacity: Float = ${f(displaySettings.androidOverlayOpacity)},
    val scanIntervalMs: Long = ${Math.round(displaySettings.androidScanIntervalMs)}L,
    val buttonSize: String = "${displaySettings.androidButtonSize}",
    val floatingOrientation: String = "${displaySettings.androidFloatingOrientation}",
    val showPauseButton: Boolean = ${displaySettings.androidShowPauseButton},
    val showStageButton: Boolean = ${displaySettings.androidShowStageButton},
    val showTargetPinsButton: Boolean = ${displaySettings.androidShowTargetPinsButton}
) {
    companion object {
        const val PREFS_NAME = "OilRPPrefs"

        fun load(context: Context): VisionConfig {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val defaults = VisionConfig()
            return VisionConfig(
                holdX = prefs.getFloat("holdX", defaults.holdX),
                holdY = prefs.getFloat("holdY", defaults.holdY),
                tapX = prefs.getFloat("tapX", defaults.tapX),
                tapY = prefs.getFloat("tapY", defaults.tapY),
                upX = prefs.getFloat("upX", defaults.upX),
                upY = prefs.getFloat("upY", defaults.upY),
                downX = prefs.getFloat("downX", defaults.downX),
                downY = prefs.getFloat("downY", defaults.downY),
                leftX = prefs.getFloat("leftX", defaults.leftX),
                leftY = prefs.getFloat("leftY", defaults.leftY),
                rightX = prefs.getFloat("rightX", defaults.rightX),
                rightY = prefs.getFloat("rightY", defaults.rightY),
                barLeft = prefs.getFloat("barLeft", defaults.barLeft),
                barTop = prefs.getFloat("barTop", defaults.barTop),
                barRight = prefs.getFloat("barRight", defaults.barRight),
                barBottom = prefs.getFloat("barBottom", defaults.barBottom),
                hueMin = prefs.getFloat("hueMin", defaults.hueMin),
                hueMax = prefs.getFloat("hueMax", defaults.hueMax),
                satMin = prefs.getFloat("satMin", defaults.satMin),
                valMin = prefs.getFloat("valMin", defaults.valMin),
                stage1GreenThreshold = prefs.getInt("stage1GreenThreshold", defaults.stage1GreenThreshold),
                stage2WhiteThreshold = prefs.getInt("stage2WhiteThreshold", defaults.stage2WhiteThreshold),
                stage2GreenThreshold = prefs.getInt("stage2GreenThreshold", defaults.stage2GreenThreshold),
                tapDurationMs = prefs.getLong("tapDurationMs", defaults.tapDurationMs),
                holdDurationMs = prefs.getLong("holdDurationMs", defaults.holdDurationMs),
                actionCooldownMs = prefs.getLong("actionCooldownMs", defaults.actionCooldownMs),
                floatingEnabled = prefs.getBoolean("floatingEnabled", defaults.floatingEnabled),
                floatingCompact = prefs.getBoolean("floatingCompact", defaults.floatingCompact),
                floatingOpacity = prefs.getFloat("floatingOpacity", defaults.floatingOpacity),
                scanIntervalMs = prefs.getLong("scanIntervalMs", defaults.scanIntervalMs),
                buttonSize = prefs.getString("buttonSize", defaults.buttonSize) ?: defaults.buttonSize,
                floatingOrientation = prefs.getString("floatingOrientation", defaults.floatingOrientation) ?: defaults.floatingOrientation,
                showPauseButton = prefs.getBoolean("showPauseButton", defaults.showPauseButton),
                showStageButton = prefs.getBoolean("showStageButton", defaults.showStageButton),
                showTargetPinsButton = prefs.getBoolean("showTargetPinsButton", defaults.showTargetPinsButton)
            )
        }

        fun save(context: Context, cfg: VisionConfig) {
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit()
                .putFloat("holdX", cfg.holdX)
                .putFloat("holdY", cfg.holdY)
                .putFloat("tapX", cfg.tapX)
                .putFloat("tapY", cfg.tapY)
                .putFloat("upX", cfg.upX)
                .putFloat("upY", cfg.upY)
                .putFloat("downX", cfg.downX)
                .putFloat("downY", cfg.downY)
                .putFloat("leftX", cfg.leftX)
                .putFloat("leftY", cfg.leftY)
                .putFloat("rightX", cfg.rightX)
                .putFloat("rightY", cfg.rightY)
                .putFloat("barLeft", cfg.barLeft)
                .putFloat("barTop", cfg.barTop)
                .putFloat("barRight", cfg.barRight)
                .putFloat("barBottom", cfg.barBottom)
                .putFloat("hueMin", cfg.hueMin)
                .putFloat("hueMax", cfg.hueMax)
                .putFloat("satMin", cfg.satMin)
                .putFloat("valMin", cfg.valMin)
                .putInt("stage1GreenThreshold", cfg.stage1GreenThreshold)
                .putInt("stage2WhiteThreshold", cfg.stage2WhiteThreshold)
                .putInt("stage2GreenThreshold", cfg.stage2GreenThreshold)
                .putLong("tapDurationMs", cfg.tapDurationMs)
                .putLong("holdDurationMs", cfg.holdDurationMs)
                .putLong("actionCooldownMs", cfg.actionCooldownMs)
                .putBoolean("floatingEnabled", cfg.floatingEnabled)
                .putBoolean("floatingCompact", cfg.floatingCompact)
                .putFloat("floatingOpacity", cfg.floatingOpacity)
                .putLong("scanIntervalMs", cfg.scanIntervalMs)
                .putString("buttonSize", cfg.buttonSize)
                .putString("floatingOrientation", cfg.floatingOrientation)
                .putBoolean("showPauseButton", cfg.showPauseButton)
                .putBoolean("showStageButton", cfg.showStageButton)
                .putBoolean("showTargetPinsButton", cfg.showTargetPinsButton)
                .apply()
        }
    }
}

class OilVisionAnalyzer(
    private val config: VisionConfig = VisionConfig()
) {

    fun isGreenPixel(color: Int): Boolean {
        val hsv = FloatArray(3)
        Color.colorToHSV(color, hsv)
        val hue = hsv[0]
        val sat = hsv[1]
        val valBright = hsv[2]
        // Rentang HSV hijau terang/neon pada zona hijau bar minigame
        return hue in config.hueMin..config.hueMax && sat >= config.satMin && valBright >= config.valMin
    }

    /**
     * Tahap 1: Memompa Minyak - cek apakah area bar di sekitar indikator sudah masuk zona hijau.
     * Jika sudah menyentuh zona hijau, kembalikan HoldRelease agar tombol dilepas.
     */
    fun analyzeStage1Pump(frame: Bitmap, isHolding: Boolean): MinigameDecision {
        val barTop = (frame.height * config.barTop).toInt().coerceIn(0, frame.height - 1)
        val barBottom = (frame.height * config.barBottom).toInt().coerceIn(barTop + 1, frame.height)
        val barLeft = (frame.width * config.barLeft).toInt().coerceIn(0, frame.width - 1)
        val barRight = (frame.width * config.barRight).toInt().coerceIn(barLeft + 1, frame.width)

        var greenCount = 0
        for (y in barTop until barBottom step 3) {
            for (x in barLeft until barRight step 3) {
                if (isGreenPixel(frame.getPixel(x, y))) {
                    greenCount++
                }
            }
        }

        return if (!isHolding) {
            MinigameDecision.HoldStart
        } else if (greenCount > config.stage1GreenThreshold) {
            MinigameDecision.HoldRelease
        } else {
            MinigameDecision.Idle
        }
    }

    /**
     * Tahap 2: Menyuling Minyak - deteksi apakah bilah putih vertikal berada di atas zona hijau.
     */
    fun analyzeStage2Refine(frame: Bitmap): MinigameDecision {
        val barTop = (frame.height * config.barTop).toInt().coerceIn(0, frame.height - 1)
        val barBottom = (frame.height * config.barBottom).toInt().coerceIn(barTop + 1, frame.height)
        val barLeft = (frame.width * config.barLeft).toInt().coerceIn(0, frame.width - 1)
        val barRight = (frame.width * config.barRight).toInt().coerceIn(barLeft + 1, frame.width)

        var brightWhitePixels = 0
        var greenPixels = 0

        for (y in barTop until barBottom step 2) {
            for (x in barLeft until barRight step 2) {
                val px = frame.getPixel(x, y)
                val r = Color.red(px)
                val g = Color.green(px)
                val b = Color.blue(px)

                if (r > 220 && g > 220 && b > 220) {
                    brightWhitePixels++
                }
                if (isGreenPixel(px)) {
                    greenPixels++
                }
            }
        }

        return if (brightWhitePixels > config.stage2WhiteThreshold && greenPixels > config.stage2GreenThreshold) {
            MinigameDecision.TapNow
        } else {
            MinigameDecision.Idle
        }
    }

    /**
     * Tahap 3: Mencampur Minyak - mendeteksi panah yang menyala pada baris urutan panah
     * dan memetakkannya ke tombol ATAS / BAWAH / KIRI / KANAN.
     */
    fun analyzeStage3MixArrows(frame: Bitmap): MinigameDecision {
        val seqY = (frame.height * ${f(config.stage3SeqY)}).toInt()
        val slotXs = listOf(
            (frame.width * ${f(config.stage3SlotXs[0])}).toInt(),
            (frame.width * ${f(config.stage3SlotXs[1])}).toInt(),
            (frame.width * ${f(config.stage3SlotXs[2])}).toInt(),
            (frame.width * ${f(config.stage3SlotXs[3])}).toInt()
        )

        val hsv = FloatArray(3)
        for (slotX in slotXs) {
            if (slotX in 0 until frame.width && seqY in 0 until frame.height) {
                var slotLit = false
                for (dy in -2..2) {
                    for (dx in -2..2) {
                        val sx = min(frame.width - 1, max(0, slotX + dx))
                        val sy = min(frame.height - 1, max(0, seqY + dy))
                        val px = frame.getPixel(sx, sy)
                        Color.colorToHSV(px, hsv)
                        if (hsv[2] > ${f(config.stage3BrightThreshold)} || isGreenPixel(px)) {
                            slotLit = true
                            break
                        }
                    }
                    if (slotLit) break
                }

                if (slotLit) {
                    val detectedDir = classifyArrowShape(frame, slotX, seqY)
                    if (detectedDir != null) {
                        return MinigameDecision.PressArrow(detectedDir)
                    }
                }
            }
        }
        return MinigameDecision.Idle
    }

    private fun classifyArrowShape(frame: Bitmap, centerX: Int, centerY: Int): ArrowDirection? {
        val radius = max(8, (frame.width * 0.018f).toInt())
        val hsv = FloatArray(3)

        var topMass = 0
        var bottomMass = 0
        var leftMass = 0
        var rightMass = 0
        var totalBright = 0

        var topSpan = 0
        var bottomSpan = 0
        var leftSpan = 0
        var rightSpan = 0

        for (dy in -radius..radius) {
            val py = centerY + dy
            if (py !in 0 until frame.height) continue

            var rowMinX = radius + 1
            var rowMaxX = -radius - 1
            for (dx in -radius..radius) {
                val px = centerX + dx
                if (px !in 0 until frame.width) continue
                val color = frame.getPixel(px, py)
                Color.colorToHSV(color, hsv)
                if (hsv[2] <= 0.72f && !isGreenPixel(color)) continue

                totalBright++
                if (dy < -1) topMass++
                if (dy > 1) bottomMass++
                if (dx < -1) leftMass++
                if (dx > 1) rightMass++
                if (dx < rowMinX) rowMinX = dx
                if (dx > rowMaxX) rowMaxX = dx
            }

            if (rowMaxX >= rowMinX) {
                val span = rowMaxX - rowMinX + 1
                if (dy in (-radius * 0.65f).toInt()..(-radius * 0.25f).toInt()) {
                    topSpan = max(topSpan, span)
                }
                if (dy in (radius * 0.25f).toInt()..(radius * 0.65f).toInt()) {
                    bottomSpan = max(bottomSpan, span)
                }
            }
        }

        for (dx in -radius..radius) {
            val px = centerX + dx
            if (px !in 0 until frame.width) continue
            var colMinY = radius + 1
            var colMaxY = -radius - 1
            for (dy in -radius..radius) {
                val py = centerY + dy
                if (py !in 0 until frame.height) continue
                val color = frame.getPixel(px, py)
                Color.colorToHSV(color, hsv)
                if (hsv[2] > 0.72f || isGreenPixel(color)) {
                    if (dy < colMinY) colMinY = dy
                    if (dy > colMaxY) colMaxY = dy
                }
            }
            if (colMaxY >= colMinY) {
                val span = colMaxY - colMinY + 1
                if (dx in (-radius * 0.65f).toInt()..(-radius * 0.25f).toInt()) {
                    leftSpan = max(leftSpan, span)
                }
                if (dx in (radius * 0.25f).toInt()..(radius * 0.65f).toInt()) {
                    rightSpan = max(rightSpan, span)
                }
            }
        }

        if (totalBright < 8) return null

        val scores = listOf(
            ArrowDirection.UP to ((topSpan - bottomSpan) * 1.5f + (topMass - bottomMass)),
            ArrowDirection.DOWN to ((bottomSpan - topSpan) * 1.5f + (bottomMass - topMass)),
            ArrowDirection.LEFT to ((leftSpan - rightSpan) * 1.5f + (leftMass - rightMass)),
            ArrowDirection.RIGHT to ((rightSpan - leftSpan) * 1.5f + (rightMass - leftMass))
        )
        val best = scores.maxByOrNull { it.second }
        return if (best != null && best.second > 2f) best.first else null
    }

    fun getTargetPoint(decision: MinigameDecision, screenWidth: Int, screenHeight: Int): PointF? {
        val norm = when (decision) {
            MinigameDecision.HoldStart, MinigameDecision.HoldRelease -> PointF(config.holdX, config.holdY)
            MinigameDecision.TapNow -> PointF(config.tapX, config.tapY)
            is MinigameDecision.PressArrow -> when (decision.direction) {
                ArrowDirection.UP -> PointF(config.upX, config.upY)
                ArrowDirection.DOWN -> PointF(config.downX, config.downY)
                ArrowDirection.LEFT -> PointF(config.leftX, config.leftY)
                ArrowDirection.RIGHT -> PointF(config.rightX, config.rightY)
            }
            MinigameDecision.Idle -> null
        } ?: return null

        return PointF(norm.x * screenWidth, norm.y * screenHeight)
    }
}
`;

  const accessibilityServiceKt = `package com.example.oilrpai

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.graphics.PointF
import android.view.accessibility.AccessibilityEvent

class OilClickerAccessibilityService : AccessibilityService() {

    companion object {
        @Volatile
        var instance: OilClickerAccessibilityService? = null
            private set
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
    }

    override fun onDestroy() {
        instance = null
        super.onDestroy()
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // Event dipicu dari kontrol overlay / loop analisis layar
    }

    override fun onInterrupt() {
        // Dibersihkan jika service diinterupsi sistem
    }

    fun tapAt(point: PointF, durationMs: Long = 60L) {
        val path = Path().apply {
            moveTo(point.x, point.y)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, durationMs)
        val gesture = GestureDescription.Builder().addStroke(stroke).build()
        dispatchGesture(gesture, null, null)
    }

    fun holdAt(point: PointF, holdDurationMs: Long = 600L) {
        val path = Path().apply {
            moveTo(point.x, point.y)
        }
        val stroke = GestureDescription.StrokeDescription(path, 0L, holdDurationMs)
        val gesture = GestureDescription.Builder().addStroke(stroke).build()
        dispatchGesture(gesture, null, null)
    }
}
`;

  const overlayServiceKt = `package com.example.oilrpai

import android.annotation.SuppressLint
import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat

class OilOverlayService : Service() {

    companion object {
        const val EXTRA_RESULT_CODE = "result_code"
        const val EXTRA_RESULT_DATA = "result_data"
        const val EXTRA_STAGE = "stage"
        private const val CHANNEL_ID = "oilrp_clicker_channel"
        private const val NOTIFICATION_ID = 1001
    }

    private lateinit var visionConfig: VisionConfig
    private lateinit var analyzer: OilVisionAnalyzer
    private val handler = Handler(Looper.getMainLooper())

    private var mediaProjection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var windowManager: WindowManager? = null
    private var floatingView: View? = null
    private val targetPinViews = mutableListOf<View>()
    private var pinsVisible = false

    private var screenWidth = 1080
    private var screenHeight = 2400
    private var activeStage = 1
    private var isPaused = false
    private var isHolding = false
    private var lastActionMs = 0L

    private val frameLoop = object : Runnable {
        override fun run() {
            if (!isPaused && !pinsVisible) {
                processLatestFrame()
            }
            handler.postDelayed(this, visionConfig.scanIntervalMs.coerceIn(40L, 250L))
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        visionConfig = VisionConfig.load(this)
        analyzer = OilVisionAnalyzer(visionConfig)

        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildNotification())

        activeStage = intent?.getIntExtra(EXTRA_STAGE, 1) ?: 1
        val resultCode = intent?.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED)
            ?: Activity.RESULT_CANCELED
        val resultData = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent?.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent?.getParcelableExtra(EXTRA_RESULT_DATA)
        }

        val metrics = resources.displayMetrics
        screenWidth = metrics.widthPixels
        screenHeight = metrics.heightPixels

        if (visionConfig.floatingEnabled && Settings.canDrawOverlays(this)) {
            showFloatingControls()
        }

        if (resultCode == Activity.RESULT_OK && resultData != null) {
            startProjection(resultCode, resultData)
        }
        return START_NOT_STICKY
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun showFloatingControls() {
        removeFloatingControls()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager

        val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            overlayType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 32
            y = 180
        }

        val bg = GradientDrawable().apply {
            setColor(Color.parseColor("#0F172A"))
            cornerRadius = 24f
            setStroke(2, Color.parseColor("#334155"))
        }

        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = bg
            alpha = visionConfig.floatingOpacity.coerceIn(0.35f, 1.0f)
            setPadding(24, 18, 24, 18)
        }

        val header = TextView(this).apply {
            text = if (visionConfig.floatingCompact) "OilRP S$activeStage" else "OilRP Control · Tahap $activeStage"
            setTextColor(Color.WHITE)
            textSize = 12f
        }

        var initialX = 0
        var initialY = 0
        var initialTouchX = 0f
        var initialTouchY = 0f

        header.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initialX = params.x
                    initialY = params.y
                    initialTouchX = event.rawX
                    initialTouchY = event.rawY
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    params.x = initialX + (event.rawX - initialTouchX).toInt()
                    params.y = initialY + (event.rawY - initialTouchY).toInt()
                    windowManager?.updateViewLayout(container, params)
                    true
                }
                else -> false
            }
        }

        val isVertical = visionConfig.floatingOrientation == "vertical"
        val btnTextSize = when (visionConfig.buttonSize) {
            "small" -> 10f
            "large" -> 13f
            else -> 11f
        }
        val btnPadH = when (visionConfig.buttonSize) {
            "small" -> 14
            "large" -> 28
            else -> 20
        }

        val btnRow = LinearLayout(this).apply {
            orientation = if (isVertical) LinearLayout.VERTICAL else LinearLayout.HORIZONTAL
            setPadding(0, 10, 0, 0)
        }

        fun makeBtn(label: String, onClick: (Button) -> Unit): Button {
            return Button(this).apply {
                text = label
                textSize = btnTextSize
                setPadding(btnPadH, 8, btnPadH, 8)
                setOnClickListener { onClick(this) }
            }
        }

        if (visionConfig.showPauseButton) {
            btnRow.addView(makeBtn("Jeda") { btn ->
                isPaused = !isPaused
                isHolding = false
                btn.text = if (isPaused) "Lanjut" else "Jeda"
            })
        }

        if (visionConfig.showStageButton && !visionConfig.floatingCompact) {
            btnRow.addView(makeBtn("S$activeStage") { btn ->
                activeStage = if (activeStage >= 3) 1 else activeStage + 1
                isHolding = false
                btn.text = "S$activeStage"
                header.text = "OilRP Control · Tahap $activeStage"
                if (pinsVisible) {
                    showTargetPins()
                }
            })
        }

        if (visionConfig.showTargetPinsButton) {
            btnRow.addView(makeBtn("Pin") { btn ->
                if (pinsVisible) {
                    removeTargetPins()
                    btn.text = "Pin"
                } else {
                    showTargetPins()
                    btn.text = "Simpan Pin"
                }
            })
        }

        btnRow.addView(makeBtn("Tutup") {
            stopSelf()
        })

        container.addView(header)
        container.addView(btnRow)

        floatingView = container
        windowManager?.addView(container, params)
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun showTargetPins() {
        removeTargetPins()
        val wm = windowManager ?: return
        pinsVisible = true

        val overlayType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        data class PinSpec(val label: String, val colorHex: String, val xNorm: Float, val yNorm: Float, val onSave: (Float, Float) -> Unit)

        val specs = when (activeStage) {
            1 -> listOf(PinSpec("HOLD", "#F59E0B", visionConfig.holdX, visionConfig.holdY) { x, y ->
                visionConfig = visionConfig.copy(holdX = x, holdY = y)
            })
            2 -> listOf(PinSpec("TAP", "#22C55E", visionConfig.tapX, visionConfig.tapY) { x, y ->
                visionConfig = visionConfig.copy(tapX = x, tapY = y)
            })
            else -> listOf(
                PinSpec("UP", "#38BDF8", visionConfig.upX, visionConfig.upY) { x, y ->
                    visionConfig = visionConfig.copy(upX = x, upY = y)
                },
                PinSpec("DN", "#A855F7", visionConfig.downX, visionConfig.downY) { x, y ->
                    visionConfig = visionConfig.copy(downX = x, downY = y)
                },
                PinSpec("LT", "#EC4899", visionConfig.leftX, visionConfig.leftY) { x, y ->
                    visionConfig = visionConfig.copy(leftX = x, leftY = y)
                },
                PinSpec("RT", "#14B8A6", visionConfig.rightX, visionConfig.rightY) { x, y ->
                    visionConfig = visionConfig.copy(rightX = x, rightY = y)
                }
            )
        }

        for (spec in specs) {
            val pinSize = 96
            val params = WindowManager.LayoutParams(
                pinSize,
                pinSize,
                overlayType,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                PixelFormat.TRANSLUCENT
            ).apply {
                gravity = Gravity.TOP or Gravity.START
                x = (spec.xNorm * screenWidth - pinSize / 2f).toInt()
                y = (spec.yNorm * screenHeight - pinSize / 2f).toInt()
            }

            val circleBg = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#CC0F172A"))
                setStroke(5, Color.parseColor(spec.colorHex))
            }

            val pin = TextView(this).apply {
                text = spec.label
                gravity = Gravity.CENTER
                setTextColor(Color.parseColor(spec.colorHex))
                textSize = 11f
                background = circleBg
            }

            var startX = 0
            var startY = 0
            var touchX = 0f
            var touchY = 0f

            pin.setOnTouchListener { _, event ->
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> {
                        startX = params.x
                        startY = params.y
                        touchX = event.rawX
                        touchY = event.rawY
                        true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        params.x = startX + (event.rawX - touchX).toInt()
                        params.y = startY + (event.rawY - touchY).toInt()
                        wm.updateViewLayout(pin, params)
                        true
                    }
                    MotionEvent.ACTION_UP -> {
                        val centerNormX = ((params.x + pinSize / 2f) / screenWidth).coerceIn(0.05f, 0.95f)
                        val centerNormY = ((params.y + pinSize / 2f) / screenHeight).coerceIn(0.05f, 0.95f)
                        spec.onSave(centerNormX, centerNormY)
                        VisionConfig.save(this@OilOverlayService, visionConfig)
                        analyzer = OilVisionAnalyzer(visionConfig)
                        true
                    }
                    else -> false
                }
            }

            targetPinViews.add(pin)
            wm.addView(pin, params)
        }
    }

    private fun removeTargetPins() {
        pinsVisible = false
        for (pin in targetPinViews) {
            runCatching { windowManager?.removeView(pin) }
        }
        targetPinViews.clear()
    }

    private fun removeFloatingControls() {
        removeTargetPins()
        floatingView?.let {
            runCatching { windowManager?.removeView(it) }
        }
        floatingView = null
    }

    private fun startProjection(resultCode: Int, data: Intent) {
        val metrics = resources.displayMetrics
        screenWidth = metrics.widthPixels
        screenHeight = metrics.heightPixels

        val mgr = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        mediaProjection = mgr.getMediaProjection(resultCode, data)

        imageReader = ImageReader.newInstance(
            screenWidth,
            screenHeight,
            PixelFormat.RGBA_8888,
            2
        )

        virtualDisplay = mediaProjection?.createVirtualDisplay(
            "OilRPCapture",
            screenWidth,
            screenHeight,
            metrics.densityDpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
            imageReader?.surface,
            null,
            handler
        )

        handler.removeCallbacks(frameLoop)
        handler.post(frameLoop)
    }

    private fun processLatestFrame() {
        val image = imageReader?.acquireLatestImage() ?: return
        try {
            val plane = image.planes[0]
            val buffer = plane.buffer
            val pixelStride = plane.pixelStride
            val rowStride = plane.rowStride
            val rowPadding = rowStride - pixelStride * screenWidth

            val bitmap = Bitmap.createBitmap(
                screenWidth + rowPadding / pixelStride,
                screenHeight,
                Bitmap.Config.ARGB_8888
            )
            bitmap.copyPixelsFromBuffer(buffer)

            val cropped = Bitmap.createBitmap(bitmap, 0, 0, screenWidth, screenHeight)
            bitmap.recycle()

            val decision = when (activeStage) {
                1 -> analyzer.analyzeStage1Pump(cropped, isHolding)
                2 -> analyzer.analyzeStage2Refine(cropped)
                3 -> analyzer.analyzeStage3MixArrows(cropped)
                else -> MinigameDecision.Idle
            }

            dispatchDecision(decision)
            cropped.recycle()
        } finally {
            image.close()
        }
    }

    private fun dispatchDecision(decision: MinigameDecision) {
        val service = OilClickerAccessibilityService.instance ?: return
        val point = analyzer.getTargetPoint(decision, screenWidth, screenHeight) ?: return
        val now = System.currentTimeMillis()
        if (now - lastActionMs < visionConfig.actionCooldownMs) return

        when (decision) {
            MinigameDecision.HoldStart -> {
                isHolding = true
                lastActionMs = now
                service.holdAt(point, visionConfig.holdDurationMs)
            }
            MinigameDecision.HoldRelease -> {
                isHolding = false
                lastActionMs = now
            }
            MinigameDecision.TapNow, is MinigameDecision.PressArrow -> {
                lastActionMs = now
                service.tapAt(point, visionConfig.tapDurationMs)
            }
            MinigameDecision.Idle -> Unit
        }
    }

    override fun onDestroy() {
        handler.removeCallbacks(frameLoop)
        removeFloatingControls()
        virtualDisplay?.release()
        imageReader?.close()
        mediaProjection?.stop()
        super.onDestroy()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "OilRP Vision Service",
                NotificationManager.IMPORTANCE_LOW
            )
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("OilRP AI Clicker Aktif")
            .setContentText("Menganalisis layar untuk tahap $activeStage")
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setOngoing(true)
            .build()
    }
}
`;

  const mainActivityKt = `package com.example.oilrpai

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.widget.Button
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Switch
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private var selectedStage = 1
    private var selectedButtonTarget = "HOLD"
    private lateinit var statusText: TextView
    private lateinit var currentConfig: VisionConfig

    private val projectionLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK && result.data != null) {
            VisionConfig.save(this, currentConfig)
            val intent = Intent(this, OilOverlayService::class.java).apply {
                putExtra(OilOverlayService.EXTRA_RESULT_CODE, result.resultCode)
                putExtra(OilOverlayService.EXTRA_RESULT_DATA, result.data)
                putExtra(OilOverlayService.EXTRA_STAGE, selectedStage)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(intent)
            } else {
                startService(intent)
            }
            statusText.text = "Status: Vision Service berjalan (Tahap $selectedStage)"
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        currentConfig = VisionConfig.load(this)

        val scroll = ScrollView(this)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 56, 48, 64)
        }
        scroll.addView(root)

        val title = TextView(this).apply {
            text = "OilRP AI Clicker"
            textSize = 24f
        }

        statusText = TextView(this).apply {
            text = "Status: Siap — Atur tombol & tampilan di bawah atau via Pin Mengambang"
            setPadding(0, 12, 0, 24)
        }

        val stageGroup = RadioGroup(this).apply {
            val s1 = RadioButton(context).apply { id = 1; text = "Tahap 1: Memompa Minyak"; isChecked = true }
            val s2 = RadioButton(context).apply { id = 2; text = "Tahap 2: Menyuling Minyak" }
            val s3 = RadioButton(context).apply { id = 3; text = "Tahap 3: Mencampur Panah" }
            addView(s1)
            addView(s2)
            addView(s3)
            setOnCheckedChangeListener { _, checkedId -> selectedStage = checkedId }
        }

        val btnAccessibility = Button(this).apply {
            text = "1. Aktifkan Accessibility Service"
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            }
        }

        val btnOverlayPerm = Button(this).apply {
            text = "2. Izinkan Tampilan Mengambang (Overlay)"
            setOnClickListener {
                if (!Settings.canDrawOverlays(this@MainActivity)) {
                    val uri = Uri.parse("package:$packageName")
                    startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, uri))
                } else {
                    statusText.text = "Izin overlay mengambang sudah aktif."
                }
            }
        }

        val btnStart = Button(this).apply {
            text = "3. Mulai Analisis Layar"
            setOnClickListener {
                if (OilClickerAccessibilityService.instance == null) {
                    statusText.text = "Aktifkan Accessibility Service terlebih dahulu."
                    return@setOnClickListener
                }
                val mgr = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
                projectionLauncher.launch(mgr.createScreenCaptureIntent())
            }
        }

        val btnStop = Button(this).apply {
            text = "Hentikan Service"
            setOnClickListener {
                stopService(Intent(this@MainActivity, OilOverlayService::class.java))
                statusText.text = "Status: Dihentikan"
            }
        }

        val buttonSectionTitle = TextView(this).apply {
            text = "Pengaturan Tombol & Posisi Target"
            textSize = 18f
            setPadding(0, 36, 0, 12)
        }

        fun getTargetXY(key: String): Pair<Float, Float> = when (key) {
            "HOLD" -> currentConfig.holdX to currentConfig.holdY
            "TAP" -> currentConfig.tapX to currentConfig.tapY
            "UP" -> currentConfig.upX to currentConfig.upY
            "DOWN" -> currentConfig.downX to currentConfig.downY
            "LEFT" -> currentConfig.leftX to currentConfig.leftY
            "RIGHT" -> currentConfig.rightX to currentConfig.rightY
            else -> currentConfig.holdX to currentConfig.holdY
        }

        lateinit var labelX: TextView
        lateinit var seekX: SeekBar
        lateinit var labelY: TextView
        lateinit var seekY: SeekBar

        fun syncTargetSliders() {
            val (tx, ty) = getTargetXY(selectedButtonTarget)
            labelX.text = "Posisi X ($selectedButtonTarget): \${String.format("%.3f", tx)}"
            seekX.progress = (((tx - 0.05f) / 0.90f) * 100f).toInt().coerceIn(0, 100)
            labelY.text = "Posisi Y ($selectedButtonTarget): \${String.format("%.3f", ty)}"
            seekY.progress = (((ty - 0.05f) / 0.90f) * 100f).toInt().coerceIn(0, 100)
        }

        val targetGroup = RadioGroup(this).apply {
            val keys = listOf("HOLD", "TAP", "UP", "DOWN", "LEFT", "RIGHT")
            keys.forEachIndexed { idx, key ->
                val rb = RadioButton(context).apply {
                    id = 100 + idx
                    text = "Tombol $key"
                    isChecked = key == "HOLD"
                }
                addView(rb)
            }
            setOnCheckedChangeListener { _, checkedId ->
                val keysList = listOf("HOLD", "TAP", "UP", "DOWN", "LEFT", "RIGHT")
                val idx = checkedId - 100
                if (idx in keysList.indices) {
                    selectedButtonTarget = keysList[idx]
                    syncTargetSliders()
                }
            }
        }

        labelX = TextView(this).apply { setPadding(0, 16, 0, 4) }
        seekX = SeekBar(this).apply {
            max = 100
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    val v = 0.05f + (progress / 100f) * 0.90f
                    labelX.text = "Posisi X ($selectedButtonTarget): \${String.format("%.3f", v)}"
                    if (!fromUser) return
                    currentConfig = when (selectedButtonTarget) {
                        "HOLD" -> currentConfig.copy(holdX = v)
                        "TAP" -> currentConfig.copy(tapX = v)
                        "UP" -> currentConfig.copy(upX = v)
                        "DOWN" -> currentConfig.copy(downX = v)
                        "LEFT" -> currentConfig.copy(leftX = v)
                        "RIGHT" -> currentConfig.copy(rightX = v)
                        else -> currentConfig
                    }
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {}
            })
        }

        labelY = TextView(this).apply { setPadding(0, 16, 0, 4) }
        seekY = SeekBar(this).apply {
            max = 100
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    val v = 0.05f + (progress / 100f) * 0.90f
                    labelY.text = "Posisi Y ($selectedButtonTarget): \${String.format("%.3f", v)}"
                    if (!fromUser) return
                    currentConfig = when (selectedButtonTarget) {
                        "HOLD" -> currentConfig.copy(holdY = v)
                        "TAP" -> currentConfig.copy(tapY = v)
                        "UP" -> currentConfig.copy(upY = v)
                        "DOWN" -> currentConfig.copy(downY = v)
                        "LEFT" -> currentConfig.copy(leftY = v)
                        "RIGHT" -> currentConfig.copy(rightY = v)
                        else -> currentConfig
                    }
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {}
            })
        }
        syncTargetSliders()

        val settingsTitle = TextView(this).apply {
            text = "Pengaturan Tampilan & Tombol Overlay"
            textSize = 18f
            setPadding(0, 36, 0, 12)
        }

        val switchFloating = Switch(this).apply {
            text = "Tampilkan Panel Kontrol Mengambang"
            isChecked = currentConfig.floatingEnabled
            setOnCheckedChangeListener { _, isChecked ->
                currentConfig = currentConfig.copy(floatingEnabled = isChecked)
            }
        }

        val switchCompact = Switch(this).apply {
            text = "Mode Overlay Ringkas (Compact)"
            isChecked = currentConfig.floatingCompact
            setOnCheckedChangeListener { _, isChecked ->
                currentConfig = currentConfig.copy(floatingCompact = isChecked)
            }
        }

        val switchPauseBtn = Switch(this).apply {
            text = "Tampilkan Tombol Jeda / Lanjut"
            isChecked = currentConfig.showPauseButton
            setOnCheckedChangeListener { _, isChecked ->
                currentConfig = currentConfig.copy(showPauseButton = isChecked)
            }
        }

        val switchStageBtn = Switch(this).apply {
            text = "Tampilkan Tombol Ganti Tahap"
            isChecked = currentConfig.showStageButton
            setOnCheckedChangeListener { _, isChecked ->
                currentConfig = currentConfig.copy(showStageButton = isChecked)
            }
        }

        val switchPinBtn = Switch(this).apply {
            text = "Tampilkan Tombol Pin Target (Geser di Game)"
            isChecked = currentConfig.showTargetPinsButton
            setOnCheckedChangeListener { _, isChecked ->
                currentConfig = currentConfig.copy(showTargetPinsButton = isChecked)
            }
        }

        val switchVertical = Switch(this).apply {
            text = "Susunan Tombol Mengambang Tegak (Vertikal)"
            isChecked = currentConfig.floatingOrientation == "vertical"
            setOnCheckedChangeListener { _, isChecked ->
                currentConfig = currentConfig.copy(
                    floatingOrientation = if (isChecked) "vertical" else "horizontal"
                )
            }
        }

        fun addFloatSlider(
            label: String,
            initial: Float,
            minVal: Float,
            maxVal: Float,
            onUpdate: (Float) -> Unit
        ) {
            val tv = TextView(this).apply {
                text = "$label: \${String.format("%.2f", initial)}"
                setPadding(0, 20, 0, 4)
            }
            val sb = SeekBar(this).apply {
                max = 100
                progress = (((initial - minVal) / (maxVal - minVal)) * 100f).toInt().coerceIn(0, 100)
                setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                    override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                        val value = minVal + (progress / 100f) * (maxVal - minVal)
                        tv.text = "$label: \${String.format("%.2f", value)}"
                        if (fromUser) onUpdate(value)
                    }
                    override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                    override fun onStopTrackingTouch(seekBar: SeekBar?) {}
                })
            }
            root.addView(tv)
            root.addView(sb)
        }

        root.addView(title)
        root.addView(statusText)
        root.addView(stageGroup)
        root.addView(btnAccessibility)
        root.addView(btnOverlayPerm)
        root.addView(btnStart)
        root.addView(btnStop)

        root.addView(buttonSectionTitle)
        root.addView(targetGroup)
        root.addView(labelX)
        root.addView(seekX)
        root.addView(labelY)
        root.addView(seekY)

        addFloatSlider("Durasi Ketuk (ms)", currentConfig.tapDurationMs.toFloat(), 25f, 200f) { v ->
            currentConfig = currentConfig.copy(tapDurationMs = v.toLong())
        }
        addFloatSlider("Durasi Tahan (ms)", currentConfig.holdDurationMs.toFloat(), 250f, 2000f) { v ->
            currentConfig = currentConfig.copy(holdDurationMs = v.toLong())
        }
        addFloatSlider("Jeda Antar Aksi (ms)", currentConfig.actionCooldownMs.toFloat(), 50f, 500f) { v ->
            currentConfig = currentConfig.copy(actionCooldownMs = v.toLong())
        }

        root.addView(settingsTitle)
        root.addView(switchFloating)
        root.addView(switchCompact)
        root.addView(switchPauseBtn)
        root.addView(switchStageBtn)
        root.addView(switchPinBtn)
        root.addView(switchVertical)

        addFloatSlider("Transparansi Overlay", currentConfig.floatingOpacity, 0.35f, 1.0f) { v ->
            currentConfig = currentConfig.copy(floatingOpacity = v)
        }
        addFloatSlider("Interval Scan (ms)", currentConfig.scanIntervalMs.toFloat(), 40f, 200f) { v ->
            currentConfig = currentConfig.copy(scanIntervalMs = v.toLong())
        }
        addFloatSlider("Area Scan Bar Top", currentConfig.barTop, 0.15f, 0.55f) { v ->
            currentConfig = currentConfig.copy(barTop = v)
        }
        addFloatSlider("Area Scan Bar Bottom", currentConfig.barBottom, 0.35f, 0.85f) { v ->
            currentConfig = currentConfig.copy(barBottom = v)
        }

        val btnSave = Button(this).apply {
            text = "Simpan Pengaturan Tombol & Tampilan"
            setOnClickListener {
                VisionConfig.save(this@MainActivity, currentConfig)
                statusText.text = "Pengaturan tombol, durasi, & tampilan tersimpan."
            }
        }

        val btnReset = Button(this).apply {
            text = "Reset ke Default Studio"
            setOnClickListener {
                currentConfig = VisionConfig()
                VisionConfig.save(this@MainActivity, currentConfig)
                recreate()
            }
        }

        root.addView(btnSave)
        root.addView(btnReset)
        setContentView(scroll)
    }
}
`;

  const settingsGradleKts = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "OilRPAIClicker"
include(":app")
`;

  const rootBuildGradleKts = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`;

  const appBuildGradleKts = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.example.oilrpai"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.example.oilrpai"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
}
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

  const githubWorkflow = `name: Build OilRP AI Clicker APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
      - uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'
      - name: Build Debug APK
        run: gradle assembleDebug
      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: OilRP-AI-Clicker-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
`;

  return [
    {
      path: 'app/src/main/java/com/example/oilrpai/OilVisionAnalyzer.kt',
      language: 'kotlin',
      content: oilVisionAnalyzerKt,
    },
    {
      path: 'app/src/main/java/com/example/oilrpai/OilClickerAccessibilityService.kt',
      language: 'kotlin',
      content: accessibilityServiceKt,
    },
    {
      path: 'app/src/main/java/com/example/oilrpai/OilOverlayService.kt',
      language: 'kotlin',
      content: overlayServiceKt,
    },
    {
      path: 'app/src/main/java/com/example/oilrpai/MainActivity.kt',
      language: 'kotlin',
      content: mainActivityKt,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      content: androidManifest,
    },
    {
      path: 'app/src/main/res/xml/accessibility_service_config.xml',
      language: 'xml',
      content: accessibilityConfig,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      content: stringsXml,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'kotlin',
      content: appBuildGradleKts,
    },
    {
      path: 'app/proguard-rules.pro',
      language: 'properties',
      content: '# Add project specific ProGuard rules here.\n',
    },
    {
      path: 'build.gradle.kts',
      language: 'kotlin',
      content: rootBuildGradleKts,
    },
    {
      path: 'settings.gradle.kts',
      language: 'kotlin',
      content: settingsGradleKts,
    },
    {
      path: 'gradle.properties',
      language: 'properties',
      content: gradleProperties,
    },
    {
      path: 'gradle/wrapper/gradle-wrapper.properties',
      language: 'properties',
      content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.7-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
    },
    {
      path: '.github/workflows/build-apk.yml',
      language: 'yaml',
      content: githubWorkflow,
    },
  ];
}

export async function downloadAndroidProjectZip(
  config: AnalyzerConfig,
  displaySettings: DisplaySettings = DEFAULT_DISPLAY_SETTINGS,
): Promise<void> {
  const zip = new JSZip();
  const files = generateAndroidProjectFiles(config, displaySettings);

  for (const file of files) {
    zip.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'OilRP-AI-Clicker-Android.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
