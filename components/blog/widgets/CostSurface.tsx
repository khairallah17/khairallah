"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CARS, gdStep, mean, mse, zscore } from "@/lib/datasets";
import { contourSegments } from "@/lib/contours";
import { Axis, Readout, WButton, WidgetFrame, fmt, niceTicks, scaleLinear, useShouldAnimate, useWidth } from "./kit";

type Space = "normalised" | "raw";

const Y = CARS.map((c) => c.price);
const XS: Record<Space, number[]> = {
  normalised: zscore(CARS.map((c) => c.km)).z,
  raw: CARS.map((c) => c.km / 100_000), // km in units of 100,000 so the numbers stay readable
};

function ols(x: number[]) {
  const xm = mean(x);
  const ym = mean(Y);
  let sxy = 0;
  let sxx = 0;
  x.forEach((v, i) => {
    sxy += (v - xm) * (Y[i] - ym);
    sxx += (v - xm) ** 2;
  });
  const b = sxy / sxx;
  return { t0: ym - b * xm, t1: b };
}

/** Largest eigenvalue of the MSE Hessian 2·[[1, x̄], [x̄, mean(x²)]]: sets the stable step size. */
function lambdaMax(x: number[]) {
  const a = 2;
  const b = 2 * mean(x);
  const d = 2 * mean(x.map((v) => v * v));
  return (a + d) / 2 + Math.sqrt(((a - d) / 2) ** 2 + b * b);
}

const LEVELS = Array.from({ length: 11 }, (_, k) => 6e4 * 2 ** k); // excess MSE above the minimum

export default function CostSurface() {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const { animate } = useShouldAnimate(svgRef);
  const [space, setSpace] = useState<Space>("normalised");
  const [path, setPath] = useState<[number, number][]>([[0, 0]]);
  const [running, setRunning] = useState(true);

  const x = XS[space];
  const best = useMemo(() => ols(x), [x]);
  const lr = 0.9 / lambdaMax(x);
  const minMse = mse(best.t0, best.t1, x, Y);

  const h = Math.max(260, Math.min(380, width * 0.6));
  const m = { t: 12, r: 12, b: 42, l: 62 };
  const pw = width - m.l - m.r;
  const ph = h - m.t - m.b;
  // Same units per pixel on both axes, so the bowl's true shape is visible.
  const spanT0 = 15_000;
  const spanT1 = (spanT0 * ph) / pw;
  const d0: [number, number] = [-1_500, 13_500];
  const d1: [number, number] = [best.t1 - spanT1 / 2, best.t1 + spanT1 / 2];
  const sx = scaleLinear(d0, [m.l, m.l + pw]);
  const sy = scaleLinear(d1, [m.t + ph, m.t]);

  const contours = useMemo(() => {
    const nx = 90;
    const ny = Math.max(20, Math.round((nx * ph) / pw));
    const grid: number[][] = [];
    for (let j = 0; j <= ny; j++) {
      const row: number[] = [];
      const t1 = d1[1] - (j / ny) * (d1[1] - d1[0]);
      for (let i = 0; i <= nx; i++) row.push(mse(d0[0] + (i / nx) * (d0[1] - d0[0]), t1, x, Y) - minMse);
      grid.push(row);
    }
    return LEVELS.map((lv) => {
      const segs = contourSegments(grid, lv, pw / nx, ph / ny);
      let d = "";
      for (let i = 0; i < segs.length; i += 4) {
        d += `M${(m.l + segs[i]).toFixed(1)} ${(m.t + segs[i + 1]).toFixed(1)}L${(m.l + segs[i + 2]).toFixed(1)} ${(m.t + segs[i + 3]).toFixed(1)}`;
      }
      return d;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space, pw, ph]);

  // Run gradient descent from the last start point, one step every ~70 ms.
  useEffect(() => {
    if (!running || !animate) return;
    const id = window.setInterval(() => {
      setPath((p) => {
        const [t0, t1] = p[p.length - 1];
        const next = gdStep("linear", t0, t1, x, Y, lr);
        const done = mse(next[0], next[1], x, Y) - minMse < 50 || p.length > 400;
        if (done) setRunning(false);
        return [...p, next];
      });
    }, 70);
    return () => window.clearInterval(id);
  }, [running, animate, x, lr, minMse]);

  const restart = (start: [number, number] = [0, 0]) => {
    setPath([start]);
    setRunning(true);
  };

  const switchSpace = (s: Space) => {
    setSpace(s);
    setPath([[0, 0]]);
    setRunning(true);
  };

  const head = path[path.length - 1];

  return (
    <WidgetFrame
      title="MSE cost surface · click to start descending"
      controls={
        <>
          <div className="flex flex-wrap gap-2">
            <WButton active={space === "normalised"} onClick={() => switchSpace("normalised")}>z-scored mileage</WButton>
            <WButton active={space === "raw"} onClick={() => switchSpace("raw")}>Raw mileage</WButton>
            <WButton onClick={() => restart()}>Restart from θ = 0</WButton>
          </div>
          <Readout
            items={[
              ["step", path.length - 1],
              ["θ₀", fmt(head[0], 0)],
              ["θ₁", fmt(head[1], 0)],
              ["MSE", fmt(mse(head[0], head[1], x, Y), 0), "text-accent"],
            ]}
          />
        </>
      }
      caption={
        space === "normalised"
          ? "With z-scored mileage the bowl is round: every direction is equally steep, so gradient descent heads straight for the minimum in a handful of steps."
          : "With raw mileage (here in units of 100,000 km) the bowl becomes a long, tilted valley. The same algorithm, at its largest stable step size, now zig-zags and crawls. This is why the post normalises."
      }
    >
      <div ref={wrapRef}>
        <svg
          ref={svgRef}
          width={width}
          height={h}
          className="block cursor-crosshair touch-none select-none"
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - r.left;
            const py = e.clientY - r.top;
            if (px < m.l || px > m.l + pw || py < m.t || py > m.t + ph) return;
            restart([sx.invert(px), sy.invert(py)]);
          }}
        >
          <rect x={m.l} y={m.t} width={pw} height={ph} className="fill-bg-2/40" />
          {contours.map((d, i) => (
            <path key={i} d={d} fill="none" className="stroke-ink" strokeOpacity={0.55 - i * 0.04} strokeWidth={i < 2 ? 1.2 : 0.8} />
          ))}

          <Axis ticks={niceTicks(d0[0], d0[1], width < 480 ? 3 : 6)} scale={sx} at={m.t + ph} orient="bottom" format={(v) => `${v / 1000}k`} label="θ₀ (intercept)" labelPos={m.l + pw / 2} />
          <Axis ticks={niceTicks(d1[0], d1[1], 4)} scale={sy} at={m.l} orient="left" format={(v) => `${(v / 1000).toFixed(1)}k`} label="θ₁ (slope)" labelPos={m.t + ph / 2} />

          {/* Minimum */}
          <g transform={`translate(${sx(best.t0)} ${sy(best.t1)})`} className="stroke-ink">
            <path d="M-5 -5 L5 5 M5 -5 L-5 5" strokeWidth={1.4} />
          </g>

          {/* Descent path */}
          <polyline
            points={path.map(([a, b]) => `${sx(a)},${sy(b)}`).join(" ")}
            fill="none"
            className="stroke-accent"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          {path.map(([a, b], i) => (
            <circle key={i} cx={sx(a)} cy={sy(b)} r={i === path.length - 1 ? 5 : 2} className="fill-accent" />
          ))}
          <circle cx={sx(head[0])} cy={sy(head[1])} r={10} className="fill-accent/20" />
        </svg>
      </div>
    </WidgetFrame>
  );
}
