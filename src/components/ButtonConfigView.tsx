import React, { useRef, useState } from 'react';
import { RotateCcw, Crosshair, Move, AlignHorizontalDistributeCenter } from 'lucide-react';
import {
  AnalyzerConfig,
  ArrowDirection,
  DEFAULT_ANALYZER_CONFIG,
  DEFAULT_DISPLAY_SETTINGS,
  DisplaySettings,
  FloatingButtonSize,
  FloatingOrientation,
  NormalizedPoint,
} from '../types/vision';

interface ButtonConfigViewProps {
  config: AnalyzerConfig;
  onConfigChange: (next: AnalyzerConfig) => void;
  displaySettings: DisplaySettings;
  onDisplayChange: (next: DisplaySettings) => void;
}

type ButtonKey = 'HOLD' | 'TAP' | ArrowDirection;

interface ButtonDescriptor {
  key: ButtonKey;
  label: string;
  color: string;
  description: string;
}

const BUTTONS: ButtonDescriptor[] = [
  {
    key: 'HOLD',
    label: 'HOLD (Stage 1)',
    color: '#f59e0b',
    description: 'Tombol tahan pompa minyak',
  },
  {
    key: 'TAP',
    label: 'TAP (Stage 2)',
    color: '#22c55e',
    description: 'Tombol ketuk suling minyak',
  },
  {
    key: ArrowDirection.UP,
    label: 'Panah UP',
    color: '#38bdf8',
    description: 'Tombol arah atas (Stage 3)',
  },
  {
    key: ArrowDirection.DOWN,
    label: 'Panah DOWN',
    color: '#a855f7',
    description: 'Tombol arah bawah (Stage 3)',
  },
  {
    key: ArrowDirection.LEFT,
    label: 'Panah LEFT',
    color: '#ec4899',
    description: 'Tombol arah kiri (Stage 3)',
  },
  {
    key: ArrowDirection.RIGHT,
    label: 'Panah RIGHT',
    color: '#14b8a6',
    description: 'Tombol arah kanan (Stage 3)',
  },
];

export const ButtonConfigView: React.FC<ButtonConfigViewProps> = ({
  config,
  onConfigChange,
  displaySettings,
  onDisplayChange,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [selectedKey, setSelectedKey] = useState<ButtonKey>('HOLD');
  const [draggingKey, setDraggingKey] = useState<ButtonKey | null>(null);

  const getButtonPos = (key: ButtonKey): NormalizedPoint => {
    if (key === 'HOLD') return config.holdButtonPos;
    if (key === 'TAP') return config.tapButtonPos;
    return config.arrowButtons[key];
  };

  const setButtonPos = (key: ButtonKey, pos: NormalizedPoint) => {
    const clamped: NormalizedPoint = {
      x: Number(Math.max(0.05, Math.min(0.95, pos.x)).toFixed(3)),
      y: Number(Math.max(0.08, Math.min(0.92, pos.y)).toFixed(3)),
    };
    if (key === 'HOLD') {
      onConfigChange({ ...config, holdButtonPos: clamped });
    } else if (key === 'TAP') {
      onConfigChange({ ...config, tapButtonPos: clamped });
    } else {
      onConfigChange({
        ...config,
        arrowButtons: {
          ...config.arrowButtons,
          [key]: clamped,
        },
      });
    }
  };

  const updatePosFromPointer = (clientX: number, clientY: number, key: ButtonKey) => {
    const el = boardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    setButtonPos(key, { x: nx, y: ny });
  };

  const handleAlignArrowsRow = () => {
    const baseY = config.arrowButtons[ArrowDirection.UP].y;
    onConfigChange({
      ...config,
      arrowButtons: {
        [ArrowDirection.UP]: { ...config.arrowButtons[ArrowDirection.UP], y: baseY },
        [ArrowDirection.DOWN]: { ...config.arrowButtons[ArrowDirection.DOWN], y: baseY },
        [ArrowDirection.LEFT]: { ...config.arrowButtons[ArrowDirection.LEFT], y: baseY },
        [ArrowDirection.RIGHT]: { ...config.arrowButtons[ArrowDirection.RIGHT], y: baseY },
      },
    });
  };

  const handleResetButtons = () => {
    onConfigChange({
      ...config,
      holdButtonPos: DEFAULT_ANALYZER_CONFIG.holdButtonPos,
      tapButtonPos: DEFAULT_ANALYZER_CONFIG.tapButtonPos,
      arrowButtons: DEFAULT_ANALYZER_CONFIG.arrowButtons,
      tapDurationMs: DEFAULT_ANALYZER_CONFIG.tapDurationMs,
      holdDurationMs: DEFAULT_ANALYZER_CONFIG.holdDurationMs,
      actionCooldownMs: DEFAULT_ANALYZER_CONFIG.actionCooldownMs,
    });
    onDisplayChange({
      ...displaySettings,
      androidButtonSize: DEFAULT_DISPLAY_SETTINGS.androidButtonSize,
      androidFloatingOrientation: DEFAULT_DISPLAY_SETTINGS.androidFloatingOrientation,
      androidShowPauseButton: DEFAULT_DISPLAY_SETTINGS.androidShowPauseButton,
      androidShowStageButton: DEFAULT_DISPLAY_SETTINGS.androidShowStageButton,
      androidShowTargetPinsButton: DEFAULT_DISPLAY_SETTINGS.androidShowTargetPinsButton,
    });
  };

  const selectedPos = getButtonPos(selectedKey);
  const selectedMeta = BUTTONS.find((b) => b.key === selectedKey) ?? BUTTONS[0];

  const previewBtnPadding =
    displaySettings.androidButtonSize === 'small'
      ? 'px-2 py-1 text-[11px]'
      : displaySettings.androidButtonSize === 'large'
        ? 'px-4 py-2 text-sm'
        : 'px-3 py-1.5 text-xs';

  return (
    <div className={displaySettings.layoutDensity === 'compact' ? 'space-y-4' : 'space-y-6'}>
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Pengaturan Posisi, Durasi, dan Tampilan Tombol
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Seret pin tombol langsung di pratinjau layar atau atur angka koordinat, durasi ketukan, dan tombol overlay mengambang untuk Android.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAlignArrowsRow}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <AlignHorizontalDistributeCenter className="h-3.5 w-3.5" />
            Sejajarkan Baris Panah (Y)
          </button>

          <button
            type="button"
            onClick={handleResetButtons}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Tombol
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive 16:9 Draggable Button Map */}
        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                <Move className="h-3.5 w-3.5 text-emerald-500" />
                <span>Peta Tombol Layar (16:9) — Seret Pin untuk Memindah</span>
              </div>
              <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                Aktif: {selectedMeta.key}
              </span>
            </div>

            <div
              ref={boardRef}
              onPointerMove={(e) => {
                if (draggingKey) {
                  updatePosFromPointer(e.clientX, e.clientY, draggingKey);
                }
              }}
              onPointerUp={() => setDraggingKey(null)}
              onPointerLeave={() => setDraggingKey(null)}
              onClick={(e) => {
                if (!draggingKey) {
                  updatePosFromPointer(e.clientX, e.clientY, selectedKey);
                }
              }}
              className="relative w-full aspect-video rounded-lg border border-slate-700 bg-[#090E18] overflow-hidden select-none touch-none cursor-crosshair"
            >
              {/* Subtle reference grid */}
              <div
                className="absolute inset-0 pointer-events-none opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
                  backgroundSize: '10% 10%',
                }}
              />

              {/* Scan bar reference box */}
              <div
                className="absolute border border-dashed pointer-events-none"
                style={{
                  left: `${config.scanBarRect.left * 100}%`,
                  top: `${config.scanBarRect.top * 100}%`,
                  width: `${(config.scanBarRect.right - config.scanBarRect.left) * 100}%`,
                  height: `${(config.scanBarRect.bottom - config.scanBarRect.top) * 100}%`,
                  borderColor: displaySettings.overlayColor,
                }}
              >
                <span
                  className="absolute -top-4 left-0 text-[10px] font-mono"
                  style={{ color: displaySettings.overlayColor }}
                >
                  ROI Scan Bar
                </span>
              </div>

              {/* Draggable Target Pins */}
              {BUTTONS.map((btn) => {
                const pos = getButtonPos(btn.key);
                const isSelected = btn.key === selectedKey;
                return (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedKey(btn.key);
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setSelectedKey(btn.key);
                      setDraggingKey(btn.key);
                    }}
                    onPointerMove={(e) => {
                      if (draggingKey === btn.key) {
                        e.stopPropagation();
                        updatePosFromPointer(e.clientX, e.clientY, btn.key);
                      }
                    }}
                    onPointerUp={(e) => {
                      if (draggingKey === btn.key) {
                        e.stopPropagation();
                        e.currentTarget.releasePointerCapture(e.pointerId);
                        setDraggingKey(null);
                      }
                    }}
                    style={{
                      left: `${pos.x * 100}%`,
                      top: `${pos.y * 100}%`,
                      borderColor: btn.color,
                      backgroundColor: isSelected ? btn.color : 'rgba(15, 23, 42, 0.9)',
                      color: isSelected ? '#090E18' : btn.color,
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 px-2.5 py-1 text-[11px] font-mono font-semibold shadow-lg transition-transform cursor-grab active:cursor-grabbing whitespace-nowrap ${
                      isSelected ? 'scale-110 z-20 ring-2 ring-white/60' : 'z-10 hover:scale-105'
                    }`}
                  >
                    {btn.key}
                  </button>
                );
              })}
            </div>
          </div>

          {/* All Buttons Quick Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200">
              Daftar Koordinat Tombol (Klik Baris untuk Mengatur)
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {BUTTONS.map((btn) => {
                const pos = getButtonPos(btn.key);
                const active = btn.key === selectedKey;
                return (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => setSelectedKey(btn.key)}
                    className={`w-full flex items-center justify-between gap-4 px-4 py-2.5 text-xs text-left transition-colors ${
                      active
                        ? 'bg-slate-100 dark:bg-slate-800/80'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: btn.color }}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {btn.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {btn.description}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                      X: {pos.x.toFixed(3)} · Y: {pos.y.toFixed(3)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Exact Coordinate Editor, Gesture Timings & Floating Bar Button Customizer */}
        <div className="xl:col-span-5 space-y-4">
          {/* Selected Button Precision Control */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crosshair className="h-4 w-4" style={{ color: selectedMeta.color }} />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Atur Koordinat: {selectedMeta.label}
                </h3>
              </div>
              {selectedKey === 'HOLD' && (
                <button
                  type="button"
                  onClick={() => onConfigChange({ ...config, tapButtonPos: selectedPos })}
                  className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
                >
                  Samakan ke TAP
                </button>
              )}
              {selectedKey === 'TAP' && (
                <button
                  type="button"
                  onClick={() => onConfigChange({ ...config, holdButtonPos: selectedPos })}
                  className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
                >
                  Samakan ke HOLD
                </button>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1">
                  <span>Posisi Horizontal (X)</span>
                  <span>{selectedPos.x.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.002}
                  value={selectedPos.x}
                  onChange={(e) =>
                    setButtonPos(selectedKey, { ...selectedPos, x: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1">
                  <span>Posisi Vertikal (Y)</span>
                  <span>{selectedPos.y.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.08}
                  max={0.92}
                  step={0.002}
                  value={selectedPos.y}
                  onChange={(e) =>
                    setButtonPos(selectedKey, { ...selectedPos, y: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Gesture Duration & Cooldown */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Durasi & Jeda Tekan Tombol
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1">
                  <span>Durasi Ketuk (Tap Duration)</span>
                  <span>{config.tapDurationMs} ms</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={200}
                  step={5}
                  value={config.tapDurationMs}
                  onChange={(e) =>
                    onConfigChange({ ...config, tapDurationMs: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1">
                  <span>Durasi Tahan (Hold Duration)</span>
                  <span>{config.holdDurationMs} ms</span>
                </div>
                <input
                  type="range"
                  min={250}
                  max={2000}
                  step={50}
                  value={config.holdDurationMs}
                  onChange={(e) =>
                    onConfigChange({ ...config, holdDurationMs: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1">
                  <span>Jeda Antar Aksi (Cooldown)</span>
                  <span>{config.actionCooldownMs} ms</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={500}
                  step={10}
                  value={config.actionCooldownMs}
                  onChange={(e) =>
                    onConfigChange({ ...config, actionCooldownMs: Number(e.target.value) })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>
            </div>
          </div>

          {/* Android Floating Overlay Buttons Config */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tombol Panel Mengambang Android
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Pilih tombol mana saja yang muncul di panel overlay Android dan atur ukuran serta arah susunannya.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Tombol Jeda / Lanjut
                </span>
                <input
                  type="checkbox"
                  checked={displaySettings.androidShowPauseButton}
                  onChange={(e) =>
                    onDisplayChange({
                      ...displaySettings,
                      androidShowPauseButton: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emerald-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Tombol Ganti Tahap (S1 / S2 / S3)
                </span>
                <input
                  type="checkbox"
                  checked={displaySettings.androidShowStageButton}
                  onChange={(e) =>
                    onDisplayChange({
                      ...displaySettings,
                      androidShowStageButton: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emerald-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Tombol Pin Target (Atur Posisi di Game)
                </span>
                <input
                  type="checkbox"
                  checked={displaySettings.androidShowTargetPinsButton}
                  onChange={(e) =>
                    onDisplayChange({
                      ...displaySettings,
                      androidShowTargetPinsButton: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emerald-600 rounded"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <div className="text-slate-600 dark:text-slate-400 mb-1.5 font-medium">
                  Ukuran Tombol
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  {(['small', 'medium', 'large'] as FloatingButtonSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        onDisplayChange({ ...displaySettings, androidButtonSize: sz })
                      }
                      className={`py-1.5 rounded text-[11px] font-medium transition-colors ${
                        displaySettings.androidButtonSize === sz
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {sz === 'small' ? 'Kecil' : sz === 'large' ? 'Besar' : 'Sedang'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-slate-600 dark:text-slate-400 mb-1.5 font-medium">
                  Arah Susunan
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  {(['horizontal', 'vertical'] as FloatingOrientation[]).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() =>
                        onDisplayChange({
                          ...displaySettings,
                          androidFloatingOrientation: ori,
                        })
                      }
                      className={`py-1.5 rounded text-[11px] font-medium transition-colors ${
                        displaySettings.androidFloatingOrientation === ori
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {ori === 'horizontal' ? 'Mendatar' : 'Tegak'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Preview of Android Floating Control */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#060911] p-3 space-y-2">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Pratinjau Panel Mengambang Android
              </div>
              <div
                className="inline-flex flex-col gap-2 rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-white"
                style={{ opacity: displaySettings.androidOverlayOpacity }}
              >
                <div className="text-[11px] font-mono text-slate-300">
                  {displaySettings.androidCompactOverlay ? 'OilRP S1' : 'OilRP Control · Tahap 1'}
                </div>
                <div
                  className={`flex gap-1.5 ${
                    displaySettings.androidFloatingOrientation === 'vertical'
                      ? 'flex-col'
                      : 'flex-row flex-wrap'
                  }`}
                >
                  {displaySettings.androidShowPauseButton && (
                    <span
                      className={`rounded-md bg-slate-700 font-medium text-center ${previewBtnPadding}`}
                    >
                      Jeda
                    </span>
                  )}
                  {displaySettings.androidShowStageButton && !displaySettings.androidCompactOverlay && (
                    <span
                      className={`rounded-md bg-slate-700 font-medium text-center ${previewBtnPadding}`}
                    >
                      S1
                    </span>
                  )}
                  {displaySettings.androidShowTargetPinsButton && (
                    <span
                      className={`rounded-md bg-amber-600 font-medium text-center ${previewBtnPadding}`}
                    >
                      Pin
                    </span>
                  )}
                  <span
                    className={`rounded-md bg-rose-700 font-medium text-center ${previewBtnPadding}`}
                  >
                    Tutup
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
