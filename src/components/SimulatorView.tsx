import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Square, RotateCcw, Eye, EyeOff, Hand, Move, SlidersHorizontal } from 'lucide-react';
import {
  AnalyzerConfig,
  ArrowDirection,
  DecisionLogEntry,
  DisplaySettings,
  MinigameStage,
} from '../types/vision';
import {
  analyzeStage1Pump,
  analyzeStage2Refine,
  analyzeStage3MixArrows,
} from '../engine/visionAnalyzer';

interface SimulatorViewProps {
  config: AnalyzerConfig;
  onConfigChange: (next: AnalyzerConfig) => void;
  displaySettings: DisplaySettings;
  onOpenDisplaySettings: () => void;
}

const CANVAS_W = 960;
const CANVAS_H = 540;

const STAGE_LABELS: Record<MinigameStage, string> = {
  [MinigameStage.STAGE_1_PUMP]: 'Stage 1 · Memompa Minyak',
  [MinigameStage.STAGE_2_REFINE]: 'Stage 2 · Menyuling Minyak',
  [MinigameStage.STAGE_3_MIX]: 'Stage 3 · Mencampur Panah',
};

function randomArrowSequence(): ArrowDirection[] {
  const dirs = [
    ArrowDirection.UP,
    ArrowDirection.DOWN,
    ArrowDirection.LEFT,
    ArrowDirection.RIGHT,
  ];
  return Array.from({ length: 4 }, () => dirs[Math.floor(Math.random() * dirs.length)]);
}

function drawArrowGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: ArrowDirection,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  const angle =
    dir === ArrowDirection.UP
      ? 0
      : dir === ArrowDirection.RIGHT
        ? Math.PI / 2
        : dir === ArrowDirection.DOWN
          ? Math.PI
          : -Math.PI / 2;
  ctx.rotate(angle);

  ctx.fillStyle = color;
  ctx.beginPath();
  const tipY = -size * 0.62;
  const wingY = -size * 0.08;
  const wingX = size * 0.52;
  const shaftX = size * 0.18;
  const baseY = size * 0.58;

  ctx.moveTo(0, tipY);
  ctx.lineTo(wingX, wingY);
  ctx.lineTo(shaftX, wingY);
  ctx.lineTo(shaftX, baseY);
  ctx.lineTo(-shaftX, baseY);
  ctx.lineTo(-shaftX, wingY);
  ctx.lineTo(-wingX, wingY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  config,
  onConfigChange,
  displaySettings,
  onOpenDisplaySettings,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stage, setStage] = useState<MinigameStage>(MinigameStage.STAGE_1_PUMP);
  const [autoEnabled, setAutoEnabled] = useState<boolean>(true);
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [dragTargetsMode, setDragTargetsMode] = useState<boolean>(false);
  const [activeDragKey, setActiveDragKey] = useState<string | null>(null);
  const [logs, setLogs] = useState<DecisionLogEntry[]>([]);
  const [stats, setStats] = useState({
    cyclesCompleted: 0,
    successCount: 0,
    lastDecision: 'Idle',
    lastGreenCount: 0,
    lastWhiteCount: 0,
  });

  const simRef = useRef({
    pumpProgress: 0.12,
    isHolding: false,
    manualHolding: false,
    needlePos: 0.24,
    needleDir: 1,
    arrowSeq: randomArrowSequence(),
    arrowIndex: 0,
    lastActionTime: 0,
    lastTapFlash: null as { x: number; y: number; until: number; label: string } | null,
    feedbackBanner: null as { text: string; ok: boolean; until: number } | null,
    cyclesCompleted: 0,
    successCount: 0,
  });

  const pushLog = useCallback(
    (
      activeStage: MinigameStage,
      decisionLabel: string,
      greenCount: number,
      whiteCount: number,
      targetX: number | null,
      targetY: number | null,
    ) => {
      const now = new Date();
      const timestamp =
        now.toTimeString().slice(0, 8) +
        '.' +
        String(now.getMilliseconds()).padStart(3, '0');
      setLogs((prev) => [
        {
          id: `${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp,
          stage: activeStage,
          decisionLabel,
          greenCount,
          whiteCount,
          targetX,
          targetY,
        },
        ...prev.slice(0, 24),
      ]);
    },
    [],
  );

  const resetStageState = useCallback((nextStage: MinigameStage) => {
    const s = simRef.current;
    s.pumpProgress = 0.12;
    s.isHolding = false;
    s.manualHolding = false;
    s.needlePos = 0.24;
    s.needleDir = 1;
    s.arrowSeq = randomArrowSequence();
    s.arrowIndex = 0;
    s.lastTapFlash = null;
    s.feedbackBanner = null;
    setStats((prev) => ({
      ...prev,
      lastDecision: 'Idle',
      lastGreenCount: 0,
      lastWhiteCount: 0,
    }));
    setStage(nextStage);
  }, []);

  const triggerManualAction = useCallback(
    (action: 'tap' | 'arrow', dir?: ArrowDirection) => {
      const s = simRef.current;
      const now = performance.now();

      if (stage === MinigameStage.STAGE_2_REFINE && action === 'tap') {
        const hit = s.needlePos >= 0.43 && s.needlePos <= 0.57;
        s.cyclesCompleted += 1;
        if (hit) s.successCount += 1;
        s.feedbackBanner = {
          text: hit ? 'Suling Berhasil' : 'Meleset dari Zona Hijau',
          ok: hit,
          until: now + 900,
        };
        s.lastTapFlash = {
          x: config.tapButtonPos.x * CANVAS_W,
          y: config.tapButtonPos.y * CANVAS_H,
          until: now + 220,
          label: 'TAP',
        };
        s.needlePos = 0.24;
        setStats((prev) => ({
          ...prev,
          cyclesCompleted: s.cyclesCompleted,
          successCount: s.successCount,
        }));
      }

      if (stage === MinigameStage.STAGE_3_MIX && action === 'arrow' && dir) {
        const expected = s.arrowSeq[s.arrowIndex];
        const pt = config.arrowButtons[dir];
        s.lastTapFlash = {
          x: pt.x * CANVAS_W,
          y: pt.y * CANVAS_H,
          until: now + 220,
          label: dir,
        };
        if (dir === expected) {
          s.arrowIndex += 1;
          if (s.arrowIndex >= s.arrowSeq.length) {
            s.cyclesCompleted += 1;
            s.successCount += 1;
            s.feedbackBanner = {
              text: 'Campuran Minyak Selesai',
              ok: true,
              until: now + 900,
            };
            s.arrowSeq = randomArrowSequence();
            s.arrowIndex = 0;
          }
        } else {
          s.cyclesCompleted += 1;
          s.feedbackBanner = {
            text: `Salah Panah (Harusnya ${expected})`,
            ok: false,
            until: now + 900,
          };
          s.arrowIndex = 0;
        }
        setStats((prev) => ({
          ...prev,
          cyclesCompleted: s.cyclesCompleted,
          successCount: s.successCount,
        }));
      }
    },
    [config, stage],
  );

  // Interactive drag-and-drop repositioning of target markers directly inside simulator
  const getNormCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0.05, Math.min(0.95, (clientX - rect.left) / rect.width));
    const ny = Math.max(0.08, Math.min(0.92, (clientY - rect.top) / rect.height));
    return {
      x: Number(nx.toFixed(3)),
      y: Number(ny.toFixed(3)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragTargetsMode) return;
    const coords = getNormCoords(e.clientX, e.clientY);
    if (!coords) return;

    const candidates: Array<{ key: string; x: number; y: number }> =
      stage === MinigameStage.STAGE_1_PUMP
        ? [{ key: 'holdButtonPos', ...config.holdButtonPos }]
        : stage === MinigameStage.STAGE_2_REFINE
          ? [{ key: 'tapButtonPos', ...config.tapButtonPos }]
          : Object.values(ArrowDirection).map((dir) => ({
              key: `arrow_${dir}`,
              ...config.arrowButtons[dir],
            }));

    let nearest: { key: string; dist: number } | null = null;
    for (const c of candidates) {
      const dx = c.x - coords.x;
      const dy = c.y - coords.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.08 && (!nearest || dist < nearest.dist)) {
        nearest = { key: c.key, dist };
      }
    }

    if (nearest) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setActiveDragKey(nearest.key);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragTargetsMode || !activeDragKey) return;
    const coords = getNormCoords(e.clientX, e.clientY);
    if (!coords) return;

    if (activeDragKey === 'holdButtonPos') {
      onConfigChange({ ...config, holdButtonPos: coords });
    } else if (activeDragKey === 'tapButtonPos') {
      onConfigChange({ ...config, tapButtonPos: coords });
    } else if (activeDragKey.startsWith('arrow_')) {
      const dir = activeDragKey.replace('arrow_', '') as ArrowDirection;
      onConfigChange({
        ...config,
        arrowButtons: {
          ...config.arrowButtons,
          [dir]: coords,
        },
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeDragKey) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setActiveDragKey(null);
    }
  };

  useEffect(() => {
    let rafId = 0;
    let lastFrameTime = performance.now();
    let lastVisionTime = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameTime) / 1000) * displaySettings.simSpeed;
      lastFrameTime = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const s = simRef.current;

      const holdingNow = s.isHolding || s.manualHolding;
      if (stage === MinigameStage.STAGE_1_PUMP) {
        if (holdingNow) {
          s.pumpProgress = Math.min(1, s.pumpProgress + dt * 0.42);
        } else {
          s.pumpProgress = Math.max(0.05, s.pumpProgress - dt * 0.35);
        }
      } else if (stage === MinigameStage.STAGE_2_REFINE) {
        s.needlePos += s.needleDir * dt * 0.34;
        if (s.needlePos >= 0.74) {
          s.needlePos = 0.74;
          s.needleDir = -1;
        } else if (s.needlePos <= 0.26) {
          s.needlePos = 0.26;
          s.needleDir = 1;
        }
      }

      // 1. Render pure game frame first (before overlays)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      bgGrad.addColorStop(0, '#0c121b');
      bgGrad.addColorStop(0.55, '#151f2d');
      bgGrad.addColorStop(1, '#090e15');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      ctx.fillStyle = '#1b2738';
      ctx.fillRect(90, 170, 26, 260);
      ctx.fillRect(70, 170, 66, 12);
      ctx.fillRect(790, 140, 32, 290);
      ctx.fillRect(760, 140, 92, 14);
      ctx.fillStyle = '#0f1722';
      ctx.fillRect(0, 415, CANVAS_W, 125);

      const dlgX = CANVAS_W * 0.24;
      const dlgY = CANVAS_H * 0.33;
      const dlgW = CANVAS_W * 0.52;
      const dlgH = CANVAS_H * 0.31;

      ctx.fillStyle = 'rgba(15, 23, 36, 0.96)';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(dlgX, dlgY, dlgW, dlgH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '600 14px "Public Sans", sans-serif';
      ctx.textAlign = 'center';
      const titleText =
        stage === MinigameStage.STAGE_1_PUMP
          ? 'MEMOMPA MINYAK — TAHAN HINGGA ZONA HIJAU'
          : stage === MinigameStage.STAGE_2_REFINE
            ? 'MENYULING MINYAK — KETUK SAAT JARUM DI ZONA HIJAU'
            : 'MENCAMPUR MINYAK — IKUTI PANAH AKTIF';
      ctx.fillText(titleText, CANVAS_W * 0.5, dlgY + 26);

      if (stage === MinigameStage.STAGE_1_PUMP) {
        const trackX = CANVAS_W * 0.28;
        const trackY = CANVAS_H * 0.44;
        const trackW = CANVAS_W * 0.44;
        const trackH = CANVAS_H * 0.06;

        ctx.fillStyle = '#090d16';
        ctx.fillRect(trackX, trackY, trackW, trackH);

        const zoneX = CANVAS_W * 0.47;
        const zoneW = CANVAS_W * 0.15;
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.strokeRect(zoneX, trackY - 2, zoneW, trackH + 4);

        const fillW = trackW * s.pumpProgress;
        const inSweetSpot = s.pumpProgress >= 0.45 && s.pumpProgress <= 0.78;
        ctx.fillStyle = inSweetSpot ? '#22e55f' : '#3b82f6';
        ctx.fillRect(trackX + 2, trackY + 2, Math.max(4, fillW - 4), trackH - 4);

        const btnX = config.holdButtonPos.x * CANVAS_W;
        const btnY = config.holdButtonPos.y * CANVAS_H;
        ctx.fillStyle = holdingNow ? '#16a34a' : '#1e293b';
        ctx.strokeStyle = holdingNow ? '#4ade80' : '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(btnX - 68, btnY - 17, 136, 34, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 13px "Public Sans", sans-serif';
        ctx.fillText(holdingNow ? 'TAHAN POMPA...' : 'TAHAN UNTUK POMPA', btnX, btnY + 5);
      } else if (stage === MinigameStage.STAGE_2_REFINE) {
        const trackX = CANVAS_W * 0.26;
        const trackY = CANVAS_H * 0.44;
        const trackW = CANVAS_W * 0.48;
        const trackH = CANVAS_H * 0.06;

        ctx.fillStyle = '#090d16';
        ctx.fillRect(trackX, trackY, trackW, trackH);

        const greenX = CANVAS_W * 0.43;
        const greenW = CANVAS_W * 0.14;
        ctx.fillStyle = '#18d858';
        ctx.fillRect(greenX, trackY + 2, greenW, trackH - 4);

        const needleX = s.needlePos * CANVAS_W;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(needleX - 4, trackY - 3, 8, trackH + 6);

        const btnX = config.tapButtonPos.x * CANVAS_W;
        const btnY = config.tapButtonPos.y * CANVAS_H;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(btnX - 64, btnY - 17, 128, 34, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 13px "Public Sans", sans-serif';
        ctx.fillText('KETUK SULING', btnX, btnY + 5);
      } else {
        const seqY = config.stage3SeqY * CANVAS_H;
        config.stage3SlotXs.forEach((nx, idx) => {
          const sx = nx * CANVAS_W;
          const isCompleted = idx < s.arrowIndex;
          const isCurrent = idx === s.arrowIndex;

          ctx.fillStyle = isCurrent ? '#0f291e' : '#0f172a';
          ctx.strokeStyle = isCurrent ? '#22e55f' : '#334155';
          ctx.lineWidth = isCurrent ? 2 : 1;
          ctx.beginPath();
          ctx.roundRect(sx - 16, seqY - 16, 32, 32, 5);
          ctx.fill();
          ctx.stroke();

          const glyphColor = isCurrent
            ? '#22e55f'
            : isCompleted
              ? '#334155'
              : '#475569';
          drawArrowGlyph(ctx, sx, seqY, s.arrowSeq[idx], 18, glyphColor);
        });

        const dirs = [
          ArrowDirection.UP,
          ArrowDirection.DOWN,
          ArrowDirection.LEFT,
          ArrowDirection.RIGHT,
        ];
        dirs.forEach((dir) => {
          const pt = config.arrowButtons[dir];
          const bx = pt.x * CANVAS_W;
          const by = pt.y * CANVAS_H;
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(bx - 22, by - 16, 44, 32, 6);
          ctx.fill();
          ctx.stroke();
          drawArrowGlyph(ctx, bx, by, dir, 14, '#e2e8f0');
        });
      }

      // 2. Analyze pixels
      if (autoEnabled && now - lastVisionTime >= displaySettings.androidScanIntervalMs) {
        lastVisionTime = now;
        const imageData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);

        if (stage === MinigameStage.STAGE_1_PUMP) {
          const res = analyzeStage1Pump(imageData, s.isHolding, config);
          if (res.decision.type === 'HoldStart' && now - s.lastActionTime > config.actionCooldownMs) {
            s.isHolding = true;
            s.lastActionTime = now;
            pushLog(
              stage,
              'HoldStart',
              res.metrics.greenCount,
              0,
              res.targetPoint?.x ?? null,
              res.targetPoint?.y ?? null,
            );
          } else if (res.decision.type === 'HoldRelease' && now - s.lastActionTime > config.actionCooldownMs) {
            s.isHolding = false;
            s.lastActionTime = now;
            s.cyclesCompleted += 1;
            const inSweetSpot = s.pumpProgress >= 0.45 && s.pumpProgress <= 0.80;
            if (inSweetSpot) s.successCount += 1;
            s.feedbackBanner = {
              text: inSweetSpot ? 'Pompa Tepat di Zona Hijau' : 'Pompa Dilepas',
              ok: inSweetSpot,
              until: now + 900,
            };
            s.pumpProgress = 0.12;
            pushLog(
              stage,
              'HoldRelease',
              res.metrics.greenCount,
              0,
              res.targetPoint?.x ?? null,
              res.targetPoint?.y ?? null,
            );
          }
          setStats({
            cyclesCompleted: s.cyclesCompleted,
            successCount: s.successCount,
            lastDecision: res.decision.type,
            lastGreenCount: res.metrics.greenCount,
            lastWhiteCount: 0,
          });
        } else if (stage === MinigameStage.STAGE_2_REFINE) {
          const res = analyzeStage2Refine(imageData, config);
          if (res.decision.type === 'TapNow' && now - s.lastActionTime > Math.max(120, config.actionCooldownMs)) {
            s.lastActionTime = now;
            const hit = s.needlePos >= 0.42 && s.needlePos <= 0.58;
            s.cyclesCompleted += 1;
            if (hit) s.successCount += 1;
            s.lastTapFlash = {
              x: config.tapButtonPos.x * CANVAS_W,
              y: config.tapButtonPos.y * CANVAS_H,
              until: now + 220,
              label: 'TAP',
            };
            s.feedbackBanner = {
              text: hit ? 'Suling Berhasil (TapNow)' : 'Tap Terlalu Awal/Akhir',
              ok: hit,
              until: now + 900,
            };
            s.needlePos = 0.24;
            pushLog(
              stage,
              'TapNow',
              res.metrics.greenCount,
              res.metrics.whiteCount,
              res.targetPoint?.x ?? null,
              res.targetPoint?.y ?? null,
            );
          }
          setStats({
            cyclesCompleted: s.cyclesCompleted,
            successCount: s.successCount,
            lastDecision: res.decision.type,
            lastGreenCount: res.metrics.greenCount,
            lastWhiteCount: res.metrics.whiteCount,
          });
        } else if (stage === MinigameStage.STAGE_3_MIX) {
          const res = analyzeStage3MixArrows(imageData, config);
          if (res.decision.type === 'PressArrow' && now - s.lastActionTime > config.actionCooldownMs) {
            s.lastActionTime = now;
            const pressedDir = res.decision.direction;
            const pt = config.arrowButtons[pressedDir];
            s.lastTapFlash = {
              x: pt.x * CANVAS_W,
              y: pt.y * CANVAS_H,
              until: now + 200,
              label: pressedDir,
            };
            const expected = s.arrowSeq[s.arrowIndex];
            if (pressedDir === expected) {
              s.arrowIndex += 1;
              if (s.arrowIndex >= s.arrowSeq.length) {
                s.cyclesCompleted += 1;
                s.successCount += 1;
                s.feedbackBanner = {
                  text: 'Urutan 4 Panah Selesai',
                  ok: true,
                  until: now + 900,
                };
                s.arrowSeq = randomArrowSequence();
                s.arrowIndex = 0;
              }
            } else {
              s.cyclesCompleted += 1;
              s.feedbackBanner = {
                text: `Klasifikasi Meleset (${pressedDir} vs ${expected})`,
                ok: false,
                until: now + 900,
              };
              s.arrowIndex = 0;
            }
            pushLog(
              stage,
              `PressArrow(${pressedDir})`,
              0,
              0,
              res.targetPoint?.x ?? null,
              res.targetPoint?.y ?? null,
            );
          }
          setStats({
            cyclesCompleted: s.cyclesCompleted,
            successCount: s.successCount,
            lastDecision:
              res.decision.type === 'PressArrow'
                ? `PressArrow(${res.decision.direction})`
                : res.decision.type,
            lastGreenCount: 0,
            lastWhiteCount: 0,
          });
        }
      }

      // 3. Draw customizable ROI & Target Overlay
      if (showOverlay || dragTargetsMode) {
        ctx.save();
        ctx.globalAlpha = displaySettings.overlayOpacity;

        if (stage !== MinigameStage.STAGE_3_MIX) {
          const rx = config.scanBarRect.left * CANVAS_W;
          const ry = config.scanBarRect.top * CANVAS_H;
          const rw = (config.scanBarRect.right - config.scanBarRect.left) * CANVAS_W;
          const rh = (config.scanBarRect.bottom - config.scanBarRect.top) * CANVAS_H;
          ctx.strokeStyle = displaySettings.overlayColor;
          ctx.lineWidth = 1.75;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(rx, ry, rw, rh);
          ctx.setLineDash([]);
          ctx.fillStyle = displaySettings.overlayColor;
          ctx.font = '500 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText('ROI scanBarRect', rx, ry - 5);
        } else {
          const seqY = config.stage3SeqY * CANVAS_H;
          config.stage3SlotXs.forEach((nx, idx) => {
            const sx = nx * CANVAS_W;
            ctx.strokeStyle = displaySettings.overlayColor;
            ctx.lineWidth = 1.25;
            ctx.strokeRect(sx - 18, seqY - 18, 36, 36);
            ctx.fillStyle = displaySettings.overlayColor;
            ctx.font = '500 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`S${idx + 1}`, sx, seqY - 22);
          });
        }

        const targets =
          stage === MinigameStage.STAGE_3_MIX
            ? Object.entries(config.arrowButtons).map(([k, p]) => ({ label: k, p }))
            : [
                {
                  label: stage === MinigameStage.STAGE_1_PUMP ? 'HOLD' : 'TAP',
                  p:
                    stage === MinigameStage.STAGE_1_PUMP
                      ? config.holdButtonPos
                      : config.tapButtonPos,
                },
              ];

        targets.forEach(({ label, p }) => {
          const tx = p.x * CANVAS_W;
          const ty = p.y * CANVAS_H;
          ctx.strokeStyle = displaySettings.targetColor;
          ctx.lineWidth = dragTargetsMode ? 2.2 : 1.35;
          ctx.beginPath();
          ctx.arc(tx, ty, dragTargetsMode ? 12 : 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = displaySettings.targetColor;
          ctx.font = '500 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(dragTargetsMode ? `${label} (DRAG)` : label, tx, ty + 24);
        });

        ctx.restore();
      }

      if (s.lastTapFlash && now < s.lastTapFlash.until) {
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.lastTapFlash.x, s.lastTapFlash.y, 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (s.feedbackBanner && now < s.feedbackBanner.until) {
        ctx.fillStyle = s.feedbackBanner.ok
          ? 'rgba(22, 163, 74, 0.92)'
          : 'rgba(220, 38, 38, 0.92)';
        ctx.beginPath();
        ctx.roundRect(CANVAS_W * 0.5 - 140, 26, 280, 30, 6);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 12px "Public Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(s.feedbackBanner.text, CANVAS_W * 0.5, 45);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoEnabled, config, displaySettings, dragTargetsMode, pushLog, showOverlay, stage]);

  const showSideColumn =
    displaySettings.showReadoutPanel || displaySettings.showGestureLog;
  const isCompact = displaySettings.layoutDensity === 'compact';

  return (
    <div className={isCompact ? 'space-y-4' : 'space-y-6'}>
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 max-w-full overflow-x-auto">
          {Object.values(MinigameStage).map((sKey) => (
            <button
              key={sKey}
              type="button"
              onClick={() => resetStageState(sKey)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                stage === sKey
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {STAGE_LABELS[sKey]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDragTargetsMode((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              dragTargetsMode
                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            {dragTargetsMode ? 'Selesai Geser Titik' : 'Geser Titik Target'}
          </button>

          <button
            type="button"
            onClick={() => setShowOverlay((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {showOverlay ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {showOverlay ? 'Sembunyikan Overlay' : 'Tampilkan Overlay'}
          </button>

          <button
            type="button"
            onClick={onOpenDisplaySettings}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Atur Tampilan
          </button>

          <button
            type="button"
            onClick={() => {
              simRef.current.isHolding = false;
              setAutoEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              autoEnabled
                ? 'bg-rose-600 text-white hover:bg-rose-500'
                : 'bg-emerald-600 text-white hover:bg-emerald-500'
            }`}
          >
            {autoEnabled ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoEnabled ? 'Stop Auto-Clicker' : 'Start Auto-Clicker'}
          </button>

          <button
            type="button"
            onClick={() => {
              simRef.current.cyclesCompleted = 0;
              simRef.current.successCount = 0;
              setLogs([]);
              resetStageState(stage);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={`${showSideColumn ? 'xl:col-span-8' : 'xl:col-span-12'} space-y-4`}>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-[#060911] p-3">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className={`w-full h-auto rounded-lg border border-slate-800/80 block ${
                dragTargetsMode ? 'cursor-move touch-none' : ''
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {dragTargetsMode ? 'Mode Geser Titik Aktif' : 'Manual Test Input'}
              </span>
              <span className="mx-2 text-slate-400 dark:text-slate-600">·</span>
              <span>
                {dragTargetsMode
                  ? 'Seret lingkaran target di layar untuk memindahkan posisi ketukan'
                  : 'Test minigame physics directly or pause Auto-Clicker to play manually'}
              </span>
            </div>

            {stage === MinigameStage.STAGE_1_PUMP && (
              <button
                type="button"
                onMouseDown={() => {
                  simRef.current.manualHolding = true;
                }}
                onMouseUp={() => {
                  simRef.current.manualHolding = false;
                }}
                onMouseLeave={() => {
                  simRef.current.manualHolding = false;
                }}
                onTouchStart={() => {
                  simRef.current.manualHolding = true;
                }}
                onTouchEnd={() => {
                  simRef.current.manualHolding = false;
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 active:bg-emerald-600 active:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Hand className="h-3.5 w-3.5" />
                Hold to Pump
              </button>
            )}

            {stage === MinigameStage.STAGE_2_REFINE && (
              <button
                type="button"
                onClick={() => triggerManualAction('tap')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                Tap Refine Now
              </button>
            )}

            {stage === MinigameStage.STAGE_3_MIX && (
              <div className="flex items-center gap-2">
                {Object.values(ArrowDirection).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => triggerManualAction('arrow', dir)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-mono font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    {dir}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {showSideColumn && (
          <div className="xl:col-span-4 space-y-4">
            {displaySettings.showReadoutPanel && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Vision Analyzer Readout
                </h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5">
                    <div className="text-slate-500 dark:text-slate-400">Current Decision</div>
                    <div className="mt-1 font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
                      {stats.lastDecision}
                    </div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5">
                    <div className="text-slate-500 dark:text-slate-400">Success Rate</div>
                    <div className="mt-1 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {stats.cyclesCompleted > 0
                        ? `${stats.successCount} / ${stats.cyclesCompleted}`
                        : '0 / 0'}
                    </div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5">
                    <div className="text-slate-500 dark:text-slate-400">Green Pixels</div>
                    <div className="mt-1 font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                      {stats.lastGreenCount}
                      <span className="text-slate-400 dark:text-slate-500">
                        {' '}
                        / thres{' '}
                        {stage === MinigameStage.STAGE_1_PUMP
                          ? config.stage1GreenThreshold
                          : config.stage2GreenThreshold}
                      </span>
                    </div>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5">
                    <div className="text-slate-500 dark:text-slate-400">White Pixels</div>
                    <div className="mt-1 font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                      {stats.lastWhiteCount}
                      <span className="text-slate-400 dark:text-slate-500">
                        {' '}
                        / thres {config.stage2WhiteThreshold}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {displaySettings.showGestureLog && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Accessibility Gesture Log
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {logs.length} events
                  </span>
                </div>

                {logs.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No gestures dispatched yet. Enable Auto-Clicker to observe real-time decisions.
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800/70">
                    {logs.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between gap-2 px-4 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-medium text-slate-800 dark:text-slate-200 truncate">
                            {entry.decisionLabel}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                            {entry.timestamp}
                          </div>
                        </div>
                        <div className="text-right font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {entry.targetX !== null && entry.targetY !== null
                            ? `(${entry.targetX.toFixed(3)}, ${entry.targetY.toFixed(3)})`
                            : '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
