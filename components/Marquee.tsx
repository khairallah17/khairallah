import { cn } from "@/lib/cn";

const ITEMS = [
  "Agentic AI",
  "—",
  "FastAPI",
  "—",
  "LangGraph",
  "—",
  "Vector retrieval",
  "—",
  "Model serving",
  "—",
  "Architecture",
  "—",
  "PyTorch",
  "—",
  "Docker",
  "—",
] as const;

export default function Marquee() {
  const row = [...ITEMS, ...ITEMS, ...ITEMS];

  return (
    <div
      className="group/marquee relative mt-6 overflow-hidden border-y border-rule [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
      aria-hidden="true"
    >
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap py-[18px] font-serif text-[22px] font-light tracking-tight text-ink italic group-hover/marquee:[animation-play-state:paused] md:text-[28px]">
        {row.map((text, index) => (
          <span key={`${text}-${index}`} className={cn(text === "—" && "not-italic text-rule")}>
            {text}
          </span>
        ))}
      </div>
    </div>
  );
}
