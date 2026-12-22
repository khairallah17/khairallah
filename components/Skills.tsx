import { SKILLS } from "@/data/skills";
import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import SectionHead from "@/components/ui/SectionHead";
import Figure from "@/components/science/Figure";
import EmbeddingMap from "@/components/science/EmbeddingMap";
import { sectionPadding } from "@/lib/ui";

export default function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-heading" className={sectionPadding}>
      <Shell>
        <SectionHead num="03" title="What I" italic="work with." id="skills-heading" label="Methods" />

        {/* Desktop: the toolkit as an embedding map. The lists below carry the content for
            screen readers (sr-only on desktop) and are the visible layout on small screens. */}
        <Reveal className="max-md:hidden">
          <Figure
            n="3"
            tag="hover a cluster"
            plotClassName="px-6 pt-10 pb-8"
            caption={
              <>
                The toolkit, projected to two dimensions. Clusters by category; distances are
                hand-tuned rather than learned (t-SNE would have been overkill).
              </>
            }
          >
            <EmbeddingMap skills={SKILLS} />
          </Figure>
        </Reveal>

        <div className="grid gap-8 sm:grid-cols-3 md:sr-only">
          {Object.entries(SKILLS).map(([cat, items]) => (
            <section key={cat} aria-labelledby={`skill-${cat}`}>
              <h3
                id={`skill-${cat}`}
                className="mb-3 font-mono text-[11px] font-medium tracking-[0.12em] text-accent uppercase"
              >
                {cat}
              </h3>
              <ul className="m-0 list-none border-t border-rule p-0">
                {items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 border-b border-rule-soft py-2 font-serif text-[20px] font-light tracking-tight"
                  >
                    <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Shell>
    </section>
  );
}
