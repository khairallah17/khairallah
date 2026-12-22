"use client";

import { useRef } from "react";
import { useCanvasLoop, useInView, usePaletteRef, usePrefersReducedMotion } from "@/lib/canvas";
import { contourSegments } from "@/lib/contours";

/** Himmelblau's function: four equal minima, a classic optimisation test surface. */
const f = (x: number, y: number) => (x * x + y - 11) ** 2 + (x + y * y - 7) ** 2;
const grad = (x: number, y: number): [number, number] => [
  4 * x * (x * x + y - 11) + 2 * (x + y * y - 7),
  2 * (x * x + y - 11) + 4 * y * (x + y * y - 7),
];
const MINIMA: [number, number][] = [
  [3, 2],
  [-2.805118, 3.131312],
  [-3.77931, -3.283186],
  [3.584428, -1.848126],
];
const DOMAIN = 5.2; // x, y ∈ [-DOMAIN, DOMAIN]
const LEVELS = [0.5, 2, 6, 14, 28, 50, 80, 120, 170, 240, 330, 450, 600];

type Run = { x: number; y: number; vx: number; vy: number; trail: [number, number][]; step: number; done: number };

function newRun(): Run {
  // Start somewhere on the rim so the descent is visible.
  const a = Math.random() * Math.PI * 2;
  const r = DOMAIN * (0.75 + Math.random() * 0.2);
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, trail: [], step: 0, done: 0 };
}

/**
 * Fig. 2: SGD with momentum descending Himmelblau's function. Two optimisers run at once
 * from random starts; each restarts after it converges.
 */
export default function LossLandscape() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = usePaletteRef();
  const reduced = usePrefersReducedMotion();
  const inView = useInView(wrapRef);
  const state = useRef<{ runs: Run[]; contours: { key: string; segs: number[][] } | null }>({
    runs: [newRun(), newRun()],
    contours: null,
  });

  useCanvasLoop(
    canvasRef,
    (ctx, { w, h }, _t, dt) => {
      const pal = palette.current;
      if (!pal || w === 0) return;
      const st = state.current;
      const size = Math.min(w, h);
      const ox = (w - size) / 2;
      const oy = (h - size) / 2;
      const toPx = (x: number, y: number): [number, number] => [
        ox + ((x + DOMAIN) / (2 * DOMAIN)) * size,
        oy + ((DOMAIN - y) / (2 * DOMAIN)) * size,
      ];

      // Contours depend only on size: compute once per resize.
      const key = `${Math.round(size)}`;
      if (!st.contours || st.contours.key !== key) {
        const n = 90;
        const cell = size / n;
        const grid: number[][] = [];
        for (let j = 0; j <= n; j++) {
          const row: number[] = [];
          for (let i = 0; i <= n; i++) {
            const x = -DOMAIN + (i / n) * 2 * DOMAIN;
            const y = DOMAIN - (j / n) * 2 * DOMAIN;
            row.push(f(x, y));
          }
          grid.push(row);
        }
        st.contours = { key, segs: LEVELS.map((lv) => contourSegments(grid, lv, cell)) };
      }

      // --- simulation -------------------------------------------------------
      if (dt > 0) {
        st.runs.forEach((run, k) => {
          if (run.done > 0) {
            run.done -= dt;
            if (run.done <= 0) st.runs[k] = newRun();
            return;
          }
          for (let s = 0; s < 2; s++) {
            let [gx, gy] = grad(run.x, run.y);
            const norm = Math.hypot(gx, gy);
            const clip = 60;
            if (norm > clip) {
              gx = (gx / norm) * clip;
              gy = (gy / norm) * clip;
            }
            run.vx = 0.9 * run.vx - 0.0016 * gx;
            run.vy = 0.9 * run.vy - 0.0016 * gy;
            run.x += run.vx;
            run.y += run.vy;
            run.step++;
            if (run.step % 2 === 0) run.trail.push([run.x, run.y]);
          }
          if (run.trail.length > 240) run.trail.shift();
          if ((f(run.x, run.y) < 1e-3 && Math.hypot(run.vx, run.vy) < 1e-3) || run.step > 1400) {
            run.done = 1.6; // pause on the minimum before restarting
          }
        });
      } else if (st.runs[0].trail.length === 0) {
        // Still frame: precompute two full descents.
        st.runs.forEach((run) => {
          for (let s = 0; s < 500; s++) {
            const [gx, gy] = grad(run.x, run.y);
            const norm = Math.hypot(gx, gy);
            const c = norm > 60 ? 60 / norm : 1;
            run.vx = 0.9 * run.vx - 0.0016 * gx * c;
            run.vy = 0.9 * run.vy - 0.0016 * gy * c;
            run.x += run.vx;
            run.y += run.vy;
            run.step++;
            if (s % 2 === 0) run.trail.push([run.x, run.y]);
          }
        });
      }

      // --- drawing ----------------------------------------------------------
      ctx.clearRect(0, 0, w, h);

      // Contours, fainter as the level rises.
      ctx.strokeStyle = pal.ink;
      st.contours.segs.forEach((segs, li) => {
        ctx.globalAlpha = (pal.dark ? 0.32 : 0.28) * (1 - li / LEVELS.length) + 0.06;
        ctx.lineWidth = li < 2 ? 1.1 : 0.8;
        ctx.beginPath();
        for (let i = 0; i < segs.length; i += 4) {
          ctx.moveTo(ox + segs[i], oy + segs[i + 1]);
          ctx.lineTo(ox + segs[i + 2], oy + segs[i + 3]);
        }
        ctx.stroke();
      });

      // Axes through the origin.
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      const [x0, y0] = toPx(0, 0);
      ctx.moveTo(ox, y0);
      ctx.lineTo(ox + size, y0);
      ctx.moveTo(x0, oy);
      ctx.lineTo(x0, oy + size);
      ctx.stroke();
      ctx.setLineDash([]);

      // Minima.
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = pal.ink;
      MINIMA.forEach(([mx, my]) => {
        const [px, py] = toPx(mx, my);
        ctx.beginPath();
        ctx.moveTo(px - 3.5, py - 3.5);
        ctx.lineTo(px + 3.5, py + 3.5);
        ctx.moveTo(px + 3.5, py - 3.5);
        ctx.lineTo(px - 3.5, py + 3.5);
        ctx.stroke();
      });

      // Optimiser trails and heads.
      st.runs.forEach((run, k) => {
        const color = k === 0 ? pal.accent : pal.ink;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        for (let i = 1; i < run.trail.length; i++) {
          const [ax, ay] = toPx(...run.trail[i - 1]);
          const [bx, by] = toPx(...run.trail[i]);
          ctx.globalAlpha = (i / run.trail.length) * 0.9;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
        const [hx, hy] = toPx(run.x, run.y);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(hx, hy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        if (run.done > 0) {
          ctx.globalAlpha = Math.min(1, run.done) * 0.35;
          ctx.beginPath();
          ctx.arc(hx, hy, 8 + (1.6 - run.done) * 8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Readout.
      const lead = st.runs[0];
      ctx.globalAlpha = 1;
      ctx.font = `10px ${pal.mono}`;
      ctx.fillStyle = pal.muted;
      ctx.textAlign = "left";
      ctx.fillText(`STEP ${String(lead.step).padStart(4, "0")}`, ox + 8, oy + 16);
      ctx.textAlign = "right";
      ctx.fillStyle = pal.accent;
      ctx.fillText(`f(θ) = ${f(lead.x, lead.y).toFixed(3)}`, ox + size - 8, oy + 16);
      ctx.fillStyle = pal.muted;
      ctx.fillText("θ₁", ox + size - 8, y0 - 6);
      ctx.textAlign = "left";
      ctx.fillText("θ₂", x0 + 6, oy + size - 8);
    },
    inView && !reduced
  );

  return (
    <div ref={wrapRef} className="h-full w-full">
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
    </div>
  );
}
