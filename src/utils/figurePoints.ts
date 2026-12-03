export interface FigurePoint {
  ox: number;
  oy: number;
  radius: number;
  colorIndex: number;
}

function samplePolyline(
  pts: [number, number][],
  stepsPerSeg: number,
  radius = 1.25
): FigurePoint[] {
  const out: FigurePoint[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    for (let s = 0; s < stepsPerSeg; s++) {
      const t = s / stepsPerSeg;
      out.push({
        ox: x0 + (x1 - x0) * t,
        oy: y0 + (y1 - y0) * t,
        radius,
        colorIndex: (i + s) % 3,
      });
    }
  }
  return out;
}

/** Origami Crane (soaring geometric bird) */
export function buildOrigamiCranePoints(scale = 1): FigurePoint[] {
  const outer: [number, number][] = [
    [-48, -12], // beak tip
    [-30, -22], // crown
    [-22, -16], // neck base
    [-6, -44], // upper wing apex
    [14, -10], // wing rear
    [48, -28], // tail tip
    [22, 6], // tail base
    [4, 24], // belly
    [-16, 12], // chest
    [-32, -8], // throat
    [-48, -12], // close beak
  ];
  const innerWing: [number, number][] = [
    [-18, -6],
    [18, -32], // far wing tip
    [14, -10],
    [-4, 10],
    [-18, -6],
  ];
  const foldRib: [number, number][] = [
    [-22, -16],
    [4, 24],
  ];

  const raw = [
    ...samplePolyline(outer, 6, 1.25),
    ...samplePolyline(innerWing, 5, 1.15),
    ...samplePolyline(foldRib, 5, 1.05),
  ];

  return raw.map((p) => ({
    ...p,
    ox: p.ox * scale,
    oy: p.oy * scale,
  }));
}

/** Parametric Butterfly / Moth */
export function buildButterflyPoints(scale = 1): FigurePoint[] {
  const out: FigurePoint[] = [];
  const total = 92;
  for (let i = 0; i < total; i++) {
    const t = (i / total) * Math.PI * 2;
    const r =
      Math.exp(Math.cos(t)) -
      2 * Math.cos(4 * t) -
      Math.pow(Math.sin(t / 12), 5);
    // Rotate upright (-90deg from classic polar orientation -> x = sin(t)*r, y = -cos(t)*r)
    const x = Math.sin(t) * r * 14.5 * scale;
    const y = -Math.cos(t) * r * 14.5 * scale;
    out.push({
      ox: x,
      oy: y,
      radius: i % 3 === 0 ? 1.45 : 1.15,
      colorIndex: i % 3,
    });
  }
  // Body spine + antennae
  for (let i = -3; i <= 3; i++) {
    out.push({
      ox: 0,
      oy: i * 4.5 * scale,
      radius: 1.35,
      colorIndex: 0,
    });
  }
  out.push(
    { ox: -5 * scale, oy: -20 * scale, radius: 1.1, colorIndex: 1 },
    { ox: -10 * scale, oy: -27 * scale, radius: 1.25, colorIndex: 2 },
    { ox: 5 * scale, oy: -20 * scale, radius: 1.1, colorIndex: 1 },
    { ox: 10 * scale, oy: -27 * scale, radius: 1.25, colorIndex: 2 }
  );
  return out;
}

/** Ringed Planet (Saturn + Tilted Orbital Ring) */
export function buildSaturnPoints(scale = 1): FigurePoint[] {
  const out: FigurePoint[] = [];
  const rPlanet = 20 * scale;

  // Planet sphere ring + subtle latitude bands
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    out.push({
      ox: Math.cos(a) * rPlanet,
      oy: Math.sin(a) * rPlanet,
      radius: 1.25,
      colorIndex: i % 3,
    });
  }
  for (let i = -2; i <= 2; i++) {
    const y = i * 5.2 * scale;
    const halfW = Math.sqrt(Math.max(0, rPlanet * rPlanet - y * y)) * 0.72;
    for (let s = -2; s <= 2; s++) {
      out.push({
        ox: (s / 2.4) * halfW,
        oy: y,
        radius: 0.95,
        colorIndex: Math.abs(i + s) % 3,
      });
    }
  }

  // Tilted ring ellipse (-24 deg)
  const tilt = -0.42;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const rx = 46 * scale;
  const ry = 12.5 * scale;

  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const ex = Math.cos(a) * rx;
    const ey = Math.sin(a) * ry;
    // Hide the rear segment directly behind planet sphere
    if (Math.sin(a) < 0 && Math.hypot(ex, ey) < rPlanet * 0.95) continue;
    out.push({
      ox: ex * cosT - ey * sinT,
      oy: ex * sinT + ey * cosT,
      radius: i % 2 === 0 ? 1.3 : 1.0,
      colorIndex: (i + 1) % 3,
    });
  }

  // Two tiny orbital moons
  out.push(
    { ox: -36 * scale, oy: -24 * scale, radius: 1.4, colorIndex: 2 },
    { ox: 38 * scale, oy: 20 * scale, radius: 1.15, colorIndex: 1 }
  );

  return out;
}

/** Geometric 8-Petal Lotus / Celestial Rose */
export function buildLotusPoints(scale = 1): FigurePoint[] {
  const out: FigurePoint[] = [];
  const total = 88;
  for (let i = 0; i < total; i++) {
    const t = (i / total) * Math.PI * 2;
    const r = (14 + 26 * Math.abs(Math.cos(2 * t))) * scale;
    out.push({
      ox: Math.cos(t) * r,
      oy: Math.sin(t) * r,
      radius: i % 3 === 0 ? 1.4 : 1.1,
      colorIndex: i % 3,
    });
  }
  // Inner spiral seed dots
  for (let i = 0; i < 16; i++) {
    const a = i * 2.39996; // golden angle
    const rr = Math.sqrt(i / 16) * 11 * scale;
    out.push({
      ox: Math.cos(a) * rr,
      oy: Math.sin(a) * rr,
      radius: 1.1,
      colorIndex: i % 3,
    });
  }
  return out;
}
