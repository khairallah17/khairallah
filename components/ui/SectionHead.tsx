import Reveal from "@/components/Reveal";
import { cn } from "@/lib/cn";
import { sectionHeadGrid, sectionNum, sectionTitle } from "@/lib/ui";

type SectionHeadProps = {
  num: string;
  title: string;
  italic: string;
  id?: string;
  /** Short mono annotation shown under the § number, e.g. "abstract" */
  label?: string;
};

export default function SectionHead({ num, title, italic, id, label }: SectionHeadProps) {
  return (
    <Reveal className={cn(sectionHeadGrid, "items-baseline")}>
      <p className={cn(sectionNum, "flex flex-col gap-1.5")} aria-hidden="true">
        <span>
          <span className="text-accent">§</span> {num}
        </span>
        {label && <span className="text-[10px] tracking-[0.16em] uppercase">{label}</span>}
      </p>
      <div>
        <h2 id={id} className={sectionTitle}>
          {title} <em>{italic}</em>
        </h2>
        <div className="section-rule mt-7 h-px bg-rule" aria-hidden="true" />
      </div>
    </Reveal>
  );
}
