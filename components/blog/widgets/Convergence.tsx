"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CARS, STUDENTS, gdStep, logLoss, mse, zscore } from "@/lib/datasets";
import { Axis, Readout, Slider, WButton, WidgetFrame, fmt, scaleLinear, useRaf, useShouldAnimate, useWidth } from "./kit";

type Model = "linear" | "logistic";

const DATA: Record<Model, { x: number[]; y: number[]; loss: (a: number, b: number, x: number[], y: number[]) => number }> = {
  linear: { x: zscore(CARS.map((c) => c.km)).z, y: CARS.map((c) => c.price), loss: mse },
  logistic: { x: zscore(STUDENTS.map((s) => s.hours)).z, y: STUDENTS.map((s) => s.passed), loss: logLoss },
};

/** Loss after each epoch of gradient descent from θ = 0 (the posts' starting point). */
function history(model: Model, lr: number, epochs: number) {
  const { x, y, loss } = DATA[model];
  let t: [number, number] = [0, 0];
  const out = [loss(0, 0, x, y)];
  for (let i = 0; i < epochs; i++) {
    t = gdStep(model, t[0], t[1], x, y, lr);
    const v = loss(t[0], t[1], x, y);
    out.push(Number.isFinite(v) ? v : Infinity);
  }
  return out;
}

const log10 = Math.log10;

type Props = {
  model?: Model;
  /** "rates": compare learning rates (slider). "single": the post's own training run. */
  variant?: "rates" | "single";
};

export default function Convergence({ model = "linear", variant = "single" }: Props) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const { animate, inView } = useShouldAnimate(svgRef);
  const clipId = useId().replace(/:/g, "");

  // The posts' own settings for the single-run variant.
  const runLr = model === "linear" ? 0.01 : 0.5;
  const epochs = variant === "rates" ? 60 : model === "linear" ? 1000 : 2000;
  const [alpha, setAlpha] = useState(0.1);
  const lr = variant === "rates" ? alpha : runLr;

  const curve = useMemo(() => history(model, lr, epochs), [model, lr, epochs]);
  const ghosts = useMemo(
    () => (variant === "rates" ? [0.005, 0.1, 0.9].map((a) => ({ a, h: history(model, a, epochs) })) : []),
    [variant, model, epochs]
  );

  // Progressive reveal: 0 → 1 over ~1.4 s whenever the curve changes or comes into view.
  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (inView) {
      setProgress(0);
      setPlaying(true);
    }
  }, [curve, inView]);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  useRaf(playing && animate, (_t, dt) => {
    const n = Math.min(1, progressRef.current + dt / 1.4);
    progressRef.current = n;
    setProgress(n);
    if (n >= 1) {
      setPlaying(false);
      return true;
    }
  });
  const shown = animate ? progress : 1;

  const [hover, setHover] = useState<number | null>(null);

  const h = Math.max(220, Math.min(300, width * 0.45));
  const m = { t: 14, r: 16, b: 42, l: 62 };
  const sx = scaleLinear([0, epochs], [m.l, width - m.r]);
  const finite = curve.filter(Number.isFinite);
  // Linear MSE spans orders of magnitude: plot on a log axis. Log loss fits a linear axis.
  const logY = model === "linear";
  const yTop = model === "linear" ? 5e7 : 0.75;
  const yBot = model === "linear" ? 3e5 : Math.max(0, Math.min(...finite) - 0.05);
  const sy = logY ? scaleLinear([log10(yBot), log10(yTop)], [h - m.b, m.t]) : scaleLinear([yBot, yTop], [h - m.b, m.t]);
  const Yp = (v: number) => (Number.isFinite(v) ? sy(logY ? log10(Math.max(v, yBot)) : v) : m.t - 40);
  const pathOf = (hst: number[], upto = 1) => {
    const n = Math.max(1, Math.floor((hst.length - 1) * upto));
    return hst
      .slice(0, n + 1)
      .map((v, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)} ${Yp(v).toFixed(1)}`)
      .join("");
  };

  const final = curve[curve.length - 1];
  const status =
    variant !== "rates"
      ? null
      : alpha > 1
        ? ["diverging", "text-accent"]
        : alpha > 0.5
          ? ["oscillating, converging", "text-accent"]
          : alpha < 0.02
            ? ["converging slowly", "text-muted"]
            : ["converging smoothly", "text-pulse"];

  const yTicks = logY ? [1e6, 1e7].filter((v) => v >= yBot && v <= yTop) : [0.2, 0.4, 0.6].filter((v) => v >= yBot && v <= yTop);

  return (
    <WidgetFrame
      title={variant === "rates" ? "Learning rate · loss per epoch" : model === "linear" ? "Training run · MSE per epoch" : "Training run · log loss per iteration"}
      tag={variant === "rates" ? "interactive" : "live"}
      controls={
        variant === "rates" ? (
          <>
            <Slider label="learning rate α" value={log10(alpha)} min={-3} max={0.1} step={0.01} onChange={(v) => setAlpha(10 ** v)} format={(v) => (10 ** v).toPrecision(2)} />
            <div className="flex flex-wrap gap-2">
              {[0.005, 0.1, 0.9, 1.05].map((a) => (
                <WButton key={a} className="normal-case" active={Math.abs(alpha - a) < 1e-9} onClick={() => setAlpha(a)}>
                  α = {a}
                </WButton>
              ))}
            </div>
            {status && <Readout items={[["status", status[0], status[1]], ["final MSE", Number.isFinite(final) && final < 1e12 ? fmt(final, 0) : "∞"]]} />}
          </>
        ) : (
          <>
            <WButton onClick={() => { setProgress(0); setPlaying(true); }}>Replay</WButton>
            <Readout
              items={[
                ["lr", runLr],
                [model === "linear" ? "epochs" : "iterations", epochs],
                ["start", fmt(curve[0], model === "linear" ? 0 : 3)],
                ["final", fmt(final, model === "linear" ? 0 : 3), "text-accent"],
              ]}
            />
          </>
        )
      }
      caption={
        variant === "rates"
          ? "Gradient descent on the z-scored car data. The MSE surface curves the same way in every direction (curvature 2), so steps above α = 0.5 overshoot and bounce, and above α = 1 every step lands further away: it diverges."
          : model === "linear"
            ? "The post's own run: 1,000 epochs at α = 0.01 on the z-scored data (log scale). A steep drop, then a long plateau as the line settles. Hover to read any epoch."
            : "The post's own run: 2,000 iterations at α = 0.5 on the synthetic exam data. Log loss starts at ln 2 ≈ 0.693 (a coin flip) and flattens out as the model converges."
      }
    >
      <div ref={wrapRef}>
        <svg
          ref={svgRef}
          width={width}
          height={h}
          className="block touch-none"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.round(sx.invert(e.clientX - r.left));
            setHover(i >= 0 && i <= epochs ? i : null);
          }}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={m.l} y={m.t - 2} width={width - m.l - m.r} height={h - m.t - m.b + 2} />
            </clipPath>
          </defs>
          <Axis ticks={[0, epochs / 4, epochs / 2, (3 * epochs) / 4, epochs]} scale={sx} at={h - m.b} orient="bottom" grid={h - m.b - m.t} format={(v) => String(Math.round(v))} label={model === "linear" ? "epoch" : "iteration"} labelPos={(m.l + width - m.r) / 2} />
          <Axis
            ticks={yTicks}
            scale={(v) => Yp(v)}
            at={m.l}
            orient="left"
            grid={width - m.l - m.r}
            format={(v) => (logY ? `10${v === 1e6 ? "⁶" : "⁷"}` : v.toFixed(1))}
            label={model === "linear" ? "MSE" : "log loss"}
            labelPos={(m.t + h - m.b) / 2}
          />
          <g clipPath={`url(#${clipId})`}>
            {ghosts.map((g) => (
              <g key={g.a}>
                <path d={pathOf(g.h)} fill="none" className="stroke-muted" strokeOpacity={0.45} strokeDasharray="3 3" strokeWidth={1} />
              </g>
            ))}
            <path d={pathOf(curve, shown)} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" />
          </g>
          {ghosts
            .map((g) => ({ a: g.a, y: Math.max(m.t + 10, Math.min(h - m.b - 4, Yp(g.h[g.h.length - 1]) - 5)) }))
            .sort((p, q) => q.y - p.y)
            .map((g, i, all) => {
              // Nudge labels that would overlap (curves that end on the same value).
              let y = g.y;
              for (let j = 0; j < i; j++) if (Math.abs(all[j].y - y) < 11) y = all[j].y - 11;
              all[i].y = y;
              return (
                <text key={g.a} x={width - m.r - 2} y={y} textAnchor="end" className="fill-muted font-mono text-[9px]">
                  α={g.a}
                </text>
              );
            })}
          {hover !== null && (
            <g className="pointer-events-none">
              <line x1={sx(hover)} x2={sx(hover)} y1={m.t} y2={h - m.b} className="stroke-ink" strokeOpacity={0.3} />
              {Number.isFinite(curve[hover]) && <circle cx={sx(hover)} cy={Yp(curve[hover])} r={4} className="fill-accent" />}
              <text x={Math.min(sx(hover) + 8, width - 130)} y={m.t + 12} className="fill-ink font-mono text-[10px]">
                {model === "linear" ? "epoch" : "iter"} {hover} · {Number.isFinite(curve[hover]) ? fmt(curve[hover], model === "linear" ? 0 : 4) : "∞"}
              </text>
            </g>
          )}
        </svg>
      </div>
    </WidgetFrame>
  );
}
