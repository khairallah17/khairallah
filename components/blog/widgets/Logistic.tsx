"use client";

import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { STUDENTS, gdStep, logLoss, sigmoid, zscore } from "@/lib/datasets";
import { Axis, Readout, Slider, WButton, WidgetFrame, clamp, niceTicks, scaleLinear, useRaf, useShouldAnimate, useWidth } from "./kit";

// ---- the post's model, trained once at load ---------------------------------

const H = STUDENTS.map((s) => s.hours);
const P = STUDENTS.map((s) => s.passed);
const Zs = zscore(H);

/** Parameters (in z-space) after each of the post's 2,000 iterations at lr = 0.5. */
const TRAIN = (() => {
  const out: [number, number][] = [[0, 0]];
  let t: [number, number] = [0, 0];
  for (let i = 0; i < 2000; i++) {
    t = gdStep("logistic", t[0], t[1], Zs.z, P, 0.5);
    out.push(t);
  }
  return out;
})();
const FINAL = TRAIN[TRAIN.length - 1];
/** Probability of passing after `hours` of study, for parameters in z-space. */
const prob = ([t0, t1]: [number, number], hours: number) => sigmoid(t0 + (t1 * (hours - Zs.mu)) / Zs.sd);
/** Hours at which the model's probability equals `p`. */
const hoursAt = ([t0, t1]: [number, number], p: number) => Zs.mu + ((Math.log(p / (1 - p)) - t0) * Zs.sd) / t1;

/** Deterministic vertical jitter so stacked dots stay readable. */
const JITTER = STUDENTS.map((_, i) => (((i * 7919) % 97) / 97 - 0.5) * 0.09);

function confusion(threshold: number, theta = FINAL) {
  let tp = 0, tn = 0, fp = 0, fn = 0;
  STUDENTS.forEach((s) => {
    const pred = prob(theta, s.hours) >= threshold ? 1 : 0;
    if (pred === 1 && s.passed === 1) tp++;
    else if (pred === 0 && s.passed === 0) tn++;
    else if (pred === 1) fp++;
    else fn++;
  });
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp + fn ? tp / (tp + fn) : 0;
  return {
    tp, tn, fp, fn,
    accuracy: (tp + tn) / STUDENTS.length,
    precision,
    recall,
    f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0,
  };
}

const pct = (v: number) => `${(v * 100).toFixed(0)}%`;

// ---- Sigmoid ----------------------------------------------------------------

export function SigmoidScrubber() {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [z, setZ] = useState(1.5);
  const h = Math.max(220, Math.min(280, width * 0.42));
  const m = { t: 14, r: 16, b: 40, l: 46 };
  const sx = scaleLinear([-8, 8], [m.l, width - m.r]);
  const sy = scaleLinear([0, 1], [h - m.b, m.t]);
  const curve = useMemo(() => {
    let d = "";
    for (let i = 0; i <= 160; i++) {
      const v = -8 + (16 * i) / 160;
      d += `${i ? "L" : "M"}${sx(v).toFixed(1)} ${sy(sigmoid(v)).toFixed(1)}`;
    }
    return d;
  }, [sx, sy]);
  const s = sigmoid(z);

  const drag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.type === "pointermove" && e.buttons !== 1) return;
    const r = e.currentTarget.getBoundingClientRect();
    setZ(clamp(+sx.invert(e.clientX - r.left).toFixed(2), -8, 8));
  };

  return (
    <WidgetFrame
      title="Sigmoid · drag along the curve"
      controls={
        <>
          <Slider label="z" value={z} min={-8} max={8} step={0.01} onChange={setZ} />
          <Readout
            items={[
              ["e^(−z)", Math.exp(-z) > 999 ? Math.exp(-z).toExponential(1) : Math.exp(-z).toFixed(3)],
              ["σ(z)", s.toFixed(4), "text-accent"],
              ["decision", s >= 0.5 ? "pass (1)" : "fail (0)", s >= 0.5 ? "text-pulse" : "text-accent"],
            ]}
          />
        </>
      }
      caption="As z grows, e^(−z) shrinks toward 0 and σ(z) approaches 1; as z falls, e^(−z) explodes and σ(z) approaches 0. At z = 0 the output is exactly 0.5."
    >
      <div ref={wrapRef}>
        <svg width={width} height={h} className="block cursor-ew-resize touch-none select-none" onPointerDown={drag} onPointerMove={drag}>
          <Axis ticks={[-8, -4, 0, 4, 8]} scale={sx} at={h - m.b} orient="bottom" grid={h - m.b - m.t} label="z" labelPos={(m.l + width - m.r) / 2} />
          <Axis ticks={[0, 0.5, 1]} scale={sy} at={m.l} orient="left" grid={width - m.l - m.r} format={(v) => v.toFixed(1)} />
          <line x1={sx(0)} x2={sx(0)} y1={m.t} y2={h - m.b} className="stroke-muted" strokeDasharray="2 4" />
          {/* Region shading: what the 0.5 rule would decide */}
          <rect x={sx(0)} y={m.t} width={width - m.r - sx(0)} height={h - m.b - m.t} className="fill-pulse/5" />
          <path d={curve} fill="none" className="stroke-ink" strokeWidth={2} />
          <line x1={sx(z)} x2={sx(z)} y1={h - m.b} y2={sy(s)} className="stroke-accent" strokeDasharray="3 3" />
          <line x1={m.l} x2={sx(z)} y1={sy(s)} y2={sy(s)} className="stroke-accent" strokeDasharray="3 3" />
          <circle cx={sx(z)} cy={sy(s)} r={11} className="fill-accent/15" />
          <circle cx={sx(z)} cy={sy(s)} r={5} className="fill-accent" />
          <text x={clamp(sx(z) + 10, m.l, width - 90)} y={sy(s) + (s > 0.7 ? 18 : -10)} className="fill-ink font-mono text-[11px]">
            σ({z.toFixed(2)}) = {s.toFixed(3)}
          </text>
        </svg>
      </div>
    </WidgetFrame>
  );
}

// ---- Log loss ---------------------------------------------------------------

export function LogLossExplorer() {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const [yhat, setYhat] = useState(0.8);
  const [y, setY] = useState<0 | 1>(1);
  const h = Math.max(220, Math.min(290, width * 0.44));
  const m = { t: 14, r: 16, b: 40, l: 46 };
  const sx = scaleLinear([0, 1], [m.l, width - m.r]);
  const sy = scaleLinear([0, 5], [h - m.b, m.t]);
  const curve = (f: (p: number) => number) => {
    let d = "";
    for (let i = 1; i < 200; i++) {
      const p = i / 200;
      d += `${d ? "L" : "M"}${sx(p).toFixed(1)} ${sy(Math.min(f(p), 5.5)).toFixed(1)}`;
    }
    return d;
  };
  const c1 = useMemo(() => curve((p) => -Math.log(p)), [width]); // eslint-disable-line react-hooks/exhaustive-deps
  const c0 = useMemo(() => curve((p) => -Math.log(1 - p)), [width]); // eslint-disable-line react-hooks/exhaustive-deps
  const cost = y === 1 ? -Math.log(yhat) : -Math.log(1 - yhat);
  const sq = (yhat - y) ** 2;

  return (
    <WidgetFrame
      title="Log loss · one example"
      controls={
        <>
          <div className="flex gap-2">
            <WButton active={y === 1} onClick={() => setY(1)}>true y = 1</WButton>
            <WButton active={y === 0} onClick={() => setY(0)}>true y = 0</WButton>
          </div>
          <Slider label="prediction ŷ" value={yhat} min={0.001} max={0.999} step={0.001} onChange={setYhat} format={(v) => v.toFixed(3)} />
          <Readout items={[["log loss", cost.toFixed(3), "text-accent"], ["squared error", sq.toFixed(3)]]} />
        </>
      }
      caption="Only the curve for the true label is active. Push ŷ toward the wrong end and log loss climbs without bound, while squared error never exceeds 1: that is the hard penalty for confident mistakes."
    >
      <div ref={wrapRef}>
        <svg width={width} height={h} className="block">
          <Axis ticks={[0, 0.25, 0.5, 0.75, 1]} scale={sx} at={h - m.b} orient="bottom" grid={h - m.b - m.t} format={(v) => v.toFixed(2)} label="ŷ (predicted probability)" labelPos={(m.l + width - m.r) / 2} />
          <Axis ticks={[0, 1, 2, 3, 4, 5]} scale={sy} at={m.l} orient="left" grid={width - m.l - m.r} />
          <path d={c0} fill="none" className={cn("stroke-ink transition-opacity", y === 0 ? "opacity-100" : "opacity-20")} strokeWidth={y === 0 ? 2 : 1.2} />
          <path d={c1} fill="none" className={cn("stroke-ink transition-opacity", y === 1 ? "opacity-100" : "opacity-20")} strokeWidth={y === 1 ? 2 : 1.2} />
          <text x={sx(0.06)} y={sy(4.4)} className={cn("fill-ink font-mono text-[10px]", y === 1 ? "" : "opacity-40")}>−log(ŷ)</text>
          <text x={sx(0.94)} y={sy(4.4)} textAnchor="end" className={cn("fill-ink font-mono text-[10px]", y === 0 ? "" : "opacity-40")}>−log(1 − ŷ)</text>
          {/* Squared error for comparison */}
          <path d={`M${sx(0)} ${sy(y === 1 ? 1 : 0)} ${Array.from({ length: 41 }, (_, i) => `L${sx(i / 40)} ${sy((i / 40 - y) ** 2)}`).join(" ")}`} fill="none" className="stroke-muted" strokeDasharray="3 3" />
          <line x1={sx(yhat)} x2={sx(yhat)} y1={h - m.b} y2={sy(Math.min(cost, 5))} className="stroke-accent" strokeWidth={1.5} />
          <circle cx={sx(yhat)} cy={sy(Math.min(cost, 5))} r={5} className="fill-accent" />
          <text x={clamp(sx(yhat) + 9, m.l, width - 110)} y={Math.max(m.t + 10, sy(Math.min(cost, 5)) - 8)} className="fill-ink font-mono text-[11px]">
            cost = {cost.toFixed(2)}
          </text>
        </svg>
      </div>
    </WidgetFrame>
  );
}

// ---- Threshold lab: confusion matrix + fitted curve ---------------------------

function Matrix({ c, compact }: { c: ReturnType<typeof confusion>; compact?: boolean }) {
  const cells: [string, number, boolean][] = [
    ["TN", c.tn, true],
    ["FP", c.fp, false],
    ["FN", c.fn, false],
    ["TP", c.tp, true],
  ];
  const size = compact ? "h-14" : "h-24";
  return (
    <div className={cn("grid grid-cols-[auto_1fr_1fr] gap-1.5 font-mono", compact ? "text-[10px]" : "text-[11px]")}>
      <span />
      <span className="pb-1 text-center text-muted">pred. fail</span>
      <span className="pb-1 text-center text-muted">pred. pass</span>
      {cells.map(([k, v, ok], i) => (
        <div key={k} className="contents">
          {i % 2 === 0 && <span className="flex items-center pr-2 text-muted">{i === 0 ? "act. fail" : "act. pass"}</span>}
          <div
            className={cn("relative flex flex-col items-center justify-center overflow-hidden rounded-[3px] border transition-colors duration-300", size, ok ? "border-ink/30" : "border-accent/40")}
          >
            <span
              aria-hidden="true"
              className={cn("absolute inset-0 origin-bottom transition-transform duration-300", ok ? "bg-pulse/20" : "bg-accent/20")}
              style={{ transform: `scaleY(${v / 50})` }}
            />
            <span className={cn("relative tabular-nums text-ink", compact ? "text-[15px]" : "text-[22px]")}>{v}</span>
            <span className="relative text-[9px] tracking-[0.14em] text-muted">{k}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function MetricBars({ c }: { c: ReturnType<typeof confusion> }) {
  const rows: [string, number][] = [["accuracy", c.accuracy], ["precision", c.precision], ["recall", c.recall], ["F1", c.f1]];
  return (
    <div className="flex flex-col gap-2.5 font-mono text-[11px]">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[70px_1fr_40px] items-center gap-3">
          <span className="text-muted">{k}</span>
          <span className="relative h-1.5 overflow-hidden rounded-full bg-rule-soft">
            <span className="absolute inset-y-0 left-0 rounded-full bg-accent transition-[width] duration-300" style={{ width: `${v * 100}%` }} />
          </span>
          <span className="text-right tabular-nums text-ink">{pct(v)}</span>
        </div>
      ))}
    </div>
  );
}

export function ThresholdLab({ mode = "matrix" }: { mode?: "matrix" | "boundary" }) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const { animate } = useShouldAnimate(svgRef);
  const clipId = useId().replace(/:/g, "");
  const [threshold, setThreshold] = useState(0.5);
  const [hover, setHover] = useState<number | null>(null);

  // Boundary mode replays training: the curve tightens from flat (θ = 0) to the final fit.
  const [iter, setIter] = useState(mode === "boundary" ? 0 : 2000);
  const [training, setTraining] = useState(mode === "boundary");
  const iterRef = useRef(iter);
  iterRef.current = iter;
  useRaf(training && animate, (_t, dt) => {
    // Ease: the curve changes fastest early on, so step slowly at first.
    const i = iterRef.current;
    const n = Math.min(2000, i + Math.max(1, Math.round(i * dt * 2.2)));
    iterRef.current = n;
    setIter(n);
    if (n >= 2000) {
      setTraining(false);
      return true;
    }
  });
  const shownIter = animate || !training ? iter : 2000;
  const theta = TRAIN[shownIter];
  const c = confusion(threshold, theta);
  const boundary = hoursAt(theta, threshold);

  const plotW = mode === "matrix" && width >= 640 ? width * 0.56 : width;
  const h = mode === "matrix" ? 240 : Math.max(260, Math.min(340, width * 0.52));
  const m = { t: 16, r: 14, b: 42, l: 46 };
  const sx = scaleLinear([0, 10], [m.l, plotW - m.r]);
  const sy = scaleLinear([-0.08, 1.08], [h - m.b, m.t]);
  let d = "";
  for (let i = 0; i <= 120; i++) {
    const hrs = (10 * i) / 120;
    d += `${i ? "L" : "M"}${sx(hrs).toFixed(1)} ${sy(prob(theta, hrs)).toFixed(1)}`;
  }
  const boundaryVisible = Number.isFinite(boundary) && boundary >= 0 && boundary <= 10;

  const plot = (
    <svg ref={svgRef} width={plotW} height={h} className="block shrink-0 touch-none" onPointerLeave={() => setHover(null)}>
      <defs>
        <clipPath id={clipId}>
          <rect x={m.l} y={m.t} width={plotW - m.l - m.r} height={h - m.t - m.b} />
        </clipPath>
      </defs>
      <Axis ticks={niceTicks(0, 10, plotW < 420 ? 5 : 10)} scale={sx} at={h - m.b} orient="bottom" grid={h - m.b - m.t} label="hours studied" labelPos={(m.l + plotW - m.r) / 2} />
      <Axis ticks={[0, 0.5, 1]} scale={sy} at={m.l} orient="left" format={(v) => v.toFixed(1)} />
      <g clipPath={`url(#${clipId})`}>
        {boundaryVisible && (
          <>
            <rect x={sx(boundary)} y={m.t} width={plotW - m.r - sx(boundary)} height={h - m.t - m.b} className="fill-pulse/5 transition-[x]" />
            <line x1={sx(boundary)} x2={sx(boundary)} y1={m.t} y2={h - m.b} className="stroke-ink" strokeDasharray="3 4" />
          </>
        )}
        <line x1={m.l} x2={plotW - m.r} y1={sy(threshold)} y2={sy(threshold)} className="stroke-accent" strokeOpacity={0.5} strokeDasharray="2 3" />
        <path d={d} fill="none" className="stroke-ink" strokeWidth={2} />
      </g>
      {STUDENTS.map((s, i) => {
        const pred = prob(theta, s.hours) >= threshold ? 1 : 0;
        const wrong = pred !== s.passed;
        return (
          <g key={i} onPointerEnter={() => setHover(i)}>
            {wrong && <circle cx={sx(s.hours)} cy={sy(s.passed + JITTER[i])} r={7} className="fill-none stroke-accent" strokeWidth={1.2} />}
            <circle
              cx={sx(s.hours)}
              cy={sy(s.passed + JITTER[i])}
              r={3.4}
              className={s.passed ? "fill-pulse" : "fill-accent"}
              fillOpacity={0.85}
            />
          </g>
        );
      })}
      {boundaryVisible && (
        <text
          x={sx(boundary) > m.l + 110 ? sx(boundary) - 7 : sx(boundary) + 7}
          y={sy(0.72)}
          textAnchor={sx(boundary) > m.l + 110 ? "end" : "start"}
          className="pointer-events-none fill-ink font-mono text-[10px]"
        >
          boundary {boundary.toFixed(2)} h
        </text>
      )}
      {hover !== null && (
        <text x={m.l + 6} y={h - m.b - 8} className="pointer-events-none fill-muted font-mono text-[10px]">
          {STUDENTS[hover].hours} h · {STUDENTS[hover].passed ? "passed" : "failed"} · p̂ = {prob(theta, STUDENTS[hover].hours).toFixed(2)}
        </text>
      )}
    </svg>
  );

  return (
    <WidgetFrame
      title={mode === "matrix" ? "Confusion matrix · move the threshold" : "Fitted model · 100 students"}
      tag={mode === "boundary" ? "live" : "interactive"}
      controls={
        <>
          <Slider label="threshold p̂ ≥" value={threshold} min={0.02} max={0.98} step={0.01} onChange={setThreshold} />
          {mode === "boundary" && (
            <WButton onClick={() => { setIter(0); setTraining(true); }}>{training && animate ? `Training · iter ${iter}` : "Replay training"}</WButton>
          )}
          <WButton onClick={() => setThreshold(0.5)} active={threshold === 0.5}>Reset to 0.5</WButton>
          {mode === "boundary" && (
            <Readout items={[["log loss", logLoss(theta[0], theta[1], Zs.z, P).toFixed(3), "text-accent"], ["accuracy", pct(c.accuracy)]]} />
          )}
        </>
      }
      caption={
        mode === "matrix"
          ? "Synthetic exam data (100 students, regenerated to match the post). At the default 0.5 threshold the model gets 46 / 4 / 4 / 46. Raise the threshold and precision climbs while recall falls; lower it and the reverse. Ringed dots are the misclassified students."
          : "The fitted logistic curve over pass (green) and fail (orange) outcomes, trained live with the post's settings. The dashed line is the decision boundary: the hours studied at which the predicted probability crosses the threshold."
      }
    >
      <div ref={wrapRef} className={cn(mode === "matrix" && width >= 640 && "flex items-start gap-6")}>
        {plot}
        {mode === "matrix" && (
          <div className={cn("flex flex-1 flex-col gap-5", width < 640 && "mt-4")}>
            <Matrix c={c} />
            <MetricBars c={c} />
          </div>
        )}
      </div>
    </WidgetFrame>
  );
}
