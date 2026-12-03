"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";
import { loadSoundPackBytes, loadSoundPackConfig } from "@/utils/soundAssets";
import {
  IconBrightnessDown,
  IconBrightnessUp,
  IconCaretRightFilled,
  IconCaretUpFilled,
  IconChevronUp,
  IconMicrophone,
  IconMoon,
  IconPlayerSkipForward,
  IconPlayerTrackNext,
  IconPlayerTrackPrev,
  IconTable,
  IconVolume,
  IconVolume2,
  IconVolume3,
  IconSearch,
  IconWorld,
  IconCommand,
  IconCaretLeftFilled,
  IconCaretDownFilled,
} from "@tabler/icons-react";

// Sound sprite definitions from config.json [startMs, durationMs]
// Key down sounds - half duration for a snappy press sound
const SOUND_DEFINES_DOWN: Record<string, [number, number]> = {
  Escape: [2894, 113],
  F1: [3610, 98],
  F2: [4210, 90],
  F3: [4758, 90],
  F4: [5250, 100],
  F5: [5831, 105],
  F6: [6396, 105],
  F7: [6900, 105],
  F8: [7443, 111],
  F9: [7955, 91],
  F10: [8504, 105],
  F11: [9046, 94],
  F12: [9582, 96],
  Backquote: [12476, 100],
  Digit1: [12946, 96],
  Digit2: [13470, 95],
  Digit3: [13963, 100],
  Digit4: [14481, 102],
  Digit5: [14994, 94],
  Digit6: [15505, 109],
  Digit7: [15990, 97],
  Digit8: [16529, 92],
  Digit9: [17012, 103],
  Digit0: [17550, 87],
  Minus: [18052, 93],
  Equal: [18553, 89],
  Backspace: [19065, 110],
  Tab: [21734, 119],
  KeyQ: [22245, 95],
  KeyW: [22790, 89],
  KeyE: [23317, 83],
  KeyR: [23817, 92],
  KeyT: [24297, 92],
  KeyY: [24811, 93],
  KeyU: [25313, 95],
  KeyI: [25795, 91],
  KeyO: [26309, 84],
  KeyP: [26804, 83],
  BracketLeft: [27330, 85],
  BracketRight: [27883, 99],
  Backslash: [28393, 100],
  CapsLock: [31011, 126],
  KeyA: [31542, 85],
  KeyS: [32031, 88],
  KeyD: [32492, 85],
  KeyF: [32973, 87],
  KeyG: [33453, 94],
  KeyH: [33986, 93],
  KeyJ: [34425, 88],
  KeyK: [34932, 90],
  KeyL: [35410, 95],
  Semicolon: [35914, 95],
  Quote: [36428, 87],
  Enter: [36902, 117],
  ShiftLeft: [38136, 133],
  KeyZ: [38694, 80],
  KeyX: [39148, 76],
  KeyC: [39632, 95],
  KeyV: [40136, 94],
  KeyB: [40621, 107],
  KeyN: [41103, 90],
  KeyM: [41610, 93],
  Comma: [42110, 92],
  Period: [42594, 90],
  Slash: [43105, 95],
  ShiftRight: [43565, 137],
  Fn: [44251, 110],
  ControlLeft: [45327, 83],
  AltLeft: [45750, 82],
  MetaLeft: [46199, 100],
  Space: [51541, 144],
  MetaRight: [47929, 75],
  AltRight: [49329, 82],
  ArrowUp: [44251, 110],
  ArrowLeft: [49837, 88],
  ArrowDown: [50333, 90],
  ArrowRight: [50783, 111],
};

// Key up sounds - shorter duration, offset for the release "thock"
const SOUND_DEFINES_UP: Record<string, [number, number]> = {
  Escape: [2894 + 120, 100],
  F1: [3610 + 100, 90],
  F2: [4210 + 95, 80],
  F3: [4758 + 95, 80],
  F4: [5250 + 105, 90],
  F5: [5831 + 110, 95],
  F6: [6396 + 110, 95],
  F7: [6900 + 110, 95],
  F8: [7443 + 115, 100],
  F9: [7955 + 95, 80],
  F10: [8504 + 110, 95],
  F11: [9046 + 100, 85],
  F12: [9582 + 100, 85],
  Backquote: [12476 + 105, 90],
  Digit1: [12946 + 100, 85],
  Digit2: [13470 + 100, 85],
  Digit3: [13963 + 105, 90],
  Digit4: [14481 + 110, 90],
  Digit5: [14994 + 100, 85],
  Digit6: [15505 + 115, 100],
  Digit7: [15990 + 100, 90],
  Digit8: [16529 + 95, 85],
  Digit9: [17012 + 110, 90],
  Digit0: [17550 + 90, 80],
  Minus: [18052 + 100, 85],
  Equal: [18553 + 90, 85],
  Backspace: [19065 + 115, 100],
  Tab: [21734 + 125, 110],
  KeyQ: [22245 + 100, 85],
  KeyW: [22790 + 90, 85],
  KeyE: [23317 + 85, 80],
  KeyR: [23817 + 95, 85],
  KeyT: [24297 + 95, 85],
  KeyY: [24811 + 100, 85],
  KeyU: [25313 + 100, 85],
  KeyI: [25795 + 95, 85],
  KeyO: [26309 + 85, 80],
  KeyP: [26804 + 85, 80],
  BracketLeft: [27330 + 85, 80],
  BracketRight: [27883 + 105, 90],
  Backslash: [28393 + 105, 90],
  CapsLock: [31011 + 135, 110],
  KeyA: [31542 + 90, 80],
  KeyS: [32031 + 90, 80],
  KeyD: [32492 + 85, 80],
  KeyF: [32973 + 90, 80],
  KeyG: [33453 + 100, 85],
  KeyH: [33986 + 95, 85],
  KeyJ: [34425 + 90, 85],
  KeyK: [34932 + 95, 85],
  KeyL: [35410 + 100, 85],
  Semicolon: [35914 + 100, 85],
  Quote: [36428 + 90, 80],
  Enter: [36902 + 125, 105],
  ShiftLeft: [38136 + 140, 120],
  KeyZ: [38694 + 85, 75],
  KeyX: [39148 + 80, 70],
  KeyC: [39632 + 100, 85],
  KeyV: [40136 + 100, 85],
  KeyB: [40621 + 115, 95],
  KeyN: [41103 + 95, 85],
  KeyM: [41610 + 100, 85],
  Comma: [42110 + 95, 85],
  Period: [42594 + 95, 85],
  Slash: [43105 + 100, 85],
  ShiftRight: [43565 + 145, 125],
  Fn: [44251 + 115, 100],
  ControlLeft: [45327 + 85, 80],
  AltLeft: [45750 + 85, 80],
  MetaLeft: [46199 + 105, 90],
  Space: [51541 + 150, 130],
  MetaRight: [47929 + 75, 70],
  AltRight: [49329 + 85, 80],
  ArrowUp: [44251 + 115, 100],
  ArrowLeft: [49837 + 90, 85],
  ArrowDown: [50333 + 95, 80],
  ArrowRight: [50783 + 115, 100],
};

// Map key codes to Mechvibes config.json keys so user config.json overrides timings when present
const KEYCODE_TO_CONFIG_ID: Record<string, string> = {
  Escape: "1",
  Digit1: "2",
  Digit2: "3",
  Digit3: "4",
  Digit4: "5",
  Digit5: "6",
  Digit6: "7",
  Digit7: "8",
  Digit8: "9",
  Digit9: "10",
  Digit0: "11",
  Minus: "12",
  Equal: "13",
  Backspace: "14",
  Tab: "15",
  KeyQ: "16",
  KeyW: "17",
  KeyE: "18",
  KeyR: "19",
  KeyT: "20",
  KeyY: "21",
  KeyU: "22",
  KeyI: "23",
  KeyO: "24",
  KeyP: "25",
  BracketLeft: "26",
  BracketRight: "27",
  Enter: "28",
  ControlLeft: "29",
  KeyA: "30",
  KeyS: "31",
  KeyD: "32",
  KeyF: "33",
  KeyG: "34",
  KeyH: "35",
  KeyJ: "36",
  KeyK: "37",
  KeyL: "38",
  Semicolon: "39",
  Quote: "40",
  Backquote: "41",
  ShiftLeft: "42",
  Backslash: "43",
  KeyZ: "44",
  KeyX: "45",
  KeyC: "46",
  KeyV: "47",
  KeyB: "48",
  KeyN: "49",
  KeyM: "50",
  Comma: "51",
  Period: "52",
  Slash: "53",
  ShiftRight: "54",
  AltLeft: "56",
  Space: "57",
  CapsLock: "58",
  F1: "59",
  F2: "60",
  F3: "61",
  F4: "62",
  F5: "63",
  F6: "64",
  F7: "65",
  F8: "66",
  F9: "67",
  F10: "68",
  F11: "87",
  F12: "88",
  MetaLeft: "3675",
  MetaRight: "3676",
  AltRight: "3640",
  Fn: "57416",
  ArrowLeft: "57419",
  ArrowRight: "57421",
  ArrowDown: "57424",
  ArrowUp: "57416",
};

const KEY_DISPLAY_LABELS: Record<string, string> = {
  Escape: "esc",
  Backspace: "delete",
  Tab: "tab",
  Enter: "return",
  ShiftLeft: "shift",
  ShiftRight: "shift",
  ControlLeft: "control",
  ControlRight: "control",
  AltLeft: "option",
  AltRight: "option",
  MetaLeft: "command",
  MetaRight: "command",
  Space: "space",
  CapsLock: "caps",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  Backquote: "`",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
};

const getKeyDisplayLabel = (keyCode: string): string => {
  if (KEY_DISPLAY_LABELS[keyCode]) return KEY_DISPLAY_LABELS[keyCode];
  if (keyCode.startsWith("Key")) return keyCode.slice(3);
  if (keyCode.startsWith("Digit")) return keyCode.slice(5);
  if (keyCode.startsWith("F") && keyCode.length <= 3) return keyCode;
  return keyCode;
};

const KEY_BUILD_ORDER: Record<string, number> = {
  Escape: 0,
  F1: 1,
  F2: 2,
  F3: 3,
  F4: 4,
  F5: 5,
  F6: 6,
  F7: 7,
  F8: 8,
  F9: 9,
  F10: 10,
  F11: 11,
  F12: 12,
  Power: 13,
  Backquote: 14,
  Digit1: 15,
  Digit2: 16,
  Digit3: 17,
  Digit4: 18,
  Digit5: 19,
  Digit6: 20,
  Digit7: 21,
  Digit8: 22,
  Digit9: 23,
  Digit0: 24,
  Minus: 25,
  Equal: 26,
  Backspace: 27,
  Tab: 28,
  KeyQ: 29,
  KeyW: 30,
  KeyE: 31,
  KeyR: 32,
  KeyT: 33,
  KeyY: 34,
  KeyU: 35,
  KeyI: 36,
  KeyO: 37,
  KeyP: 38,
  BracketLeft: 39,
  BracketRight: 40,
  Backslash: 41,
  CapsLock: 42,
  KeyA: 43,
  KeyS: 44,
  KeyD: 45,
  KeyF: 46,
  KeyG: 47,
  KeyH: 48,
  KeyJ: 49,
  KeyK: 50,
  KeyL: 51,
  Semicolon: 52,
  Quote: 53,
  Enter: 54,
  ShiftLeft: 55,
  KeyZ: 56,
  KeyX: 57,
  KeyC: 58,
  KeyV: 59,
  KeyB: 60,
  KeyN: 61,
  KeyM: 62,
  Comma: 63,
  Period: 64,
  Slash: 65,
  ShiftRight: 66,
  Fn: 67,
  ControlLeft: 68,
  AltLeft: 69,
  MetaLeft: 70,
  Space: 71,
  MetaRight: 72,
  AltRight: 73,
  ArrowLeft: 74,
  ArrowUp: 75,
  ArrowDown: 76,
  ArrowRight: 77,
};

export const TOTAL_KEYBOARD_KEYS = 78;

interface KeyboardContextType {
  playSoundDown: (keyCode: string) => void;
  playSoundUp: (keyCode: string) => void;
  pressedKeys: Set<string>;
  setPressed: (keyCode: string) => void;
  setReleased: (keyCode: string) => void;
  lastPressedKey: string | null;
  accentColor?: string;
  accentSoft?: string;
  targetKeyCode?: string | null;
  errorKeyCode?: string | null;
  revealedKeyCount?: number;
}

const KeyboardContext = createContext<KeyboardContextType | null>(null);

const useKeyboardSound = () => {
  const context = useContext(KeyboardContext);
  if (!context) {
    throw new Error("useKeyboardSound must be used within KeyboardProvider");
  }
  return context;
};

const KeyboardProvider = ({
  children,
  enableSound = false,
  containerRef,
  accentColor,
  accentSoft,
  targetKeyCode,
  errorKeyCode,
  revealedKeyCount,
}: {
  children: React.ReactNode;
  enableSound?: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  accentColor?: string;
  accentSoft?: string;
  targetKeyCode?: string | null;
  errorKeyCode?: string | null;
  revealedKeyCount?: number;
}) => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const rawAudioBytesRef = useRef<ArrayBuffer | null>(null);
  const configDefinesRef = useRef<Record<string, [number, number]> | null>(null);
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());
  const [lastPressedKey, setLastPressedKey] = useState<string | null>(null);
  const [soundLoaded, setSoundLoaded] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Preload /sounds/config.json and /sounds/sound.ogg bytes once cleanly, then decode on user gesture
  useEffect(() => {
    setSoundLoaded(false);
    if (!enableSound) return;

    let cancelled = false;
    let context: AudioContext | null = null;
    let decoded = false;

    const preloadAssets = async () => {
      try {
        const [cfg, bytes] = await Promise.all([loadSoundPackConfig(), loadSoundPackBytes()]);
        if (cancelled) return;
        if (cfg?.defines) configDefinesRef.current = cfg.defines;
        if (bytes) {
          rawAudioBytesRef.current = bytes;
          if (!decoded && typeof OfflineAudioContext !== "undefined") {
            const offline = new OfflineAudioContext(1, 1, 44100);
            const buffer = await offline.decodeAudioData(bytes.slice(0));
            if (!cancelled) {
              audioBufferRef.current = buffer;
              decoded = true;
              setSoundLoaded(true);
            }
          }
        }
      } catch {
        // Ignore fetch/decode errors gracefully
      }
    };

    void preloadAssets();

    const removeListeners = () => {
      window.removeEventListener("pointerdown", initAudio, { capture: true });
      window.removeEventListener("keydown", initAudio, { capture: true });
    };

    async function initAudio() {
      removeListeners();
      if (cancelled) return;
      try {
        if (!context) {
          context = new AudioContext();
          audioContextRef.current = context;
        }
        void context.resume().catch(() => {});
        if (rawAudioBytesRef.current && !decoded && !cancelled) {
          const buffer = await context.decodeAudioData(rawAudioBytesRef.current.slice(0));
          if (!cancelled) {
            audioBufferRef.current = buffer;
            decoded = true;
            setSoundLoaded(true);
          }
        }
      } catch {
        // Ignore audio decode error
      }
    }

    window.addEventListener("pointerdown", initAudio, { once: true, capture: true });
    window.addEventListener("keydown", initAudio, { once: true, capture: true });

    return () => {
      cancelled = true;
      removeListeners();
      setSoundLoaded(false);
      audioBufferRef.current = null;
      audioContextRef.current = null;
      if (context) void context.close().catch(() => {});
    };
  }, [enableSound]);

  const getSpriteSlice = useCallback((keyCode: string, isUp: boolean): [number, number] | undefined => {
    const cfgId = KEYCODE_TO_CONFIG_ID[keyCode];
    const cfgSlice = cfgId ? configDefinesRef.current?.[cfgId] : undefined;
    if (cfgSlice) {
      const [start, fullDur] = cfgSlice;
      if (isUp) {
        const half = Math.round(fullDur * 0.52);
        return [start + half, Math.max(55, fullDur - half)];
      }
      return [start, Math.max(70, Math.round(fullDur * 0.52))];
    }
    return isUp ? SOUND_DEFINES_UP[keyCode] : SOUND_DEFINES_DOWN[keyCode];
  }, []);

  const playSoundDown = useCallback(
    (keyCode: string) => {
      if (!enableSound || !soundLoaded) return;
      if (!audioContextRef.current || !audioBufferRef.current) return;

      const soundDef = getSpriteSlice(keyCode, false);
      if (!soundDef) return;

      const [startMs, durationMs] = soundDef;
      if (audioContextRef.current.state === "suspended") {
        void audioContextRef.current.resume();
      }

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBufferRef.current;
      source.connect(audioContextRef.current.destination);
      source.start(0, startMs / 1000, durationMs / 1000);
    },
    [enableSound, getSpriteSlice, soundLoaded]
  );

  const playSoundUp = useCallback(
    (keyCode: string) => {
      if (!enableSound || !soundLoaded) return;
      if (!audioContextRef.current || !audioBufferRef.current) return;

      const soundDef = getSpriteSlice(keyCode, true);
      if (!soundDef) return;

      const [startMs, durationMs] = soundDef;
      if (audioContextRef.current.state === "suspended") {
        void audioContextRef.current.resume();
      }

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBufferRef.current;
      source.connect(audioContextRef.current.destination);
      source.start(0, startMs / 1000, durationMs / 1000);
    },
    [enableSound, getSpriteSlice, soundLoaded]
  );

  const setPressed = useCallback((keyCode: string) => {
    setPressedKeys((prev) => new Set(prev).add(keyCode));
    setLastPressedKey(keyCode);
  }, []);

  const setReleased = useCallback((keyCode: string) => {
    setPressedKeys((prev) => {
      const next = new Set(prev);
      next.delete(keyCode);
      return next;
    });
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [containerRef]);

  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const keyCode = e.code;
      playSoundDown(keyCode);
      setPressed(keyCode);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keyCode = e.code;
      playSoundUp(keyCode);
      setReleased(keyCode);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
    };
  }, [isVisible, playSoundDown, playSoundUp, setPressed, setReleased]);

  return (
    <KeyboardContext.Provider
      value={{
        playSoundDown,
        playSoundUp,
        pressedKeys,
        setPressed,
        setReleased,
        lastPressedKey,
        accentColor,
        accentSoft,
        targetKeyCode,
        errorKeyCode,
        revealedKeyCount,
      }}
    >
      {children}
    </KeyboardContext.Provider>
  );
};

const KeystrokePreview = () => {
  const { lastPressedKey, pressedKeys } = useKeyboardSound();
  const [displayKey, setDisplayKey] = useState<string | null>(null);
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    if (lastPressedKey) {
      if (
        lastPressedKey === "Space" ||
        lastPressedKey === "ShiftLeft" ||
        lastPressedKey === "ShiftRight"
      ) {
        setDisplayKey(null);
        return;
      }
      setDisplayKey(getKeyDisplayLabel(lastPressedKey));
      setAnimationKey((prev) => prev + 1);
    }
  }, [lastPressedKey]);

  const isPressed = pressedKeys.size > 0;

  return (
    <div className="relative flex h-10 w-full items-center justify-center">
      <AnimatePresence mode="popLayout">
        {displayKey && (
          <motion.div
            key={animationKey}
            layout
            initial={{ opacity: 0, scale: 0.5, y: 5 }}
            animate={{
              opacity: 1,
              scale: isPressed ? 0.95 : 1,
              y: 0,
            }}
            exit={{ opacity: 0, scale: 0.8, y: -5 }}
            transition={{
              type: "spring",
              stiffness: 500,
              damping: 30,
              mass: 0.5,
            }}
            className="absolute flex items-center justify-center rounded-lg px-4 py-1.5 font-mono text-xl font-black text-neutral-700 dark:text-white/80"
          >
            <motion.span
              initial={{ opacity: 0, scale: 1.2, filter: "blur(10px)" }}
              animate={{ opacity: 0.75, scale: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.05 }}
              className="text-xl"
            >
              {displayKey}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const Keyboard = ({
  className,
  enableSound = false,
  showPreview = false,
  accentColor,
  accentSoft,
  targetKeyCode,
  errorKeyCode,
  revealedKeyCount,
}: {
  className?: string;
  enableSound?: boolean;
  showPreview?: boolean;
  accentColor?: string;
  accentSoft?: string;
  targetKeyCode?: string | null;
  errorKeyCode?: string | null;
  revealedKeyCount?: number;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <KeyboardProvider
      enableSound={enableSound}
      containerRef={containerRef}
      accentColor={accentColor}
      accentSoft={accentSoft}
      targetKeyCode={targetKeyCode}
      errorKeyCode={errorKeyCode}
      revealedKeyCount={revealedKeyCount}
    >
      <div
        ref={containerRef}
        className={cn(
          "mx-auto w-fit [zoom:0.8] sm:[zoom:1.25] md:[zoom:1.5] lg:[zoom:1.75] xl:[zoom:2]",
          className
        )}
      >
        {showPreview && <KeystrokePreview />}
        <Keypad />
      </div>
    </KeyboardProvider>
  );
};

export const Keypad = () => {
  return (
    <div className="h-full w-fit rounded-xl bg-white/70 p-1 shadow-lg ring-1 ring-slate-900/10 backdrop-blur-xl dark:bg-white/[0.065] dark:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.7)] dark:ring-white/15">
      {/* Function Row */}
      <Row>
        <Key
          keyCode="Escape"
          containerClassName="rounded-tl-xl"
          className="w-10 rounded-tl-lg"
          childrenClassName="items-start justify-end pb-[2px] pl-[4px]"
        >
          <span>esc</span>
        </Key>
        <Key keyCode="F1">
          <IconBrightnessDown className="h-[6px] w-[6px]" />
          <span className="mt-1">F1</span>
        </Key>
        <Key keyCode="F2">
          <IconBrightnessUp className="h-[6px] w-[6px]" />
          <span className="mt-1">F2</span>
        </Key>
        <Key keyCode="F3">
          <IconTable className="h-[6px] w-[6px]" />
          <span className="mt-1">F3</span>
        </Key>
        <Key keyCode="F4">
          <IconSearch className="h-[6px] w-[6px]" />
          <span className="mt-1">F4</span>
        </Key>
        <Key keyCode="F5">
          <IconMicrophone className="h-[6px] w-[6px]" />
          <span className="mt-1">F5</span>
        </Key>
        <Key keyCode="F6">
          <IconMoon className="h-[6px] w-[6px]" />
          <span className="mt-1">F6</span>
        </Key>
        <Key keyCode="F7">
          <IconPlayerTrackPrev className="h-[6px] w-[6px]" />
          <span className="mt-1">F7</span>
        </Key>
        <Key keyCode="F8">
          <IconPlayerSkipForward className="h-[6px] w-[6px]" />
          <span className="mt-1">F8</span>
        </Key>
        <Key keyCode="F9">
          <IconPlayerTrackNext className="h-[6px] w-[6px]" />
          <span className="mt-1">F9</span>
        </Key>
        <Key keyCode="F10">
          <IconVolume3 className="h-[6px] w-[6px]" />
          <span className="mt-1">F10</span>
        </Key>
        <Key keyCode="F11">
          <IconVolume2 className="h-[6px] w-[6px]" />
          <span className="mt-1">F11</span>
        </Key>
        <Key keyCode="F12">
          <IconVolume className="h-[6px] w-[6px]" />
          <span className="mt-1">F12</span>
        </Key>
        <Key keyCode="Power" containerClassName="rounded-tr-xl" className="rounded-tr-lg">
          <div className="h-4 w-4 rounded-full bg-gradient-to-b from-neutral-300 via-neutral-200 to-neutral-300 p-px dark:from-white/25 dark:via-white/10 dark:to-white/20">
            <div className="h-full w-full rounded-full bg-neutral-100 dark:bg-[#12131d]" />
          </div>
        </Key>
      </Row>

      {/* Number Row */}
      <Row>
        <Key keyCode="Backquote">
          <span>~</span>
          <span>`</span>
        </Key>
        <Key keyCode="Digit1">
          <span>!</span>
          <span>1</span>
        </Key>
        <Key keyCode="Digit2">
          <span>@</span>
          <span>2</span>
        </Key>
        <Key keyCode="Digit3">
          <span>#</span>
          <span>3</span>
        </Key>
        <Key keyCode="Digit4">
          <span>$</span>
          <span>4</span>
        </Key>
        <Key keyCode="Digit5">
          <span>%</span>
          <span>5</span>
        </Key>
        <Key keyCode="Digit6">
          <span>^</span>
          <span>6</span>
        </Key>
        <Key keyCode="Digit7">
          <span>&</span>
          <span>7</span>
        </Key>
        <Key keyCode="Digit8">
          <span>*</span>
          <span>8</span>
        </Key>
        <Key keyCode="Digit9">
          <span>(</span>
          <span>9</span>
        </Key>
        <Key keyCode="Digit0">
          <span>)</span>
          <span>0</span>
        </Key>
        <Key keyCode="Minus">
          <span>—</span>
          <span>_</span>
        </Key>
        <Key keyCode="Equal">
          <span>+</span>
          <span>=</span>
        </Key>
        <Key
          keyCode="Backspace"
          className="w-10"
          childrenClassName="items-end justify-end pr-[4px] pb-[2px]"
        >
          <span>delete</span>
        </Key>
      </Row>

      {/* QWERTY Row */}
      <Row>
        <Key
          keyCode="Tab"
          className="w-10"
          childrenClassName="items-start justify-end pb-[2px] pl-[4px]"
        >
          <span>tab</span>
        </Key>
        {["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"].map((letter) => (
          <Key key={letter} keyCode={`Key${letter}`}>
            {letter}
          </Key>
        ))}
        <Key keyCode="BracketLeft">
          <span>{`{`}</span>
          <span>{`[`}</span>
        </Key>
        <Key keyCode="BracketRight">
          <span>{`}`}</span>
          <span>{`]`}</span>
        </Key>
        <Key keyCode="Backslash">
          <span>{`|`}</span>
          <span>{`\\`}</span>
        </Key>
      </Row>

      {/* Home Row */}
      <Row>
        <Key
          keyCode="CapsLock"
          className="w-[2.8rem]"
          childrenClassName="items-start justify-end pb-[2px] pl-[4px]"
        >
          <span>caps lock</span>
        </Key>
        {["A", "S", "D", "F", "G", "H", "J", "K", "L"].map((letter) => (
          <Key key={letter} keyCode={`Key${letter}`}>
            {letter}
          </Key>
        ))}
        <Key keyCode="Semicolon">
          <span>:</span>
          <span>;</span>
        </Key>
        <Key keyCode="Quote">
          <span>{`"`}</span>
          <span>{`'`}</span>
        </Key>
        <Key
          keyCode="Enter"
          className="w-[2.85rem]"
          childrenClassName="items-end justify-end pr-[4px] pb-[2px]"
        >
          <span>return</span>
        </Key>
      </Row>

      {/* Bottom Letter Row */}
      <Row>
        <Key
          keyCode="ShiftLeft"
          className="w-[3.65rem]"
          childrenClassName="items-start justify-end pb-[2px] pl-[4px]"
        >
          <span>shift</span>
        </Key>
        {["Z", "X", "C", "V", "B", "N", "M"].map((letter) => (
          <Key key={letter} keyCode={`Key${letter}`}>
            {letter}
          </Key>
        ))}
        <Key keyCode="Comma">
          <span>{`<`}</span>
          <span>,</span>
        </Key>
        <Key keyCode="Period">
          <span>{`>`}</span>
          <span>.</span>
        </Key>
        <Key keyCode="Slash">
          <span>?</span>
          <span>/</span>
        </Key>
        <Key
          keyCode="ShiftRight"
          className="w-[3.65rem]"
          childrenClassName="items-end justify-end pr-[4px] pb-[2px]"
        >
          <span>shift</span>
        </Key>
      </Row>

      {/* Modifier Row */}
      <Row>
        <ModifierKey
          keyCode="Fn"
          containerClassName="rounded-bl-xl"
          className="rounded-bl-lg"
        >
          <span>fn</span>
          <IconWorld className="h-[6px] w-[6px]" />
        </ModifierKey>
        <ModifierKey keyCode="ControlLeft">
          <IconChevronUp className="h-[6px] w-[6px]" />
          <span>control</span>
        </ModifierKey>
        <ModifierKey keyCode="AltLeft">
          <OptionKey className="h-[6px] w-[6px]" />
          <span>option</span>
        </ModifierKey>
        <ModifierKey keyCode="MetaLeft" className="w-8">
          <IconCommand className="h-[6px] w-[6px]" />
          <span>command</span>
        </ModifierKey>
        <Key keyCode="Space" className="w-[8.2rem]" />
        <ModifierKey keyCode="MetaRight" className="w-8">
          <IconCommand className="h-[6px] w-[6px]" />
          <span>command</span>
        </ModifierKey>
        <ModifierKey keyCode="AltRight">
          <OptionKey className="h-[6px] w-[6px]" />
          <span>option</span>
        </ModifierKey>
        {/* Arrow Keys */}
        <div className="flex h-6 w-[4.9rem] items-center justify-end rounded-[4px] p-[0.5px]">
          <Key keyCode="ArrowLeft" className="h-6 w-6">
            <IconCaretLeftFilled className="h-[6px] w-[6px]" />
          </Key>
          <div className="flex flex-col">
            <Key keyCode="ArrowUp" className="h-3 w-6">
              <IconCaretUpFilled className="h-[6px] w-[6px]" />
            </Key>
            <Key keyCode="ArrowDown" className="h-3 w-6">
              <IconCaretDownFilled className="h-[6px] w-[6px]" />
            </Key>
          </div>
          <Key
            keyCode="ArrowRight"
            containerClassName="rounded-br-xl"
            className="h-6 w-6 rounded-br-lg"
          >
            <IconCaretRightFilled className="h-[6px] w-[6px]" />
          </Key>
        </div>
      </Row>
    </div>
  );
};

const Row = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-[2px] flex w-full shrink-0 gap-[2px]">{children}</div>
);

const Key = ({
  className,
  childrenClassName,
  containerClassName,
  children,
  keyCode,
}: {
  className?: string;
  childrenClassName?: string;
  containerClassName?: string;
  children?: React.ReactNode;
  keyCode?: string;
}) => {
  const {
    playSoundDown,
    playSoundUp,
    pressedKeys,
    setPressed,
    setReleased,
    accentColor,
    accentSoft,
    targetKeyCode,
    errorKeyCode,
    revealedKeyCount,
  } = useKeyboardSound();

  const order = keyCode ? (KEY_BUILD_ORDER[keyCode] ?? 0) : 0;
  const isRevealed = revealedKeyCount === undefined || order < revealedKeyCount;
  const isJustPlaced = revealedKeyCount !== undefined && order === revealedKeyCount - 1;

  const isPressed = keyCode ? pressedKeys.has(keyCode) : false;
  const isTarget = Boolean(keyCode && targetKeyCode && keyCode === targetKeyCode && isRevealed);
  const isError = Boolean(keyCode && errorKeyCode && keyCode === errorKeyCode);

  const handleMouseDown = () => {
    if (keyCode) {
      playSoundDown(keyCode);
      setPressed(keyCode);
    }
  };

  const handleMouseUp = () => {
    if (keyCode && isPressed) {
      playSoundUp(keyCode);
      setReleased(keyCode);
    }
  };

  const handleMouseLeave = () => {
    if (keyCode && isPressed) {
      setReleased(keyCode);
    }
  };

  return (
    <div className={cn("rounded-[4px] p-[0.5px]", containerClassName)}>
      <button
        type="button"
        data-key-order={order}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        style={
          !isRevealed
            ? undefined
            : isError
            ? {
                backgroundColor: "rgba(244, 63, 94, 0.28)",
                boxShadow: "0 0 10px rgba(244, 63, 94, 0.5)",
              }
            : isJustPlaced && accentColor
            ? {
                backgroundColor: accentSoft,
                boxShadow: `0 0 12px ${accentColor}aa, inset 0 0 0 1px ${accentColor}`,
              }
            : isPressed && accentColor
            ? {
                backgroundColor: accentSoft,
                boxShadow: `0 0 10px ${accentColor}77, inset 0 0 0 1px ${accentColor}`,
              }
            : isTarget && accentColor
            ? {
                boxShadow: `inset 0 -1.5px 0 ${accentColor}`,
              }
            : undefined
        }
        className={cn(
          "flex h-6 w-6 cursor-pointer items-center justify-center rounded-[3.5px] bg-white/95 shadow-[0px_0px_1px_0px_rgba(0,0,0,0.28),0px_1px_1px_0px_rgba(0,0,0,0.08),0px_1px_0px_0px_rgba(255,255,255,1)_inset] transition-all duration-150 active:scale-[0.96] dark:bg-[#131520]/95 dark:shadow-[0px_0px_1px_0px_rgba(0,0,0,0.9),0px_1px_2px_0px_rgba(0,0,0,0.6),0px_1px_0px_0px_rgba(255,255,255,0.12)_inset]",
          !isRevealed && "opacity-0 scale-75 pointer-events-none",
          isJustPlaced && "scale-105",
          isPressed &&
            "scale-[0.95] translate-y-[0.5px] shadow-[0px_0px_1px_0px_rgba(0,0,0,0.4)]",
          className
        )}
      >
        <div
          className={cn(
            "flex h-full w-full flex-col items-center justify-center text-[5px] font-medium text-neutral-700 dark:text-white/75",
            isPressed && "text-slate-950 dark:text-white",
            childrenClassName
          )}
        >
          {children}
        </div>
      </button>
    </div>
  );
};

const ModifierKey = ({
  className,
  containerClassName,
  children,
  keyCode,
}: {
  className?: string;
  containerClassName?: string;
  children?: React.ReactNode;
  keyCode?: string;
}) => {
  const {
    playSoundDown,
    playSoundUp,
    pressedKeys,
    setPressed,
    setReleased,
    accentColor,
    accentSoft,
    revealedKeyCount,
  } = useKeyboardSound();
  const order = keyCode ? (KEY_BUILD_ORDER[keyCode] ?? 0) : 0;
  const isRevealed = revealedKeyCount === undefined || order < revealedKeyCount;
  const isJustPlaced = revealedKeyCount !== undefined && order === revealedKeyCount - 1;
  const isPressed = keyCode ? pressedKeys.has(keyCode) : false;

  const handleMouseDown = () => {
    if (keyCode) {
      playSoundDown(keyCode);
      setPressed(keyCode);
    }
  };

  const handleMouseUp = () => {
    if (keyCode && isPressed) {
      playSoundUp(keyCode);
      setReleased(keyCode);
    }
  };

  const handleMouseLeave = () => {
    if (keyCode && isPressed) {
      setReleased(keyCode);
    }
  };

  return (
    <div className={cn("rounded-[4px] p-[0.5px]", containerClassName)}>
      <button
        type="button"
        data-key-order={order}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        style={
          !isRevealed
            ? undefined
            : isJustPlaced && accentColor
            ? {
                backgroundColor: accentSoft,
                boxShadow: `0 0 12px ${accentColor}aa, inset 0 0 0 1px ${accentColor}`,
              }
            : isPressed && accentColor
            ? {
                backgroundColor: accentSoft,
                boxShadow: `0 0 10px ${accentColor}77, inset 0 0 0 1px ${accentColor}`,
              }
            : undefined
        }
        className={cn(
          "flex h-6 w-6 cursor-pointer items-center justify-center rounded-[3.5px] bg-white/95 shadow-[0px_0px_1px_0px_rgba(0,0,0,0.28),0px_1px_1px_0px_rgba(0,0,0,0.08),0px_1px_0px_0px_rgba(255,255,255,1)_inset] transition-all duration-150 active:scale-[0.96] dark:bg-[#131520]/95 dark:shadow-[0px_0px_1px_0px_rgba(0,0,0,0.9),0px_1px_2px_0px_rgba(0,0,0,0.6),0px_1px_0px_0px_rgba(255,255,255,0.12)_inset]",
          !isRevealed && "opacity-0 scale-75 pointer-events-none",
          isJustPlaced && "scale-105",
          isPressed && "scale-[0.95] translate-y-[0.5px]",
          className
        )}
      >
        <div
          className={cn(
            "flex h-full w-full flex-col items-start justify-between p-1 text-[5px] font-medium text-neutral-700 dark:text-white/75",
            isPressed && "text-slate-950 dark:text-white"
          )}
        >
          {children}
        </div>
      </button>
    </div>
  );
};

const OptionKey = ({ className }: { className?: string }) => {
  return (
    <svg
      fill="none"
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      className={className}
    >
      <rect
        stroke="currentColor"
        strokeWidth={2}
        x="18"
        y="5"
        width="10"
        height="2"
      />
      <polygon
        stroke="currentColor"
        strokeWidth={2}
        points="10.6,5 4,5 4,7 9.4,7 18.4,27 28,27 28,25 19.6,25"
      />
    </svg>
  );
};
