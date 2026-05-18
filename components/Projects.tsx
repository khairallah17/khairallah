import { PROJECTS } from "@/data/projects";
import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import SectionHead from "@/components/ui/SectionHead";
import { monoMeta, sectionPadding } from "@/lib/ui";
import { cn } from "@/lib/cn";

const projectLink = cn(
  "group/project relative grid items-start gap-4 border-b border-rule py-6 transition-[padding] duration-300 max-[900px]:grid-cols-[40px_1fr_24px] max-[900px]:gap-4 max-[900px]:py-6",
  "md:grid-cols-[60px_1.4fr_1fr_1fr_90px] md:gap-8 md:py-9",
  "before:absolute before:top-0 before:bottom-0 before:left-0 before:w-[3px] before:origin-top before:scale-y-0 before:bg-accent before:transition-transform before:duration-300 before:ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:pl-4 hover:before:scale-y-100"
);

export default function Projects() {
  return (
    <section id="work" aria-labelledby="work-heading" className={sectionPadding}>
      <Shell>
        <SectionHead num="02" title="Selected" italic="work." id="work-heading" />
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
                    aria-label={`${p.name} — ${p.italic} (opens in new tab)`}
                  >
                    <span className={cn(monoMeta, "pt-1.5 text-xs normal-case")} aria-hidden="true">
                      {p.n}
                    </span>
                    <div className="max-[900px]:col-span-1">
                      <h3 className="mb-2 font-serif text-[32px] font-light leading-[1.05] tracking-tight [font-variation-settings:'SOFT'_50] [&_em]:italic [&_em]:text-muted [&_em]:[font-variation-settings:'SOFT'_100,'WONK'_1]">
                        {p.name} <em>— {p.italic}</em>
                      </h3>
                      <p className="m-0 max-w-[36ch] text-pretty text-[15px] text-ink-soft">
                        {p.blurb}
                      </p>
                      <ul
                        className="m-0 flex list-none flex-wrap gap-1.5 pt-1.5 max-[900px]:col-start-2"
                        aria-label="Technologies"
                      >
                        {p.stack.map((s) => (
                          <li key={s} className="list-none">
                            <span className="rounded-full border border-rule px-2.5 py-1 font-mono text-[11px] tracking-wide text-muted">
                              {s}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className={cn(monoMeta, "pt-1.5 max-[900px]:col-start-2")}>
                      <span className="mb-1 block text-ink">{p.year}</span>
                      {p.role}
                    </div>
                    <div className={cn(monoMeta, "pt-1.5 max-[900px]:col-start-2 max-[900px]:hidden md:block")}>
                      <span className="mb-1 block text-ink">Repo</span>
                      github
                    </div>
                    <span
                      className="flex items-start justify-end pt-1 group-hover/project:[&_svg]:translate-x-1 group-hover/project:[&_svg]:-translate-y-1"
                      aria-hidden="true"
                    >
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 22 22"
                        fill="none"
                        className="transition-transform duration-200"
                        aria-hidden="true"
                      >
                        <path
                          d="M5 17 L17 5 M8 5 H17 V14"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        />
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
