export type PromptCategory = 'time' | 'words' | 'quote' | 'code';

export interface QuoteItem {
  text: string;
  author: string;
}

export interface CodeItem {
  language: string;
  title: string;
  text: string;
}

// Curated rhythmic word bank for crisp, natural typing cadence (inspired by top typing studios)
export const WORD_BANK: string[] = [
  'velocity', 'luminous', 'rhythm', 'kinetic', 'momentum', 'prism', 'cascade',
  'atelier', 'horizon', 'surface', 'fluid', 'motion', 'lattice', 'whisper',
  'precision', 'signal', 'spectrum', 'gradient', 'ember', 'echo', 'horizon',
  'drift', 'vector', 'ambient', 'cadence', 'quartz', 'frame', 'shadow',
  'pulse', 'focus', 'clarity', 'thread', 'vertex', 'orbit', 'glow', 'syntax',
  'spark', 'mirror', 'cobalt', 'amber', 'indigo', 'velvet', 'grain', 'ripple',
  'shader', 'canvas', 'spring', 'bezier', 'elastic', 'subtle', 'crisp',
  'tactile', 'switch', 'keystroke', 'balance', 'tempo', 'harmonic', 'phase',
  'drift', 'current', 'stream', 'anchor', 'bridge', 'sculpt', 'measure',
  'beyond', 'moment', 'within', 'across', 'through', 'between', 'always',
  'simple', 'bright', 'quiet', 'sudden', 'steady', 'swift', 'clean', 'deep',
  'light', 'sound', 'shape', 'space', 'form', 'flow', 'line', 'edge', 'wave',
  'field', 'point', 'orbit', 'flare', 'aura', 'bloom', 'glass', 'depth',
  'layer', 'pivot', 'shift', 'glide', 'trace', 'craft', 'scale', 'ratio',
  'render', 'pixel', 'flash', 'beam', 'solar', 'lunar', 'ether', 'nexus',
  'cipher', 'module', 'buffer', 'kernel', 'engine', 'portal', 'studio',
  'silver', 'golden', 'violet', 'crimson', 'emerald', 'obsidian', 'ivory',
  'feather', 'thunder', 'crystal', 'cipher', 'horizon', 'paradox', 'zenith',
];

const PUNCTUATION_SUFFIXES = [',', '.', ';', ':', '—', '!', '?'];

export const QUOTES: QuoteItem[] = [
  {
    text: 'Simplicity is about subtracting the obvious and adding the meaningful. Good design is as little design as possible, executed with extraordinary care.',
    author: 'John Maeda & Dieter Rams',
  },
  {
    text: 'Motion is not decoration; it is spatial storytelling. Every transition should feel like a natural consequence of the user pressing into a responsive physical world.',
    author: 'Cadence Motion Manifesto',
  },
  {
    text: 'Speed comes from relaxation, not tension. When your hands stop fighting the keyboard, thoughts translate directly into light on glass without friction.',
    author: 'Atelier of Craft',
  },
  {
    text: 'Details are not the details. They make the design. The difference between ordinary software and unforgettable craft lives in every millisecond of response.',
    author: 'Charles Eames',
  },
  {
    text: 'We shape our tools, and thereafter our tools shape us. An instrument tuned with clarity invites flow state before you even realize you have begun.',
    author: 'Marshall McLuhan',
  },
  {
    text: 'Typography is what language looks like when given rhythm, proportion, and room to breathe. Every keystroke extends a silent choreography across the screen.',
    author: 'Ellen Lupton',
  },
];

export const CODE_SNIPPETS: CodeItem[] = [
  {
    language: 'TypeScript',
    title: 'Spring Interpolator',
    text: 'export function springStep(pos: number, target: number, vel: number, stiffness = 240, damping = 24) { const force = (target - pos) * stiffness; const accel = force - vel * damping; return { pos: pos + vel * 0.016, vel: vel + accel * 0.016 }; }',
  },
  {
    language: 'TypeScript',
    title: 'WPM Telemetry Stream',
    text: 'const computeVelocity = (chars: number, ms: number): number => { if (ms <= 0) return 0; const minutes = ms / 60000; return Math.round((chars / 5) / minutes); };',
  },
  {
    language: 'Rust',
    title: 'Ring Buffer Sampler',
    text: 'pub fn push_sample(&mut self, wpm: f32) -> f32 { self.samples.push_back(wpm); if self.samples.len() > 60 { self.samples.pop_front(); } self.samples.iter().sum::<f32>() / self.samples.len() as f32 }',
  },
  {
    language: 'Python',
    title: 'Keystroke Cadence Analyzer',
    text: 'def analyze_cadence(intervals: list[float]) -> dict[str, float]: mean = sum(intervals) / max(len(intervals), 1); variance = sum((x - mean) ** 2 for x in intervals) / max(len(intervals), 1); return {"mean_ms": round(mean, 2), "consistency": round(100 - variance ** 0.5, 1)}',
  },
];

export function generateWordSequence(
  count: number,
  options: { punctuation?: boolean; numbers?: boolean } = {}
): string {
  const { punctuation = false, numbers = false } = options;
  const words: string[] = [];
  let prev = '';

  for (let i = 0; i < count; i++) {
    if (numbers && i > 0 && Math.random() < 0.14) {
      const num = Math.floor(Math.random() * 980) + 10;
      words.push(String(num));
      prev = String(num);
      continue;
    }

    let candidate = WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
    let guard = 0;
    while (candidate === prev && guard < 8) {
      candidate = WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
      guard++;
    }
    prev = candidate;

    let word = candidate;
    if (punctuation) {
      if (i === 0 || (words[i - 1] && /[.!?]$/.test(words[i - 1]))) {
        word = word.charAt(0).toUpperCase() + word.slice(1);
      } else if (Math.random() < 0.18 && i < count - 1) {
        const mark = PUNCTUATION_SUFFIXES[Math.floor(Math.random() * PUNCTUATION_SUFFIXES.length)];
        if (mark === '—') {
          word = `${word} —`;
        } else {
          word = `${word}${mark}`;
        }
      }
      if (i === count - 1 && !/[.!?]$/.test(word)) {
        word = `${word}.`;
      }
    }

    words.push(word);
  }

  return words.join(' ');
}
