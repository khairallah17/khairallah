import { SKILLS } from "@/data/skills";
import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import SectionHead from "@/components/ui/SectionHead";
import { colLabel, sectionPadding } from "@/lib/ui";

export default function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-heading" className={sectionPadding}>
      <Shell>
        <SectionHead num="03" title="What I" italic="work with." id="skills-heading" />
        <Reveal className="grid gap-6 max-[900px]:grid-cols-2 max-[900px]:gap-6 md:grid-cols-[200px_repeat(3,1fr)] md:gap-10">
          <p className={colLabel}>Toolkit</p>
          {Object.entries(SKILLS).map(([cat, items]) => (
            <section key={cat} aria-labelledby={`skill-${cat}`}>
              <h3
                id={`skill-${cat}`}
                className="mb-4 font-mono text-[11px] font-medium tracking-[0.12em] text-accent uppercase"
              >
                {cat}
              </h3>
              <ul className="m-0 list-none p-0">
                {items.map((item) => (
                  <li
                    key={item}
                    className="list-none py-1.5 font-serif text-[22px] font-light tracking-tight"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </Reveal>
      </Shell>
    </section>
  );
}
