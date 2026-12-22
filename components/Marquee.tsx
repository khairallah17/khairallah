import { cn } from "@/lib/cn";

/** Alternates a term with the maths behind it. `math: true` items render in mono. */
const ITEMS: { text: string; math?: boolean }[] = [
  { text: "Agentic AI" },
  { text: "π(a | s)", math: true },
  { text: "Vector retrieval" },
  { text: "cos(q, d) = q·d / (|q| |d|)", math: true },
  { text: "LangGraph" },
  { text: "softmax(QKᵀ/√d)·V", math: true },
  { text: "Model serving" },
  { text: "θ ← θ − η∇L(θ)", math: true },
  { text: "FastAPI" },
  { text: "p(y | x, D)", math: true },
  { text: "Architecture" },
  { text: "σ(z) = 1 / (1 + e⁻ᶻ)", math: true },
];

export default function Marquee() {
  const row = [...ITEMS, ...ITEMS, ...ITEMS];

  return (
    <div
      className="group/marquee relative overflow-hidden border-y border-rule bg-bg/70 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]"
      aria-hidden="true"
    >
      <div className="flex w-max animate-marquee items-baseline gap-12 whitespace-nowrap py-[18px] group-hover/marquee:[animation-play-state:paused]">
        {row.map((item, index) => (
          <span
            key={`${item.text}-${index}`}
            className={cn(
              item.math
                ? "font-mono text-[13px] tracking-wide text-accent md:text-[15px]"
                : "font-serif text-[22px] font-light tracking-tight text-ink italic md:text-[28px]"
            )}
          >
            {item.text}
          </span>
        ))}
      </div>
    </div>
  );
}
