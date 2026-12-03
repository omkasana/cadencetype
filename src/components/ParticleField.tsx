import React, { useEffect, useRef } from 'react';
import type { AtmosphereTheme, ColorMode } from '../data/atmospheres';
import {
  buildButterflyPoints,
  buildLotusPoints,
  buildOrigamiCranePoints,
  buildSaturnPoints,
  type FigurePoint,
} from '../utils/figurePoints';

interface ParticleFieldProps {
  theme: AtmosphereTheme;
  colorMode: ColorMode;
  zenMode: boolean;
}

interface MicroDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  colorIndex: number;
  alpha: number;
  phase: number;
  speedMul: number;
}

interface FigureDot {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  colorIndex: number;
  scatterAngle: number;
  scatterSpeed: number;
  phase: number;
}

interface DottedFigure {
  id: string;
  anchorX: number;
  anchorY: number;
  hoverRadius: number;
  scattered: boolean;
  minWidth: number;
  dots: FigureDot[];
  getAnchor: (w: number, h: number) => { x: number; y: number };
}

interface TapRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

function createFigure(
  id: string,
  template: FigurePoint[],
  minWidth: number,
  hoverRadius: number,
  getAnchor: (w: number, h: number) => { x: number; y: number },
  w: number,
  h: number
): DottedFigure {
  const { x: ax, y: ay } = getAnchor(w, h);
  return {
    id,
    anchorX: ax,
    anchorY: ay,
    hoverRadius,
    scattered: false,
    minWidth,
    getAnchor,
    dots: template.map((pt, idx) => ({
      ox: pt.ox,
      oy: pt.oy,
      x: ax + pt.ox,
      y: ay + pt.oy,
      vx: 0,
      vy: 0,
      radius: pt.radius,
      colorIndex: pt.colorIndex,
      scatterAngle: Math.atan2(pt.oy, pt.ox) + ((idx % 5) - 2) * 0.35,
      scatterSpeed: 130 + (idx % 7) * 34,
      phase: idx * 0.27,
    })),
  };
}

export const ParticleField: React.FC<ParticleFieldProps> = ({
  theme,
  colorMode,
  zenMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  const colorModeRef = useRef(colorMode);
  const zenModeRef = useRef(zenMode);

  themeRef.current = theme;
  colorModeRef.current = colorMode;
  zenModeRef.current = zenMode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const figures: DottedFigure[] = [
      createFigure(
        'crane',
        buildOrigamiCranePoints(1.08),
        1120,
        78,
        (w, h) => ({
          x: Math.max(76, (w - 920) / 4),
          y: h * 0.43,
        }),
        width,
        height
      ),
      createFigure(
        'butterfly',
        buildButterflyPoints(1.06),
        1120,
        78,
        (w, h) => ({
          x: w - Math.max(76, (w - 920) / 4),
          y: h * 0.43,
        }),
        width,
        height
      ),
      createFigure(
        'saturn',
        buildSaturnPoints(1.05),
        960,
        74,
        (w, h) => ({
          x: Math.max(88, (w - 740) / 4),
          y: h * 0.78,
        }),
        width,
        height
      ),
      createFigure(
        'lotus',
        buildLotusPoints(1.05),
        960,
        74,
        (w, h) => ({
          x: w - Math.max(88, (w - 740) / 4),
          y: h * 0.78,
        }),
        width,
        height
      ),
    ];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (const fig of figures) {
        const nextAnchor = fig.getAnchor(width, height);
        const dx = nextAnchor.x - fig.anchorX;
        const dy = nextAnchor.y - fig.anchorY;
        fig.anchorX = nextAnchor.x;
        fig.anchorY = nextAnchor.y;
        for (const d of fig.dots) {
          d.x += dx;
          d.y += dy;
        }
      }
    };

    resize();

    // Dense layer of super-fine micro-dotted particles across the canvas
    const microCount = Math.max(150, Math.min(240, Math.round((width * height) / 6200)));
    const microDots: MicroDot[] = Array.from({ length: microCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 14,
      vy: (Math.random() - 0.5) * 14,
      baseRadius: 0.6 + Math.random() * 0.9,
      colorIndex: i % 3,
      alpha: 0.25 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      speedMul: 0.65 + Math.random() * 0.7,
    }));

    const ripples: TapRipple[] = [];

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      active: false,
      lastMoveTime: 0,
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(8, now - pointer.lastMoveTime);
      if (pointer.active) {
        const rawVx = ((e.clientX - pointer.x) / dt) * 16;
        const rawVy = ((e.clientY - pointer.y) / dt) * 16;
        pointer.vx = pointer.vx * 0.45 + Math.max(-28, Math.min(28, rawVx)) * 0.55;
        pointer.vy = pointer.vy * 0.45 + Math.max(-28, Math.min(28, rawVy)) * 0.55;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.lastMoveTime = now;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reduceMotion) return;
      const tapX = e.clientX;
      const tapY = e.clientY;

      pointer.x = tapX;
      pointer.y = tapY;
      pointer.active = true;
      pointer.lastMoveTime = performance.now();

      ripples.push({
        x: tapX,
        y: tapY,
        radius: 6,
        maxRadius: 270,
        alpha: 0.72,
      });

      // Bounce ambient micro-dots off tap origin
      const blastRadius = 240;
      for (let i = 0; i < microDots.length; i++) {
        const p = microDots[i];
        const dx = p.x - tapX;
        const dy = p.y - tapY;
        const distSq = dx * dx + dy * dy;
        if (distSq < blastRadius * blastRadius) {
          const dist = Math.max(8, Math.sqrt(distSq));
          const falloff = Math.pow(1 - dist / blastRadius, 1.35);
          const nx = dx / dist;
          const ny = dy / dist;
          const tangentSign = (i % 2 === 0 ? 1 : -1) * 0.25;
          const impulse = 275 * falloff + 70 * falloff;
          p.vx += (nx - ny * tangentSign) * impulse;
          p.vy += (ny + nx * tangentSign) * impulse;
        }
      }

      // Also bounce nearby figure dots outward before they spring back
      for (const fig of figures) {
        if (width < fig.minWidth) continue;
        for (const d of fig.dots) {
          const dx = d.x - tapX;
          const dy = d.y - tapY;
          const dist = Math.hypot(dx, dy);
          if (dist < 210 && dist > 2) {
            const falloff = Math.pow(1 - dist / 210, 1.25);
            d.vx += (dx / dist) * 290 * falloff;
            d.vy += (dy / dist) * 290 * falloff;
          }
        }
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1;

      const mode = colorModeRef.current;
      const pal = themeRef.current[mode];
      const isLight = mode === 'light';
      const dimMul = zenModeRef.current ? 0.45 : 1;
      const colors = [pal.swatch[0], pal.swatch[1], pal.swatch[2]];

      if (now - pointer.lastMoveTime > 65) {
        pointer.vx *= 0.88;
        pointer.vy *= 0.88;
      }

      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
      const flowRadius = 165;
      const tSec = now * 0.001;

      // 1. Expanding tap shockwave ripples
      if (!reduceMotion) {
        for (let r = ripples.length - 1; r >= 0; r--) {
          const rip = ripples[r];
          rip.radius += (480 - rip.radius * 0.9) * dt;
          rip.alpha = Math.max(0, 0.72 * (1 - rip.radius / rip.maxRadius));

          for (let i = 0; i < microDots.length; i++) {
            const p = microDots[i];
            const dx = p.x - rip.x;
            const dy = p.y - rip.y;
            const dist = Math.hypot(dx, dy);
            if (Math.abs(dist - rip.radius) < 20 && dist > 4) {
              const push = (1 - rip.radius / rip.maxRadius) * 185 * dt;
              p.vx += (dx / dist) * push;
              p.vy += (dy / dist) * push;
            }
          }

          if (rip.alpha > 0.015 && rip.radius < rip.maxRadius) {
            ctx.beginPath();
            ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
            ctx.strokeStyle = pal.accent;
            ctx.globalAlpha = rip.alpha * (isLight ? 0.5 : 0.62) * dimMul;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          if (rip.radius >= rip.maxRadius) {
            ripples.splice(r, 1);
          }
        }
      }

      ctx.save();
      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

      // 2. Tiny micro-dotted stardust particles
      for (let i = 0; i < microDots.length; i++) {
        const p = microDots[i];

        if (!reduceMotion) {
          const angle =
            Math.sin(p.x * 0.0048 + tSec * 0.45 + p.phase) +
            Math.cos(p.y * 0.0048 - tSec * 0.35);
          p.vx += Math.cos(angle) * 16 * p.speedMul * dt;
          p.vy += Math.sin(angle) * 16 * p.speedMul * dt;

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < flowRadius * flowRadius && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist;
              const ny = dy / dist;
              const influence = 1 - dist / flowRadius;

              const swirlSign = i % 2 === 0 ? 1 : -1;
              const repel = influence * influence * (145 + pointerSpeed * 14);
              const swirl = influence * (75 + pointerSpeed * 18) * swirlSign;

              p.vx += (nx * repel + -ny * swirl + pointer.vx * influence * 5.0) * dt;
              p.vy += (ny * repel + nx * swirl + pointer.vy * influence * 5.0) * dt;
            }
          }

          const drag = Math.pow(0.18, dt);
          p.vx *= drag;
          p.vy *= drag;

          const speed = Math.hypot(p.vx, p.vy);
          if (speed > 440) {
            p.vx = (p.vx / speed) * 440;
            p.vy = (p.vy / speed) * 440;
          }

          p.x += p.vx * dt;
          p.y += p.vy * dt;

          const pad = p.baseRadius + 2;
          if (p.x < pad) {
            p.x = pad;
            p.vx = Math.abs(p.vx) * 0.85;
          } else if (p.x > width - pad) {
            p.x = width - pad;
            p.vx = -Math.abs(p.vx) * 0.85;
          }
          if (p.y < pad) {
            p.y = pad;
            p.vy = Math.abs(p.vy) * 0.85;
          } else if (p.y > height - pad) {
            p.y = height - pad;
            p.vy = -Math.abs(p.vy) * 0.85;
          }
        }

        const speedRatio = Math.min(1, Math.hypot(p.vx, p.vy) / 220);
        const radius = p.baseRadius * (1 + speedRatio * 0.35);
        const color = colors[p.colorIndex];
        const alpha = Math.min(
          0.9,
          (p.alpha + speedRatio * 0.3) * dimMul * (isLight ? 0.65 : 0.8)
        );

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        ctx.fill();

        if (pointer.active && !reduceMotion && i % 2 === 0) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 105) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.strokeStyle = pal.accent;
            ctx.globalAlpha = (1 - dist / 105) * (isLight ? 0.12 : 0.18) * dimMul;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      // 3. Interactive Dotted Figures (fall apart on hover, spring back on hover-off)
      for (const fig of figures) {
        if (width < fig.minWidth) continue;

        const hovered =
          !reduceMotion &&
          pointer.active &&
          Math.hypot(pointer.x - fig.anchorX, pointer.y - fig.anchorY) < fig.hoverRadius;

        // Initial scatter impulse right when cursor enters figure radius
        if (hovered && !fig.scattered) {
          fig.scattered = true;
          for (const d of fig.dots) {
            d.vx +=
              Math.cos(d.scatterAngle) * d.scatterSpeed +
              pointer.vx * 4.5 +
              (Math.random() - 0.5) * 65;
            d.vy +=
              Math.sin(d.scatterAngle) * d.scatterSpeed +
              pointer.vy * 4.5 +
              (Math.random() - 0.5) * 65;
          }
        } else if (!hovered && fig.scattered) {
          fig.scattered = false;
        }

        // Subtle organic idle float on the whole figure anchor
        const breathX = reduceMotion ? 0 : Math.sin(tSec * 0.9 + fig.anchorX * 0.01) * 2.2;
        const breathY = reduceMotion ? 0 : Math.cos(tSec * 1.1 + fig.anchorY * 0.01) * 2.6;

        for (let i = 0; i < fig.dots.length; i++) {
          const d = fig.dots[i];
          const homeX = fig.anchorX + d.ox + breathX;
          const homeY = fig.anchorY + d.oy + breathY;

          if (!reduceMotion) {
            if (fig.scattered) {
              // Hovered: release home lock and let dots fall apart, swirl & scatter around pointer
              const dx = d.x - pointer.x;
              const dy = d.y - pointer.y;
              const dist = Math.max(8, Math.hypot(dx, dy));
              if (dist < 130) {
                const push = ((130 - dist) / 130) * 260;
                d.vx += (dx / dist) * push * dt;
                d.vy += (dy / dist) * push * dt;
              }
              // Gentle loose drift + gravity/swirl so dots disperse visibly
              d.vx += (Math.cos(tSec * 2.4 + d.phase) * 55 + pointer.vx * 1.5) * dt;
              d.vy += (Math.sin(tSec * 2.1 + d.phase) * 55 + 32 + pointer.vy * 1.5) * dt;

              // Loose tether keeps dispersed cloud from leaving screen permanently
              d.vx += (homeX - d.x) * 0.55 * dt;
              d.vy += (homeY - d.y) * 0.55 * dt;

              const scatterDrag = Math.pow(0.14, dt);
              d.vx *= scatterDrag;
              d.vy *= scatterDrag;
            } else {
              // Hover-off: spring cleanly back to exact figure phase & shape
              const springK = 36;
              d.vx += (homeX - d.x) * springK * dt;
              d.vy += (homeY - d.y) * springK * dt;

              const restoreDrag = Math.pow(0.008, dt);
              d.vx *= restoreDrag;
              d.vy *= restoreDrag;
            }

            d.x += d.vx * dt;
            d.y += d.vy * dt;
          } else {
            d.x = homeX;
            d.y = homeY;
          }

          const color = colors[d.colorIndex];
          const figAlpha = (fig.scattered ? 0.58 : 0.84) * dimMul * (isLight ? 0.78 : 0.92);

          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = figAlpha;
          ctx.fill();
        }
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2]"
    />
  );
};
