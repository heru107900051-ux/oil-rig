export enum ArrowDirection {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export enum MinigameStage {
  STAGE_1_PUMP = 'STAGE_1_PUMP',
  STAGE_2_REFINE = 'STAGE_2_REFINE',
  STAGE_3_MIX = 'STAGE_3_MIX',
}

export type MinigameDecision =
  | { type: 'HoldStart' }
  | { type: 'HoldRelease' }
  | { type: 'TapNow' }
  | { type: 'PressArrow'; direction: ArrowDirection }
  | { type: 'Idle' };

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface NormalizedRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface AnalyzerConfig {
  holdButtonPos: NormalizedPoint;
  tapButtonPos: NormalizedPoint;
  arrowButtons: Record<ArrowDirection, NormalizedPoint>;
  scanBarRect: NormalizedRect;
  stage3SeqY: number;
  stage3SlotXs: [number, number, number, number];
  hueMin: number;
  hueMax: number;
  satMin: number;
  valMin: number;
  stage1GreenThreshold: number;
  stage2WhiteThreshold: number;
  stage2GreenThreshold: number;
  stage3BrightThreshold: number;
  tapDurationMs: number;
  holdDurationMs: number;
  actionCooldownMs: number;
}

export const DEFAULT_ANALYZER_CONFIG: AnalyzerConfig = {
  holdButtonPos: { x: 0.50, y: 0.56 },
  tapButtonPos: { x: 0.50, y: 0.56 },
  arrowButtons: {
    [ArrowDirection.UP]: { x: 0.385, y: 0.57 },
    [ArrowDirection.DOWN]: { x: 0.462, y: 0.57 },
    [ArrowDirection.LEFT]: { x: 0.538, y: 0.57 },
    [ArrowDirection.RIGHT]: { x: 0.615, y: 0.57 },
  },
  scanBarRect: {
    left: 0.36,
    top: 0.44,
    right: 0.64,
    bottom: 0.50,
  },
  stage3SeqY: 0.485,
  stage3SlotXs: [0.435, 0.478, 0.521, 0.564],
  hueMin: 110,
  hueMax: 165,
  satMin: 0.35,
  valMin: 0.35,
  stage1GreenThreshold: 120,
  stage2WhiteThreshold: 25,
  stage2GreenThreshold: 80,
  stage3BrightThreshold: 0.75,
  tapDurationMs: 60,
  holdDurationMs: 900,
  actionCooldownMs: 140,
};

export type ThemeMode = 'dark' | 'light';
export type LayoutDensity = 'comfortable' | 'compact';
export type FloatingButtonSize = 'small' | 'medium' | 'large';
export type FloatingOrientation = 'horizontal' | 'vertical';

export interface DisplaySettings {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  layoutDensity: LayoutDensity;
  showReadoutPanel: boolean;
  showGestureLog: boolean;
  overlayColor: string;
  targetColor: string;
  overlayOpacity: number;
  simSpeed: number;
  androidFloatingOverlay: boolean;
  androidCompactOverlay: boolean;
  androidOverlayOpacity: number;
  androidScanIntervalMs: number;
  androidButtonSize: FloatingButtonSize;
  androidFloatingOrientation: FloatingOrientation;
  androidShowPauseButton: boolean;
  androidShowStageButton: boolean;
  androidShowTargetPinsButton: boolean;
}

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  theme: 'dark',
  sidebarCollapsed: false,
  layoutDensity: 'comfortable',
  showReadoutPanel: true,
  showGestureLog: true,
  overlayColor: '#38bdf8',
  targetColor: '#f59e0b',
  overlayOpacity: 0.9,
  simSpeed: 1.0,
  androidFloatingOverlay: true,
  androidCompactOverlay: false,
  androidOverlayOpacity: 0.85,
  androidScanIntervalMs: 65,
  androidButtonSize: 'medium',
  androidFloatingOrientation: 'horizontal',
  androidShowPauseButton: true,
  androidShowStageButton: true,
  androidShowTargetPinsButton: true,
};

export interface AnalysisResult {
  decision: MinigameDecision;
  targetPoint: NormalizedPoint | null;
  metrics: {
    greenCount: number;
    whiteCount: number;
    litSlotIndex: number | null;
    detectedDirection: ArrowDirection | null;
  };
}

export interface DecisionLogEntry {
  id: string;
  timestamp: string;
  stage: MinigameStage;
  decisionLabel: string;
  greenCount: number;
  whiteCount: number;
  targetX: number | null;
  targetY: number | null;
}

export interface PixelInspection {
  x: number;
  y: number;
  normX: number;
  normY: number;
  r: number;
  g: number;
  b: number;
  h: number;
  s: number;
  v: number;
  isGreen: boolean;
  isBrightWhite: boolean;
}
