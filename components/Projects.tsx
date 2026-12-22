import { PROJECTS } from "@/data/projects";
import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import SectionHead from "@/components/ui/SectionHead";
import Pipeline from "@/components/science/Pipeline";
import { monoMeta, sectionPadding } from "@/lib/ui";
import { cn } from "@/lib/cn";

const projectLink = cn(
  "group/project relative grid items-start gap-6 border-b border-rule py-9 transition-[padding] duration-300",
  "md:grid-cols-[90px_1fr] lg:grid-cols-[90px_1fr_minmax(0,440px)] lg:gap-10",
  "before:absolute before:top-0 before:bottom-0 before:left-0 before:w-[3px] before:origin-top before:scale-y-0 before:bg-accent before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:pl-4 hover:before:scale-y-100"
);

export default function Projects() {
  return (
    <section id="work" aria-labelledby="work-heading" className={sectionPadding}>
      <Shell>
        <SectionHead num="02" title="Selected" italic="work." id="work-heading" label="Experiments" />
        <ul className="m-0 list-none border-t border-rule p-0">
          {PROJECTS.map((p) => (
            <li key={p.n} className="list-none">
              <Reveal>
                <article className="m-0">
                  <a
                    className={projectLink}
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${p.name}: ${p.italic} (opens in new tab)`}
                  >
                    <div className={cn(monoMeta, "flex gap-4 pt-1.5 md:flex-col md:gap-1.5")} aria-hidden="true">
                      <span className="text-accent">Exp. {p.n}</span>
                      <span>{p.year}</span>
                    </div>

                    <div>
                      <h3 className="mb-3 pr-10 font-serif text-[clamp(26px,3vw,34px)] font-light leading-[1.08] tracking-tight [font-variation-settings:'SOFT'_50] [&_em]:italic [&_em]:text-muted [&_em]:[font-variation-settings:'SOFT'_100,'WONK'_1]">
                        {p.name}: <em>{p.italic}</em>
                      </h3>
                      <p className="mb-5 max-w-[52ch] text-pretty text-[15px] leading-relaxed text-ink-soft">{p.blurb}</p>
                      <dl className="mb-4 flex flex-wrap gap-x-8 gap-y-1 font-mono text-[11px] tracking-widest uppercase">
                        <div className="flex gap-2">
                          <dt className="text-muted">Role</dt>
                          <dd className="m-0 text-ink">{p.role}</dd>
                        </div>
                        <div className="flex gap-2">
                          <dt className="text-muted">Source</dt>
                          <dd className="m-0 text-ink">GitHub ↗</dd>
                        </div>
                      </dl>
                      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Technologies">
                        {p.stack.map((s) => (
                          <li key={s} className="list-none">
                            <span className="inline-block rounded-full border border-rule px-2.5 py-1 font-mono text-[11px] tracking-wide text-muted transition-colors duration-200 group-hover/project:border-ink/40">
                              {s}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {p.pipeline && (
                      <div className="md:col-start-2 lg:col-start-auto">
                        <div className="figure-frame relative rounded-[3px] border border-rule bg-bg/60 px-3 pt-3 pb-2">
                          <p className="m-0 mb-1 font-mono text-[9px] tracking-[0.16em] text-muted uppercase">
                            System diagram · data flow →
                          </p>
                          <Pipeline steps={p.pipeline} />
                        </div>
                      </div>
                    )}

                    <span
                      className="absolute top-9 right-0 transition-[right] duration-300 group-hover/project:[&_svg]:translate-x-1 group-hover/project:[&_svg]:-translate-y-1 lg:hidden"
                      aria-hidden="true"
                    >
                      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" className="transition-transform duration-200">
                        <path d="M5 17 L17 5 M8 5 H17 V14" stroke="currentColor" strokeWidth="1.2" />
                      </svg>
                    </span>
                  </a>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </Shell>
    </section>
  );
}
