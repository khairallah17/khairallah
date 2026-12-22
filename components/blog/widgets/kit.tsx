"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { useInView, usePrefersReducedMotion } from "@/lib/canvas";

// ---- layout ---------------------------------------------------------------

/** Width of an element, tracked with ResizeObserver. `initial` is used for SSR. */
export function useWidth<T extends HTMLElement>(initial = 640): [RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** Whether a figure should animate: on screen and motion allowed. */
export function useShouldAnimate(ref: RefObject<Element | null>) {
  const inView = useInView(ref, { rootMargin: "0px 0px -10% 0px" });
  const reduced = usePrefersReducedMotion();
  return { inView, reduced, animate: inView && !reduced };
}

/** requestAnimationFrame loop while `active`; the callback gets elapsed seconds since start. */
export function useRaf(active: boolean, onFrame: (t: number, dt: number) => boolean | void) {
  const cb = useRef(onFrame);
  cb.current = onFrame;
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const start = performance.now();
    let last = start;
    const loop = (now: number) => {
      const stop = cb.current((now - start) / 1000, Math.min((now - last) / 1000, 0.05));
      last = now;
      if (!stop) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [active]);
}

// ---- scales & ticks -------------------------------------------------------

export function scaleLinear([d0, d1]: [number, number], [r0, r1]: [number, number]) {
  const k = (r1 - r0) / (d1 - d0 || 1);
  const f = (v: number) => r0 + (v - d0) * k;
  f.invert = (p: number) => d0 + (p - r0) / k;
  return f;
}

/** "Nice" tick values covering [lo, hi] with about `count` ticks. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  const span = hi - lo;
  if (span <= 0) return [lo];
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? 10 * mag;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) ticks.push(+v.toFixed(10));
  return ticks;
}

export const fmt = (v: number, digits = 2) =>
  Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("en-US") : v.toFixed(digits);

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ---- SVG pieces -----------------------------------------------------------

type AxisProps = {
  ticks: number[];
  scale: (v: number) => number;
  /** y position for an x axis, x position for a y axis */
  at: number;
  orient: "bottom" | "left";
  /** Grid lines across the plot: length in px */
  grid?: number;
  format?: (v: number) => string;
  label?: string;
  labelPos?: number;
};

export function Axis({ ticks, scale, at, orient, grid, format = (v) => String(v), label, labelPos }: AxisProps) {
  return (
    <g className="font-mono text-[10px]">
      {ticks.map((t) => {
        const p = scale(t);
        return orient === "bottom" ? (
          <g key={t}>
            {grid !== undefined && <line x1={p} x2={p} y1={at} y2={at - grid} className="stroke-rule-soft" />}
            <line x1={p} x2={p} y1={at} y2={at + 4} className="stroke-rule" />
            <text x={p} y={at + 16} textAnchor="middle" className="fill-muted">
              {format(t)}
            </text>
          </g>
        ) : (
          <g key={t}>
            {grid !== undefined && <line x1={at} x2={at + grid} y1={p} y2={p} className="stroke-rule-soft" />}
            <line x1={at - 4} x2={at} y1={p} y2={p} className="stroke-rule" />
            <text x={at - 7} y={p + 3} textAnchor="end" className="fill-muted">
              {format(t)}
            </text>
          </g>
        );
      })}
      {label &&
        (orient === "bottom" ? (
          <text x={labelPos} y={at + 32} textAnchor="middle" className="fill-muted text-[10px] tracking-[0.08em]">
            {label}
          </text>
        ) : (
          <text
            transform={`translate(${at - 44} ${labelPos}) rotate(-90)`}
            textAnchor="middle"
            className="fill-muted text-[10px] tracking-[0.08em]"
          >
            {label}
          </text>
        ))}
    </g>
  );
}

// ---- controls -------------------------------------------------------------

type SliderProps = {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  className?: string;
};

export function Slider({ label, value, min, max, step = 0.01, onChange, format = (v) => v.toFixed(2), className }: SliderProps) {
  return (
    <label className={cn("flex min-w-[180px] flex-1 flex-col gap-1.5", className)}>
      <span className="flex items-baseline justify-between gap-3 font-mono text-[11px] tracking-wide text-muted">
        <span>{label}</span>
        <span className="tabular-nums text-ink">{format(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="widget-range w-full"
      />
    </label>
  );
}

export function WButton({
  children,
  onClick,
  active,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase transition-colors duration-200",
        active ? "border-ink bg-ink text-bg" : "border-rule text-muted hover:border-ink hover:text-ink",
        className
      )}
    >
      {children}
    </button>
  );
}

/** Small mono key/value readout, e.g. "MSE 1,234". */
export function Readout({ items, className }: { items: [ReactNode, ReactNode, string?][]; className?: string }) {
  return (
    <dl className={cn("m-0 flex flex-wrap gap-x-6 gap-y-1 font-mono text-[11px]", className)}>
      {items.map(([k, v, tone], i) => (
        <div key={i} className="flex gap-2">
          <dt className="text-muted">{k}</dt>
          <dd className={cn("m-0 tabular-nums", tone ?? "text-ink")}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---- frame ----------------------------------------------------------------

type FrameProps = {
  title: string;
  /** Short mono tag, e.g. "interactive" or "live" */
  tag?: string;
  caption?: ReactNode;
  controls?: ReactNode;
  /** Original text version (e.g. an ASCII diagram), offered behind a toggle */
  fallback?: string;
  children: ReactNode;
  className?: string;
};

/** Paper-style frame shared by every interactive figure in the blog. */
export function WidgetFrame({ title, tag = "interactive", caption, controls, fallback, children, className }: FrameProps) {
  const [asText, setAsText] = useState(false);
  return (
    <figure className={cn("widget not-prose my-10", className)}>
      <div className="figure-frame relative rounded-[3px] border border-rule bg-bg/70">
        <div className="flex items-center justify-between gap-4 border-b border-rule-soft px-4 py-2.5">
          <span className="font-mono text-[10px] tracking-[0.16em] text-ink uppercase">{title}</span>
          <span className="flex items-center gap-3">
            {fallback && (
              <button
                type="button"
                onClick={() => setAsText((v) => !v)}
                className="font-mono text-[10px] tracking-[0.12em] text-muted uppercase transition-colors hover:text-accent"
              >
                {asText ? "Show diagram" : "Show as text"}
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 font-mono text-[9px] tracking-[0.16em] text-muted uppercase">
              <span className="size-1.5 animate-pulse-ring rounded-full bg-pulse" aria-hidden="true" />
              {tag}
            </span>
          </span>
        </div>
        {asText && fallback ? (
          <pre className="m-0 overflow-x-auto bg-transparent p-5 font-mono text-[12.5px] leading-[1.5] text-ink-soft">
            {fallback}
          </pre>
        ) : (
          <>
            <div className="p-4 sm:p-5">{children}</div>
            {controls && <div className="flex flex-wrap items-end gap-x-6 gap-y-4 border-t border-rule-soft px-4 py-4 sm:px-5">{controls}</div>}
          </>
        )}
      </div>
      {caption && <figcaption className="mt-3 text-center text-[14px] leading-snug text-muted text-balance">{caption}</figcaption>}
    </figure>
  );
}
