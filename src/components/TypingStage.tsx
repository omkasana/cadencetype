import React, { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PulsingBorder } from '@paper-design/shaders-react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Code2, Quote as QuoteIcon, RotateCcw, Sparkles } from 'lucide-react';
import type { AtmosphereTheme, ColorMode } from '../data/atmospheres';
import type { PromptCategory } from '../data/prompts';
import type { TypingResultSummary } from '../utils/typing';
import { ResultTelemetry } from './ResultTelemetry';
import { cn } from '../utils/cn';

interface BorderBoundaryProps {
  children: ReactNode;
}
class BorderErrorBoundary extends Component<BorderBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

interface TypingStageProps {
  targetText: string;
  typedText: string;
  phase: 'idle' | 'typing' | 'finished';
  category: PromptCategory;
  theme: AtmosphereTheme;
  colorMode: ColorMode;
  streak: number;
  liveWpm: number;
  shakeNonce: number;
  capsLock: boolean;
  isFocused: boolean;
  quoteAuthor?: string | null;
  codeMeta?: { language: string; title: string } | null;
  result: TypingResultSummary | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFocusChange: (focused: boolean) => void;
  onInputKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRestartNew: () => void;
  onRetrySame: () => void;
  promptRevealCount?: number;
  promptCaretRef?: React.RefObject<HTMLSpanElement | null>;
  stageBoxRef?: React.RefObject<HTMLDivElement | null>;
}

interface WordToken {
  chars: { ch: string; index: number }[];
  trailingSpaceIndex: number | null;
}

interface TypingCanvasProps {
  targetText: string;
  typedText: string;
  phase: 'idle' | 'typing';
  category: PromptCategory;
  theme: AtmosphereTheme;
  colorMode: ColorMode;
  capsLock: boolean;
  isFocused: boolean;
  quoteAuthor?: string | null;
  codeMeta?: { language: string; title: string } | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onFocusChange: (focused: boolean) => void;
  onInputKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRestartNew: () => void;
  promptRevealCount?: number;
  promptCaretRef?: React.RefObject<HTMLSpanElement | null>;
}

const TypingCanvas: React.FC<TypingCanvasProps> = ({
  targetText,
  typedText,
  phase,
  category,
  theme,
  colorMode,
  capsLock,
  isFocused,
  quoteAuthor,
  codeMeta,
  inputRef,
  onFocusChange,
  onInputKeyDown,
  onInputChange,
  onRestartNew,
  promptRevealCount,
  promptCaretRef,
}) => {
  const palette = theme[colorMode];
  const innerTextRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [caretPos, setCaretPos] = useState({ x: 0, y: 8, height: 30 });
  const [scrollOffsetY, setScrollOffsetY] = useState(0);

  const wordTokens = useMemo<WordToken[]>(() => {
    const tokens: WordToken[] = [];
    const rawWords = targetText.split(' ');
    let cursor = 0;

    rawWords.forEach((word, wIdx) => {
      const chars: { ch: string; index: number }[] = [];
      for (let i = 0; i < word.length; i++) {
        chars.push({ ch: word[i], index: cursor });
        cursor++;
      }
      let trailingSpaceIndex: number | null = null;
      if (wIdx < rawWords.length - 1) {
        trailingSpaceIndex = cursor;
        cursor++;
      }
      tokens.push({ chars, trailingSpaceIndex });
    });

    return tokens;
  }, [targetText]);

  const updateCaretMetrics = useCallback(() => {
    const container = innerTextRef.current;
    if (!container || targetText.length === 0) return;

    const firstEl = charRefs.current[0];
    if (!firstEl) return;

    const computedLineHeight = parseFloat(window.getComputedStyle(container).lineHeight) || 44;
    const idx = Math.min(typedText.length, targetText.length - 1);
    const activeEl = charRefs.current[idx];
    if (!activeEl) return;

    const isAtVeryEnd = typedText.length >= targetText.length;
    const x = isAtVeryEnd ? activeEl.offsetLeft + activeEl.offsetWidth : activeEl.offsetLeft;
    const charHeight = activeEl.offsetHeight || 28;
    const verticalCenterPad = Math.max(2, (computedLineHeight - charHeight) / 2);
    const y = activeEl.offsetTop + verticalCenterPad;

    setCaretPos({ x, y, height: Math.max(22, charHeight - 4) });

    const relativeTop = activeEl.offsetTop - firstEl.offsetTop;
    const nextScrollY =
      relativeTop > computedLineHeight * 1.45 ? relativeTop - computedLineHeight : 0;
    setScrollOffsetY(Math.max(0, nextScrollY));
  }, [targetText.length, typedText.length]);

  useLayoutEffect(() => {
    updateCaretMetrics();
  }, [updateCaretMetrics, targetText]);

  useEffect(() => {
    inputRef.current?.focus();
    const container = innerTextRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => updateCaretMetrics());
    observer.observe(container);

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => updateCaretMetrics());
    }

    return () => observer.disconnect();
  }, [inputRef, updateCaretMetrics]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col gap-3"
    >
      <input
        ref={inputRef}
        type="text"
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Typing input"
        value=""
        onChange={onInputChange}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
        onKeyDown={onInputKeyDown}
        className="pointer-events-none absolute h-0 w-0 opacity-0"
      />

      {/* Context Ribbon */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600 dark:text-white/55">
          {category === 'quote' && quoteAuthor && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/10 bg-slate-900/[0.04] px-2.5 py-1 text-[11px] text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/70">
              <QuoteIcon className="h-3 w-3" style={{ color: palette.accent }} />
              {quoteAuthor}
            </span>
          )}
          {category === 'code' && codeMeta && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/10 bg-slate-900/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/75">
              <Code2 className="h-3 w-3" style={{ color: palette.accent }} />
              {codeMeta.language} · {codeMeta.title}
            </span>
          )}
          {(category === 'time' || category === 'words') && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-white/45">
              <Sparkles className="h-3 w-3" style={{ color: palette.accent }} />
              {phase === 'idle' ? 'Start typing to begin' : 'Flow active'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {capsLock && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-3 w-3" />
              Caps Lock
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRestartNew();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/10 bg-slate-900/[0.04] px-2.5 py-1 font-mono text-[11px] text-slate-600 hover:border-slate-900/25 hover:text-slate-950 transition-colors cursor-pointer dark:border-white/10 dark:bg-white/[0.04] dark:text-white/60 dark:hover:border-white/25 dark:hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden sm:inline">Shuffle</span>
          </button>
        </div>
      </div>

      {/* 3-line Masked Word Viewport */}
      <div className="relative h-[132px] overflow-hidden select-none">
        <div
          ref={innerTextRef}
          className={cn(
            'relative font-mono text-[20px] leading-[44px] tracking-[-0.01em] transition-transform duration-200 ease-out sm:text-[22px] md:text-[24px]',
            !isFocused && phase === 'typing' && 'blur-[2.5px] opacity-45'
          )}
          style={{
            transform: `translateY(-${scrollOffsetY}px)`,
          }}
        >
          {/* Liquid Spring Caret (handed over after AI agent build completes) */}
          {promptRevealCount === undefined && (
            <motion.span
              aria-hidden="true"
              animate={{
                x: caretPos.x,
                y: caretPos.y,
                height: caretPos.height,
              }}
              transition={{
                type: 'spring',
                stiffness: 620,
                damping: 38,
                mass: 0.45,
              }}
              className={cn(
                'pointer-events-none absolute left-0 top-0 z-20 w-[2.5px] rounded-full',
                phase === 'idle' && isFocused && 'caret-idle'
              )}
              style={{
                backgroundColor: palette.caretColor,
                boxShadow: `0 0 12px ${palette.caretGlow}`,
              }}
            />
          )}

          {/* Render Words + Indexed Characters */}
          <div className="flex flex-wrap items-baseline">
            {wordTokens.map((token, wIdx) => (
              <span key={wIdx} className="inline-flex items-baseline">
                {token.chars.map(({ ch, index }) => {
                  const isTyped = index < typedText.length;
                  const isCorrect = isTyped && typedText[index] === ch;
                  const isWrong = isTyped && typedText[index] !== ch;
                  const isCurrent = index === typedText.length;
                  const isAgentHidden =
                    promptRevealCount !== undefined && index >= promptRevealCount;
                  const isPromptCaretTarget =
                    promptCaretRef !== undefined &&
                    promptRevealCount !== undefined &&
                    index === Math.min(promptRevealCount, Math.max(0, targetText.length - 1));

                  return (
                    <span
                      key={index}
                      ref={(el) => {
                        charRefs.current[index] = el;
                        if (isPromptCaretTarget && promptCaretRef) {
                          promptCaretRef.current = el;
                        }
                      }}
                      className={cn(
                        'relative inline-block transition-colors duration-75',
                        isAgentHidden && 'opacity-0',
                        isCorrect && 'text-slate-950 font-medium dark:text-white dark:font-normal',
                        isWrong &&
                          'rounded-[4px] bg-rose-500/18 text-rose-600 underline decoration-rose-500/80 decoration-2 underline-offset-[6px] dark:bg-rose-500/20 dark:text-rose-400 dark:decoration-rose-400/80',
                        !isTyped &&
                          (isCurrent
                            ? 'text-slate-900/75 dark:text-white/75'
                            : 'text-slate-900/35 dark:text-white/36')
                      )}
                    >
                      {ch}
                    </span>
                  );
                })}

                {token.trailingSpaceIndex !== null && (
                  <span
                    ref={(el) => {
                      charRefs.current[token.trailingSpaceIndex!] = el;
                      if (
                        promptCaretRef &&
                        promptRevealCount !== undefined &&
                        token.trailingSpaceIndex ===
                          Math.min(promptRevealCount, Math.max(0, targetText.length - 1))
                      ) {
                        promptCaretRef.current = el;
                      }
                    }}
                    className={cn(
                      'inline-block whitespace-pre transition-colors duration-75',
                      promptRevealCount !== undefined &&
                        token.trailingSpaceIndex >= promptRevealCount &&
                        'opacity-0',
                      token.trailingSpaceIndex < typedText.length &&
                        typedText[token.trailingSpaceIndex] !== ' ' &&
                        'rounded-[3px] bg-rose-500/22 text-rose-600 dark:bg-rose-500/25 dark:text-rose-400'
                    )}
                  >
                    {token.trailingSpaceIndex < typedText.length &&
                    typedText[token.trailingSpaceIndex] !== ' '
                      ? '·'
                      : '\u00A0'}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Soft bottom fade inside the 3-line typing viewport */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-white/75 to-transparent dark:from-[#090a11]/65" />

        {/* Resume Focus Overlay when blurred mid-test */}
        {!isFocused && phase === 'typing' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center">
            <div className="glass-pill rounded-full px-4 py-2 font-mono text-xs text-slate-900 shadow-xl dark:text-white/90">
              Click or press any key to resume
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export const TypingStage: React.FC<TypingStageProps> = ({
  targetText,
  typedText,
  phase,
  category,
  theme,
  colorMode,
  streak,
  liveWpm,
  shakeNonce,
  capsLock,
  isFocused,
  quoteAuthor,
  codeMeta,
  result,
  inputRef,
  onFocusChange,
  onInputKeyDown,
  onInputChange,
  onRestartNew,
  onRetrySame,
  promptRevealCount,
  promptCaretRef,
  stageBoxRef,
}) => {
  const palette = theme[colorMode];
  const stageCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shakeNonce === 0) return;
    const el = stageCardRef.current;
    if (!el) return;
    el.classList.remove('is-shaking');
    void el.offsetWidth;
    el.classList.add('is-shaking');
    const timer = window.setTimeout(() => el.classList.remove('is-shaking'), 260);
    return () => window.clearTimeout(timer);
  }, [shakeNonce]);

  const streakBoost = Math.min(1, streak / 45);
  const wpmBoost = Math.min(1, liveWpm / 120);

  return (
    <div ref={stageBoxRef} className="relative mx-auto w-full max-w-4xl">
      {/* Subtle WebGL PulsingBorder halo framing the central glass stage */}
      <BorderErrorBoundary>
        <div
          className="pointer-events-none absolute -inset-[2px] z-0 overflow-hidden rounded-[28px] transition-opacity duration-500"
          style={{
            opacity:
              colorMode === 'light'
                ? phase === 'typing'
                  ? 0.4 + streakBoost * 0.28
                  : 0.28
                : phase === 'typing'
                ? 0.55 + streakBoost * 0.35
                : 0.42,
          }}
        >
          <PulsingBorder
            colors={[palette.swatch[0], palette.swatch[1], palette.swatch[2]]}
            colorBack="#00000000"
            roundness={0.14}
            thickness={0.03}
            softness={0.78}
            intensity={0.35 + streakBoost * 0.35}
            bloom={colorMode === 'light' ? 0.15 + wpmBoost * 0.2 : 0.3 + wpmBoost * 0.35}
            spots={3}
            spotSize={0.55}
            pulse={0.18 + streakBoost * 0.25}
            smoke={0.22}
            smokeSize={0.45}
            speed={phase === 'typing' ? 0.55 + wpmBoost * 0.55 : 0.25}
            style={{ width: '100%', height: '100%', display: 'block' }}
          />
        </div>
      </BorderErrorBoundary>

      {/* Main Glass Surface with transitions.dev .t-input shake & .t-resize */}
      <div
        ref={stageCardRef}
        onClick={() => {
          if (phase !== 'finished') {
            inputRef.current?.focus();
          }
        }}
        className={cn(
          't-input t-resize glass-stage relative z-10 overflow-hidden rounded-[26px] border border-slate-900/10 p-5 sm:p-6 md:p-7 dark:border-white/14',
          phase !== 'finished' && 'cursor-text'
        )}
      >
        <div
          className="pointer-events-none absolute inset-x-10 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, ${palette.accent}aa, transparent)`,
          }}
        />

        <AnimatePresence mode="wait">
          {phase === 'finished' && result ? (
            <ResultTelemetry
              key="results"
              result={result}
              theme={theme}
              colorMode={colorMode}
              quoteAuthor={quoteAuthor}
              codeMeta={codeMeta}
              onNext={onRestartNew}
              onRetrySame={onRetrySame}
            />
          ) : (
            <TypingCanvas
              key="typing-canvas"
              targetText={targetText}
              typedText={typedText}
              phase={phase === 'finished' ? 'idle' : phase}
              category={category}
              theme={theme}
              colorMode={colorMode}
              capsLock={capsLock}
              isFocused={isFocused}
              quoteAuthor={quoteAuthor}
              codeMeta={codeMeta}
              inputRef={inputRef}
              onFocusChange={onFocusChange}
              onInputKeyDown={onInputKeyDown}
              onInputChange={onInputChange}
              onRestartNew={onRestartNew}
              promptRevealCount={promptRevealCount}
              promptCaretRef={promptCaretRef}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
