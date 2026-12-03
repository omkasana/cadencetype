import React, { useEffect, useState } from 'react';
import { Award, ChevronDown, Code2, Gauge, Keyboard, Sparkles, X } from 'lucide-react';
import type { AtmosphereTheme, ColorMode } from '../data/atmospheres';
import { cn } from '../utils/cn';

interface WpmGuideModalProps {
  open: boolean;
  onClose: () => void;
  theme: AtmosphereTheme;
  colorMode: ColorMode;
}

const BENCHMARKS = [
  { tier: 'Beginner', range: '< 35 WPM', note: 'Learning key positions & home row' },
  { tier: 'Average', range: '40–55 WPM', note: 'Everyday comfortable typing speed' },
  { tier: 'Proficient', range: '60–80 WPM', note: 'Strong touch-typing fluency' },
  { tier: 'Fast', range: '85–110 WPM', note: 'Top 10% across timed WPM tests' },
  { tier: 'Competitive', range: '120+ WPM', note: 'Minimal latency & high consistency' },
];

const FAQS = [
  {
    q: 'How is WPM (Words Per Minute) calculated?',
    a: 'CadenceType uses the international 5-character standard: Net WPM = (Correct Characters ÷ 5) ÷ Minutes Elapsed. Raw WPM measures all typed characters before error penalties, while Consistency measures how steady your speed stays second by second.',
  },
  {
    q: 'What makes CadenceType better than Monkeytype, 10FastFingers, or TypingTest.com?',
    a: 'Zero banner ads, zero login walls, real Cherry MX Black mechanical switch audio sprites paired with an interactive 78-key MacBook keyboard, dedicated TypeScript/Rust/Python code syntax drills, per-key Tricky Keys error diagnostics, and WebGL shader themes in Dark and Light mode.',
  },
  {
    q: 'Which test duration is best: 15s, 30s, or 60s (1-minute typing test)?',
    a: 'Use 15s for quick warmups and burst WPM checks, 30s as a balanced daily benchmark, and 60s (1-minute typing test) for industry-standard endurance and resume-ready speed scores.',
  },
  {
    q: 'How do I increase typing speed from 40 to 90+ WPM?',
    a: 'Keep your eyes 1–2 words ahead of the cursor, avoid watching your hands, use Option+Backspace (⌥⌫) to fix whole words cleanly instead of tapping Backspace repeatedly, and check your Tricky Keys summary after every run.',
  },
];

export const WpmGuideModal: React.FC<WpmGuideModalProps> = ({
  open,
  onClose,
  theme,
  colorMode,
}) => {
  const palette = theme[colorMode];
  const [modalState, setModalState] = useState<'closed' | 'open' | 'closing'>('closed');
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    if (open) {
      setModalState('open');
      return;
    }
    if (modalState === 'open') {
      setModalState('closing');
      const id = window.setTimeout(() => setModalState('closed'), 160);
      return () => window.clearTimeout(id);
    }
  }, [open, modalState]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  }, [open, onClose]);

  if (modalState === 'closed' && !open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div
        className={cn(
          'absolute inset-0 bg-slate-950/35 backdrop-blur-sm transition-opacity duration-200 dark:bg-black/65',
          modalState === 'open' ? 'opacity-100' : 'opacity-0'
        )}
      />

      {/* transitions.dev .t-modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wpm-guide-title"
        onClick={(e) => e.stopPropagation()}
        className={cn(
          't-modal glass-stage relative z-10 max-h-[84dvh] w-full max-w-3xl overflow-y-auto rounded-[24px] border border-slate-900/12 p-5 sm:p-6 dark:border-white/15',
          modalState === 'open' && 'is-open',
          modalState === 'closing' && 'is-closing'
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/10 pb-3.5 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500 dark:text-white/50">
              <Sparkles className="h-3 w-3" style={{ color: palette.accent }} />
              <span>CadenceType · Typing Speed Reference</span>
            </div>
            <h2
              id="wpm-guide-title"
              className="mt-1 text-lg font-semibold tracking-tight text-slate-950 dark:text-white sm:text-xl"
            >
              WPM Formula, Speed Benchmarks &amp; FAQ
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close WPM guide"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 bg-slate-900/[0.04] text-slate-600 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.06] dark:text-white/70 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Highlights + Benchmarks */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="space-y-2.5 md:col-span-6">
            <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-white/65">
              <Gauge className="h-3.5 w-3.5" style={{ color: palette.accent }} />
              WPM Speed Benchmarks
            </h3>
            <div className="space-y-1.5">
              {BENCHMARKS.map((b) => (
                <div
                  key={b.tier}
                  className="flex items-center justify-between rounded-xl border border-slate-900/8 bg-white/55 px-3 py-2 text-xs dark:border-white/8 dark:bg-white/[0.03]"
                >
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">{b.tier}</span>
                    <span className="ml-2 text-[11px] text-slate-500 dark:text-white/45">
                      {b.note}
                    </span>
                  </div>
                  <span
                    className="font-mono text-[11px] font-semibold tabular-nums"
                    style={{ color: palette.accent }}
                  >
                    {b.range}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 md:col-span-6">
            <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-white/65">
              <Award className="h-3.5 w-3.5" style={{ color: palette.accent }} />
              Built-in Practice Modes
            </h3>
            <div className="grid grid-cols-1 gap-2 text-xs">
              <div className="rounded-xl border border-slate-900/8 bg-white/55 p-3 dark:border-white/8 dark:bg-white/[0.03]">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <Keyboard className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                  15s, 30s &amp; 60s (1-Minute) Typing Tests
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-white/55">
                  Instant start on first keystroke with Cherry MX mechanical sound sprites, optional punctuation &amp; numbers, and live WPM consistency telemetry.
                </p>
              </div>
              <div className="rounded-xl border border-slate-900/8 bg-white/55 p-3 dark:border-white/8 dark:bg-white/[0.03]">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                  <Code2 className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                  Code Typing Practice (TypeScript, Rust, Python)
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-white/55">
                  Build muscle memory for brackets, colons, arrow functions, and programming syntax—plus Tricky Keys diagnostics after every run.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* FAQ Accordion */}
        <div className="mt-4 space-y-2 border-t border-slate-900/10 pt-3.5 dark:border-white/10">
          <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-white/65">
            Frequently Asked Questions
          </h3>
          <div className="space-y-1.5">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-900/8 bg-white/55 dark:border-white/8 dark:bg-white/[0.03]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200',
                        isOpen && 'rotate-180'
                      )}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-3.5 pb-3 text-[11px] leading-relaxed text-slate-600 dark:text-white/60">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
