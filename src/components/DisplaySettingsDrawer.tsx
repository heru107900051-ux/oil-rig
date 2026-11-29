import React from 'react';
import { X, RotateCcw, Sun, Moon } from 'lucide-react';
import {
  DEFAULT_DISPLAY_SETTINGS,
  DisplaySettings,
  LayoutDensity,
} from '../types/vision';

interface DisplaySettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: DisplaySettings;
  onChange: (next: DisplaySettings) => void;
}

const ROI_COLORS = [
  { label: 'Sky', value: '#38bdf8' },
  { label: 'Emerald', value: '#22c55e' },
  { label: 'Amber', value: '#f59e0b' },
  { label: 'Rose', value: '#f43f5e' },
];

const TARGET_COLORS = [
  { label: 'Amber', value: '#f59e0b' },
  { label: 'Sky', value: '#38bdf8' },
  { label: 'Emerald', value: '#22c55e' },
  { label: 'Violet', value: '#e879f9' },
];

export const DisplaySettingsDrawer: React.FC<DisplaySettingsDrawerProps> = ({
  open,
  onClose,
  settings,
  onChange,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-md bg-white dark:bg-[#0D1424] border-l border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 flex flex-col h-full shadow-2xl">
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="font-display text-base font-semibold">
              Pengaturan Tampilan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Atur tema, tata letak, overlay simulator, dan overlay Android
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close display settings"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
          {/* 1. Theme & Workspace Layout */}
          <section className="space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tema & Tata Letak Workspace
            </h3>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Mode Tema
              </div>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, theme: 'dark' })}
                  className={`inline-flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.theme === 'dark'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark Mode
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, theme: 'light' })}
                  className={`inline-flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.theme === 'light'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light Mode
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Kepadatan Tata Letak
              </div>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {(['comfortable', 'compact'] as LayoutDensity[]).map((density) => (
                  <button
                    key={density}
                    type="button"
                    onClick={() => onChange({ ...settings, layoutDensity: density })}
                    className={`py-2 px-3 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                      settings.layoutDensity === density
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {density === 'comfortable' ? 'Nyaman (Luas)' : 'Ringkas (Padat)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Kecilkan Sidebar Desktop (Compact Rail)
                </span>
                <input
                  type="checkbox"
                  checked={settings.sidebarCollapsed}
                  onChange={(e) =>
                    onChange({ ...settings, sidebarCollapsed: e.target.checked })
                  }
                  className="h-4 w-4 accent-emerald-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tampilkan Panel Readout Analyzer
                </span>
                <input
                  type="checkbox"
                  checked={settings.showReadoutPanel}
                  onChange={(e) =>
                    onChange({ ...settings, showReadoutPanel: e.target.checked })
                  }
                  className="h-4 w-4 accent-emerald-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tampilkan Panel Log Gestur
                </span>
                <input
                  type="checkbox"
                  checked={settings.showGestureLog}
                  onChange={(e) =>
                    onChange({ ...settings, showGestureLog: e.target.checked })
                  }
                  className="h-4 w-4 accent-emerald-600 rounded"
                />
              </label>
            </div>
          </section>

          {/* 2. Simulator & ROI Overlay Visuals */}
          <section className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tampilan Overlay Simulator
            </h3>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Warna Kotak Area Scan (ROI)
              </div>
              <div className="grid grid-cols-4 gap-2">
                {ROI_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => onChange({ ...settings, overlayColor: c.value })}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg border text-xs font-medium transition-colors ${
                      settings.overlayColor === c.value
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.value }}
                    />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Warna Titik Target Ketukan
              </div>
              <div className="grid grid-cols-4 gap-2">
                {TARGET_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => onChange({ ...settings, targetColor: c.value })}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg border text-xs font-medium transition-colors ${
                      settings.targetColor === c.value
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.value }}
                    />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1.5">
                <span>Transparansi Overlay</span>
                <span>{Math.round(settings.overlayOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1}
                step={0.05}
                value={settings.overlayOpacity}
                onChange={(e) =>
                  onChange({ ...settings, overlayOpacity: Number(e.target.value) })
                }
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1.5">
                <span>Kecepatan Simulasi</span>
                <span>{settings.simSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.25}
                value={settings.simSpeed}
                onChange={(e) =>
                  onChange({ ...settings, simSpeed: Number(e.target.value) })
                }
                className="w-full accent-emerald-600"
              />
            </div>
          </section>

          {/* 3. Android App Floating Overlay Export Defaults */}
          <section className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Tampilan Panel Mengambang di APK Android
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Pengaturan ini ikut tersimpan ke project Android saat ZIP diunduh, dan tetap dapat diubah langsung di aplikasi Android.
              </p>
            </div>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Tampilkan Floating Control Overlay
              </span>
              <input
                type="checkbox"
                checked={settings.androidFloatingOverlay}
                onChange={(e) =>
                  onChange({ ...settings, androidFloatingOverlay: e.target.checked })
                }
                className="h-4 w-4 accent-emerald-600 rounded"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Gunakan Mode Ringkas (Compact Floating Bar)
              </span>
              <input
                type="checkbox"
                checked={settings.androidCompactOverlay}
                onChange={(e) =>
                  onChange({ ...settings, androidCompactOverlay: e.target.checked })
                }
                className="h-4 w-4 accent-emerald-600 rounded"
              />
            </label>

            <div>
              <div className="flex justify-between text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1.5">
                <span>Transparansi Overlay Android</span>
                <span>{Math.round(settings.androidOverlayOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.35}
                max={1}
                step={0.05}
                value={settings.androidOverlayOpacity}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    androidOverlayOpacity: Number(e.target.value),
                  })
                }
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 mb-1.5">
                <span>Interval Scan Frame Android</span>
                <span>{settings.androidScanIntervalMs} ms</span>
              </div>
              <input
                type="range"
                min={40}
                max={200}
                step={5}
                value={settings.androidScanIntervalMs}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    androidScanIntervalMs: Number(e.target.value),
                  })
                }
                className="w-full accent-emerald-600"
              />
            </div>
          </section>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-[#0B1120]">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_DISPLAY_SETTINGS)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Tampilan
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
          >
            Selesai
          </button>
        </div>
      </aside>
    </div>
  );
};
