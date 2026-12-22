import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

const CYCLE = 4.8; // seconds for one signal to cross the whole pipeline

/**
 * A system pipeline drawn as nodes on a line, with a signal travelling through it.
 * Pure CSS: each node "pings" at the moment the signal reaches it.
 */
export default function Pipeline({ steps, className }: { steps: string[]; className?: string }) {
  const last = steps.length - 1;
  return (
    <div className={cn("pipeline relative py-3", className)} aria-label={`Pipeline: ${steps.join(" → ")}`} role="img">
      {/* Track: inset by half a node label so the line starts and ends at node centres */}
      <div className="absolute inset-x-[calc(50%/var(--n))] top-[17.5px] h-px bg-rule" style={{ "--n": steps.length } as CSSProperties}>
        <span
          className="pipeline-signal absolute top-1/2 left-0 size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-accent)_25%,transparent)]"
          style={{ animationDuration: `${CYCLE}s` }}
        />
      </div>
      <ol className="relative m-0 grid list-none p-0" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((step, i) => (
          <li key={step} className="flex flex-col items-center gap-2.5 text-center">
            <span
              className="pipeline-node block size-[11px] rounded-full border border-ink bg-bg"
              style={{ animationDuration: `${CYCLE}s`, animationDelay: `${(i / last) * CYCLE * 0.8}s` }}
            />
            <span className="font-mono text-[10px] leading-tight tracking-wider text-muted uppercase max-sm:text-[8.5px] max-sm:tracking-normal">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
