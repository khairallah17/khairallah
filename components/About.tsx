import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import SectionHead from "@/components/ui/SectionHead";
import Figure from "@/components/science/Figure";
import LossLandscape from "@/components/science/LossLandscape";
import { aboutProse, colLabel, sectionPadding } from "@/lib/ui";

const FACTS = [
  ["School", "42 Paris"],
  ["Experience", "4+ years writing software"],
  ["Stack", "Python / TS / C++"],
  ["Method", "Ship → measure → revise"],
  ["Languages", "EN · FR · AR"],
] as const;

export default function About() {
  return (
    <section id="about" aria-labelledby="about-heading" className={sectionPadding}>
      <Shell>
        <SectionHead num="01" title="About," italic="briefly." id="about-heading" label="Introduction" />
        <div className="grid items-start gap-12 md:grid-cols-[200px_1fr] md:gap-10 xl:grid-cols-[200px_1fr_minmax(0,440px)]">
          <p className={colLabel}>Profile</p>

          <Reveal stagger>
            <p className={aboutProse}>
              I build <em>Agentic AI systems</em> and the architecture that lets them run in
              production: FastAPI services, vector stores, model-serving pipelines, and the
              orchestration layer that ties them together.
            </p>
            <p className={aboutProse}>
              My training at <em>42 Paris</em> was systems-first: C, networking, virtualization.
              That foundation shows up every time I have to make a model serve under real latency,
              real load, real cost.
            </p>
            <p className={aboutProse}>
              I work best when the problem is concrete: extracting structure from messy industrial
              data, replacing brittle workflows with agentic pipelines, or making a slow inference
              path five times faster.
            </p>

            {/* Table 1: the facts, typeset like a paper's parameter table */}
            <table className="mt-10 w-full max-w-[560px] border-collapse font-mono text-xs">
              <caption className="mb-3 text-left text-[13px] font-sans text-muted caption-top">
                <span className="mr-1.5 font-mono text-[11px] tracking-widest text-ink uppercase">Table 1</span>
                Parameters of the author.
              </caption>
              <tbody className="border-y border-ink">
                {FACTS.map(([label, value]) => (
                  <tr key={label} className="border-b border-rule-soft last:border-b-0">
                    <th scope="row" className="w-[120px] py-3 pr-4 text-left font-normal tracking-widest text-muted uppercase">
                      {label}
                    </th>
                    <td className="py-3 text-ink">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>

          <Reveal className="md:col-start-2 xl:col-start-auto">
            <Figure
              n="2"
              plotClassName="aspect-square"
              caption={
                <>
                  Two optimisers (SGD with momentum) descending Himmelblau&rsquo;s function from random
                  starts. Crosses mark its four minima. How I think about most problems.
                </>
              }
            >
              <LossLandscape />
            </Figure>
          </Reveal>
        </div>
      </Shell>
    </section>
  );
}
