import Reveal from "@/components/Reveal";
import { cn } from "@/lib/cn";
import { sectionHeadGrid, sectionNum, sectionTitle } from "@/lib/ui";

type SectionHeadProps = {
  num: string;
  title: string;
  italic: string;
  id?: string;
};

export default function SectionHead({ num, title, italic, id }: SectionHeadProps) {
  return (
    <Reveal className={cn(sectionHeadGrid, "items-baseline")}>
      <p className={sectionNum} aria-hidden="true">
        {num} ——
      </p>
      <h2 id={id} className={sectionTitle}>
        {title} <em>{italic}</em>
      </h2>
    </Reveal>
  );
}
