"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CARS, zscore } from "@/lib/datasets";
import { Axis, Readout, Slider, WButton, WidgetFrame, clamp, scaleLinear, useRaf, useShouldAnimate, useWidth } from "./kit";

const KM = CARS.map((c) => c.km);
const { mu, sd, z: Z } = zscore(KM);

/** Standard normal CDF (Abramowitz & Stegun 7.1.26, |error| < 1.5e-7). */
function phi(x: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x / Math.SQRT2));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-(x * x) / 2);
  return 0.5 * (1 + Math.sign(x) * y);
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export default function Normalisation() {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const { animate, reduced } = useShouldAnimate(svgRef);
  const [t, setT] = useState(0);
  const [target, setTarget] = useState<0 | 1 | null>(1);
  const [hover, setHover] = useState<number | null>(null);

  // Animate toward `target` once in view; the slider takes over when touched.
  // Without motion, jump straight to the normalised view so the controls match the plot.
  useEffect(() => {
    if (reduced) {
      setT(1);
      setTarget(null);
    }
  }, [reduced]);

  const tRef = useRef(t);
  tRef.current = t;
  useRaf(target !== null && animate, (_t, dt) => {
    const n = clamp(tRef.current + (target === 1 ? dt : -dt) / 1.6, 0, 1);
    tRef.current = n;
    setT(n);
    if (n === target) {
      setTarget(null);
      return true;
    }
  });
  const k = animate || target === null ? ease(t) : 1;

  const m = { l: 46, r: 16 };
  const stripH = 92;
  const cdfH = Math.max(170, Math.min(220, width * 0.34));
  const h = stripH + cdfH + 40;
  const rawScale = scaleLinear([0, 260_000], [m.l, width - m.r]);
  const zScale = scaleLinear([-3, 3], [m.l, width - m.r]);
  const pos = (i: number) => (1 - k) * rawScale(KM[i]) + k * zScale(Z[i]);
  const cdfTop = stripH + 22;
  const cy = scaleLinear([0, 1], [cdfTop + cdfH - 26, cdfTop]);

  const cdfPath = useMemo(() => {
    let d = "";
    for (let i = 0; i <= 120; i++) {
      const v = -3 + (6 * i) / 120;
      d += `${i ? "L" : "M"}${zScale(v).toFixed(1)} ${cy(phi(v)).toFixed(1)}`;
    }
    return d;
  }, [zScale, cy]);

  // Axis labels morph too: mean and ±1σ markers in whichever units are showing.
  const markers = [-2, -1, 0, 1, 2].map((s) => ({ s, x: (1 - k) * rawScale(mu + s * sd) + k * zScale(s) }));

  return (
    <WidgetFrame
      title="Z-score normalisation · 24 cars"
      tag="live"
      controls={
        <>
          <Slider label="raw → normalised" value={t} min={0} max={1} step={0.01} onChange={(v) => { setTarget(null); setT(v); }} />
          <div className="flex gap-2">
            <WButton onClick={() => setTarget(0)} active={t === 0}>Raw km</WButton>
            <WButton onClick={() => setTarget(1)} active={t === 1}>z-scores</WButton>
          </div>
          <Readout items={[["μ", `${Math.round(mu).toLocaleString("en-US")} km`], ["σ", `${Math.round(sd).toLocaleString("en-US")} km`]]} />
        </>
      }
      caption="Subtracting μ centres the cloud on 0 and dividing by σ shrinks 240,000 km of spread into a few units. Once normalised, each car is placed on the normal CDF Φ(z): the smooth S-curve the post uses as a sanity check."
    >
      <div ref={wrapRef}>
        <svg ref={svgRef} width={width} height={h} className="block overflow-visible" onPointerLeave={() => setHover(null)}>
          {/* Strip: the 24 mileages on one line */}
          <line x1={m.l} x2={width - m.r} y1={stripH - 24} y2={stripH - 24} className="stroke-rule" />
          {markers.map(({ s, x }) => (
            <g key={s} className="font-mono text-[10px]">
              <line x1={x} x2={x} y1={14} y2={stripH - 20} className={s === 0 ? "stroke-ink" : "stroke-rule"} strokeDasharray={s === 0 ? undefined : "2 3"} />
              <text x={x} y={stripH - 6} textAnchor="middle" className="fill-muted">
                {k > 0.5 ? (s === 0 ? "0" : `${s > 0 ? "+" : ""}${s}`) : s === 0 ? "μ" : `${s > 0 ? "+" : ""}${s}σ`}
              </text>
            </g>
          ))}
          {KM.map((_, i) => (
            <circle
              key={i}
              cx={pos(i)}
              cy={stripH - 24 - 10 - ((i * 37) % 5) * 7}
              r={hover === i ? 5.5 : 4}
              className="cursor-pointer fill-bg stroke-ink"
              strokeWidth={1.4}
              onPointerEnter={() => setHover(i)}
            />
          ))}
          <text x={m.l} y={8} className="fill-muted font-mono text-[10px] tracking-[0.06em]">
            {k < 0.5 ? "mileage (km), 0 → 260k" : "z = (x − μ) / σ, −3 → 3"}
          </text>

          {/* CDF panel fades in with the normalisation */}
          <g style={{ opacity: clamp((k - 0.35) / 0.65, 0, 1) }}>
            <Axis ticks={[-3, -2, -1, 0, 1, 2, 3]} scale={zScale} at={cdfTop + cdfH - 26} orient="bottom" grid={cdfH - 26} label="z" labelPos={(m.l + width - m.r) / 2} />
            <Axis ticks={[0, 0.5, 1]} scale={cy} at={m.l} orient="left" format={(v) => v.toFixed(1)} />
            <path d={cdfPath} fill="none" className="stroke-ink" strokeWidth={1.6} />
            {Z.map((zi, i) => {
              const drop = clamp((k - 0.5) * 2.6 - i * 0.012, 0, 1);
              const y = (1 - drop) * (stripH - 24) + drop * cy(phi(zi));
              return (
                <g key={i}>
                  <line x1={zScale(zi)} x2={zScale(zi)} y1={cy(0)} y2={cy(phi(zi))} className="stroke-accent" strokeOpacity={0.25 * drop} />
                  <circle cx={pos(i)} cy={y} r={hover === i ? 5 : 3.3} className="fill-accent" fillOpacity={drop} />
                </g>
              );
            })}
            <text x={m.l + 6} y={cdfTop + 10} className="fill-muted font-mono text-[10px]">Φ(z)</text>
          </g>

          {hover !== null && (
            <text x={clamp(pos(hover), m.l + 80, width - m.r - 80)} y={stripH + 12} textAnchor="middle" className="pointer-events-none fill-ink font-mono text-[10px]">
              {KM[hover].toLocaleString("en-US")} km → z = {Z[hover].toFixed(2)} · Φ = {phi(Z[hover]).toFixed(2)}
            </text>
          )}
        </svg>
      </div>
    </WidgetFrame>
  );
}
