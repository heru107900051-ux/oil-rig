import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, RotateCcw, Crosshair } from 'lucide-react';
import {
  AnalyzerConfig,
  ArrowDirection,
  DEFAULT_ANALYZER_CONFIG,
  DisplaySettings,
  PixelInspection,
} from '../types/vision';
import {
  analyzeStage1Pump,
  analyzeStage2Refine,
  analyzeStage3MixArrows,
  inspectPixelAt,
} from '../engine/visionAnalyzer';

interface ScreenshotLabViewProps {
  config: AnalyzerConfig;
  onChange: (next: AnalyzerConfig) => void;
  displaySettings: DisplaySettings;
}

type PlacementTarget =
  | 'inspect'
  | 'holdButtonPos'
  | 'tapButtonPos'
  | 'arrow_UP'
  | 'arrow_DOWN'
  | 'arrow_LEFT'
  | 'arrow_RIGHT';

const TARGET_OPTIONS: Array<{ id: PlacementTarget; label: string }> = [
  { id: 'inspect', label: 'Inspect RGB / HSV' },
  { id: 'holdButtonPos', label: 'Set Hold Button' },
  { id: 'tapButtonPos', label: 'Set Tap Button' },
  { id: 'arrow_UP', label: 'Set Arrow UP' },
  { id: 'arrow_DOWN', label: 'Set Arrow DOWN' },
  { id: 'arrow_LEFT', label: 'Set Arrow LEFT' },
  { id: 'arrow_RIGHT', label: 'Set Arrow RIGHT' },
];

export const ScreenshotLabView: React.FC<ScreenshotLabViewProps> = ({
  config,
  onChange,
  displaySettings,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState<string>('Built-in Test Frame (960×540)');
  const [mode, setMode] = useState<PlacementTarget>('inspect');
  const [inspection, setInspection] = useState<PixelInspection | null>(null);
  const [testResults, setTestResults] = useState<{
    s1: string;
    s2: string;
    s3: string;
    s1Green: number;
    s2White: number;
    s2Green: number;
  } | null>(null);

  const drawFrameAndEvaluate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    if (imageEl) {
      canvas.width = imageEl.naturalWidth || 960;
      canvas.height = imageEl.naturalHeight || 540;
      ctx.drawImage(imageEl, 0, 0, canvas.width, canvas.height);
    } else {
      canvas.width = 960;
      canvas.height = 540;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(230, 178, 500, 168);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(260, 237, 440, 34);
      ctx.fillStyle = '#18d858';
      ctx.fillRect(420, 239, 130, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(480, 234, 8, 40);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 13px "Public Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Synthetic Calibration Frame — Upload a Game Screenshot Above', 480, 210);
    }

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const s1 = analyzeStage1Pump(imageData, true, config);
    const s2 = analyzeStage2Refine(imageData, config);
    const s3 = analyzeStage3MixArrows(imageData, config);

    setTestResults({
      s1: s1.decision.type,
      s2: s2.decision.type,
      s3:
        s3.decision.type === 'PressArrow'
          ? `PressArrow(${s3.decision.direction})`
          : s3.decision.type,
      s1Green: s1.metrics.greenCount,
      s2White: s2.metrics.whiteCount,
      s2Green: s2.metrics.greenCount,
    });

    const w = canvas.width;
    const h = canvas.height;
    const rx = config.scanBarRect.left * w;
    const ry = config.scanBarRect.top * h;
    const rw = (config.scanBarRect.right - config.scanBarRect.left) * w;
    const rh = (config.scanBarRect.bottom - config.scanBarRect.top) * h;

    ctx.save();
    ctx.globalAlpha = displaySettings.overlayOpacity;
    ctx.strokeStyle = displaySettings.overlayColor;
    ctx.lineWidth = Math.max(2, w / 480);
    ctx.strokeRect(rx, ry, rw, rh);

    const drawMarker = (nx: number, ny: number, label: string, color: string) => {
      const mx = nx * w;
      const my = ny * h;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.5, w / 550);
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(7, w / 110), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = `600 ${Math.max(11, Math.round(w / 75))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(label, mx, my - Math.max(12, w / 65));
    };

    drawMarker(config.holdButtonPos.x, config.holdButtonPos.y, 'HOLD', displaySettings.targetColor);
    drawMarker(config.tapButtonPos.x, config.tapButtonPos.y, 'TAP', '#22c55e');
    Object.values(ArrowDirection).forEach((dir) => {
      const pt = config.arrowButtons[dir];
      drawMarker(pt.x, pt.y, dir, '#e879f9');
    });
    ctx.restore();
  }, [config, displaySettings, imageEl]);

  useEffect(() => {
    drawFrameAndEvaluate();
  }, [drawFrameAndEvaluate]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => setImageEl(img);
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const normX = Number((clickX / canvas.width).toFixed(3));
    const normY = Number((clickY / canvas.height).toFixed(3));

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      const temp = document.createElement('canvas');
      temp.width = canvas.width;
      temp.height = canvas.height;
      const tctx = temp.getContext('2d');
      if (tctx) {
        if (imageEl) {
          tctx.drawImage(imageEl, 0, 0, canvas.width, canvas.height);
        } else {
          tctx.drawImage(canvas, 0, 0);
        }
        const rawData = tctx.getImageData(0, 0, canvas.width, canvas.height);
        setInspection(inspectPixelAt(rawData, clickX, clickY, config));
      }
    }

    if (mode === 'holdButtonPos') {
      onChange({ ...config, holdButtonPos: { x: normX, y: normY } });
    } else if (mode === 'tapButtonPos') {
      onChange({ ...config, tapButtonPos: { x: normX, y: normY } });
    } else if (mode.startsWith('arrow_')) {
      const dir = mode.replace('arrow_', '') as ArrowDirection;
      onChange({
        ...config,
        arrowButtons: {
          ...config.arrowButtons,
          [dir]: { x: normX, y: normY },
        },
      });
    }
  };

  return (
    <div className={displaySettings.layoutDensity === 'compact' ? 'space-y-4' : 'space-y-6'}>
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer transition-colors whitespace-nowrap shrink-0">
            <Upload className="h-3.5 w-3.5" />
            Upload Game Screenshot
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate max-w-xs">
            {fileName}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onChange(DEFAULT_ANALYZER_CONFIG)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </button>
      </div>

      {/* Placement Mode Selector */}
      <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/80 p-1.5 max-w-full overflow-x-auto">
        {TARGET_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMode(opt.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === opt.id
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Crosshair className="h-3 w-3" />
            {opt.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-[#060911] p-3">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="w-full h-auto rounded-lg border border-slate-800 cursor-crosshair block"
            />
          </div>

          {testResults && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Stage 1 Analysis</div>
                <div className="mt-1 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {testResults.s1}
                </div>
                <div className="mt-0.5 font-mono text-slate-500 tabular-nums">
                  greenCount: {testResults.s1Green}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Stage 2 Analysis</div>
                <div className="mt-1 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {testResults.s2}
                </div>
                <div className="mt-0.5 font-mono text-slate-500 tabular-nums">
                  white: {testResults.s2White} · green: {testResults.s2Green}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Stage 3 Analysis</div>
                <div className="mt-1 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {testResults.s3}
                </div>
                <div className="mt-0.5 font-mono text-slate-500 tabular-nums">
                  seqY: {config.stage3SeqY.toFixed(3)}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Pixel Inspector
            </h2>
            {inspection ? (
              <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Normalized:</span>{' '}
                  <span className="text-slate-900 dark:text-slate-100">
                    ({inspection.normX}, {inspection.normY})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">RGB:</span>{' '}
                  <span className="text-slate-900 dark:text-slate-100">
                    {inspection.r}, {inspection.g}, {inspection.b}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">HSV:</span>{' '}
                  <span className="text-slate-900 dark:text-slate-100">
                    {inspection.h}°, {inspection.s}, {inspection.v}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">isGreenPixel:</span>{' '}
                  <span
                    className={
                      inspection.isGreen
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-500 dark:text-slate-400'
                    }
                  >
                    {inspection.isGreen ? 'TRUE' : 'FALSE'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click anywhere on the frame to inspect normalized coordinates, RGB, HSV, and green-filter match.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              ROI & HSV Parameters
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Changes immediately update OilVisionAnalyzer.kt and the exported Android project.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1 font-mono tabular-nums">
                  <span>scanBarRect.left</span>
                  <span>{config.scanBarRect.left.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.48}
                  step={0.005}
                  value={config.scanBarRect.left}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      scanBarRect: { ...config.scanBarRect, left: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1 font-mono tabular-nums">
                  <span>scanBarRect.right</span>
                  <span>{config.scanBarRect.right.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.52}
                  max={0.9}
                  step={0.005}
                  value={config.scanBarRect.right}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      scanBarRect: { ...config.scanBarRect, right: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1 font-mono tabular-nums">
                  <span>scanBarRect.top</span>
                  <span>{config.scanBarRect.top.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={0.48}
                  step={0.005}
                  value={config.scanBarRect.top}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      scanBarRect: { ...config.scanBarRect, top: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1 font-mono tabular-nums">
                  <span>scanBarRect.bottom</span>
                  <span>{config.scanBarRect.bottom.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.49}
                  max={0.85}
                  step={0.005}
                  value={config.scanBarRect.bottom}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      scanBarRect: { ...config.scanBarRect, bottom: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1 font-mono tabular-nums">
                  <span>stage3SeqY</span>
                  <span>{config.stage3SeqY.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={0.75}
                  step={0.005}
                  value={config.stage3SeqY}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      stage3SeqY: Number(e.target.value),
                    })
                  }
                  className="w-full accent-emerald-600"
                />
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1 font-mono">
                    hueMin ({config.hueMin}°)
                  </label>
                  <input
                    type="range"
                    min={70}
                    max={140}
                    step={1}
                    value={config.hueMin}
                    onChange={(e) =>
                      onChange({ ...config, hueMin: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1 font-mono">
                    hueMax ({config.hueMax}°)
                  </label>
                  <input
                    type="range"
                    min={140}
                    max={200}
                    step={1}
                    value={config.hueMax}
                    onChange={(e) =>
                      onChange({ ...config, hueMax: Number(e.target.value) })
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1 font-mono">
                    S1 Green Thres ({config.stage1GreenThreshold})
                  </label>
                  <input
                    type="range"
                    min={20}
                    max={400}
                    step={5}
                    value={config.stage1GreenThreshold}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        stage1GreenThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 dark:text-slate-400 mb-1 font-mono">
                    S2 White Thres ({config.stage2WhiteThreshold})
                  </label>
                  <input
                    type="range"
                    min={5}
                    max={150}
                    step={5}
                    value={config.stage2WhiteThreshold}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        stage2WhiteThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
