import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type FigureProps = {
  /** "1" → "Fig. 1" */
  n: string;
  caption: ReactNode;
  children: ReactNode;
  className?: string;
  /** Classes for the plot area (set its height/aspect here). */
  plotClassName?: string;
  /** Short mono tag shown top-right, e.g. "live" */
  tag?: string;
};

/** A paper-style figure: framed plot area with corner ticks and a numbered caption. */
export default function Figure({ n, caption, children, className, plotClassName, tag = "live" }: FigureProps) {
  return (
    <figure className={cn("m-0", className)}>
      <div
        className={cn(
          "figure-frame relative overflow-hidden rounded-[3px] border border-rule bg-bg/60 backdrop-blur-[2px]",
          plotClassName
        )}
      >
        {children}
      </div>
      <figcaption className="mt-3 flex items-start justify-between gap-6 text-[13px] leading-snug text-muted">
        <span className="max-w-[60ch]">
          <span className="mr-1.5 font-mono text-[11px] tracking-widest text-ink uppercase">Fig. {n}</span>
          {caption}
        </span>
        {tag && (
          <span className="inline-flex shrink-0 items-center gap-1.5 pt-0.5 font-mono text-[9px] tracking-[0.16em] uppercase">
            <span className="size-1.5 animate-pulse-ring rounded-full bg-pulse" aria-hidden="true" />
            {tag}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
