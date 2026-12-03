import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ColorMode } from '../data/atmospheres';
import { TOTAL_KEYBOARD_KEYS } from './ui/keyboard';

export type BuildStage = 0 | 1 | 2 | 3 | 4 | 'done';

export interface BuildTargetRefs {
  navLeft: React.RefObject<HTMLDivElement | null>;
  navCenter: React.RefObject<HTMLDivElement | null>;
  navRight: React.RefObject<HTMLDivElement | null>;
  headlineCaret: React.RefObject<HTMLSpanElement | null>;
  headlineBox: React.RefObject<HTMLDivElement | null>;
  telemetry: React.RefObject<HTMLDivElement | null>;
  stage: React.RefObject<HTMLDivElement | null>;
  promptCaret: React.RefObject<HTMLSpanElement | null>;
  keyboard: React.RefObject<HTMLDivElement | null>;
}

interface CursorState {
  id: 'layout' | 'telemetry' | 'copy' | 'audio';
  name: string;
  task: string;
  color: string;
  x: number;
  y: number;
  mode: 'arrow' | 'ibeam';
  visible: boolean;
}

interface BoxHighlight {
  id: string;
  label: string;
  color: string;
  rect: { left: number; top: number; width: number; height: number };
}

interface AgentBuildOverlayProps {
  stage: BuildStage;
  navStep: number;
  soundReady: boolean;
  colorMode: ColorMode;
  refs: BuildTargetRefs;
  headlineChars: number;
  promptRevealCount: number;
  revealedKeyCount: number;
  onSkip: () => void;
}

const ArrowCursorIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg
    width="20"
    height="22"
    viewBox="0 0 20 22"
    fill="none"
    className="drop-shadow-[0_3px_8px_rgba(0,0,0,0.45)]"
  >
    <path
      d="M2.5 1.8L17.2 10.6L10.3 12.6L6.9 19.2L2.5 1.8Z"
      fill={color}
      stroke="#ffffff"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

const IBeamCursorIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg
    width="16"
    height="26"
    viewBox="0 0 16 26"
    fill="none"
    className="-translate-x-2 -translate-y-3 drop-shadow-[0_0_10px_rgba(255,255,255,0.55)]"
  >
    <path
      d="M4 3H12M4 23H12M8 3V23"
      stroke="#ffffff"
      strokeWidth="3.6"
      strokeLinecap="round"
    />
    <path
      d="M4 3H12M4 23H12M8 3V23"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

const SelectionBox: React.FC<{ box: BoxHighlight; colorMode: ColorMode }> = ({
  box,
  colorMode,
}) => {
  const { left, top, width, height } = box.rect;
  if (width <= 0 || height <= 0) return null;

  const dims = `${Math.round(width)} × ${Math.round(height)}`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.01 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      style={{
        left: left - 5,
        top: top - 5,
        width: width + 10,
        height: height + 10,
        borderColor: box.color,
      }}
      className="pointer-events-none fixed z-40 rounded-2xl border border-dashed"
    >
      {[
        '-left-1 -top-1',
        '-right-1 -top-1',
        '-left-1 -bottom-1',
        '-right-1 -bottom-1',
      ].map((pos) => (
        <span
          key={pos}
          style={{ borderColor: box.color }}
          className={`absolute h-2 w-2 rounded-[1.5px] border bg-white ${pos}`}
        />
      ))}

      <span
        style={{
          backgroundColor: box.color,
          color: colorMode === 'light' ? '#ffffff' : '#ffffff',
        }}
        className="absolute -top-5 left-1 inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wide shadow-md whitespace-nowrap"
      >
        <span>{box.label}</span>
        <span className="opacity-75">{dims}</span>
      </span>
    </motion.div>
  );
};

export const AgentBuildOverlay: React.FC<AgentBuildOverlayProps> = ({
  stage,
  navStep,
  soundReady,
  colorMode,
  refs,
  headlineChars,
  promptRevealCount,
  revealedKeyCount,
  onSkip,
}) => {
  const [cursors, setCursors] = useState<CursorState[]>([]);
  const [boxes, setBoxes] = useState<BoxHighlight[]>([]);

  useEffect(() => {
    if (stage === 'done') {
      setCursors([]);
      setBoxes([]);
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;

    const getInfo = (el: HTMLElement | null, fbX: number, fbY: number) => {
      if (!el) return { x: fbX, y: fbY, rect: null };
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return { x: fbX, y: fbY, rect: null };
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, rect: r };
    };

    const navLeftInfo = getInfo(refs.navLeft.current, w * 0.16, 36);
    const navCenterInfo = getInfo(refs.navCenter.current, w * 0.5, 36);
    const navRightInfo = getInfo(refs.navRight.current, w * 0.84, 36);
    const headlineBoxInfo = getInfo(refs.headlineBox.current, w * 0.5, h * 0.24);
    const telemetryInfo = getInfo(refs.telemetry.current, w * 0.5, h * 0.34);
    const stageInfo = getInfo(refs.stage.current, w * 0.5, h * 0.5);
    const kbdInfo = getInfo(refs.keyboard.current, w * 0.5, h * 0.8);

    const headlineCaretRect = refs.headlineCaret.current?.getBoundingClientRect();
    const promptCaretRect = refs.promptCaret.current?.getBoundingClientRect();

    // Locate the most recently placed MacBook key element for Audio cursor tracking
    let activeKeyPos: { x: number; y: number } | null = null;
    if (stage === 4 && revealedKeyCount > 0) {
      const targetOrder = Math.min(TOTAL_KEYBOARD_KEYS - 1, Math.max(0, revealedKeyCount - 1));
      const keyEl = document.querySelector<HTMLElement>(
        `[data-key-order="${targetOrder}"]`
      );
      if (keyEl) {
        const kr = keyEl.getBoundingClientRect();
        if (kr.width > 0) {
          activeKeyPos = { x: kr.left + kr.width * 0.5, y: kr.top + kr.height * 0.5 };
        }
      }
    }

    const nextBoxes: BoxHighlight[] = [];
    if (stage === 1) {
      if (navStep === 1 && navLeftInfo.rect) {
        nextBoxes.push({
          id: 'nav-left',
          label: 'Brand & PB',
          color: '#8b5cf6',
          rect: navLeftInfo.rect,
        });
      } else if (navStep === 2 && navCenterInfo.rect) {
        nextBoxes.push({
          id: 'nav-center',
          label: 'ModeDock',
          color: '#8b5cf6',
          rect: navCenterInfo.rect,
        });
      } else if (navStep >= 3 && navRightInfo.rect) {
        nextBoxes.push({
          id: 'nav-right',
          label: 'Controls & Shaders',
          color: '#8b5cf6',
          rect: navRightInfo.rect,
        });
      }
    }
    if (stage === 2 && telemetryInfo.rect) {
      nextBoxes.push({
        id: 'telemetry',
        label: 'LiveTelemetry',
        color: '#06b6d4',
        rect: telemetryInfo.rect,
      });
    }
    if (stage === 3 && stageInfo.rect) {
      nextBoxes.push({
        id: 'stage',
        label: 'TypingStage',
        color: '#8b5cf6',
        rect: stageInfo.rect,
      });
    }
    if (stage === 4 && kbdInfo.rect) {
      nextBoxes.push({
        id: 'kbd',
        label: `Keyboard · ${Math.min(TOTAL_KEYBOARD_KEYS, revealedKeyCount)}/${TOTAL_KEYBOARD_KEYS} keys`,
        color: '#f59e0b',
        rect: kbdInfo.rect,
      });
    }
    setBoxes(nextBoxes);

    // Layout Agent: sweeps Left -> Center -> Right across navbar, then frames TypingStage
    const layoutTarget =
      stage === 1
        ? navStep <= 1
          ? { x: navLeftInfo.x + 28, y: navLeftInfo.y + 8, task: 'mounting brand crest' }
          : navStep === 2
          ? { x: navCenterInfo.x, y: navCenterInfo.y + 10, task: 'snapping mode dock' }
          : { x: navRightInfo.x - 16, y: navRightInfo.y + 10, task: 'placing shader pills' }
        : stage === 2 && stageInfo.rect
        ? { x: stageInfo.rect.left + 32, y: stageInfo.rect.top + 20, task: 'preparing stage' }
        : stage === 3 && stageInfo.rect
        ? { x: stageInfo.rect.left + 26, y: stageInfo.rect.top + 18, task: 'mounting PulsingBorder' }
        : { x: w * 0.16, y: h * 0.62, task: 'layout locked' };

    const layoutCursor: CursorState = {
      id: 'layout',
      name: 'Layout',
      task: layoutTarget.task,
      color: '#8b5cf6',
      x: layoutTarget.x,
      y: layoutTarget.y,
      mode: 'arrow',
      visible: stage >= 1 && stage <= 4,
    };

    const telemetryCursor: CursorState = {
      id: 'telemetry',
      name: 'Motion',
      task:
        stage <= 1
          ? 'tuning springs…'
          : stage === 2
          ? 'wiring WPM counters'
          : stage === 3
          ? 'binding caret spring'
          : '60fps active',
      color: '#06b6d4',
      x:
        stage <= 1
          ? w * 0.72
          : stage === 2 && telemetryInfo.rect
          ? telemetryInfo.rect.left + 84
          : stage === 3 && stageInfo.rect
          ? stageInfo.rect.right - 72
          : w * 0.82,
      y:
        stage <= 1
          ? h * 0.26
          : stage === 2 && telemetryInfo.rect
          ? telemetryInfo.rect.top + 18
          : stage === 3 && stageInfo.rect
          ? stageInfo.rect.top + 26
          : h * 0.34,
      mode: 'arrow',
      visible: stage >= 1 && stage <= 4,
    };

    // Copy Agent morphs to crisp I-beam cursor when typing Headline or Prompt
    const isTypingHeadline = stage === 2;
    const isTypingPrompt = stage === 3;
    const copyCursor: CursorState = {
      id: 'copy',
      name: 'Copy',
      task: isTypingHeadline
        ? 'typing headline…'
        : isTypingPrompt
        ? 'streaming prompt…'
        : stage <= 1
        ? 'composing copy…'
        : 'copy ready',
      color: '#f43f5e',
      x: isTypingHeadline
        ? headlineCaretRect
          ? headlineCaretRect.left + 2
          : headlineBoxInfo.x
        : isTypingPrompt
        ? promptCaretRect
          ? promptCaretRect.left + 4
          : stageInfo.x - 160
        : stage <= 1
        ? w * 0.44
        : stageInfo.x + 160,
      y: isTypingHeadline
        ? headlineCaretRect
          ? headlineCaretRect.top + headlineCaretRect.height * 0.55
          : headlineBoxInfo.y
        : isTypingPrompt
        ? promptCaretRect
          ? promptCaretRect.top + promptCaretRect.height * 0.52
          : stageInfo.y
        : stage <= 1
        ? h * 0.22
        : stageInfo.y - 8,
      mode: isTypingHeadline || isTypingPrompt ? 'ibeam' : 'arrow',
      visible: stage >= 1 && stage <= 4,
    };

    // Audio Agent places keys one by one across the Aceternity keyboard during Stage 4!
    const audioCursor: CursorState = {
      id: 'audio',
      name: 'Audio',
      task:
        stage === 4
          ? `placing key ${Math.min(TOTAL_KEYBOARD_KEYS, revealedKeyCount)}/${TOTAL_KEYBOARD_KEYS}`
          : soundReady
          ? 'Cherry MX synced'
          : 'loading sound.ogg…',
      color: '#f59e0b',
      x:
        stage === 4 && activeKeyPos
          ? activeKeyPos.x
          : stage === 4 && kbdInfo.rect
          ? kbdInfo.rect.left + 40
          : stage <= 2
          ? w * 0.82
          : w * 0.66,
      y:
        stage === 4 && activeKeyPos
          ? activeKeyPos.y
          : stage === 4 && kbdInfo.rect
          ? kbdInfo.rect.top + 28
          : stage <= 2
          ? h * 0.72
          : h * 0.76,
      mode: 'arrow',
      visible: stage >= 2 && stage <= 4,
    };

    setCursors([layoutCursor, telemetryCursor, copyCursor, audioCursor]);
  }, [
    stage,
    navStep,
    soundReady,
    refs,
    headlineChars,
    promptRevealCount,
    revealedKeyCount,
  ]);

  if (stage === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden select-none"
    >
      {/* Top-center subtle live-build status pill with optional Skip */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
        className="pointer-events-auto fixed top-[70px] left-1/2 z-50 -translate-x-1/2"
      >
        <div className="glass-pill flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[10px] tracking-wide text-slate-700 dark:text-white/80 shadow-xl">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>AGENTS BUILDING STUDIO</span>
          <span className="text-slate-400 dark:text-white/35">·</span>
          <span className="text-slate-500 dark:text-white/55">
            {stage === 4
              ? `Key ${Math.min(TOTAL_KEYBOARD_KEYS, revealedKeyCount)}/${TOTAL_KEYBOARD_KEYS}`
              : soundReady
              ? 'Cherry MX synced'
              : 'loading sound.ogg'}
          </span>
          <button
            type="button"
            onClick={onSkip}
            className="ml-1 rounded-full bg-slate-900/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-700 hover:bg-slate-900/20 dark:bg-white/12 dark:text-white/85 dark:hover:bg-white/22 transition-colors cursor-pointer"
          >
            Skip
          </button>
        </div>
      </motion.div>

      {/* Figma-style dashed bounding boxes & corner handles */}
      <AnimatePresence>
        {boxes.map((box) => (
          <SelectionBox key={box.id} box={box} colorMode={colorMode} />
        ))}
      </AnimatePresence>

      {/* Multiplayer Agent Cursors */}
      <AnimatePresence>
        {cursors
          .filter((c) => c.visible)
          .map((cursor) => {
            const isFastFollow = cursor.mode === 'ibeam' || (cursor.id === 'audio' && stage === 4);
            return (
              <motion.div
                key={cursor.id}
                initial={{ opacity: 0, scale: 0.8, x: cursor.x, y: cursor.y }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: cursor.x,
                  y: cursor.y,
                }}
                exit={{ opacity: 0, scale: 0.75 }}
                transition={{
                  x: isFastFollow
                    ? { type: 'spring', stiffness: 420, damping: 32, mass: 0.35 }
                    : { type: 'spring', stiffness: 150, damping: 22 },
                  y: isFastFollow
                    ? { type: 'spring', stiffness: 420, damping: 32, mass: 0.35 }
                    : { type: 'spring', stiffness: 150, damping: 22 },
                  opacity: { duration: 0.25 },
                  scale: { duration: 0.22 },
                }}
                className="fixed left-0 top-0 z-50"
              >
                <div className="relative">
                  <motion.div
                    key={cursor.mode}
                    initial={{ scale: 0.75, opacity: 0.6 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.14 }}
                  >
                    {cursor.mode === 'ibeam' ? (
                      <IBeamCursorIcon color={cursor.color} />
                    ) : (
                      <ArrowCursorIcon color={cursor.color} />
                    )}
                  </motion.div>

                  <div
                    style={{ backgroundColor: cursor.color }}
                    className="ml-3.5 -mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow-[0_6px_20px_rgba(0,0,0,0.35)] ring-1 ring-white/30 whitespace-nowrap"
                  >
                    <span>{cursor.name}</span>
                    <span className="font-mono text-[9px] font-normal opacity-85">
                      {cursor.task}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
      </AnimatePresence>
    </div>
  );
};
