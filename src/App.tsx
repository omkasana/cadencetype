import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { BookOpen } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AgentBuildOverlay,
  type BuildStage,
  type BuildTargetRefs,
} from './components/AgentBuildOverlay';
import { LiveTelemetryStrip } from './components/LiveTelemetryStrip';
import { ParticleField } from './components/ParticleField';
import { ShaderStage } from './components/ShaderStage';
import { TopControlDock, type TimeOption, type WordOption } from './components/TopControlDock';
import { TypingStage } from './components/TypingStage';
import { WpmGuideModal } from './components/WpmGuideModal';
import { Keyboard, TOTAL_KEYBOARD_KEYS } from './components/ui/keyboard';
import { ATMOSPHERES, type AtmosphereTheme, type ColorMode } from './data/atmospheres';
import {
  CODE_SNIPPETS,
  QUOTES,
  generateWordSequence,
  type PromptCategory,
} from './data/prompts';
import { charToKeyCode } from './utils/keyMap';
import { soundEngine, type SoundProfile } from './utils/sound';
import { preloadSoundLibrary } from './utils/soundAssets';
import {
  calculateAccuracy,
  calculateConsistency,
  calculateWpm,
  type TelemetryPoint,
  type TypingResultSummary,
} from './utils/typing';

const PB_STORAGE_KEY = 'cadence_personal_best_wpm';
const STATS_STORAGE_KEY = 'cadence_stats_v1';
const THEME_STORAGE_KEY = 'cadence_theme_id_v2';
const COLOR_MODE_STORAGE_KEY = 'cadence_color_mode';
const DEFAULT_DOC_TITLE = 'Typing Speed Test — Free Online WPM & Code Practice | CadenceType';

const SOUND_ORDER: SoundProfile[] = ['cherry', 'thock', 'tactile', 'typewriter', 'muted'];

function getInitialUrlPreset(): {
  category: PromptCategory;
  timeOption: TimeOption;
  wordOption: WordOption;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const t = parseInt(params.get('t') || '', 10);
    const cat: PromptCategory =
      mode === 'words' || mode === 'quote' || mode === 'code' || mode === 'time'
        ? mode
        : 'time';
    const timeOpt: TimeOption = t === 15 || t === 30 || t === 60 ? t : 30;
    const wordOpt: WordOption = t === 15 || t === 30 || t === 50 ? t : 30;
    return { category: cat, timeOption: timeOpt, wordOption: wordOpt };
  } catch {
    return { category: 'time', timeOption: 30, wordOption: 30 };
  }
}

export function App() {
  const [colorMode, setColorMode] = useState<ColorMode>(() => {
    try {
      const saved = localStorage.getItem(COLOR_MODE_STORAGE_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  // Velvet Grain (ATMOSPHERES[0]) is the default background
  const [theme, setTheme] = useState<AtmosphereTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return ATMOSPHERES.find((a) => a.id === saved) ?? ATMOSPHERES[0];
    } catch {
      return ATMOSPHERES[0];
    }
  });

  const [personalBest, setPersonalBest] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(PB_STORAGE_KEY);
      return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });

  const [sessionsCount, setSessionsCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STATS_STORAGE_KEY);
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { count?: number };
      return parsed.count ?? 0;
    } catch {
      return 0;
    }
  });

  const [lastWpm, setLastWpm] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(STATS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { last?: number };
      return typeof parsed.last === 'number' ? parsed.last : null;
    } catch {
      return null;
    }
  });

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', colorMode === 'dark');
    try {
      localStorage.setItem(COLOR_MODE_STORAGE_KEY, colorMode);
    } catch {
      // ignore storage error
    }
  }, [colorMode]);

  const palette = theme[colorMode];

  // Mode & studio settings (supports deep-link presets like ?mode=time&t=60 or ?mode=code)
  const initialPreset = useRef(getInitialUrlPreset()).current;
  const [category, setCategory] = useState<PromptCategory>(initialPreset.category);
  const [timeOption, setTimeOption] = useState<TimeOption>(initialPreset.timeOption);
  const [wordOption, setWordOption] = useState<WordOption>(initialPreset.wordOption);
  const [punctuation, setPunctuation] = useState<boolean>(false);
  const [numbers, setNumbers] = useState<boolean>(false);
  const [soundProfile, setSoundProfile] = useState<SoundProfile>('cherry');
  const [showKeyboard, setShowKeyboard] = useState<boolean>(true);
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);

  // Viral multiplayer AI-agent live-build preloader state (~7.8s full sequence)
  const [soundReady, setSoundReady] = useState<boolean>(false);
  const [buildStage, setBuildStage] = useState<BuildStage>(0);
  const [navStep, setNavStep] = useState<number>(0);
  const [headlineChars, setHeadlineChars] = useState<number>(0);
  const [promptRevealCount, setPromptRevealCount] = useState<number | undefined>(0);
  const [revealedKeyCount, setRevealedKeyCount] = useState<number | undefined>(0);
  const [buildRunId, setBuildRunId] = useState<number>(1);

  // Prompt state
  const [targetText, setTargetText] = useState<string>(() => {
    if (initialPreset.category === 'quote') return QUOTES[0].text;
    if (initialPreset.category === 'code') return CODE_SNIPPETS[0].text;
    if (initialPreset.category === 'words') {
      return generateWordSequence(initialPreset.wordOption, { punctuation: false, numbers: false });
    }
    return generateWordSequence(80, { punctuation: false, numbers: false });
  });
  const [quoteAuthor, setQuoteAuthor] = useState<string | null>(() =>
    initialPreset.category === 'quote' ? QUOTES[0].author : null
  );
  const [codeMeta, setCodeMeta] = useState<{ language: string; title: string } | null>(() =>
    initialPreset.category === 'code'
      ? { language: CODE_SNIPPETS[0].language, title: CODE_SNIPPETS[0].title }
      : null
  );
  const quoteIdxRef = useRef<number>(0);
  const codeIdxRef = useRef<number>(0);

  // Session typing state
  const [phase, setPhase] = useState<'idle' | 'typing' | 'finished'>('idle');
  const [typedText, setTypedText] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(initialPreset.timeOption);
  const [liveWpm, setLiveWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [streak, setStreak] = useState<number>(0);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>([]);
  const [result, setResult] = useState<TypingResultSummary | null>(null);

  // Micro-feedback & focus state
  const [isFocused, setIsFocused] = useState<boolean>(true);
  const [capsLock, setCapsLock] = useState<boolean>(false);
  const [shakeNonce, setShakeNonce] = useState<number>(0);
  const [errorKeyCode, setErrorKeyCode] = useState<string | null>(null);

  // Refs for accurate timer closures without stale state
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastKeyCodeRef = useRef<string | undefined>(undefined);
  const startTimeRef = useRef<number>(0);
  const totalKeystrokesRef = useRef<number>(0);
  const correctKeystrokesRef = useRef<number>(0);
  const bestStreakRef = useRef<number>(0);
  const intervalErrorsRef = useRef<number>(0);
  const missedKeysRef = useRef<Record<string, number>>({});
  const typedTextRef = useRef<string>('');
  const targetTextRef = useRef<string>(targetText);
  const telemetryRef = useRef<TelemetryPoint[]>([]);
  const phaseRef = useRef(phase);
  const isBuildDoneRef = useRef(false);

  // Layout refs for live multi-cursor agent construction
  const navLeftRef = useRef<HTMLDivElement | null>(null);
  const navCenterRef = useRef<HTMLDivElement | null>(null);
  const navRightRef = useRef<HTMLDivElement | null>(null);
  const headlineBoxRef = useRef<HTMLDivElement | null>(null);
  const headlineCaretRef = useRef<HTMLSpanElement | null>(null);
  const telemetryBoxRef = useRef<HTMLDivElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const promptCaretRef = useRef<HTMLSpanElement | null>(null);
  const keyboardBoxRef = useRef<HTMLDivElement | null>(null);

  const buildRefs = useRef<BuildTargetRefs>({
    navLeft: navLeftRef,
    navCenter: navCenterRef,
    navRight: navRightRef,
    headlineCaret: headlineCaretRef,
    headlineBox: headlineBoxRef,
    telemetry: telemetryBoxRef,
    stage: stageBoxRef,
    promptCaret: promptCaretRef,
    keyboard: keyboardBoxRef,
  }).current;

  typedTextRef.current = typedText;
  targetTextRef.current = targetText;
  telemetryRef.current = telemetry;
  phaseRef.current = phase;
  isBuildDoneRef.current = buildStage === 'done';

  // Choreographed ~7.8s multi-agent UI build: stepped navbar -> telemetry + I-beam headline -> prompt -> 78-key keyboard
  useEffect(() => {
    let active = true;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      setBuildStage('done');
      setNavStep(3);
      setHeadlineChars(33);
      setPromptRevealCount(undefined);
      setRevealedKeyCount(undefined);
      void preloadSoundLibrary().then(() => {
        if (active) setSoundReady(true);
      });
      requestAnimationFrame(() => inputRef.current?.focus());
      return () => {
        active = false;
      };
    }

    setBuildStage(0);
    setNavStep(0);
    setHeadlineChars(0);
    setPromptRevealCount(0);
    setRevealedKeyCount(0);

    let soundPromiseDone = false;
    const timers: number[] = [];
    const intervals: number[] = [];

    const addTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timers.push(id);
      return id;
    };

    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    void Promise.all([preloadSoundLibrary(), fontsReady]).then(() => {
      if (!active) return;
      soundPromiseDone = true;
      setSoundReady(true);
    });

    // Stage 1: Layout cursor builds navbar in 3 sequential steps (left -> center -> right)
    addTimer(() => {
      if (!active) return;
      setBuildStage(1);
      setNavStep(1);
    }, 180);

    addTimer(() => {
      if (active) setNavStep(2);
    }, 680);

    addTimer(() => {
      if (active) setNavStep(3);
    }, 1220);

    // Stage 2: Motion wires Live Telemetry; Copy I-beam cursor types headline
    addTimer(() => {
      if (!active) return;
      setBuildStage(2);
      let ch = 0;
      const headlineTimer = window.setInterval(() => {
        if (!active) {
          window.clearInterval(headlineTimer);
          return;
        }
        ch += 1;
        setHeadlineChars(ch);
        if (ch >= 33) {
          window.clearInterval(headlineTimer);
        }
      }, 34);
      intervals.push(headlineTimer);
    }, 1750);

    // Stage 3: Layout frames TypingStage; Copy I-beam cursor streams prompt text
    addTimer(() => {
      if (!active) return;
      setBuildStage(3);
      let pCount = 0;
      const promptTimer = window.setInterval(() => {
        if (!active) {
          window.clearInterval(promptTimer);
          return;
        }
        pCount += 3;
        setPromptRevealCount(pCount);
        if (pCount >= 145) {
          window.clearInterval(promptTimer);
          setPromptRevealCount(undefined);
        }
      }, 25);
      intervals.push(promptTimer);
    }, 2950);

    // Stage 4: Audio cursor places all 78 Aceternity MacBook keys one by one (~3.65s -> ~7.75s total)
    addTimer(() => {
      if (!active) return;
      setBuildStage(4);

      let placed = 0;
      let keysDone = false;
      const keyTimer = window.setInterval(() => {
        if (!active) {
          window.clearInterval(keyTimer);
          return;
        }
        placed += 1;
        setRevealedKeyCount(placed);
        if (placed >= TOTAL_KEYBOARD_KEYS) {
          window.clearInterval(keyTimer);
          keysDone = true;
        }
      }, 44);
      intervals.push(keyTimer);

      const startWait = performance.now();
      const pollFinish = window.setInterval(() => {
        if (!active) {
          window.clearInterval(pollFinish);
          return;
        }
        const timedOut = performance.now() - startWait >= 4600;
        if ((keysDone && soundPromiseDone) || timedOut) {
          window.clearInterval(pollFinish);
          window.clearInterval(keyTimer);
          setSoundReady(true);
          setNavStep(3);
          setPromptRevealCount(undefined);
          setRevealedKeyCount(undefined);
          setHeadlineChars(33);
          setBuildStage('done');
          requestAnimationFrame(() => inputRef.current?.focus());
        }
      }, 80);
      intervals.push(pollFinish);
    }, 4100);

    return () => {
      active = false;
      timers.forEach((id) => window.clearTimeout(id));
      intervals.forEach((id) => window.clearInterval(id));
    };
  }, [buildRunId]);

  const handleThemeChange = (next: AtmosphereTheme) => {
    setTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next.id);
    } catch {
      // ignore storage failure
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const resetSessionMetrics = useCallback((nextTimeLimit: number) => {
    setPhase('idle');
    setTypedText('');
    typedTextRef.current = '';
    setTimeLeft(nextTimeLimit);
    setLiveWpm(0);
    setAccuracy(100);
    setStreak(0);
    setTelemetry([]);
    telemetryRef.current = [];
    setResult(null);
    startTimeRef.current = 0;
    totalKeystrokesRef.current = 0;
    correctKeystrokesRef.current = 0;
    bestStreakRef.current = 0;
    intervalErrorsRef.current = 0;
    missedKeysRef.current = {};
    document.title = DEFAULT_DOC_TITLE;
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const buildPrompt = useCallback(
    (
      cat: PromptCategory,
      tOpt: TimeOption,
      wOpt: WordOption,
      punct: boolean,
      num: boolean
    ) => {
      let nextText = '';
      let nextAuthor: string | null = null;
      let nextCode: { language: string; title: string } | null = null;

      if (cat === 'time') {
        nextText = generateWordSequence(85, { punctuation: punct, numbers: num });
      } else if (cat === 'words') {
        nextText = generateWordSequence(wOpt, { punctuation: punct, numbers: num });
      } else if (cat === 'quote') {
        quoteIdxRef.current = (quoteIdxRef.current + 1) % QUOTES.length;
        const q = QUOTES[quoteIdxRef.current];
        nextText = q.text;
        nextAuthor = q.author;
      } else if (cat === 'code') {
        codeIdxRef.current = (codeIdxRef.current + 1) % CODE_SNIPPETS.length;
        const c = CODE_SNIPPETS[codeIdxRef.current];
        nextText = c.text;
        nextCode = { language: c.language, title: c.title };
      }

      setTargetText(nextText);
      targetTextRef.current = nextText;
      setQuoteAuthor(nextAuthor);
      setCodeMeta(nextCode);
      resetSessionMetrics(tOpt);
    },
    [resetSessionMetrics]
  );

  const retrySamePrompt = useCallback(() => {
    resetSessionMetrics(timeOption);
  }, [resetSessionMetrics, timeOption]);

  const finishSession = useCallback(() => {
    if (phaseRef.current === 'finished') return;
    setPhase('finished');
    phaseRef.current = 'finished';

    const elapsedMs = Math.max(400, Date.now() - startTimeRef.current);
    const elapsedSeconds = Math.max(1, Math.round(elapsedMs / 1000));
    const currentTyped = typedTextRef.current;
    const currentTarget = targetTextRef.current;

    let correctChars = 0;
    let incorrectChars = 0;
    for (let i = 0; i < currentTyped.length; i++) {
      if (currentTyped[i] === currentTarget[i]) correctChars++;
      else incorrectChars++;
    }

    const netWpm = calculateWpm(correctChars, elapsedMs);
    const rawWpm = calculateWpm(currentTyped.length, elapsedMs);
    const finalAcc = calculateAccuracy(
      correctKeystrokesRef.current,
      totalKeystrokesRef.current
    );

    const finalPoint: TelemetryPoint = {
      second: elapsedSeconds,
      wpm: netWpm,
      rawWpm,
      errors: intervalErrorsRef.current,
    };

    const existing = telemetryRef.current;
    const combinedTelemetry =
      existing.length > 0 && existing[existing.length - 1].second === elapsedSeconds
        ? existing
        : [...existing, finalPoint];

    const peakWpm = Math.max(netWpm, ...combinedTelemetry.map((p) => p.wpm));
    const consistency = calculateConsistency(combinedTelemetry);

    const trickyKeys = Object.entries(missedKeysRef.current)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([key, count]) => ({ key, count }));

    const nextCount = sessionsCount + 1;
    setSessionsCount(nextCount);
    setLastWpm(netWpm);
    try {
      localStorage.setItem(
        STATS_STORAGE_KEY,
        JSON.stringify({ count: nextCount, last: netWpm })
      );
    } catch {
      // ignore storage error
    }

    const isLegitRun = elapsedMs >= 1500 && totalKeystrokesRef.current >= 10;
    const isNewBest = isLegitRun && netWpm > personalBest && netWpm > 0;
    if (isNewBest) {
      setPersonalBest(netWpm);
      try {
        localStorage.setItem(PB_STORAGE_KEY, String(netWpm));
      } catch {
        // ignore storage error
      }
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        void confetti({
          particleCount: 55,
          spread: 72,
          origin: { y: 0.62 },
          colors: palette.swatch,
          disableForReducedMotion: true,
        });
      }
    }

    document.title = `${netWpm} WPM · ${finalAcc}% ACC — CadenceType`;
    soundEngine.playComplete(soundProfile);

    setResult({
      netWpm,
      rawWpm,
      accuracy: finalAcc,
      consistency,
      peakWpm,
      correctChars,
      incorrectChars,
      totalKeystrokes: totalKeystrokesRef.current,
      elapsedSeconds,
      bestStreak: bestStreakRef.current,
      telemetry: combinedTelemetry,
      trickyKeys,
      isNewBest,
    });
  }, [palette.swatch, personalBest, sessionsCount, soundProfile]);

  useEffect(() => {
    if (phase !== 'typing') return;

    const timer = window.setInterval(() => {
      const elapsedMs = Date.now() - startTimeRef.current;
      const elapsedSec = Math.floor(elapsedMs / 1000);
      const currentTyped = typedTextRef.current;
      const currentTarget = targetTextRef.current;

      let correctChars = 0;
      for (let i = 0; i < currentTyped.length; i++) {
        if (currentTyped[i] === currentTarget[i]) correctChars++;
      }

      const wpmNow = calculateWpm(correctChars, elapsedMs);
      const rawNow = calculateWpm(currentTyped.length, elapsedMs);
      setLiveWpm(wpmNow);

      setTelemetry((prev) => {
        if (prev.length > 0 && prev[prev.length - 1].second === elapsedSec) {
          return prev;
        }
        const nextPt: TelemetryPoint = {
          second: Math.max(1, elapsedSec),
          wpm: wpmNow,
          rawWpm: rawNow,
          errors: intervalErrorsRef.current,
        };
        intervalErrorsRef.current = 0;
        return [...prev, nextPt];
      });

      if (category === 'time') {
        const remaining = Math.max(0, timeOption - elapsedSec);
        setTimeLeft(remaining);
        if (remaining <= 0) {
          finishSession();
        }
      } else {
        setTimeLeft(elapsedSec);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [phase, category, timeOption, finishSession]);

  // Core keystroke processing shared by hidden input & global fallback
  const processKeyStroke = useCallback(
    (
      key: string,
      opts: { ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean; code?: string }
    ) => {
      if (phaseRef.current === 'finished') return;
      if (opts.metaKey || opts.ctrlKey) return;

      const currentTyped = typedTextRef.current;
      const currentTarget = targetTextRef.current;
      const cherryOwnedByKeyboard = soundProfile === 'cherry' && showKeyboard;

      if (key === 'Backspace') {
        if (!cherryOwnedByKeyboard) {
          soundEngine.playKey(soundProfile, { isBackspace: true, code: opts.code });
        }
        if (currentTyped.length === 0) return;

        let nextTyped = currentTyped.slice(0, -1);
        if (opts.altKey) {
          nextTyped = currentTyped.replace(/\S+\s*$/, '');
        }
        setTypedText(nextTyped);
        typedTextRef.current = nextTyped;
        return;
      }

      if (key.length !== 1) return;

      if (phaseRef.current === 'idle') {
        startTimeRef.current = Date.now();
        setPhase('typing');
        phaseRef.current = 'typing';
      }

      const expectedChar = currentTarget[currentTyped.length];
      const isCorrect = key === expectedChar;

      totalKeystrokesRef.current += 1;
      if (isCorrect) {
        correctKeystrokesRef.current += 1;
        setStreak((prev) => {
          const next = prev + 1;
          if (next > bestStreakRef.current) bestStreakRef.current = next;
          return next;
        });
        if (!cherryOwnedByKeyboard) {
          soundEngine.playKey(soundProfile, { isSpace: key === ' ', code: opts.code });
        }
      } else {
        intervalErrorsRef.current += 1;
        if (expectedChar) {
          missedKeysRef.current[expectedChar] = (missedKeysRef.current[expectedChar] ?? 0) + 1;
        }
        setStreak(0);
        setShakeNonce((n) => n + 1);
        soundEngine.playKey(soundProfile, { isError: true, code: opts.code });

        const errCode = opts.code || charToKeyCode(key);
        if (errCode) {
          setErrorKeyCode(errCode);
          window.setTimeout(() => {
            setErrorKeyCode((curr) => (curr === errCode ? null : curr));
          }, 200);
        }
      }

      const nextTyped = currentTyped + key;
      setTypedText(nextTyped);
      typedTextRef.current = nextTyped;

      const elapsedMs = Math.max(1, Date.now() - startTimeRef.current);
      let correctNow = 0;
      for (let i = 0; i < nextTyped.length; i++) {
        if (nextTyped[i] === currentTarget[i]) correctNow++;
      }
      if (elapsedMs > 400) {
        setLiveWpm(calculateWpm(correctNow, elapsedMs));
      }
      setAccuracy(
        calculateAccuracy(correctKeystrokesRef.current, totalKeystrokesRef.current)
      );

      if (category === 'time' && nextTyped.length > currentTarget.length - 120) {
        const extra = generateWordSequence(45, {
          punctuation,
          numbers,
        });
        const extended = `${currentTarget} ${extra}`;
        setTargetText(extended);
        targetTextRef.current = extended;
      }

      if (category !== 'time' && nextTyped.length >= currentTarget.length) {
        finishSession();
      }
    },
    [category, finishSession, numbers, punctuation, showKeyboard, soundProfile]
  );

  // Single source of truth for ALL printable characters (physical keyboard, IME, mobile, or insertText)
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) return;
    const codeHint = val.length === 1 ? lastKeyCodeRef.current : undefined;
    lastKeyCodeRef.current = undefined;
    for (const ch of val) {
      processKeyStroke(ch, { code: codeHint });
    }
  };

  // Record physical e.code for printable keys; control keys are handled by the global capture listener
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(e.getModifierState('CapsLock'));
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      lastKeyCodeRef.current = e.code;
    }
  };

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (guideOpen) return;
      if (!isBuildDoneRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setNavStep(3);
          setHeadlineChars(33);
          setPromptRevealCount(undefined);
          setRevealedKeyCount(undefined);
          setBuildStage('done');
          requestAnimationFrame(() => inputRef.current?.focus());
        }
        return;
      }
      if (e.getModifierState) {
        setCapsLock(e.getModifierState('CapsLock'));
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        buildPrompt(category, timeOption, wordOption, punctuation, numbers);
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        retrySamePrompt();
        return;
      }

      if (phaseRef.current === 'finished' && e.key === 'Enter' && e.shiftKey) {
        e.preventDefault();
        retrySamePrompt();
        return;
      }

      if (phaseRef.current === 'finished') return;

      if (e.key === 'Backspace' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        if (document.activeElement !== inputRef.current) {
          inputRef.current?.focus();
          setIsFocused(true);
        }
        processKeyStroke('Backspace', {
          ctrlKey: e.ctrlKey,
          altKey: e.altKey,
          metaKey: e.metaKey,
          code: e.code,
        });
        return;
      }

      // If user starts typing while focus is on body (not a button), focus hidden input in capture
      // phase so the browser natively delivers the character into onChange exactly once.
      const activeTag = document.activeElement?.tagName;
      if (
        document.activeElement !== inputRef.current &&
        activeTag !== 'BUTTON' &&
        !e.metaKey &&
        !e.ctrlKey &&
        e.key.length === 1
      ) {
        lastKeyCodeRef.current = e.code;
        inputRef.current?.focus();
        setIsFocused(true);
      }
    };

    window.addEventListener('keydown', onGlobalKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onGlobalKeyDown, { capture: true });
  }, [
    buildPrompt,
    category,
    guideOpen,
    numbers,
    processKeyStroke,
    punctuation,
    retrySamePrompt,
    timeOption,
    wordOption,
  ]);

  const handleCategoryChange = (nextCat: PromptCategory) => {
    setCategory(nextCat);
    buildPrompt(nextCat, timeOption, wordOption, punctuation, numbers);
  };

  const handleTimeChange = (nextTime: TimeOption) => {
    setTimeOption(nextTime);
    buildPrompt('time', nextTime, wordOption, punctuation, numbers);
  };

  const handleWordChange = (nextWord: WordOption) => {
    setWordOption(nextWord);
    buildPrompt('words', timeOption, nextWord, punctuation, numbers);
  };

  const handleTogglePunct = () => {
    const next = !punctuation;
    setPunctuation(next);
    buildPrompt(category, timeOption, wordOption, next, numbers);
  };

  const handleToggleNumbers = () => {
    const next = !numbers;
    setNumbers(next);
    buildPrompt(category, timeOption, wordOption, punctuation, next);
  };

  const handleCycleSound = () => {
    const idx = SOUND_ORDER.indexOf(soundProfile);
    const next = SOUND_ORDER[(idx + 1) % SOUND_ORDER.length];
    setSoundProfile(next);
    if (next !== 'muted' && next !== 'cherry') {
      soundEngine.playKey(next);
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const typedWordsCount =
    typedText.trim().length === 0 ? 0 : typedText.trim().split(/\s+/).length;

  const timeDisplay =
    category === 'time'
      ? `${timeLeft}s`
      : category === 'words'
      ? `${Math.min(typedWordsCount, wordOption)}/${wordOption}`
      : `${Math.min(100, Math.round((typedText.length / Math.max(1, targetText.length)) * 100))}%`;

  const progressPercent =
    category === 'time'
      ? ((timeOption - timeLeft) / timeOption) * 100
      : (typedText.length / Math.max(1, targetText.length)) * 100;

  const nextExpectedChar = targetText[typedText.length] ?? '';
  const targetKeyCode = charToKeyCode(nextExpectedChar);

  const HEADLINE_PREFIX = 'Type at the speed of ';
  const HEADLINE_SUFFIX = 'pure cadence';
  const showAll = buildStage === 'done';
  const shownPrefix = showAll
    ? HEADLINE_PREFIX
    : HEADLINE_PREFIX.slice(0, Math.min(HEADLINE_PREFIX.length, headlineChars));
  const shownSuffix = showAll
    ? HEADLINE_SUFFIX
    : HEADLINE_SUFFIX.slice(0, Math.max(0, headlineChars - HEADLINE_PREFIX.length));

  const handleReplayBuild = () => {
    if (phase === 'finished') {
      buildPrompt(category, timeOption, wordOption, punctuation, numbers);
    } else {
      resetSessionMetrics(timeOption);
    }
    setBuildRunId((n) => n + 1);
  };

  const handleSkipBuild = () => {
    setNavStep(3);
    setHeadlineChars(33);
    setPromptRevealCount(undefined);
    setRevealedKeyCount(undefined);
    setBuildStage('done');
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleResetPb = () => {
    setPersonalBest(0);
    setSessionsCount(0);
    setLastWpm(null);
    try {
      localStorage.removeItem(PB_STORAGE_KEY);
      localStorage.removeItem(STATS_STORAGE_KEY);
    } catch {
      // ignore storage failure
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <main className="relative flex h-dvh w-screen flex-col justify-between overflow-hidden select-none">
      {/* Accessible screen-reader announcement when a typing session completes */}
      <div className="sr-only" aria-live="polite">
        {result
          ? `Typing test complete: ${result.netWpm} words per minute, ${result.accuracy} percent accuracy, ${result.consistency} percent consistency.`
          : ''}
      </div>
      {/* Full-bleed Vibrant.design WebGL Shader Background (Velvet Grain default + Light/Dark palettes) */}
      <ShaderStage
        theme={theme}
        colorMode={colorMode}
        liveWpm={liveWpm}
        isTyping={phase === 'typing'}
        zenMode={zenMode && phase === 'typing'}
      />

      {/* Interactive Cursor-Flow & Tap-Bounce Particle Layer + Dotted Figures */}
      <ParticleField
        theme={theme}
        colorMode={colorMode}
        zenMode={zenMode && phase === 'typing'}
      />

      {/* Multiplayer AI-Agent Live Build Cursors & Figma Blueprint Frames */}
      <AgentBuildOverlay
        stage={buildStage}
        navStep={navStep}
        soundReady={soundReady}
        colorMode={colorMode}
        refs={buildRefs}
        headlineChars={headlineChars}
        promptRevealCount={promptRevealCount ?? 0}
        revealedKeyCount={revealedKeyCount ?? TOTAL_KEYBOARD_KEYS}
        onSkip={handleSkipBuild}
      />

      {/* Top Glass Control Dock (builds Left -> Center -> Right in steps) */}
      <div className="relative z-30">
        <TopControlDock
          category={category}
          onCategoryChange={handleCategoryChange}
          timeOption={timeOption}
          onTimeOptionChange={handleTimeChange}
          wordOption={wordOption}
          onWordOptionChange={handleWordChange}
          punctuation={punctuation}
          onTogglePunctuation={handleTogglePunct}
          numbers={numbers}
          onToggleNumbers={handleToggleNumbers}
          theme={theme}
          onThemeChange={handleThemeChange}
          colorMode={colorMode}
          onToggleColorMode={() => setColorMode((m) => (m === 'dark' ? 'light' : 'dark'))}
          soundProfile={soundProfile}
          onCycleSound={handleCycleSound}
          showKeyboard={showKeyboard}
          onToggleKeyboard={() => setShowKeyboard((v) => !v)}
          zenMode={zenMode}
          onToggleZen={() => setZenMode((v) => !v)}
          onReplayBuild={handleReplayBuild}
          personalBest={personalBest}
          sessionsCount={sessionsCount}
          lastWpm={lastWpm}
          onResetPb={handleResetPb}
          isTypingActive={phase === 'typing'}
          navStep={buildStage === 'done' ? 3 : navStep}
          navLeftRef={navLeftRef}
          navCenterRef={navCenterRef}
          navRightRef={navRightRef}
        />
      </div>

      {/* Center Single-Section Stage */}
      <section className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-2.5 px-4 sm:gap-3 sm:px-6">
        <AnimatePresence initial={false}>
          {phase !== 'finished' && (
            <motion.div
              ref={headlineBoxRef}
              key="hero-headline"
              initial={{ opacity: 0, height: 0 }}
              animate={{
                opacity:
                  buildStage === 'done' || buildStage >= 2
                    ? zenMode && phase === 'typing'
                      ? 0.15
                      : 1
                    : 0,
                height: 'auto',
              }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="hidden sm:flex flex-col items-center overflow-hidden text-center [@media(max-height:740px)]:hidden"
            >
              <h1 className="relative text-xl font-semibold tracking-tight text-slate-900 dark:text-white/95 md:text-2xl">
                <span className="mb-0.5 block font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-slate-500 dark:text-white/45">
                  Free Online Typing Speed Test · WPM &amp; Code Practice
                </span>
                <span className="relative inline-block">
                  {/* Invisible full-width placeholder preserves exact centered alignment while typing */}
                  <span className="invisible" aria-hidden="true">
                    {HEADLINE_PREFIX}
                    <span className="font-serif text-[26px] italic font-normal md:text-[30px]">
                      {HEADLINE_SUFFIX}
                    </span>
                  </span>
                  <span className="absolute inset-0 flex items-center justify-center whitespace-pre">
                    <span>{shownPrefix}</span>
                    <span
                      className="font-serif text-[26px] italic font-normal md:text-[30px]"
                      style={{
                        color: palette.accent,
                        textShadow: `0 0 24px ${palette.accentSoft}`,
                      }}
                    >
                      {shownSuffix}
                    </span>
                    <span
                      ref={headlineCaretRef}
                      aria-hidden="true"
                      className="inline-block h-[0.85em] w-[1px] align-middle"
                    />
                  </span>
                </span>
              </h1>
            </motion.div>
          )}
        </AnimatePresence>

        {phase !== 'finished' && (
          <div
            ref={telemetryBoxRef}
            className={`w-full transition-all duration-300 ease-out ${
              buildStage === 'done' || buildStage >= 2
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-1.5 scale-[0.985]'
            }`}
          >
            <LiveTelemetryStrip
              wpm={liveWpm}
              accuracy={accuracy}
              streak={streak}
              timeDisplay={timeDisplay}
              progressPercent={progressPercent}
              category={category}
              telemetry={telemetry}
              theme={theme}
              colorMode={colorMode}
              phase={phase}
            />
          </div>
        )}

        <div
          className={`w-full transition-all duration-300 ease-out ${
            buildStage === 'done' || buildStage >= 3
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-2 scale-[0.985]'
          }`}
        >
          <TypingStage
            targetText={targetText}
            typedText={typedText}
            phase={phase}
            category={category}
            theme={theme}
            colorMode={colorMode}
            streak={streak}
            liveWpm={liveWpm}
            shakeNonce={shakeNonce}
            capsLock={capsLock}
            isFocused={isFocused}
            quoteAuthor={quoteAuthor}
            codeMeta={codeMeta}
            result={result}
            inputRef={inputRef}
            onFocusChange={setIsFocused}
            onInputKeyDown={handleInputKeyDown}
            onInputChange={handleInputChange}
            onRestartNew={() =>
              buildPrompt(category, timeOption, wordOption, punctuation, numbers)
            }
            onRetrySame={retrySamePrompt}
            promptRevealCount={buildStage === 'done' ? undefined : promptRevealCount}
            promptCaretRef={promptCaretRef}
            stageBoxRef={stageBoxRef}
          />
        </div>
      </section>

      {/* Bottom Aceternity Interactive Keyboard Deck & Hotkey Legend */}
      <footer
        className={`relative z-20 mx-auto flex w-full max-w-5xl flex-col items-center gap-2 px-4 pb-3 sm:pb-3.5 transition-all duration-300 ${
          buildStage === 'done' || buildStage >= 4
            ? zenMode && phase === 'typing'
              ? 'opacity-20 hover:opacity-100 translate-y-0 scale-100'
              : 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-2 scale-[0.985]'
        }`}
      >
        <AnimatePresence>
          {phase !== 'finished' && showKeyboard && (
            <motion.div
              ref={keyboardBoxRef}
              key="aceternity-kbd"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="hidden md:block"
            >
              <Keyboard
                enableSound={soundProfile === 'cherry'}
                accentColor={palette.accent}
                accentSoft={palette.accentSoft}
                targetKeyCode={targetKeyCode}
                errorKeyCode={errorKeyCode}
                revealedKeyCount={buildStage === 'done' ? undefined : revealedKeyCount}
                className="[zoom:0.75] sm:[zoom:0.88] md:[zoom:0.96] lg:[zoom:1.05] xl:[zoom:1.12] [@media(max-height:780px)]:[zoom:0.86]"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Minimal Shortcut Footer */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[10px] text-slate-500 dark:text-white/40">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded border border-slate-900/12 bg-white/70 px-1.5 py-0.5 text-slate-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-white/65">
              Tab
            </kbd>
            <span>New test</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded border border-slate-900/12 bg-white/70 px-1.5 py-0.5 text-slate-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-white/65">
              Esc
            </kbd>
            <span>Restart</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5">
            <kbd className="rounded border border-slate-900/12 bg-white/70 px-1.5 py-0.5 text-slate-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-white/65">
              ⌥⌫
            </kbd>
            <span>Delete word</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded border border-slate-900/12 bg-white/70 px-1.5 py-0.5 text-slate-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-white/65">
              ⌘K
            </kbd>
            <span>Shaders</span>
          </span>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex items-center gap-1 rounded-full border border-slate-900/12 bg-white/70 px-2 py-0.5 text-slate-700 hover:border-slate-900/25 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.06] dark:text-white/70 dark:hover:border-white/25 dark:hover:text-white transition-colors cursor-pointer"
          >
            <BookOpen className="h-2.5 w-2.5" style={{ color: palette.accent }} />
            <span>WPM Guide &amp; FAQ</span>
          </button>
        </div>
      </footer>

      <WpmGuideModal
        open={guideOpen}
        onClose={() => {
          setGuideOpen(false);
          requestAnimationFrame(() => inputRef.current?.focus());
        }}
        theme={theme}
        colorMode={colorMode}
      />
    </main>
  );
}

export default App;
