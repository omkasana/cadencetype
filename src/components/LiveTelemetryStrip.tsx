import React, { useEffect, useState } from 'react';
import NumberFlow, { NumberFlowGroup } from '@number-flow/react';
import { Flame, Gauge, Target, Timer } from 'lucide-react';
import type { AtmosphereTheme, ColorMode } from '../data/atmospheres';
import type { PromptCategory } from '../data/prompts';
import type { TelemetryPoint } from '../utils/typing';
import { cn } from '../utils/cn';

interface LiveTelemetryStripProps {
  wpm: number;
  accuracy: number;
  streak: number;
  timeDisplay: string;
  progressPercent: number;
  category: PromptCategory;
  telemetry: TelemetryPoint[];
  theme: AtmosphereTheme;
  colorMode: ColorMode;
  phase: 'idle' | 'typing' | 'finished';
}

export const LiveTelemetryStrip: React.FC<LiveTelemetryStripProps> = ({
  wpm,
  accuracy,
  streak,
  timeDisplay,
  progressPercent,
  category,
  telemetry,
  theme,
  colorMode,
  phase,
}) => {
  const palette = theme[colorMode];
  const [milestoneKey, setMilestoneKey] = useState(0);

  useEffect(() => {
    if (streak > 0 && streak % 15 === 0) {
      setMilestoneKey((k) => k + 1);
    }
  }, [streak]);

  // Build SVG sparkline path from recent telemetry samples
  const samples = telemetry.slice(-24).map((p) => p.wpm);
  const maxSample = Math.max(60, ...samples, wpm);
  const width = 128;
  const height = 28;
  const points = samples.length > 1 ? samples : [0, wpm];

  const coords = points.map((val, idx) => {
    const x = (idx / Math.max(1, points.length - 1)) * width;
    const y = height - 4 - (Math.min(maxSample, val) / maxSample) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;

  const streakStr = String(streak);

  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2.5 px-1 transition-all duration-300',
        phase === 'finished' ? 'opacity-0 pointer-events-none scale-[0.98]' : 'opacity-100 scale-100'
      )}
    >
      <NumberFlowGroup>
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* WPM Pill */}
          <div className="glass-pill flex items-center gap-2 rounded-2xl px-3.5 py-1.5">
            <Gauge className="h-4 w-4 shrink-0" style={{ color: palette.accent }} />
            <div className="flex items-baseline gap-1.5">
              <NumberFlow
                isolate
                value={wpm}
                className="min-w-[28px] text-right font-mono text-xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums sm:text-2xl"
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500 dark:text-white/45">
                WPM
              </span>
            </div>
          </div>

          {/* Accuracy Pill */}
          <div className="glass-pill flex items-center gap-2 rounded-2xl px-3 py-1.5">
            <Target className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="flex items-baseline gap-1.5">
              <NumberFlow
                isolate
                value={accuracy}
                suffix="%"
                className="min-w-[44px] text-right font-mono text-base font-semibold text-slate-900 dark:text-white/95 tabular-nums sm:text-lg"
              />
              <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-white/40 sm:inline">
                ACC
              </span>
            </div>
          </div>

          {/* Combo Streak Pill with transitions.dev number-pop-in */}
          <div
            className={cn(
              'glass-pill flex items-center gap-1.5 rounded-2xl px-3 py-1.5 transition-colors',
              streak >= 20 && 'border-amber-500/40 dark:border-amber-400/30'
            )}
          >
            <Flame
              className={cn(
                'h-3.5 w-3.5 transition-colors',
                streak >= 25
                  ? 'text-amber-500 dark:text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                  : streak >= 10
                  ? 'text-amber-500/85 dark:text-amber-400/85'
                  : 'text-slate-400 dark:text-white/40'
              )}
            />
            <span
              key={milestoneKey}
              className={cn(
                't-digit-group font-mono text-base font-semibold text-slate-900 dark:text-white/90 tabular-nums sm:text-lg',
                milestoneKey > 0 && 'is-animating'
              )}
            >
              {streakStr.split('').map((ch, i) => (
                <span
                  key={`${i}-${ch}`}
                  className="t-digit"
                  data-stagger={
                    i === streakStr.length - 2 ? '1' : i === streakStr.length - 1 ? '2' : undefined
                  }
                >
                  {ch}
                </span>
              ))}
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-white/40 sm:inline">
              STREAK
            </span>
          </div>
        </div>
      </NumberFlowGroup>

      {/* Right: Live Velocity Sparkline + Countdown / Progress */}
      <div className="flex items-center gap-2.5">
        {/* Live SVG WPM Velocity Sparkline */}
        <div className="glass-pill hidden items-center gap-2.5 rounded-2xl px-3 py-1.5 md:flex">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500 dark:text-white/40">
            Cadence
          </span>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.accent} stopOpacity="0.38" />
                <stop offset="100%" stopColor={palette.accent} stopOpacity="0.0" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#spark-fill)" />
            <path
              d={linePath}
              fill="none"
              stroke={palette.accent}
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Countdown or Word Progress */}
        <div className="glass-pill flex items-center gap-2.5 rounded-2xl px-3.5 py-1.5">
          <Timer className="h-3.5 w-3.5 text-slate-500 dark:text-white/55" />
          <div className="flex flex-col items-end">
            <span className="font-mono text-base font-semibold leading-none text-slate-900 dark:text-white tabular-nums sm:text-lg">
              {timeDisplay}
            </span>
            <div className="mt-1 h-1 w-14 overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${Math.max(4, Math.min(100, progressPercent))}%`,
                  backgroundColor: palette.accent,
                  boxShadow: `0 0 8px ${palette.caretGlow}`,
                }}
              />
            </div>
          </div>
          <span className="sr-only">{category} progress</span>
        </div>
      </div>
    </div>
  );
};
