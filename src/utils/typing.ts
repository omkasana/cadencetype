export interface TelemetryPoint {
  second: number;
  wpm: number;
  rawWpm: number;
  errors: number;
}

export interface TrickyKeyStat {
  key: string;
  count: number;
}

export interface TypingResultSummary {
  netWpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  peakWpm: number;
  correctChars: number;
  incorrectChars: number;
  totalKeystrokes: number;
  elapsedSeconds: number;
  bestStreak: number;
  telemetry: TelemetryPoint[];
  trickyKeys: TrickyKeyStat[];
  isNewBest: boolean;
}

export function calculateWpm(chars: number, elapsedMs: number): number {
  if (elapsedMs < 350 || chars <= 0) return 0;
  const minutes = elapsedMs / 60000;
  return Math.max(0, Math.round(chars / 5 / minutes));
}

export function calculateAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes === 0) return 100;
  return Math.max(0, Math.min(100, Math.round((correctKeystrokes / totalKeystrokes) * 100)));
}

export function calculateConsistency(points: TelemetryPoint[]): number {
  const validWpms = points.map((p) => p.wpm).filter((v) => v > 0);
  if (validWpms.length < 2) return 100;
  const mean = validWpms.reduce((acc, v) => acc + v, 0) / validWpms.length;
  if (mean <= 0) return 100;
  const variance =
    validWpms.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / validWpms.length;
  const cv = (Math.sqrt(variance) / mean) * 100;
  return Math.max(0, Math.min(100, Math.round(100 - cv)));
}
