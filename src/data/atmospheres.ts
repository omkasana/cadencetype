export type ShaderKind =
  | 'mesh'
  | 'godrays'
  | 'grain'
  | 'neuro'
  | 'warp'
  | 'dotorbit';

export type ColorMode = 'dark' | 'light';

export interface AtmospherePalette {
  accent: string;
  accentSoft: string;
  caretColor: string;
  caretGlow: string;
  swatch: [string, string, string];
  colors: string[];
  colorBack: string;
  colorMid?: string;
  colorFront?: string;
  colorBloom?: string;
}

export interface AtmosphereTheme {
  id: string;
  name: string;
  subtitle: string;
  shader: ShaderKind;
  dark: AtmospherePalette;
  light: AtmospherePalette;
}

export const ATMOSPHERES: AtmosphereTheme[] = [
  {
    id: 'velvet',
    name: 'Velvet Grain',
    subtitle: 'Tactile Analog Noise',
    shader: 'grain',
    dark: {
      accent: '#fb7185',
      accentSoft: 'rgba(251, 113, 133, 0.22)',
      caretColor: '#fecdd3',
      caretGlow: 'rgba(251, 113, 133, 0.78)',
      swatch: ['#e11d48', '#f97316', '#7c3aed'],
      colors: ['#881337', '#f43f5e', '#f59e0b', '#6d28d9'],
      colorBack: '#09050a',
    },
    light: {
      accent: '#e11d48',
      accentSoft: 'rgba(225, 29, 72, 0.14)',
      caretColor: '#be123c',
      caretGlow: 'rgba(225, 29, 72, 0.45)',
      swatch: ['#fb7185', '#fdba74', '#c4b5fd'],
      colors: ['#fda4af', '#fdba74', '#ddd6fe', '#fecdd3'],
      colorBack: '#fcf7f9',
    },
  },
  {
    id: 'solaris',
    name: 'Solaris Bloom',
    subtitle: 'Volumetric God Rays',
    shader: 'godrays',
    dark: {
      accent: '#a78bfa',
      accentSoft: 'rgba(167, 139, 250, 0.22)',
      caretColor: '#e9d5ff',
      caretGlow: 'rgba(167, 139, 250, 0.78)',
      swatch: ['#7c3aed', '#38bdf8', '#f59e0b'],
      colors: ['#7c3aed99', '#2563ebcc', '#38bdf8dd', '#f59e0b88'],
      colorBack: '#06060b',
      colorBloom: '#8b5cf6',
    },
    light: {
      accent: '#6d28d9',
      accentSoft: 'rgba(109, 40, 217, 0.13)',
      caretColor: '#5b21b6',
      caretGlow: 'rgba(109, 40, 217, 0.42)',
      swatch: ['#a78bfa', '#38bdf8', '#fbbf24'],
      colors: ['#c4b5fdcc', '#7dd3fccc', '#fde68abb', '#f9a8d4aa'],
      colorBack: '#f9f7ff',
      colorBloom: '#a78bfa',
    },
  },
  {
    id: 'prism',
    name: 'Prism Mesh',
    subtitle: 'Fluid WebGL Mesh',
    shader: 'mesh',
    dark: {
      accent: '#38bdf8',
      accentSoft: 'rgba(56, 189, 248, 0.22)',
      caretColor: '#bae6fd',
      caretGlow: 'rgba(56, 189, 248, 0.78)',
      swatch: ['#2563eb', '#ec4899', '#14b8a6'],
      colors: ['#1d1160', '#2563eb', '#d946ef', '#06b6d4'],
      colorBack: '#060712',
    },
    light: {
      accent: '#0284c7',
      accentSoft: 'rgba(2, 132, 199, 0.14)',
      caretColor: '#0369a1',
      caretGlow: 'rgba(2, 132, 199, 0.42)',
      swatch: ['#60a5fa', '#f472b6', '#2dd4bf'],
      colors: ['#f5f7ff', '#bae6fd', '#fbcfe8', '#c7d2fe', '#a7f3d0'],
      colorBack: '#f5f8ff',
    },
  },
  {
    id: 'neuro',
    name: 'Neuro Pulse',
    subtitle: 'Fractal Neural Web',
    shader: 'neuro',
    dark: {
      accent: '#2dd4bf',
      accentSoft: 'rgba(45, 212, 191, 0.22)',
      caretColor: '#99f6e4',
      caretGlow: 'rgba(45, 212, 191, 0.78)',
      swatch: ['#0d9488', '#38bdf8', '#818cf8'],
      colors: ['#2dd4bf', '#38bdf8', '#6366f1'],
      colorBack: '#05090e',
      colorMid: '#0ea5e9',
      colorFront: '#ccfbf1',
    },
    light: {
      accent: '#0d9488',
      accentSoft: 'rgba(13, 148, 136, 0.14)',
      caretColor: '#0f766e',
      caretGlow: 'rgba(13, 148, 136, 0.4)',
      swatch: ['#2dd4bf', '#38bdf8', '#a5b4fc'],
      colors: ['#14b8a6', '#38bdf8', '#818cf8'],
      colorBack: '#f3fbfa',
      colorMid: '#99f6e4',
      colorFront: '#e0f2fe',
    },
  },
  {
    id: 'warp',
    name: 'Liquid Warp',
    subtitle: 'Chromatic Distortion',
    shader: 'warp',
    dark: {
      accent: '#f472b6',
      accentSoft: 'rgba(244, 114, 182, 0.22)',
      caretColor: '#fbcfe8',
      caretGlow: 'rgba(244, 114, 182, 0.78)',
      swatch: ['#7e22ce', '#ec4899', '#22d3ee'],
      colors: ['#1e1b4b', '#7e22ce', '#ec4899', '#06b6d4'],
      colorBack: '#07060d',
    },
    light: {
      accent: '#db2777',
      accentSoft: 'rgba(219, 39, 119, 0.13)',
      caretColor: '#be185d',
      caretGlow: 'rgba(219, 39, 119, 0.42)',
      swatch: ['#c084fc', '#f472b6', '#67e8f9'],
      colors: ['#f8f5ff', '#ddd6fe', '#fbcfe8', '#cffafe'],
      colorBack: '#faf6ff',
    },
  },
  {
    id: 'orbital',
    name: 'Orbital Field',
    subtitle: 'Harmonic Dot Matrix',
    shader: 'dotorbit',
    dark: {
      accent: '#fbbf24',
      accentSoft: 'rgba(251, 191, 36, 0.22)',
      caretColor: '#fde68a',
      caretGlow: 'rgba(251, 191, 36, 0.78)',
      swatch: ['#f59e0b', '#ec4899', '#3b82f6'],
      colors: ['#f59e0b', '#ec4899', '#3b82f6', '#10b981'],
      colorBack: '#07070c',
    },
    light: {
      accent: '#d97706',
      accentSoft: 'rgba(217, 119, 6, 0.14)',
      caretColor: '#b45309',
      caretGlow: 'rgba(217, 119, 6, 0.42)',
      swatch: ['#f59e0b', '#ec4899', '#3b82f6'],
      colors: ['#fbbf24', '#f472b6', '#60a5fa', '#34d399'],
      colorBack: '#f9f8f6',
    },
  },
];
