import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import SectionHead from "@/components/ui/SectionHead";
import { aboutProse, colLabel, sectionPadding } from "@/lib/ui";
import { cn } from "@/lib/cn";

export default function About() {
  return (
    <section id="about" aria-labelledby="about-heading" className={sectionPadding}>
      <Shell>
        <SectionHead num="01" title="About," italic="briefly." id="about-heading" />
        <Reveal
          stagger
          className="grid items-start gap-6 max-[900px]:gap-6 md:grid-cols-[200px_1fr_1fr] md:gap-10"
        >
          <p className={colLabel}>Profile</p>
          <div>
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
          </div>
          <dl className="flex flex-col gap-4">
            {[
              ["School", "42 Paris"],
              ["Years", "4+ writing software"],
              ["Stack", "Python / TS / C++"],
              ["Method", "Ship → measure → revise"],
              ["Languages", "EN · FR · AR"],
            ].map(([label, value], i, arr) => (
              <div
                key={label}
                className={cn(
                  "grid grid-cols-[90px_1fr] gap-4 border-t border-rule-soft py-3.5 font-mono text-xs",
                  i === arr.length - 1 && "border-b border-rule-soft"
                )}
              >
                <dt className="tracking-widest text-muted uppercase">{label}</dt>
                <dd className="m-0 text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Shell>
    </section>
  );
}
