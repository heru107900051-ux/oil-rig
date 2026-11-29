import {
  AnalysisResult,
  AnalyzerConfig,
  ArrowDirection,
  MinigameDecision,
  NormalizedPoint,
  PixelInspection,
} from '../types/vision';

export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rf = r / 255;
  const gf = g / 255;
  const bf = b / 255;

  const max = Math.max(rf, gf, bf);
  const min = Math.min(rf, gf, bf);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rf) {
      h = 60 * (((gf - bf) / delta) % 6);
    } else if (max === gf) {
      h = 60 * ((bf - rf) / delta + 2);
    } else {
      h = 60 * ((rf - gf) / delta + 4);
    }
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : delta / max;
  const v = max;

  return [h, s, v];
}

export function isGreenPixel(
  r: number,
  g: number,
  b: number,
  config: AnalyzerConfig,
): boolean {
  const [hue, sat, valBright] = rgbToHsv(r, g, b);
  return (
    hue >= config.hueMin &&
    hue <= config.hueMax &&
    sat >= config.satMin &&
    valBright >= config.valMin
  );
}

export function inspectPixelAt(
  imageData: ImageData,
  px: number,
  py: number,
  config: AnalyzerConfig,
): PixelInspection {
  const x = Math.max(0, Math.min(imageData.width - 1, Math.round(px)));
  const y = Math.max(0, Math.min(imageData.height - 1, Math.round(py)));
  const idx = (y * imageData.width + x) * 4;
  const r = imageData.data[idx] ?? 0;
  const g = imageData.data[idx + 1] ?? 0;
  const b = imageData.data[idx + 2] ?? 0;
  const [h, s, v] = rgbToHsv(r, g, b);

  return {
    x,
    y,
    normX: Number((x / imageData.width).toFixed(3)),
    normY: Number((y / imageData.height).toFixed(3)),
    r,
    g,
    b,
    h: Math.round(h),
    s: Number(s.toFixed(2)),
    v: Number(v.toFixed(2)),
    isGreen: isGreenPixel(r, g, b, config),
    isBrightWhite: r > 220 && g > 220 && b > 220,
  };
}

export function getTargetPoint(
  decision: MinigameDecision,
  config: AnalyzerConfig,
): NormalizedPoint | null {
  switch (decision.type) {
    case 'HoldStart':
    case 'HoldRelease':
      return config.holdButtonPos;
    case 'TapNow':
      return config.tapButtonPos;
    case 'PressArrow':
      return config.arrowButtons[decision.direction];
    case 'Idle':
      return null;
  }
}

export function analyzeStage1Pump(
  imageData: ImageData,
  isHolding: boolean,
  config: AnalyzerConfig,
): AnalysisResult {
  const { width, height, data } = imageData;
  const barTop = Math.max(0, Math.floor(height * config.scanBarRect.top));
  const barBottom = Math.min(height, Math.floor(height * config.scanBarRect.bottom));
  const barLeft = Math.max(0, Math.floor(width * config.scanBarRect.left));
  const barRight = Math.min(width, Math.floor(width * config.scanBarRect.right));

  let greenCount = 0;
  for (let y = barTop; y < barBottom; y += 3) {
    for (let x = barLeft; x < barRight; x += 3) {
      const idx = (y * width + x) * 4;
      if (isGreenPixel(data[idx], data[idx + 1], data[idx + 2], config)) {
        greenCount++;
      }
    }
  }

  let decision: MinigameDecision;
  if (!isHolding) {
    decision = { type: 'HoldStart' };
  } else if (greenCount > config.stage1GreenThreshold) {
    decision = { type: 'HoldRelease' };
  } else {
    decision = { type: 'Idle' };
  }

  return {
    decision,
    targetPoint: getTargetPoint(decision, config),
    metrics: {
      greenCount,
      whiteCount: 0,
      litSlotIndex: null,
      detectedDirection: null,
    },
  };
}

export function analyzeStage2Refine(
  imageData: ImageData,
  config: AnalyzerConfig,
): AnalysisResult {
  const { width, height, data } = imageData;
  const barTop = Math.max(0, Math.floor(height * config.scanBarRect.top));
  const barBottom = Math.min(height, Math.floor(height * config.scanBarRect.bottom));
  const barLeft = Math.max(0, Math.floor(width * config.scanBarRect.left));
  const barRight = Math.min(width, Math.floor(width * config.scanBarRect.right));

  let brightWhitePixels = 0;
  let greenPixels = 0;

  for (let y = barTop; y < barBottom; y += 2) {
    for (let x = barLeft; x < barRight; x += 2) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      if (r > 220 && g > 220 && b > 220) {
        brightWhitePixels++;
      }
      if (isGreenPixel(r, g, b, config)) {
        greenPixels++;
      }
    }
  }

  const decision: MinigameDecision =
    brightWhitePixels > config.stage2WhiteThreshold &&
    greenPixels > config.stage2GreenThreshold
      ? { type: 'TapNow' }
      : { type: 'Idle' };

  return {
    decision,
    targetPoint: getTargetPoint(decision, config),
    metrics: {
      greenCount: greenPixels,
      whiteCount: brightWhitePixels,
      litSlotIndex: null,
      detectedDirection: null,
    },
  };
}

/**
 * Classifies arrow orientation (UP, DOWN, LEFT, RIGHT) inside a local square patch
 * centered at (centerX, centerY) by evaluating directional half-mass vs tip sharpness
 * and matching shafted-arrow / chevron pixel distributions.
 */
export function classifyArrowShape(
  imageData: ImageData,
  centerX: number,
  centerY: number,
  config: AnalyzerConfig,
): ArrowDirection | null {
  const { width, height, data } = imageData;
  const radius = Math.max(8, Math.round(width * 0.018));

  let topMass = 0;
  let bottomMass = 0;
  let leftMass = 0;
  let rightMass = 0;
  let totalBright = 0;

  let topSpan = 0;
  let bottomSpan = 0;
  let leftSpan = 0;
  let rightSpan = 0;

  for (let dy = -radius; dy <= radius; dy++) {
    const py = centerY + dy;
    if (py < 0 || py >= height) continue;

    let rowMinX = radius + 1;
    let rowMaxX = -radius - 1;

    for (let dx = -radius; dx <= radius; dx++) {
      const px = centerX + dx;
      if (px < 0 || px >= width) continue;

      const idx = (py * width + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const [, , v] = rgbToHsv(r, g, b);

      const isActive = v > 0.72 || isGreenPixel(r, g, b, config);
      if (!isActive) continue;

      totalBright++;
      if (dy < -1) topMass++;
      if (dy > 1) bottomMass++;
      if (dx < -1) leftMass++;
      if (dx > 1) rightMass++;

      if (dx < rowMinX) rowMinX = dx;
      if (dx > rowMaxX) rowMaxX = dx;
    }

    if (rowMaxX >= rowMinX) {
      const span = rowMaxX - rowMinX + 1;
      if (dy <= -Math.floor(radius * 0.25) && dy >= -Math.floor(radius * 0.65)) {
        topSpan = Math.max(topSpan, span);
      }
      if (dy >= Math.floor(radius * 0.25) && dy <= Math.floor(radius * 0.65)) {
        bottomSpan = Math.max(bottomSpan, span);
      }
    }
  }

  for (let dx = -radius; dx <= radius; dx++) {
    const px = centerX + dx;
    if (px < 0 || px >= width) continue;

    let colMinY = radius + 1;
    let colMaxY = -radius - 1;

    for (let dy = -radius; dy <= radius; dy++) {
      const py = centerY + dy;
      if (py < 0 || py >= height) continue;
      const idx = (py * width + px) * 4;
      const [, , v] = rgbToHsv(data[idx], data[idx + 1], data[idx + 2]);
      if (v > 0.72 || isGreenPixel(data[idx], data[idx + 1], data[idx + 2], config)) {
        if (dy < colMinY) colMinY = dy;
        if (dy > colMaxY) colMaxY = dy;
      }
    }

    if (colMaxY >= colMinY) {
      const span = colMaxY - colMinY + 1;
      if (dx <= -Math.floor(radius * 0.25) && dx >= -Math.floor(radius * 0.65)) {
        leftSpan = Math.max(leftSpan, span);
      }
      if (dx >= Math.floor(radius * 0.25) && dx <= Math.floor(radius * 0.65)) {
        rightSpan = Math.max(rightSpan, span);
      }
    }
  }

  if (totalBright < 8) return null;

  // Score shafted arrows (↑ ↓ ← →) where arrowhead wings widen near the tip direction
  const upScore = (topSpan - bottomSpan) * 1.5 + (topMass - bottomMass);
  const downScore = (bottomSpan - topSpan) * 1.5 + (bottomMass - topMass);
  const leftScore = (leftSpan - rightSpan) * 1.5 + (leftMass - rightMass);
  const rightScore = (rightSpan - leftSpan) * 1.5 + (rightMass - leftMass);

  const candidates: Array<{ dir: ArrowDirection; score: number }> = [
    { dir: ArrowDirection.UP, score: upScore },
    { dir: ArrowDirection.DOWN, score: downScore },
    { dir: ArrowDirection.LEFT, score: leftScore },
    { dir: ArrowDirection.RIGHT, score: rightScore },
  ];

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].score > 2 ? candidates[0].dir : null;
}

export function analyzeStage3MixArrows(
  imageData: ImageData,
  config: AnalyzerConfig,
): AnalysisResult {
  const { width, height, data } = imageData;
  const seqY = Math.floor(height * config.stage3SeqY);
  const slotXs = config.stage3SlotXs.map((nx) => Math.floor(width * nx));

  for (let i = 0; i < slotXs.length; i++) {
    const slotX = slotXs[i];
    if (slotX >= 0 && slotX < width && seqY >= 0 && seqY < height) {
      // Sample small 5x5 neighborhood around slot center so thin strokes aren't missed
      let slotLit = false;
      for (let dy = -2; dy <= 2 && !slotLit; dy++) {
        for (let dx = -2; dx <= 2 && !slotLit; dx++) {
          const sx = Math.max(0, Math.min(width - 1, slotX + dx));
          const sy = Math.max(0, Math.min(height - 1, seqY + dy));
          const idx = (sy * width + sx) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const [, , v] = rgbToHsv(r, g, b);
          if (v > config.stage3BrightThreshold || isGreenPixel(r, g, b, config)) {
            slotLit = true;
          }
        }
      }

      if (slotLit) {
        const detectedDir = classifyArrowShape(imageData, slotX, seqY, config);
        if (detectedDir) {
          const decision: MinigameDecision = {
            type: 'PressArrow',
            direction: detectedDir,
          };
          return {
            decision,
            targetPoint: getTargetPoint(decision, config),
            metrics: {
              greenCount: 0,
              whiteCount: 0,
              litSlotIndex: i,
              detectedDirection: detectedDir,
            },
          };
        }
      }
    }
  }

  return {
    decision: { type: 'Idle' },
    targetPoint: null,
    metrics: {
      greenCount: 0,
      whiteCount: 0,
      litSlotIndex: null,
      detectedDirection: null,
    },
  };
}
