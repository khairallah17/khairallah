"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CARS, gdStep, mean, mse, zscore } from "@/lib/datasets";
import { Axis, Readout, Slider, WButton, WidgetFrame, fmt, niceTicks, scaleLinear, useRaf, useShouldAnimate, useWidth } from "./kit";

type Mode = "explore" | "fit" | "metrics";

const X = CARS.map((c) => c.km);
const Y = CARS.map((c) => c.price);
const Z = zscore(X);
const YBAR = mean(Y);

/** Closed-form least squares, in real units (price = a + b·km). */
const OLS = (() => {
  const xm = mean(X);
  let sxy = 0;
  let sxx = 0;
  X.forEach((x, i) => {
    sxy += (x - xm) * (Y[i] - YBAR);
    sxx += (x - xm) ** 2;
  });
  const b = sxy / sxx;
  return { a: YBAR - b * xm, b };
})();

const TSS = Y.reduce((s, y) => s + (y - YBAR) ** 2, 0);
/** Slider unit for the slope: price change per 10,000 km. */
const PER = 10_000;

function stats(a: number, b: number) {
  const rss = X.reduce((s, x, i) => s + (a + b * x - Y[i]) ** 2, 0);
  return { mse: rss / X.length, rmse: Math.sqrt(rss / X.length), r2: 1 - rss / TSS };
}

const PRESETS = {
  best: { label: "Least squares", a: OLS.a, b: OLS.b },
  mean: { label: "Mean baseline", a: YBAR, b: 0 },
  wrong: { label: "Wrong slope", a: 4200, b: 0.012 },
};

export default function RegressionPlayground({ mode = "explore" }: { mode?: Mode }) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const plotRef = useRef<SVGSVGElement>(null);
  const { animate } = useShouldAnimate(plotRef);

  // Start somewhere visibly wrong so there is something to fix.
  // "fit" starts on the finished line (what reduced-motion readers see) and replays training on view.
  const [a, setA] = useState(mode === "explore" ? 9000 : OLS.a);
  const [b, setB] = useState(mode === "explore" ? -0.005 : OLS.b);
  const [showSquares, setShowSquares] = useState(false);
  const [fitting, setFitting] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const fitState = useRef({ t0: 0, t1: 0 });

  // Gradient descent in z-scored space (as in the post), mapped back to km for drawing.
  const startFit = () => {
    fitState.current = { t0: 0, t1: 0 };
    setEpoch(0);
    setFitting(true);
  };
  const autoplayed = useRef(false);
  useEffect(() => {
    if (mode === "fit" && animate && !autoplayed.current) {
      autoplayed.current = true;
      startFit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, animate]);

  useRaf(fitting, (_t, dt) => {
    if (dt === 0) return;
    let { t0, t1 } = fitState.current;
    [t0, t1] = gdStep("linear", t0, t1, Z.z, Y, 0.03);
    fitState.current = { t0, t1 };
    setA(t0 - (t1 * Z.mu) / Z.sd);
    setB(t1 / Z.sd);
    setEpoch((e) => e + 1);
    if (Math.abs(mse(t0, t1, Z.z, Y) - stats(OLS.a, OLS.b).mse) < 1) {
      setFitting(false);
      return true;
    }
  });

  const h = Math.max(260, Math.min(360, width * 0.55));
  const m = { t: 14, r: 14, b: 42, l: 58 };
  const xs = scaleLinear([0, 260_000], [m.l, width - m.r]);
  const ys = scaleLinear([2500, 9000], [h - m.b, m.t]);
  const s = stats(a, b);
  const line = (km: number) => a + b * km;

  const clipId = useId().replace(/:/g, "");
  const ticksX = useMemo(() => niceTicks(0, 250_000, width < 480 ? 3 : 5), [width]);

  const controls =
    mode === "fit" ? (
      <>
        <WButton onClick={startFit}>{fitting ? "Training…" : "Replay training"}</WButton>
        <Readout
          items={[
            ["epoch", epoch],
            ["θ₀", fmt(a, 0)],
            ["θ₁", `${(b * PER).toFixed(1)} / 10k km`],
            ["MSE", fmt(s.mse, 0), "text-accent"],
          ]}
        />
      </>
    ) : (
      <>
        <Slider label="θ₀ · intercept" value={a} min={3000} max={11000} step={10} onChange={(v) => { setFitting(false); setA(v); }} format={(v) => fmt(v, 0)} />
        <Slider label="θ₁ · per 10,000 km" value={b * PER} min={-800} max={300} step={1} onChange={(v) => { setFitting(false); setB(v / PER); }} format={(v) => v.toFixed(0)} />
        <div className="flex flex-wrap gap-2">
          {mode === "metrics" ? (
            (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => (
              <WButton key={k} onClick={() => { setFitting(false); setA(PRESETS[k].a); setB(PRESETS[k].b); }}>
                {PRESETS[k].label}
              </WButton>
            ))
          ) : (
            <>
              <WButton onClick={() => setShowSquares((v) => !v)} active={showSquares}>Squared errors</WButton>
              <WButton onClick={startFit}>{fitting ? "Descending…" : "Fit with gradient descent"}</WButton>
            </>
          )}
        </div>
      </>
    );

  const title = mode === "fit" ? "Training the line · 24 cars" : mode === "metrics" ? "RSS, RMSE and R² · try the presets" : "Residuals · drag the line";

  return (
    <WidgetFrame
      title={title}
      tag={mode === "fit" ? "live" : "interactive"}
      controls={controls}
      caption={
        mode === "fit"
          ? "Gradient descent pulling the line into place over the real dataset (24 cars from the project's data.csv). Hover a point for its values."
          : mode === "metrics"
            ? "Try the presets: the least-squares line explains most of the variance, the mean baseline scores exactly R² = 0, and a line that is worse than the mean goes negative."
            : "Each vertical segment is a residual eᵢ = ŷᵢ − yᵢ. With squared errors on, each square's area is that residual squared: the MSE is their average area."
      }
    >
      <div ref={wrapRef}>
        <svg ref={plotRef} width={width} height={h} className="block overflow-visible" onPointerLeave={() => setHover(null)}>
          <Axis ticks={ticksX} scale={xs} at={h - m.b} orient="bottom" grid={h - m.b - m.t} format={(v) => `${v / 1000}k`} label="mileage (km)" labelPos={(m.l + width - m.r) / 2} />
          <Axis ticks={niceTicks(3000, 9000, 5)} scale={ys} at={m.l} orient="left" format={(v) => `${v / 1000}k`} label="price" labelPos={(m.t + h - m.b) / 2} />

          <defs>
            <clipPath id={clipId}>
              <rect x={m.l} y={m.t} width={width - m.l - m.r} height={h - m.t - m.b} />
            </clipPath>
          </defs>

          <g clipPath={`url(#${clipId})`}>
          {/* Mean line, for the R² comparison */}
          {mode === "metrics" && (
            <g>
              <line x1={m.l} x2={width - m.r} y1={ys(YBAR)} y2={ys(YBAR)} className="stroke-muted" strokeDasharray="3 4" />
              <text x={width - m.r - 4} y={ys(YBAR) - 6} textAnchor="end" className="fill-muted font-mono text-[10px]">ȳ (mean)</text>
            </g>
          )}

          {/* Residuals (and their squares) */}
          {CARS.map((c, i) => {
            const px = xs(c.km);
            const py = ys(c.price);
            const pl = ys(line(c.km));
            const side = Math.abs(pl - py);
            return (
              <g key={i} className="transition-opacity">
                {showSquares && (
                  <rect
                    x={pl > py ? px : px - side}
                    y={Math.min(py, pl)}
                    width={side}
                    height={side}
                    className="fill-accent/10 stroke-accent/40"
                    strokeWidth={0.75}
                  />
                )}
                <line x1={px} x2={px} y1={py} y2={pl} className="stroke-accent" strokeWidth={1.2} />
              </g>
            );
          })}

          {/* The line */}
          <line x1={xs(0)} x2={xs(260_000)} y1={ys(line(0))} y2={ys(line(260_000))} className="stroke-ink" strokeWidth={2} />

          </g>

          {/* Points */}
          {CARS.map((c, i) => (
            <circle
              key={i}
              cx={xs(c.km)}
              cy={ys(c.price)}
              r={hover === i ? 6 : 4.2}
              className="cursor-pointer fill-bg stroke-ink transition-[r]"
              strokeWidth={1.5}
              onPointerEnter={() => setHover(i)}
            />
          ))}

          {hover !== null && (
            <g className="pointer-events-none font-mono text-[10px]" transform={`translate(${Math.min(xs(CARS[hover].km) + 10, width - 150)} ${Math.max(ys(CARS[hover].price) - 44, m.t)})`}>
              <rect width={140} height={40} rx={3} className="fill-bg stroke-rule" />
              <text x={8} y={16} className="fill-ink">{CARS[hover].km.toLocaleString("en-US")} km · {CARS[hover].price}</text>
              <text x={8} y={30} className="fill-muted">ŷ = {fmt(line(CARS[hover].km), 0)} · e = {fmt(line(CARS[hover].km) - CARS[hover].price, 0)}</text>
            </g>
          )}
        </svg>
      </div>

      {mode !== "fit" && (
        <Readout
          className="mt-3"
          items={[
            ["MSE", fmt(s.mse, 0), "text-accent"],
            ["RMSE", fmt(s.rmse, 0)],
            ["R²", s.r2.toFixed(3), s.r2 < 0 ? "text-accent" : "text-ink"],
            ...(mode === "metrics" ? ([["RSS", fmt(s.mse * X.length, 0)]] as [string, string][]) : []),
          ]}
        />
      )}
    </WidgetFrame>
  );
}
