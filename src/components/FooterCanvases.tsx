'use client';

import { useEffect, useMemo, useRef } from 'react';

type ThemeMode = 'light' | 'dark';

function detectTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  if (root.classList.contains('dark') || root.dataset.theme === 'dark') {
    return 'dark';
  }
  return 'light';
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

export interface PondCanvasProps {
  className?: string;
  weather?: string;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  speed: number;
}

interface LilyPad {
  rx: number;
  ry: number;
  radius: number;
  notchAngle: number;
  driftPhase: number;
  hasLotus: boolean;
  lotusScale: number;
  lotusHue: number;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

const POND_THEMES: Record<
  ThemeMode,
  {
    waterTop: string;
    waterBottom: string;
    ripple: string;
    padFill: string;
    padStroke: string;
    padVein: string;
    rockFill: string;
    rockHighlight: string;
    lotusOuter: string;
    lotusInner: string;
    lotusCenter: string;
    firefly: string;
    fireflyGlow: string;
    fireflyAlpha: number;
  }
> = {
  light: {
    waterTop: 'rgba(245, 245, 245, 0)',
    waterBottom: 'rgba(229, 229, 229, 0.55)',
    ripple: 'rgba(64, 64, 64, ',
    padFill: '#78a885',
    padStroke: '#4c7959',
    padVein: 'rgba(216, 240, 220, 0.35)',
    rockFill: '#8b9094',
    rockHighlight: '#b2b7bb',
    lotusOuter: '#f5b8c8',
    lotusInner: '#fce2ea',
    lotusCenter: '#f5c85c',
    firefly: '#f6d66b',
    fireflyGlow: 'rgba(246, 214, 107, 0.35)',
    fireflyAlpha: 0,
  },
  dark: {
    waterTop: 'rgba(10, 10, 10, 0)',
    waterBottom: 'rgba(26, 26, 26, 0.78)',
    ripple: 'rgba(163, 163, 163, ',
    padFill: '#22453b',
    padStroke: '#386b5c',
    padVein: 'rgba(110, 175, 148, 0.25)',
    rockFill: '#2b3238',
    rockHighlight: '#434d56',
    lotusOuter: '#b86882',
    lotusInner: '#dfa3b6',
    lotusCenter: '#e5b94c',
    firefly: '#fde68a',
    fireflyGlow: 'rgba(253, 230, 138, 0.55)',
    fireflyAlpha: 0.9,
  },
};

export function PondCanvas({ className = '', weather }: PondCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let theme: ThemeMode = detectTheme();
    const reducedMotionQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    let width = canvas.clientWidth || 800;
    let height = canvas.clientHeight || 360;
    let rafId = 0;
    let isVisible = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let ambientTimer = 0;

    const rng = mulberry32(4219);
    const pads: LilyPad[] = [
      { rx: 0.16, ry: 0.72, radius: 28, notchAngle: 0.4, driftPhase: 0.2, hasLotus: true, lotusScale: 0.95, lotusHue: 0 },
      { rx: 0.22, ry: 0.78, radius: 20, notchAngle: 2.3, driftPhase: 1.4, hasLotus: false, lotusScale: 0, lotusHue: 0 },
      { rx: 0.46, ry: 0.81, radius: 24, notchAngle: 4.1, driftPhase: 2.7, hasLotus: false, lotusScale: 0, lotusHue: 0 },
      { rx: 0.68, ry: 0.73, radius: 31, notchAngle: 1.1, driftPhase: 0.8, hasLotus: true, lotusScale: 1.05, lotusHue: 1 },
      { rx: 0.74, ry: 0.82, radius: 18, notchAngle: 3.6, driftPhase: 3.1, hasLotus: false, lotusScale: 0, lotusHue: 0 },
      { rx: 0.85, ry: 0.76, radius: 23, notchAngle: 5.2, driftPhase: 4.2, hasLotus: false, lotusScale: 0, lotusHue: 0 },
    ];

    const fireflies: Firefly[] = Array.from({ length: 18 }, () => ({
      x: rng(),
      y: 0.15 + rng() * 0.72,
      vx: (rng() - 0.5) * 0.028,
      vy: (rng() - 0.5) * 0.018,
      phase: rng() * Math.PI * 2,
      size: 1.4 + rng() * 1.6,
    }));

    const ripples: Ripple[] = [];

    const spawnRipple = (x: number, y: number, maxR = 54) => {
      if (ripples.length > 24) ripples.shift();
      ripples.push({
        x,
        y,
        r: 4,
        maxR,
        alpha: 0.55,
        speed: 26 + Math.random() * 18,
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width || canvas.clientWidth || 800);
      height = Math.max(1, rect.height || canvas.clientHeight || 360);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawRock = (palette: (typeof POND_THEMES)['light']) => {
      const rx = width * 0.34;
      const ry = height * 0.84;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.fillStyle = palette.rockFill;
      ctx.beginPath();
      ctx.moveTo(-38, 12);
      ctx.quadraticCurveTo(-34, -14, -8, -18);
      ctx.quadraticCurveTo(22, -20, 38, 6);
      ctx.quadraticCurveTo(32, 18, -4, 17);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = palette.rockHighlight;
      ctx.beginPath();
      ctx.ellipse(-6, -8, 16, 6, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawPad = (
      pad: LilyPad,
      t: number,
      palette: (typeof POND_THEMES)['light']
    ) => {
      const cx = pad.rx * width + Math.sin(t * 0.7 + pad.driftPhase) * 3;
      const cy = pad.ry * height + Math.cos(t * 0.55 + pad.driftPhase) * 1.5;
      const rx = pad.radius;
      const ry = pad.radius * 0.48;
      const start = pad.notchAngle + 0.22;
      const end = pad.notchAngle + Math.PI * 2 - 0.22;

      ctx.save();
      ctx.translate(cx, cy);

      ctx.fillStyle = palette.padFill;
      ctx.strokeStyle = palette.padStroke;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.ellipse(0, 0, rx, ry, 0, start, end);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle radial veins
      ctx.strokeStyle = palette.padVein;
      ctx.lineWidth = 0.8;
      for (let i = 1; i <= 4; i++) {
        const ang = start + ((end - start) * i) / 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * rx * 0.72, Math.sin(ang) * ry * 0.72);
        ctx.stroke();
      }

      if (pad.hasLotus) {
        const s = pad.lotusScale;
        ctx.save();
        ctx.translate(0, -4);
        ctx.scale(s, s);
        const petalAngles = [-0.75, -0.35, 0, 0.35, 0.75];
        for (const a of petalAngles) {
          ctx.save();
          ctx.rotate(a);
          ctx.fillStyle =
            Math.abs(a) > 0.4 ? palette.lotusOuter : palette.lotusInner;
          ctx.beginPath();
          ctx.ellipse(0, -7, 4.2, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = palette.lotusCenter;
        ctx.beginPath();
        ctx.arc(0, -4, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const reduced = reducedMotionQuery.matches;
      const dt = reduced ? 0 : Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const palette = POND_THEMES[theme];

      ctx.clearRect(0, 0, width, height);

      // Pond water gradient in lower portion
      const waterGrad = ctx.createLinearGradient(0, height * 0.45, 0, height);
      waterGrad.addColorStop(0, palette.waterTop);
      waterGrad.addColorStop(1, palette.waterBottom);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, height * 0.45, width, height * 0.55);

      // Ambient gentle ripples
      if (!reduced) {
        ambientTimer += dt;
        const interval = weather === 'rain' ? 0.35 : 2.1;
        if (ambientTimer >= interval) {
          ambientTimer = 0;
          spawnRipple(
            width * (0.1 + Math.random() * 0.8),
            height * (0.62 + Math.random() * 0.32),
            28 + Math.random() * 26
          );
        }
      }

      // Update & draw ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += rp.speed * dt;
        const progress = rp.r / rp.maxR;
        if (progress >= 1) {
          ripples.splice(i, 1);
          continue;
        }
        const alpha = rp.alpha * (1 - progress);
        ctx.strokeStyle = `${palette.ripple}${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      drawRock(palette);
      for (const pad of pads) {
        drawPad(pad, elapsed, palette);
      }

      // Glowing fireflies
      for (const f of fireflies) {
        if (!reduced) {
          f.x += (f.vx + Math.sin(elapsed * 0.8 + f.phase) * 0.008) * dt;
          f.y += (f.vy + Math.cos(elapsed * 0.9 + f.phase) * 0.006) * dt;
          if (f.x < 0.03) f.x = 0.97;
          if (f.x > 0.97) f.x = 0.03;
          if (f.y < 0.12) f.vy = Math.abs(f.vy);
          if (f.y > 0.86) f.vy = -Math.abs(f.vy);
        }

        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 2.2 + f.phase));
        const alpha = palette.fireflyAlpha * pulse;
        const fx = f.x * width;
        const fy = f.y * height;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = palette.fireflyGlow;
        ctx.beginPath();
        ctx.arc(fx, fy, f.size * 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = palette.firefly;
        ctx.beginPath();
        ctx.arc(fx, fy, f.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (isVisible && !document.hidden && !reduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const scheduleLoop = () => {
      cancelAnimationFrame(rafId);
      lastTime = performance.now();
      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (y >= height * 0.48) {
        spawnRipple(x, y, 64);
      }
    };

    let lastMoveRipple = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveRipple < 180) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (y >= height * 0.55) {
        lastMoveRipple = now;
        spawnRipple(x, y, 36);
      }
    };

    resize();

    const ro = new ResizeObserver(() => {
      resize();
      if (!isVisible || reducedMotionQuery.matches) {
        drawFrame(performance.now());
      }
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      scheduleLoop();
    });
    io.observe(canvas);

    const mo = new MutationObserver(() => {
      theme = detectTheme();
      if (reducedMotionQuery.matches) {
        drawFrame(performance.now());
      }
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    reducedMotionQuery.addEventListener('change', scheduleLoop);
    document.addEventListener('visibilitychange', scheduleLoop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      reducedMotionQuery.removeEventListener('change', scheduleLoop);
      document.removeEventListener('visibilitychange', scheduleLoop);
    };
  }, [weather]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full ${className}`.trim()}
    />
  );
}

interface FlockMember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface WingPoint {
  x: number;
  y: number;
  lag: number;
}

interface HalftoneDot extends WingPoint {
  r: number;
}

function buildWingPath(shapeSeed: number, flip: boolean): string {
  if (!shapeSeed) {
    return 'M2 -7 C18 -35 53 -65 83 -76 C106 -86 103 -57 99 -40 C96 -21 87 -5 75 0 Q63 6 47 5 C68 12 83 33 71 46 Q67 53 60 51 Q55 63 46 57 Q36 66 28 55 C12 50 6 27 2 12 Z';
  }
  const rng = mulberry32(shapeSeed ^ (flip ? 6381226 : 1312989));
  const alt = !!(1 & shapeSeed) !== flip;
  const fx = (alt ? 89 : 70) + 10 * rng();
  const fy = (alt ? -77 : -60) + 8 * rng();
  const mx = 36 + 16 * rng();
  const bx = 58 + 18 * rng();
  const tail = alt
    ? `Q${bx + 5} 38 ${bx - 7} 39 Q${bx - 11} 45 ${bx - 16} ${56 + 8 * rng()} Q${bx - 20} 50 ${bx - 22} 47`
    : `C${bx + 4} 50 ${bx - 6} 62 ${bx - 18} 57 Q${bx - 25} 64 ${bx - 31} 54`;
  return `M2 -7 Q28 -51 ${fx} ${fy}
    Q${alt ? fx + 3 : fx + 26} ${alt ? fy + 2 : fy - 8} ${alt ? fx - 2 : fx + 19} -34
    Q85 -2 ${mx} 5 Q${bx + 4} 13 ${bx} 31
    ${tail} Q12 55 2 12 Z`;
}

function ButterflyAgent({
  shapeSeed,
  index,
  flock,
}: {
  shapeSeed: number;
  index: number;
  flock: FlockMember[];
}) {
  const isOdd = index % 2 === 1;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<{
    t: number;
    travel: number;
    heading: number;
    bank: number;
    pitch: number;
    wingPhase: number;
    pace: number;
    route: [number, number, number][];
  }>({
    t: 3.4 * index,
    travel: 0,
    heading: isOdd ? -1.5 : 0.55,
    bank: 0,
    pitch: 0,
    wingPhase: 1.7 * index,
    pace: [0.2, 0.4, 0.29, 0.36, 0.34][index] ?? 0.2,
    route:
      index === 4
        ? [
            [0.32, 0.14, -18],
            [0.49, 0.48, 6],
            [0.64, 0.78, 20],
            [0.91, 0.52, -22],
          ]
        : index === 2
          ? [
              [0.13, 0.25, -30],
              [0.2, 0.16, -22],
              [0.83, 0.62, 12],
              [0.7, 0.87, 26],
            ]
          : index === 3
            ? [
                [0.94, 0.83, 11],
                [0.85, 0.89, -18],
                [0.3, 0.52, -41],
                [0.18, 0.24, 19],
              ]
            : isOdd
              ? [
                  [0.96, 0.23, 18],
                  [0.91, 0.63, 30],
                  [0.24, 0.82, -42],
                  [0.05, 0.68, -23],
                ]
              : [
                  [0.04, 0.4, -42],
                  [0.16, 0.3, -30],
                  [0.48, 0.2, 12],
                  [0.8, 0.32, 24],
                ],
  });

  useEffect(() => {
    const state = stateRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.resetTransform();
    const d = buildWingPath(shapeSeed, isOdd);
    const svgPath = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'path'
    );
    svgPath.setAttribute('d', d);
    const totalLen = svgPath.getTotalLength();
    const samples = Math.ceil(totalLen / 2);
    const calcLag = (x: number, y: number) =>
      1.45 * Math.min(1, Math.hypot(x, y) / 118) + (0.65 * (y + 80)) / 140;

    const outline: WingPoint[] = Array.from({ length: samples }, (_, i) => {
      const pt = svgPath.getPointAtLength((i * totalLen) / samples);
      return { x: pt.x, y: pt.y, lag: calcLag(pt.x, pt.y) };
    });
    const mkPt = (x: number, y: number): WingPoint => ({
      x,
      y,
      lag: calcLag(x, y),
    });

    const ribs = Array.from(
      { length: 13 },
      (_, i) => outline[Math.floor(((i + 0.5) * outline.length) / 13)]
    );
    const veins = ribs.map((pt) =>
      Array.from({ length: 9 }, (_, j) =>
        mkPt(pt.x * (0.08 + (0.9 * j) / 8), pt.y * (0.08 + (0.9 * j) / 8))
      )
    );
    const isLower = (p: WingPoint) => p.y > 6;
    const cells = ribs.slice(0, -1).flatMap((a, idx) => {
      const b = ribs[idx + 1];
      if (isLower(a) !== isLower(b)) return [];
      const outer = isLower(a) ? 0.7 : 0.76;
      const edge = (u0: number, u1: number) =>
        Array.from({ length: 5 }, (_, k) => {
          const r = 0.16 + ((outer - 0.16) * k) / 4;
          const u = u0 + ((u1 - u0) * k) / 4;
          return mkPt((a.x + (b.x - a.x) * u) * r, (a.y + (b.y - a.y) * u) * r);
        });
      return [[...edge(0.14, 0.07), ...edge(0.86, 0.93).reverse()]];
    });
    const lowerPts = outline.filter(isLower);
    const innerBand = [
      ...lowerPts,
      ...lowerPts.map((p) => mkPt(0.74 * p.x, 0.74 * p.y)).reverse(),
    ];
    const dotStep = Math.max(1, Math.floor(outline.length / 30));
    const dots: HalftoneDot[] = outline
      .filter((_, idx) => idx % dotStep === 0)
      .flatMap((p) => [
        { ...mkPt(0.93 * p.x, 0.93 * p.y), r: 1.5 },
        ...(p.y < -45 && p.x > 50
          ? [{ ...mkPt(0.85 * p.x, 0.85 * p.y), r: 1.2 }]
          : []),
      ]);

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let rafId = 0;
    let lastTime = 0;
    const route = state.route;
    let { t, pace, travel, heading, bank, pitch, wingPhase } = state;

    const frame = (now: number) => {
      const dt = reducedMotion.matches
        ? 0
        : Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
      t += dt;
      lastTime = now;

      const w = canvas.clientWidth || 260;
      const h = canvas.clientHeight || 180;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const scaleBase = Math.min(w / 260, h / 180);
      const wingScale = Math.min(
        0.4 * scaleBase,
        Math.min(0.5 * w, 0.45 * h) / 410
      );
      const margin = 145 * wingScale + scaleBase;
      const spanW = w - 2 * margin;
      const spanH = h - 2 * margin;
      const glide = Math.min(
        1,
        Math.max(0, 0.55 + 0.8 * Math.sin(0.85 * t + 0.55 * Math.sin(0.41 * t)))
      );

      travel += dt * (pace + 0.045 * Math.sin(0.51 * t) - 0.035 * glide);
      if (travel >= 1) {
        travel -= 1;
        const p2 = route[2];
        const p3 = route[3];
        const dir =
          Math.cos(Math.atan2(p3[1] - p2[1], p3[0] - p2[0])) < 0 ? -1 : 1;
        const turnDir = p3[0] + 0.3 * dir > 0.92 || p3[0] + 0.3 * dir < 0.08 ? -dir : dir;
        const ang =
          (turnDir < 0 ? Math.PI : 0) + (Math.random() - 0.5) * Math.PI * 0.4;
        const step = 0.34 + 0.24 * Math.random();
        const fold = (v: number) => 1 - Math.abs(1 - Math.abs(v));
        route.shift();
        route.push([
          fold(p3[0] + step * Math.cos(ang)),
          0.12 + 0.4 * fold((p3[1] + 0.45 * step * Math.sin(ang) - 0.12) / 0.4),
          -30 + 50 * Math.random(),
        ]);
        pace = 0.16 + 0.1 * Math.random();
      }

      const s = travel;
      const u = 1 - s;
      const bSpline = [
        u ** 3,
        3 * s ** 3 - 6 * s * s + 4,
        -3 * s ** 3 + 3 * s * s + 3 * s + 1,
        s ** 3,
      ];
      const bDeriv = [
        -3 * u * u,
        9 * s * s - 12 * s,
        -9 * s * s + 6 * s + 3,
        3 * s * s,
      ];
      const evalSpline = (coord: 0 | 1 | 2, weights: number[]) =>
        route.reduce((acc, pt, idx) => acc + (pt[coord] * weights[idx]) / 6, 0);

      const self = flock[index];
      const px = self.x * w;
      const py = self.y * h;
      self.radius = (146 * wingScale * 285) / (285 - evalSpline(2, bSpline));

      const dxTarget =
        margin +
        evalSpline(0, bSpline) * spanW -
        px +
        evalSpline(0, bDeriv) * spanW * 0.28;
      const dyTarget =
        margin +
        evalSpline(1, bSpline) * spanH -
        py +
        evalSpline(1, bDeriv) * spanH * 0.28;
      const targetAngle = Math.atan2(dyTarget, dxTarget);
      const curAngle = heading - Math.PI / 2;
      const speed = scaleBase * (20 + 42 * pace - 3 * glide);

      let bestCost = Infinity;
      let bestAngle = curAngle;
      for (let stepIdx = -12; stepIdx <= 12; stepIdx++) {
        const cand = curAngle + (stepIdx * Math.PI) / 12;
        const vx = speed * Math.cos(cand);
        const vy = speed * Math.sin(cand);
        let cost =
          1 -
          Math.cos(cand - targetAngle) +
          0.55 * (1 - Math.cos(cand - curAngle));
        cost +=
          8 *
          Math.max(
            0,
            (margin -
              Math.min(
                px + 1.7 * vx,
                w - px - 1.7 * vx,
                py + 1.7 * vy,
                h - py - 1.7 * vy
              )) /
              margin
          ) **
            2;
        for (const other of flock) {
          if (other === self) continue;
          const ox = other.x * w - px;
          const oy = other.y * h - py;
          const rvx = vx - other.vx;
          const rvy = vy - other.vy;
          const proj = (ox * rvx + oy * rvy) / (rvx * rvx + rvy * rvy + 1);
          if (proj <= 0) continue;
          const look = Math.min(1.7, proj);
          cost +=
            20 *
            Math.max(
              0,
              1 -
                Math.hypot(ox - rvx * look, oy - rvy * look) /
                  (self.radius + (other.radius || self.radius) + 2 * scaleBase)
            ) **
              2;
        }
        if (cost < bestCost) {
          bestCost = cost;
          bestAngle = cand;
        }
      }

      const deltaAngle = Math.atan2(
        Math.sin(bestAngle - curAngle),
        Math.cos(bestAngle - curAngle)
      );
      heading += Math.max(
        -1.8 * dt,
        Math.min(1.8 * dt, deltaAngle * (1 - Math.exp(-4 * dt)))
      );
      bank +=
        (Math.max(-0.45, Math.min(0.45, deltaAngle)) - bank) *
        (1 - Math.exp(-4 * dt));
      self.vx = Math.sin(heading) * speed;
      self.vy = -Math.cos(heading) * speed;

      for (const other of flock) {
        if (other === self) continue;
        const ox = other.x * w - px;
        const oy = other.y * h - py;
        const dist = Math.hypot(ox, oy);
        const gap = dist - self.radius - (other.radius || self.radius);
        if (dist === 0 || gap > 0.6 * speed) continue;
        const nx = ox / dist;
        const ny = oy / dist;
        const push = self.vx * nx + self.vy * ny - Math.max(0, gap) / 0.6;
        if (push <= 0) continue;
        const side = -(self.vx * ny) + self.vy * nx >= 0 ? 1 : -1;
        self.vx -= push * (nx + side * ny);
        self.vy -= push * (ny - side * nx);
      }

      self.x = Math.max(margin, Math.min(w - margin, px + self.vx * dt)) / w;
      self.y = Math.max(margin, Math.min(h - margin, py + self.vy * dt)) / h;
      wingPhase += dt * (7 + 0.8 * Math.sin(1.3 * t)) * (1 - 0.8 * glide);

      const camDist = 285 - evalSpline(2, bSpline);
      const zScale = 285 / camDist;
      const pitchTarget = Math.atan2(
        evalSpline(2, bDeriv),
        Math.hypot(210 * evalSpline(0, bDeriv), 110 * evalSpline(1, bDeriv))
      );
      pitch +=
        (Math.max(-0.95, Math.min(0.95, pitchTarget)) - pitch) *
        (1 - Math.exp(-5 * dt));

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const cosB = Math.cos(bank);
      const sinB = Math.sin(bank);

      const project = (x: number, y: number, lag: number, side: number) => {
        const flap =
          (0.47 - 0.68 * Math.cos(wingPhase - lag + 0.1 * side)) * (1 - glide) +
          0.18 * glide;
        const wx = side * x * Math.cos(flap);
        const wz = x * Math.sin(flap);
        const depth = wx * sinB + wz * cosB;
        const persp = camDist / (camDist - 0.47 * (depth * cosP - y * sinP));
        return {
          x: (wx * cosB - wz * sinB) * persp,
          y: (y * cosP + depth * sinP) * persp,
          persp,
        };
      };

      ctx.translate(
        self.x * w,
        self.y * h + 2.2 * scaleBase * Math.sin(wingPhase + 0.6) * (1 - glide)
      );
      ctx.rotate(heading);
      ctx.scale(wingScale * zScale, wingScale * zScale);

      const tracePoly = (
        path2d: Path2D,
        pts: WingPoint[],
        side: number,
        close: boolean
      ) => {
        pts.forEach((pt, idx) => {
          const p = project(pt.x, pt.y, pt.lag, side);
          if (idx === 0) path2d.moveTo(p.x, p.y);
          else path2d.lineTo(p.x, p.y);
        });
        if (close) path2d.closePath();
      };

      const outerPath = new Path2D();
      const bandPath = new Path2D();
      const cellPath = new Path2D();
      const veinPath = new Path2D();

      for (const side of [-1, 1]) {
        tracePoly(outerPath, outline, side, true);
        tracePoly(bandPath, innerBand, side, true);
        for (const c of cells) tracePoly(cellPath, c, side, true);
        for (const v of veins) tracePoly(veinPath, v, side, false);
      }

      ctx.fillStyle = 'rgb(96,72,66)';
      ctx.fill(outerPath);
      ctx.save();
      ctx.clip(outerPath);
      ctx.fillStyle = 'rgb(201,128,104)';
      ctx.fill(bandPath);
      ctx.fillStyle = 'rgb(240,243,241)';
      ctx.fill(cellPath);
      ctx.fillStyle = 'rgb(252,249,243)';
      ctx.beginPath();
      for (const side of [-1, 1]) {
        for (const dot of dots) {
          const p = project(dot.x, dot.y, dot.lag, side);
          ctx.moveTo(p.x + dot.r * p.persp, p.y);
          ctx.arc(p.x, p.y, dot.r * p.persp, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      ctx.strokeStyle = 'rgb(96,72,66)';
      ctx.lineWidth = 0.8;
      ctx.lineCap = 'round';
      ctx.stroke(veinPath);
      ctx.restore();

      ctx.strokeStyle = 'rgb(78,58,53)';
      ctx.lineWidth = 1.35;
      ctx.lineJoin = 'round';
      ctx.stroke(outerPath);

      ctx.scale(cosB, cosP);
      ctx.strokeStyle = 'rgb(78,58,53)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-1, -9);
      ctx.quadraticCurveTo(-7, -24, -16, -30);
      ctx.moveTo(1, -9);
      ctx.quadraticCurveTo(8, -25, 16, -30);
      ctx.stroke();

      ctx.fillStyle = 'rgb(78,58,53)';
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.ellipse(0, -9 + 3 * i, 2.4 - 0.18 * i, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (visible && !document.hidden && !reducedMotion.matches) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const startOrStop = () => {
      cancelAnimationFrame(rafId);
      lastTime = performance.now();
      if (visible && !document.hidden) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      startOrStop();
    });
    observer.observe(canvas);
    reducedMotion.addEventListener('change', startOrStop);
    document.addEventListener('visibilitychange', startOrStop);

    return () => {
      Object.assign(state, { t, pace, travel, heading, bank, pitch, wingPhase });
      observer.disconnect();
      cancelAnimationFrame(rafId);
      reducedMotion.removeEventListener('change', startOrStop);
      document.removeEventListener('visibilitychange', startOrStop);
    };
  }, [shapeSeed, isOdd, index, flock]);

  return (
    <canvas
      ref={canvasRef}
      width={780}
      height={540}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
      }}
    />
  );
}

export interface ButterflyCanvasProps {
  hue?: number;
  shapeSeed?: number;
  className?: string;
}

export function ButterflyCanvas({
  hue = 0,
  shapeSeed = 0,
  className = '',
}: ButterflyCanvasProps) {
  const flock = useMemo<FlockMember[]>(
    () => [[0.2, 0.34]].map(([x, y]) => ({ x, y, vx: 0, vy: 0, radius: 0 })),
    []
  );

  return (
    <div
      role="img"
      aria-label="A flying butterfly with halftone wings"
      className={`pointer-events-none absolute inset-0 dark:hidden ${className}`.trim()}
      style={{
        filter: hue ? `hue-rotate(${hue}deg)` : undefined,
      }}
    >
      {flock.map((_, idx) => (
        <ButterflyAgent
          key={idx}
          flock={flock}
          index={idx}
          shapeSeed={shapeSeed}
        />
      ))}
    </div>
  );
}
