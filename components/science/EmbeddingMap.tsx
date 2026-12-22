"use client";

import { useRef } from "react";
import { mulberry32, useInView } from "@/lib/canvas";
import type { SkillsRecord } from "@/types/content";

const W = 1200;
const H = 470;
const CENTERS: [number, number][] = [
  [210, 215],
  [600, 275],
  [990, 205],
];
// Slots around a cluster centre (two columns, three rows), jittered per item.
const SLOTS: [number, number][] = [
  [-88, -92],
  [88, -78],
  [-98, 8],
  [92, 22],
  [-72, 108],
  [82, 118],
];

/**
 * Fig. 3: the toolkit drawn as a 2D "embedding": one cluster per category.
 * Points fly in from scattered positions the first time the figure is seen,
 * then drift gently. Hovering a cluster dims the others.
 */
export default function EmbeddingMap({ skills }: { skills: SkillsRecord }) {
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: true, rootMargin: "0px 0px -15% 0px" });
  const rand = mulberry32(7);

  const clusters = Object.entries(skills).map(([category, items], c) => {
    const [cx, cy] = CENTERS[c % CENTERS.length];
    const points = items.map((label, i) => {
      const [sx, sy] = SLOTS[i % SLOTS.length];
      return {
        label,
        x: cx + sx + (rand() - 0.5) * 24,
        y: cy + sy + (rand() - 0.5) * 20,
        // Scattered start position for the fly-in.
        fromX: 60 + rand() * (W - 120),
        fromY: 40 + rand() * (H - 80),
        delay: c * 0.12 + i * 0.07,
        drift: rand() * 4,
      };
    });
    return { category, cx, cy, points };
  });

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className="embed block h-auto w-full overflow-visible"
      aria-hidden="true"
    >
      {/* Axes */}
      <g className="text-rule" stroke="currentColor" strokeDasharray="2 5">
        <line x1={20} y1={H - 24} x2={W - 20} y2={H - 24} />
        <line x1={20} y1={20} x2={20} y2={H - 24} />
      </g>
      <text x={W - 20} y={H - 32} textAnchor="end" className="fill-muted font-mono text-[11px]">
        z₁
      </text>
      <text x={30} y={32} className="fill-muted font-mono text-[11px]">
        z₂
      </text>

      {clusters.map(({ category, cx, cy, points }) => (
        <g key={category} className="embed-cluster transition-opacity duration-300">
          {/* Cluster hull, faint */}
          <ellipse
            cx={cx}
            cy={cy + 12}
            rx={175}
            ry={150}
            className={`fill-accent/[0.04] stroke-accent/30 transition-opacity duration-700 ${seen ? "opacity-100" : "opacity-0"}`}
            strokeDasharray="3 6"
          />
          <text
            x={cx}
            y={cy - 150}
            textAnchor="middle"
            className={`fill-accent font-mono text-[12px] tracking-[0.14em] uppercase transition-opacity duration-700 ${seen ? "opacity-100" : "opacity-0"}`}
          >
            {category}
          </text>
          {/* Centroid */}
          <path
            d={`M${cx - 5} ${cy} H${cx + 5} M${cx} ${cy - 5} V${cy + 5}`}
            className="stroke-ink"
            strokeWidth={1.2}
          />
          {points.map((p) => (
            <g key={p.label}>
              <line
                x1={cx}
                y1={cy}
                x2={p.x}
                y2={p.y}
                className={`stroke-rule transition-opacity duration-700 ${seen ? "opacity-100" : "opacity-0"}`}
                style={{ transitionDelay: `${p.delay + 0.6}s` }}
                strokeDasharray="1 4"
              />
              <g
                className="transition-transform duration-[1300ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
                style={{
                  transform: `translate(${seen ? p.x : p.fromX}px, ${seen ? p.y : p.fromY}px)`,
                  transitionDelay: `${p.delay}s`,
                }}
              >
                <g className="embed-drift" style={{ animationDelay: `-${p.drift}s` }}>
                  <circle r={5} className="fill-bg stroke-ink" strokeWidth={1.3} />
                  <circle r={2.2} className="fill-accent" />
                  <text
                    y={24}
                    textAnchor="middle"
                    className="fill-ink font-serif text-[17px] font-light tracking-tight"
                  >
                    {p.label}
                  </text>
                </g>
              </g>
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
