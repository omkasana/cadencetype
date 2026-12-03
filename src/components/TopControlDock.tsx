import React, { useEffect, useRef, useState } from 'react';
import NumberFlow from '@number-flow/react';
import {
  Check,
  Code2,
  Eye,
  EyeOff,
  Keyboard,
  Moon,
  Palette,
  Quote,
  Sparkles,
  Sun,
  Timer,
  Trophy,
  Type,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ATMOSPHERES, type AtmosphereTheme, type ColorMode } from '../data/atmospheres';
import type { PromptCategory } from '../data/prompts';
import type { SoundProfile } from '../utils/sound';
import { cn } from '../utils/cn';

export type TimeOption = 15 | 30 | 60;
export type WordOption = 15 | 30 | 50;

interface TopControlDockProps {
  category: PromptCategory;
  onCategoryChange: (cat: PromptCategory) => void;
  timeOption: TimeOption;
  onTimeOptionChange: (t: TimeOption) => void;
  wordOption: WordOption;
  onWordOptionChange: (w: WordOption) => void;
  punctuation: boolean;
  onTogglePunctuation: () => void;
  numbers: boolean;
  onToggleNumbers: () => void;
  theme: AtmosphereTheme;
  onThemeChange: (theme: AtmosphereTheme) => void;
  colorMode: ColorMode;
  onToggleColorMode: () => void;
  soundProfile: SoundProfile;
  onCycleSound: () => void;
  showKeyboard: boolean;
  onToggleKeyboard: () => void;
  zenMode: boolean;
  onToggleZen: () => void;
  onReplayBuild: () => void;
  personalBest: number;
  sessionsCount: number;
  lastWpm: number | null;
  onResetPb: () => void;
  isTypingActive: boolean;
  navStep?: number;
  navLeftRef?: React.RefObject<HTMLDivElement | null>;
  navCenterRef?: React.RefObject<HTMLDivElement | null>;
  navRightRef?: React.RefObject<HTMLDivElement | null>;
}

const SOUND_LABELS: Record<SoundProfile, string> = {
  cherry: 'Cherry MX',
  thock: 'Thock',
  tactile: 'Tactile',
  typewriter: 'Typewriter',
  muted: 'Muted',
};

const MODES: { id: PromptCategory; label: string; icon: React.ReactNode }[] = [
  { id: 'time', label: 'Time', icon: <Timer className="h-3.5 w-3.5" /> },
  { id: 'words', label: 'Words', icon: <Type className="h-3.5 w-3.5" /> },
  { id: 'quote', label: 'Quote', icon: <Quote className="h-3.5 w-3.5" /> },
  { id: 'code', label: 'Code', icon: <Code2 className="h-3.5 w-3.5" /> },
];

export const TopControlDock: React.FC<TopControlDockProps> = ({
  category,
  onCategoryChange,
  timeOption,
  onTimeOptionChange,
  wordOption,
  onWordOptionChange,
  punctuation,
  onTogglePunctuation,
  numbers,
  onToggleNumbers,
  theme,
  onThemeChange,
  colorMode,
  onToggleColorMode,
  soundProfile,
  onCycleSound,
  showKeyboard,
  onToggleKeyboard,
  zenMode,
  onToggleZen,
  onReplayBuild,
  personalBest,
  sessionsCount,
  lastWpm,
  onResetPb,
  isTypingActive,
  navStep = 3,
  navLeftRef,
  navCenterRef,
  navRightRef,
}) => {
  const palette = theme[colorMode];

  // transitions.dev origin-aware dropdown state (.is-open / .is-closing)
  const [dropdownState, setDropdownState] = useState<'closed' | 'open' | 'closing'>('closed');
  const dropdownWrapRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [pbOpen, setPbOpen] = useState(false);
  const pbWrapRef = useRef<HTMLDivElement>(null);

  // transitions.dev text-states-swap state for sound label
  const [soundLabelPhase, setSoundLabelPhase] = useState<'rest' | 'exit' | 'enter-start'>('rest');
  const [displayedSound, setDisplayedSound] = useState<string>(SOUND_LABELS[soundProfile]);
  const prevSoundRef = useRef<SoundProfile>(soundProfile);

  // Track toggle initialization so transitions.dev .t-toggle doesn't bounce on initial mount
  const [punctInit, setPunctInit] = useState(false);
  const [numInit, setNumInit] = useState(false);

  useEffect(() => {
    if (prevSoundRef.current === soundProfile) return;
    prevSoundRef.current = soundProfile;
    setSoundLabelPhase('exit');
    const t1 = window.setTimeout(() => {
      setDisplayedSound(SOUND_LABELS[soundProfile]);
      setSoundLabelPhase('enter-start');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setSoundLabelPhase('rest');
        });
      });
    }, 140);
    return () => window.clearTimeout(t1);
  }, [soundProfile]);

  const openDropdown = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    setDropdownState('open');
  };

  const closeDropdown = () => {
    if (dropdownState !== 'open') return;
    setDropdownState('closing');
    closeTimerRef.current = window.setTimeout(() => {
      setDropdownState('closed');
    }, 155);
  };

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (
        dropdownState === 'open' &&
        dropdownWrapRef.current &&
        !dropdownWrapRef.current.contains(e.target as Node)
      ) {
        closeDropdown();
      }
      if (
        pbOpen &&
        pbWrapRef.current &&
        !pbWrapRef.current.contains(e.target as Node)
      ) {
        setPbOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dropdownState === 'open') closeDropdown();
        else openDropdown();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  });

  const showModifiers = category === 'time' || category === 'words';

  return (
    <header
      className={cn(
        'relative z-30 mx-auto flex w-full max-w-[1380px] items-center justify-between gap-2 px-4 pt-3.5 sm:px-6 sm:pt-4 transition-opacity duration-300',
        isTypingActive && zenMode ? 'opacity-20 hover:opacity-100' : 'opacity-100'
      )}
    >
      {/* Left: Editorial Brand Crest + PB Badge */}
      <div
        ref={navLeftRef}
        className={cn(
          'flex shrink-0 items-center gap-2 transition-all duration-300 ease-out',
          navStep >= 1
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 -translate-y-1.5 scale-[0.96] pointer-events-none'
        )}
      >
        <div className="glass-pill flex items-center gap-2 rounded-full px-3 py-1.5 whitespace-nowrap">
          <span
            className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: palette.accentSoft }}
          >
            <span
              className="h-2.5 w-0.5 rounded-full"
              style={{
                backgroundColor: palette.accent,
                boxShadow: `0 0 10px ${palette.caretGlow}`,
              }}
            />
          </span>
          <span className="font-sans text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            CADENCE
          </span>
          <span className="hidden h-3 w-px bg-slate-900/15 dark:bg-white/15 2xl:inline-block" />
          <span
            className="t-shimmer hidden font-mono text-[10px] uppercase tracking-[0.18em] 2xl:inline-block"
            data-text="TYPE"
          >
            TYPE
          </span>
        </div>

        <div ref={pbWrapRef} className="relative hidden xl:inline-flex">
          <button
            type="button"
            onClick={() => setPbOpen((v) => !v)}
            aria-label="Personal best and session stats"
            className="glass-pill flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-950 dark:text-white/75 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" />
            <span className="text-slate-400 dark:text-white/50">PB</span>
            <NumberFlow
              value={personalBest}
              className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums"
            />
            <span className="text-[10px] text-slate-400 dark:text-white/45">WPM</span>
          </button>

          <div
            className={cn(
              't-dropdown absolute left-0 top-[calc(100%+10px)] w-56 rounded-2xl border border-slate-900/12 bg-white/92 p-3 shadow-2xl backdrop-blur-2xl dark:border-white/14 dark:bg-[#0b0c14]/92',
              pbOpen && 'is-open'
            )}
            data-origin="top-left"
          >
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-white/45">
              Local Telemetry
            </div>
            <div className="mt-2 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-white/55">Personal Best</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {personalBest} WPM
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-white/55">Last Session</span>
                <span className="font-mono text-slate-800 dark:text-white/85 tabular-nums">
                  {lastWpm !== null ? `${lastWpm} WPM` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-white/55">Tests Finished</span>
                <span className="font-mono text-slate-800 dark:text-white/85 tabular-nums">
                  {sessionsCount}
                </span>
              </div>
            </div>
            {personalBest > 0 && (
              <button
                type="button"
                onClick={() => {
                  onResetPb();
                  setPbOpen(false);
                }}
                className="mt-2.5 w-full rounded-xl border border-rose-500/25 bg-rose-500/10 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-rose-600 hover:bg-rose-500/20 dark:text-rose-300 transition-colors cursor-pointer"
              >
                Reset Personal Best
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Center: Single-Row Mode & Sub-option Segmented Dock */}
      <div
        ref={navCenterRef}
        className={cn(
          'glass-pill flex shrink-0 flex-nowrap items-center justify-center gap-0.5 rounded-full p-1 whitespace-nowrap transition-all duration-300 ease-out',
          navStep >= 2
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 -translate-y-1.5 scale-[0.96] pointer-events-none'
        )}
      >
        <div className="flex flex-nowrap items-center">
          {MODES.map((m) => {
            const active = category === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onCategoryChange(m.id)}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer sm:px-3',
                  active
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-white/55 dark:hover:text-white/85'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mode-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full border border-slate-900/10 bg-slate-900/8 shadow-sm dark:border-white/15 dark:bg-white/12 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {m.icon}
                  <span className="hidden sm:inline">{m.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        {category === 'time' && (
          <>
            <span className="mx-1 h-4 w-px shrink-0 bg-slate-900/12 dark:bg-white/12" />
            <div className="flex flex-nowrap items-center">
              {([15, 30, 60] as TimeOption[]).map((sec) => {
                const active = timeOption === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onTimeOptionChange(sec)}
                    className={cn(
                      'relative rounded-full px-2 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer sm:px-2.5',
                      active
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:text-white/50 dark:hover:text-white/80'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="suboption-pill"
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className="absolute inset-0 rounded-full"
                        style={{
                          backgroundColor: palette.accentSoft,
                          border: `1px solid ${palette.accent}44`,
                        }}
                      />
                    )}
                    <span className="relative z-10">{sec}s</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {category === 'words' && (
          <>
            <span className="mx-1 h-4 w-px shrink-0 bg-slate-900/12 dark:bg-white/12" />
            <div className="flex flex-nowrap items-center">
              {([15, 30, 50] as WordOption[]).map((cnt) => {
                const active = wordOption === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => onWordOptionChange(cnt)}
                    className={cn(
                      'relative rounded-full px-2 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer sm:px-2.5',
                      active
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:text-white/50 dark:hover:text-white/80'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="suboption-pill"
                        transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                        className="absolute inset-0 rounded-full"
                        style={{
                          backgroundColor: palette.accentSoft,
                          border: `1px solid ${palette.accent}44`,
                        }}
                      />
                    )}
                    <span className="relative z-10">{cnt}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {showModifiers && (
          <div className="hidden items-center gap-2 pl-1.5 pr-2 xl:flex">
            <span className="h-4 w-px shrink-0 bg-slate-900/12 dark:bg-white/12" />
            <button
              type="button"
              role="switch"
              aria-checked={punctuation}
              onClick={() => {
                setPunctInit(true);
                onTogglePunctuation();
              }}
              className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-slate-950 dark:text-white/65 dark:hover:text-white cursor-pointer"
            >
              <span>Punct</span>
              <span
                className={cn(
                  't-toggle inline-flex h-4 w-7.5 items-center rounded-full border p-0.5',
                  punctInit && 'is-init',
                  punctuation
                    ? 'border-slate-900/20 bg-slate-900/15 dark:border-white/25 dark:bg-white/22'
                    : 'border-slate-900/10 bg-slate-900/6 dark:border-white/10 dark:bg-white/6'
                )}
                data-on={punctuation ? 'true' : 'false'}
              >
                <span
                  className="t-toggle-thumb h-2.5 w-2.5 rounded-full shadow-sm"
                  style={{
                    backgroundColor: punctuation
                      ? palette.accent
                      : colorMode === 'light'
                      ? 'rgba(15,23,42,0.4)'
                      : 'rgba(255,255,255,0.5)',
                  }}
                />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={numbers}
              onClick={() => {
                setNumInit(true);
                onToggleNumbers();
              }}
              className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-slate-950 dark:text-white/65 dark:hover:text-white cursor-pointer"
            >
              <span>123</span>
              <span
                className={cn(
                  't-toggle inline-flex h-4 w-7.5 items-center rounded-full border p-0.5',
                  numInit && 'is-init',
                  numbers
                    ? 'border-slate-900/20 bg-slate-900/15 dark:border-white/25 dark:bg-white/22'
                    : 'border-slate-900/10 bg-slate-900/6 dark:border-white/10 dark:bg-white/6'
                )}
                data-on={numbers ? 'true' : 'false'}
              >
                <span
                  className="t-toggle-thumb h-2.5 w-2.5 rounded-full shadow-sm"
                  style={{
                    backgroundColor: numbers
                      ? palette.accent
                      : colorMode === 'light'
                      ? 'rgba(15,23,42,0.4)'
                      : 'rgba(255,255,255,0.5)',
                  }}
                />
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Right: Sound + Keyboard + Zen + Replay + Light/Dark Mode + Atmosphere Switcher */}
      <div
        ref={navRightRef}
        className={cn(
          'flex shrink-0 items-center gap-1.5 transition-all duration-300 ease-out',
          navStep >= 3
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 -translate-y-1.5 scale-[0.96] pointer-events-none'
        )}
      >
        {/* Sound Profile Cycler with transitions.dev text-states-swap */}
        <div className="t-tt-wrap" data-pos="bottom">
          <button
            type="button"
            onClick={onCycleSound}
            className="glass-pill t-tt-trigger flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 dark:text-white/80 dark:hover:border-white/22 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {soundProfile === 'muted' ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-400 dark:text-white/45" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" style={{ color: palette.accent }} />
            )}
            <span className="hidden w-[62px] text-left lg:inline-block overflow-hidden">
              <span
                className={cn(
                  't-text-swap',
                  soundLabelPhase === 'exit' && 'is-exit',
                  soundLabelPhase === 'enter-start' && 'is-enter-start'
                )}
              >
                {displayedSound}
              </span>
            </span>
          </button>
          <span className="t-tt" role="tooltip">
            Switch key acoustics
          </span>
        </div>

        {/* Keyboard visualizer toggle */}
        <div className="t-tt-wrap hidden sm:inline-flex" data-pos="bottom">
          <button
            type="button"
            onClick={onToggleKeyboard}
            aria-label="Toggle keyboard deck"
            className={cn(
              'glass-pill t-tt-trigger flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer',
              showKeyboard
                ? 'text-slate-900 border-slate-900/20 dark:text-white dark:border-white/25'
                : 'text-slate-400 hover:text-slate-800 dark:text-white/45 dark:hover:text-white/80'
            )}
          >
            <Keyboard className="h-3.5 w-3.5" style={showKeyboard ? { color: palette.accent } : undefined} />
          </button>
          <span className="t-tt" role="tooltip">
            {showKeyboard ? 'Hide keyboard' : 'Show keyboard'}
          </span>
        </div>

        {/* Zen mode toggle */}
        <div className="t-tt-wrap hidden sm:inline-flex" data-pos="bottom">
          <button
            type="button"
            onClick={onToggleZen}
            aria-label="Toggle zen mode"
            className={cn(
              'glass-pill t-tt-trigger flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer',
              zenMode
                ? 'text-slate-900 border-slate-900/20 dark:text-white dark:border-white/25'
                : 'text-slate-400 hover:text-slate-800 dark:text-white/45 dark:hover:text-white/80'
            )}
          >
            {zenMode ? (
              <EyeOff className="h-3.5 w-3.5" style={{ color: palette.accent }} />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
          </button>
          <span className="t-tt" role="tooltip">
            {zenMode ? 'Exit Zen focus' : 'Zen focus while typing'}
          </span>
        </div>

        {/* Replay AI Agent Build */}
        <div className="t-tt-wrap hidden md:inline-flex" data-pos="bottom">
          <button
            type="button"
            onClick={onReplayBuild}
            aria-label="Replay AI agent build"
            className="glass-pill t-tt-trigger flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:text-slate-950 dark:text-white/55 dark:hover:text-white transition-colors cursor-pointer"
          >
            <Wand2 className="h-3.5 w-3.5" style={{ color: palette.accent }} />
          </button>
          <span className="t-tt" role="tooltip">
            Replay agent build
          </span>
        </div>

        {/* Light / Dark Mode Switch */}
        <div className="t-tt-wrap" data-pos="bottom">
          <button
            type="button"
            onClick={onToggleColorMode}
            aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="glass-pill t-tt-trigger flex h-8 w-8 items-center justify-center rounded-full text-slate-700 hover:text-slate-950 dark:text-white/80 dark:hover:text-white transition-colors cursor-pointer"
          >
            <motion.span
              key={colorMode}
              initial={{ rotate: -45, scale: 0.7, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              className="flex items-center justify-center"
            >
              {colorMode === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-slate-800" />
              )}
            </motion.span>
          </button>
          <span className="t-tt" role="tooltip">
            {colorMode === 'dark' ? 'Light mode' : 'Dark mode'}
          </span>
        </div>

        {/* Origin-aware Shader Atmosphere Menu Dropdown (transitions.dev) */}
        <div ref={dropdownWrapRef} className="relative">
          <button
            type="button"
            onClick={() => (dropdownState === 'open' ? closeDropdown() : openDropdown())}
            className="glass-pill flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-white/85 dark:hover:border-white/25 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span
              className="h-3 w-3 shrink-0 rounded-full shadow-inner"
              style={{
                background: `linear-gradient(135deg, ${palette.swatch[0]}, ${palette.swatch[1]}, ${palette.swatch[2]})`,
                boxShadow: `0 0 12px ${palette.accentSoft}`,
              }}
            />
            <span className="hidden md:inline">{theme.name}</span>
            <Palette className="h-3.5 w-3.5 text-slate-500 dark:text-white/50 md:hidden" />
          </button>

          <div
            className={cn(
              't-dropdown absolute right-0 top-[calc(100%+10px)] w-68 rounded-2xl border border-slate-900/12 bg-white/92 p-2 shadow-2xl backdrop-blur-2xl dark:border-white/14 dark:bg-[#0b0c14]/92',
              dropdownState === 'open' && 'is-open',
              dropdownState === 'closing' && 'is-closing'
            )}
            data-origin="top-right"
          >
            <div className="flex items-center justify-between px-2.5 pb-1.5 pt-1">
              <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-white/45">
                <Sparkles className="h-3 w-3" style={{ color: palette.accent }} />
                {colorMode === 'light' ? 'Light Shaders' : 'Dark Shaders'}
              </span>
              <kbd className="rounded border border-slate-900/10 bg-slate-900/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-white/45">
                ⌘K
              </kbd>
            </div>
            <div className="space-y-1">
              {ATMOSPHERES.map((item) => {
                const selected = item.id === theme.id;
                const itemPal = item[colorMode];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onThemeChange(item);
                      closeDropdown();
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer',
                      selected
                        ? 'bg-slate-900/8 text-slate-950 dark:bg-white/12 dark:text-white'
                        : 'text-slate-700 hover:bg-slate-900/5 hover:text-slate-950 dark:text-white/70 dark:hover:bg-white/6 dark:hover:text-white'
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-6 w-6 rounded-lg border border-slate-900/10 shadow-sm dark:border-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${itemPal.swatch[0]}, ${itemPal.swatch[1]}, ${itemPal.swatch[2]})`,
                        }}
                      />
                      <div>
                        <div className="text-xs font-medium leading-tight">{item.name}</div>
                        <div className="text-[10px] text-slate-500 dark:text-white/45">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    {selected && <Check className="h-3.5 w-3.5" style={{ color: itemPal.accent }} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
