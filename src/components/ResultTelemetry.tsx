import React, { useEffect, useRef, useState } from 'react';
import NumberFlow, { NumberFlowGroup } from '@number-flow/react';
import {
  Activity,
  Award,
  Check,
  Copy,
  Flame,
  RotateCcw,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AtmosphereTheme, ColorMode } from '../data/atmospheres';
import type { TypingResultSummary } from '../utils/typing';
import { cn } from '../utils/cn';

interface ResultTelemetryProps {
  result: TypingResultSummary;
  theme: AtmosphereTheme;
  colorMode: ColorMode;
  quoteAuthor?: string | null;
  codeMeta?: { language: string; title: string } | null;
  onNext: () => void;
  onRetrySame: () => void;
}

interface TiltMetricCardProps {
  label: string;
  value: number;
  suffix?: string;
  sub: string;
  icon: React.ReactNode;
  accentColor?: string;
}

const TiltMetricCard: React.FC<TiltMetricCardProps> = ({
  label,
  value,
  suffix,
  sub,
  icon,
  accentColor,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const wrap = wrapRef.current;
    const card = cardRef.current;
    if (!wrap || !card) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const r = wrap.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    const MAX = 10;

    wrap.classList.add('is-hover');
    card.classList.add('is-tilting');
    card.style.setProperty('--tilt-ry', `${((px - 0.5) * MAX).toFixed(2)}deg`);
    card.style.setProperty('--tilt-rx', `${((0.5 - py) * MAX).toFixed(2)}deg`);
    card.style.setProperty('--tilt-gx', `${(px * 100).toFixed(1)}%`);
    card.style.setProperty('--tilt-gy', `${(py * 100).toFixed(1)}%`);
  };

  const reset = () => {
    const wrap = wrapRef.current;
    const card = cardRef.current;
    if (!wrap || !card) return;
    wrap.classList.remove('is-hover');
    card.classList.remove('is-tilting');
    card.style.setProperty('--tilt-rx', '0deg');
    card.style.setProperty('--tilt-ry', '0deg');
  };

  return (
    <div
      ref={wrapRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      className="t-tilt"
    >
      <div
        ref={cardRef}
        className="t-tilt-card rounded-2xl border border-slate-900/10 bg-white/60 p-3.5 shadow-sm dark:border-white/10 dark:bg-white/[0.045] dark:shadow-none"
      >
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-white/50">
          <span>{label}</span>
          <span style={accentColor ? { color: accentColor } : undefined}>{icon}</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1">
          <NumberFlow
            value={value}
            suffix={suffix}
            className="font-mono text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums"
          />
        </div>
        <div className="mt-0.5 text-[10px] text-slate-500 dark:text-white/40">{sub}</div>
        <div className="t-tilt-glare" />
      </div>
    </div>
  );
};

export const ResultTelemetry: React.FC<ResultTelemetryProps> = ({
  result,
  theme,
  colorMode,
  quoteAuthor,
  codeMeta,
  onNext,
  onRetrySame,
}) => {
  const palette = theme[colorMode];
  const isLight = colorMode === 'light';

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [checkState, setCheckState] = useState<'out' | 'in'>('out');
  const [staggerShown, setStaggerShown] = useState(false);

  const [copied, setCopied] = useState(false);
  const [copyPhase, setCopyPhase] = useState<'rest' | 'exit' | 'enter-start'>('rest');
  const [animatedWpm, setAnimatedWpm] = useState(0);

  useEffect(() => {
    const id1 = requestAnimationFrame(() => {
      setAnimatedWpm(result.netWpm);
      setCheckState('in');
      setStaggerShown(true);
    });
    return () => cancelAnimationFrame(id1);
  }, [result.netWpm]);

  const handleCopy = async () => {
    const summary = `CadenceType — ${result.netWpm} WPM | ${result.accuracy}% Accuracy | ${result.consistency}% Consistency | Peak ${result.peakWpm} WPM`;
    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      // Clipboard may be blocked in insecure contexts
    }
    setCopyPhase('exit');
    window.setTimeout(() => {
      setCopied(true);
      setCopyPhase('enter-start');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setCopyPhase('rest'));
      });
    }, 130);

    window.setTimeout(() => {
      setCopyPhase('exit');
      window.setTimeout(() => {
        setCopied(false);
        setCopyPhase('enter-start');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setCopyPhase('rest'));
        });
      }, 130);
    }, 2000);
  };

  const pts =
    result.telemetry.length >= 2
      ? result.telemetry
      : [
          { second: 0, wpm: 0, rawWpm: 0, errors: 0 },
          {
            second: Math.max(1, result.elapsedSeconds),
            wpm: result.netWpm,
            rawWpm: result.rawWpm,
            errors: result.incorrectChars,
          },
        ];

  const chartW = 460;
  const chartH = 154;
  const padX = 14;
  const padY = 16;
  const maxY = Math.max(40, ...pts.map((p) => Math.max(p.wpm, p.rawWpm))) * 1.12;

  const mapPoint = (idx: number, val: number) => {
    const x = padX + (idx / Math.max(1, pts.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (val / maxY) * (chartH - padY * 2);
    return { x, y };
  };

  const wpmCoords = pts.map((p, i) => mapPoint(i, p.wpm));
  const rawCoords = pts.map((p, i) => mapPoint(i, p.rawWpm));

  const toSmoothPath = (coords: { x: number; y: number }[]) => {
    if (coords.length === 0) return '';
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const mx = (p0.x + p1.x) / 2;
      d += ` C ${mx.toFixed(1)} ${p0.y.toFixed(1)}, ${mx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  };

  const wpmLine = toSmoothPath(wpmCoords);
  const rawLine = toSmoothPath(rawCoords);
  const wpmArea = `${wpmLine} L ${wpmCoords[wpmCoords.length - 1].x.toFixed(1)} ${chartH - padY} L ${wpmCoords[0].x.toFixed(1)} ${chartH - padY} Z`;

  const hoveredPoint = hoveredIdx !== null ? pts[hoveredIdx] : null;
  const hoveredCoord = hoveredIdx !== null ? wpmCoords[hoveredIdx] : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.985 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* Left: Hero WPM + Success Check + 4 Tilt Metric Cards */}
        <div className="flex flex-col justify-between gap-3 md:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className={cn('t-stagger', staggerShown && 'is-shown')}>
              <div className="t-stagger-line t-stagger-line--1 flex items-center gap-2">
                <span
                  className="t-success-check h-5 w-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300"
                  data-state={checkState}
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
                    <path
                      d="M5 13l4 4L19 7"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-white/55">
                  Session Complete
                </span>
                {result.isNewBest && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-300/35 dark:text-amber-200">
                    <Award className="h-3 w-3 text-amber-500 dark:text-amber-300" />
                    New Best
                  </span>
                )}
              </div>

              <div className="t-stagger-line t-stagger-line--2 mt-1 flex items-baseline gap-2.5">
                <NumberFlow
                  value={animatedWpm}
                  className="font-mono text-5xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums sm:text-6xl"
                />
                <span
                  className="font-serif text-2xl italic"
                  style={{ color: palette.accent }}
                >
                  wpm
                </span>
              </div>
            </div>
          </div>

          <NumberFlowGroup>
            <div className="grid grid-cols-2 gap-2.5">
              <TiltMetricCard
                label="Accuracy"
                value={result.accuracy}
                suffix="%"
                sub={`${result.correctChars} ok · ${result.incorrectChars} err`}
                icon={<Target className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />}
              />
              <TiltMetricCard
                label="Raw Speed"
                value={result.rawWpm}
                sub={`${result.totalKeystrokes} total keys`}
                icon={<Zap className="h-3.5 w-3.5" />}
                accentColor={palette.accent}
              />
              <TiltMetricCard
                label="Consistency"
                value={result.consistency}
                suffix="%"
                sub={`Peak ${result.peakWpm} WPM`}
                icon={<Activity className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />}
              />
              <TiltMetricCard
                label="Best Streak"
                value={result.bestStreak}
                sub={`In ${result.elapsedSeconds}s elapsed`}
                icon={<Flame className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />}
              />
            </div>
          </NumberFlowGroup>
        </div>

        {/* Right: Interactive Animated Telemetry Chart */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-900/10 bg-white/60 p-4 dark:border-white/10 dark:bg-black/25 md:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="flex items-center gap-1.5 text-slate-800 dark:text-white/85">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: palette.accent }}
                />
                Net WPM
              </span>
              <span className="flex items-center gap-1.5 text-slate-500 dark:text-white/45">
                <span className="h-0.5 w-3 border-t border-dashed border-slate-400 dark:border-white/50" />
                Raw WPM
              </span>
              <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-300/80">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 dark:bg-rose-400" />
                Mistakes
              </span>
            </div>

            {hoveredPoint ? (
              <div className="font-mono text-[11px] text-slate-700 dark:text-white/80 tabular-nums">
                {hoveredPoint.second}s ·{' '}
                <span className="font-semibold text-slate-950 dark:text-white">
                  {hoveredPoint.wpm}
                </span>{' '}
                wpm
                {hoveredPoint.errors > 0 && (
                  <span className="ml-1.5 text-rose-600 dark:text-rose-300">
                    ({hoveredPoint.errors} err)
                  </span>
                )}
              </div>
            ) : (
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400 dark:text-white/40">
                Hover curve to inspect
              </div>
            )}
          </div>

          <div className="relative mt-2 w-full">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-40 w-full overflow-visible"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="result-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={palette.accent} stopOpacity="0.34" />
                  <stop offset="100%" stopColor={palette.accent} stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = chartH - padY - ratio * (chartH - padY * 2);
                const label = Math.round(ratio * maxY);
                return (
                  <g key={ratio}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartW - padX}
                      y2={y}
                      stroke={isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)'}
                      strokeDasharray="3 4"
                    />
                    <text
                      x={2}
                      y={y + 3}
                      fill={isLight ? 'rgba(15,23,42,0.4)' : 'rgba(255,255,255,0.3)'}
                      fontSize="9"
                      fontFamily="var(--font-mono)"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              <motion.path
                d={rawLine}
                fill="none"
                stroke={isLight ? 'rgba(15,23,42,0.3)' : 'rgba(255,255,255,0.28)'}
                strokeWidth="1.5"
                strokeDasharray="4 4"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              />

              <motion.path
                d={wpmArea}
                fill="url(#result-area)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              />
              <motion.path
                d={wpmLine}
                fill="none"
                stroke={palette.accent}
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />

              {pts.map((p, idx) => {
                if (p.errors <= 0) return null;
                const pt = wpmCoords[idx];
                return (
                  <circle
                    key={`err-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={3.5}
                    fill="#f43f5e"
                    stroke={isLight ? '#ffffff' : '#090a11'}
                    strokeWidth={1.5}
                  />
                );
              })}

              {hoveredCoord && (
                <g>
                  <line
                    x1={hoveredCoord.x}
                    y1={padY}
                    x2={hoveredCoord.x}
                    y2={chartH - padY}
                    stroke={isLight ? 'rgba(15,23,42,0.2)' : 'rgba(255,255,255,0.22)'}
                    strokeWidth={1}
                  />
                  <circle
                    cx={hoveredCoord.x}
                    cy={hoveredCoord.y}
                    r={5}
                    fill={palette.accent}
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                </g>
              )}

              {pts.map((_, idx) => {
                const colW = (chartW - padX * 2) / Math.max(1, pts.length);
                const x = padX + idx * colW;
                return (
                  <rect
                    key={`hit-${idx}`}
                    x={x - colW / 2}
                    y={0}
                    width={Math.max(12, colW)}
                    height={chartH}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                );
              })}
            </svg>
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-white/45">
            <span className="flex flex-wrap items-center gap-1.5">
              {result.trickyKeys.length > 0 ? (
                <>
                  <span>Tricky keys:</span>
                  {result.trickyKeys.map((tk) => (
                    <kbd
                      key={tk.key}
                      className="rounded border border-rose-500/25 bg-rose-500/10 px-1.5 py-0.5 font-mono text-[10px] text-rose-600 dark:text-rose-300"
                    >
                      {tk.key === ' ' ? 'space' : tk.key}×{tk.count}
                    </kbd>
                  ))}
                </>
              ) : quoteAuthor ? (
                `— ${quoteAuthor}`
              ) : codeMeta ? (
                `${codeMeta.language} · ${codeMeta.title}`
              ) : (
                'Clean run · 0 missed keys'
              )}
            </span>
            <span className="font-mono text-[10px] text-slate-400 dark:text-white/35">
              {pts.length} samples captured
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 pt-3 dark:border-white/10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-lg transition-transform active:scale-[0.97] cursor-pointer dark:text-slate-950"
            style={{
              backgroundColor: palette.accent,
              boxShadow: `0 10px 26px -8px ${palette.caretGlow}`,
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Next Challenge</span>
            <kbd className="rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px]">Tab</kbd>
          </button>

          <button
            type="button"
            onClick={onRetrySame}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/12 bg-slate-900/[0.04] px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-900/10 transition-all active:scale-[0.97] cursor-pointer dark:border-white/12 dark:bg-white/[0.05] dark:text-white/85 dark:hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retry Same</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/12 bg-slate-900/[0.04] px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-900/10 transition-all active:scale-[0.97] cursor-pointer dark:border-white/12 dark:bg-white/[0.05] dark:text-white/80 dark:hover:bg-white/10"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-white/60" />
          )}
          <span
            className={cn(
              't-text-swap',
              copyPhase === 'exit' && 'is-exit',
              copyPhase === 'enter-start' && 'is-enter-start'
            )}
          >
            {copied ? 'Copied Stats!' : 'Copy Result'}
          </span>
        </button>
      </div>
    </motion.div>
  );
};
