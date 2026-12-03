import React, { Component, type ReactNode } from 'react';
import {
  DotOrbit,
  GodRays,
  GrainGradient,
  MeshGradient,
  NeuroNoise,
  Warp,
} from '@paper-design/shaders-react';
import { AnimatePresence, motion } from 'motion/react';
import type { AtmosphereTheme, ColorMode } from '../data/atmospheres';

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ShaderErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface ShaderStageProps {
  theme: AtmosphereTheme;
  colorMode: ColorMode;
  liveWpm: number;
  isTyping: boolean;
  zenMode: boolean;
}

export const ShaderStage: React.FC<ShaderStageProps> = ({
  theme,
  colorMode,
  liveWpm,
  isTyping,
  zenMode,
}) => {
  const palette = theme[colorMode];
  const isLight = colorMode === 'light';

  // Subtle velocity boost: smoothly increases shader vitality with WPM without distracting
  const velocityBoost = Math.min(1, liveWpm / 130);
  const dynamicSpeed = isTyping ? 0.24 + velocityBoost * 0.42 : 0.18;

  const fallbackGradient = (
    <div
      className="absolute inset-0 transition-all duration-700"
      style={{
        background: isLight
          ? `radial-gradient(circle at 22% 24%, ${palette.swatch[0]}55, transparent 52%), radial-gradient(circle at 78% 72%, ${palette.swatch[1]}55, transparent 54%), radial-gradient(circle at 52% 48%, ${palette.swatch[2]}44, ${palette.colorBack} 78%)`
          : `radial-gradient(circle at 22% 24%, ${palette.swatch[0]}55, transparent 52%), radial-gradient(circle at 78% 72%, ${palette.swatch[1]}44, transparent 54%), radial-gradient(circle at 52% 48%, ${palette.swatch[2]}30, #06060b 78%)`,
      }}
    />
  );

  const renderShader = () => {
    const commonStyle: React.CSSProperties = {
      width: '100%',
      height: '100%',
      display: 'block',
    };

    switch (theme.shader) {
      case 'godrays':
        return (
          <GodRays
            colors={palette.colors}
            colorBack={palette.colorBack}
            colorBloom={palette.colorBloom ?? palette.accent}
            bloom={isLight ? 0.22 + velocityBoost * 0.15 : 0.34 + velocityBoost * 0.22}
            intensity={isLight ? 0.56 + velocityBoost * 0.14 : 0.68 + velocityBoost * 0.16}
            density={0.36}
            spotty={0.32}
            midSize={0.55}
            midIntensity={isLight ? 0.3 + velocityBoost * 0.14 : 0.42 + velocityBoost * 0.18}
            speed={dynamicSpeed}
            offsetY={-0.18}
            fit="cover"
            style={commonStyle}
          />
        );
      case 'mesh':
        return (
          <MeshGradient
            colors={palette.colors}
            distortion={0.78 + velocityBoost * 0.22}
            swirl={0.62 + velocityBoost * 0.25}
            grainMixer={0.14}
            grainOverlay={isLight ? 0.04 : 0.08}
            speed={dynamicSpeed}
            fit="cover"
            style={commonStyle}
          />
        );
      case 'grain':
        return (
          <GrainGradient
            colors={palette.colors}
            colorBack={palette.colorBack}
            softness={isLight ? 0.8 : 0.72}
            intensity={isLight ? 0.42 + velocityBoost * 0.15 : 0.48 + velocityBoost * 0.18}
            noise={isLight ? 0.24 : 0.36}
            shape="wave"
            speed={dynamicSpeed}
            fit="cover"
            style={commonStyle}
          />
        );
      case 'neuro':
        return (
          <NeuroNoise
            colorFront={palette.colorFront ?? (isLight ? '#e0f2fe' : '#ffffff')}
            colorMid={palette.colorMid ?? palette.accent}
            colorBack={palette.colorBack}
            brightness={isLight ? 0.18 + velocityBoost * 0.06 : 0.14 + velocityBoost * 0.08}
            contrast={isLight ? 0.28 : 0.42}
            speed={dynamicSpeed * 1.4}
            scale={1.15}
            fit="cover"
            style={commonStyle}
          />
        );
      case 'warp':
        return (
          <Warp
            colors={palette.colors}
            proportion={0.48}
            softness={0.85}
            distortion={0.35 + velocityBoost * 0.2}
            swirl={0.75 + velocityBoost * 0.25}
            swirlIterations={6}
            shape="edge"
            shapeScale={0.55}
            speed={dynamicSpeed * 1.1}
            fit="cover"
            style={commonStyle}
          />
        );
      case 'dotorbit':
        return (
          <DotOrbit
            colors={palette.colors}
            colorBack={palette.colorBack}
            size={0.58}
            sizeRange={0.35}
            spreading={0.75 + velocityBoost * 0.22}
            stepsPerColor={2}
            scale={0.75}
            speed={dynamicSpeed * 1.35}
            fit="cover"
            style={commonStyle}
          />
        );
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-500"
      style={{ backgroundColor: palette.colorBack }}
    >
      <ShaderErrorBoundary fallback={fallbackGradient}>
        <AnimatePresence>
          <motion.div
            key={`${theme.id}-${colorMode}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: zenMode ? 0.65 : isLight ? 0.94 : 0.9 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            {renderShader()}
          </motion.div>
        </AnimatePresence>
      </ShaderErrorBoundary>

      {/* Atmospheric contrast scrim & center radial halo */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 76% 66% at 50% 48%, rgba(255, 255, 255, 0.28) 0%, rgba(250, 250, 254, 0.48) 65%, rgba(246, 247, 252, 0.72) 100%)'
            : 'radial-gradient(ellipse 75% 65% at 50% 48%, rgba(6, 6, 11, 0.34) 0%, rgba(6, 6, 11, 0.72) 62%, rgba(5, 5, 9, 0.92) 100%)',
          opacity: zenMode ? 1 : 0.88,
        }}
      />

      {/* Precision architectural grid masked softly toward center */}
      <div
        className="bg-architectural-grid absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: zenMode ? 0.22 : isLight ? 0.52 : 0.45,
          maskImage:
            'radial-gradient(ellipse 80% 70% at 50% 50%, rgba(0,0,0,0.85) 20%, transparent 90%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 70% at 50% 50%, rgba(0,0,0,0.85) 20%, transparent 90%)',
        }}
      />

      {/* Fine analog grain */}
      <div
        className={`bg-fine-noise absolute inset-0 ${
          isLight ? 'opacity-35 mix-blend-multiply' : 'opacity-60 mix-blend-overlay'
        }`}
      />
    </div>
  );
};
