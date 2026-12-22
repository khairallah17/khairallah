import Link from "next/link";
import Reveal from "@/components/Reveal";
import Marquee from "@/components/Marquee";
import Shell from "@/components/layout/Shell";
import Figure from "@/components/science/Figure";
import NeuralField from "@/components/science/NeuralField";
import CountUp from "@/components/science/CountUp";
import { PROJECTS } from "@/data/projects";
import { getAllPosts } from "@/lib/posts";
import { btn, btnGhost, ctaRow } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { SHOW_UPWORK } from "@/lib/site";

// Build date: the page is static, so this is "last revised" in paper terms.
const REVISION = new Date().toISOString().slice(0, 7).replace("-", ".");

export default function Hero() {
  const metrics = [
    { value: PROJECTS.length, suffix: "", label: "AI systems built end-to-end" },
    { value: getAllPosts().length, suffix: "", label: "Technical notes published" },
    { value: 4, suffix: "+", label: "Years writing software" },
    { value: 3, suffix: "", label: "Languages · EN FR AR" },
  ];

  return (
    <section id="top" aria-labelledby="hero-heading" className="relative overflow-hidden pt-14 md:pt-20">
      <Shell>
        {/* Preprint header line */}
        <Reveal className="mb-12 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-rule pb-4 font-mono text-[11px] tracking-widest text-muted uppercase md:mb-16">
          <span className="text-accent">Working paper · rev. {REVISION}</span>
          <span>cs.AI · cs.LG · cs.DC</span>
          <span>Paris, France</span>
          <span className="ml-auto inline-flex items-center gap-2 max-[640px]:ml-0" role="status">
            <span className="size-1.5 animate-pulse-ring rounded-full bg-pulse" aria-hidden="true" />
            Available for projects
          </span>
        </Reveal>

        <div className="grid items-center gap-12 pb-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div>
            <h1
              id="hero-heading"
              className={cn(
                "mb-6 font-serif text-[clamp(52px,8vw,118px)] font-light leading-[0.94] tracking-[-0.035em]",
                "[font-variation-settings:'SOFT'_50,'WONK'_0]"
              )}
            >
              <span className="block overflow-hidden py-[0.05em]">
                <span className="block animate-line-rise [animation-delay:0.1s] motion-reduce:animate-none">
                  Mohammed
                </span>
              </span>
              <span className="block overflow-hidden py-[0.05em]">
                <span className="block animate-line-rise [animation-delay:0.28s] motion-reduce:animate-none">
                  <em className="font-light italic text-muted [font-variation-settings:'SOFT'_100,'WONK'_1]">
                    Khairallah
                  </em>
                </span>
              </span>
            </h1>

            <p className="mb-8 font-mono text-xs tracking-wide text-muted">
              AI / ML Engineer <span className="text-accent">·</span> Agentic systems &amp; ML infrastructure
            </p>

            <p className="mb-10 max-w-[600px] text-pretty text-[18px] leading-relaxed text-ink-soft [&_em]:font-serif [&_em]:italic [&_em]:text-ink">
              <span className="mr-2 font-mono text-[11px] tracking-[0.16em] text-ink uppercase">Abstract —</span>
              I architect <em>Agentic AI</em> systems and ML infrastructure for enterprise workflows.
              From high-performance FastAPI microservices to containerized model pipelines, I design
              the seam where intelligent systems meet production reality.
            </p>

            <div className={ctaRow}>
              <a className={btn} href="https://cal.com/khairallah" target="_blank" rel="noopener noreferrer">
                Book a call <span className="arrow" aria-hidden="true">→</span>
              </a>
              <Link className={btnGhost} href="/#work">
                Selected work
              </Link>
              {SHOW_UPWORK && (
                <a
                  className={btnGhost}
                  href="https://upwork.com/freelancers/khairallahmohammed"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Hire on Upwork <span className="arrow" aria-hidden="true">→</span>
                </a>
              )}
            </div>
          </div>

          <Reveal>
            <Figure
              n="1"
              plotClassName="h-[320px] sm:h-[400px] lg:h-[460px]"
              caption={
                <>
                  A small feed-forward network, forward pass running live. Orange edges carry negative
                  weights. <span className="max-lg:hidden">Move your cursor over it to inject signal.</span>
                </>
              }
            >
              <NeuralField />
            </Figure>
          </Reveal>
        </div>

        {/* Key figures, counted up on first view */}
        <Reveal stagger as="dl" className="mb-14 grid grid-cols-2 border-t border-rule md:grid-cols-4">
          {metrics.map((m, i) => (
            <div
              key={m.label}
              className={cn(
                "flex flex-col-reverse border-b border-rule py-6 pr-4 md:border-b-0",
                i > 0 && "md:border-l md:pl-6",
                i % 2 === 1 && "max-md:border-l max-md:pl-5"
              )}
            >
              <dt className="mt-2 font-mono text-[10px] tracking-[0.14em] text-muted uppercase">{m.label}</dt>
              <dd className="m-0 font-serif text-[clamp(40px,5vw,64px)] leading-none font-light tracking-tight">
                <CountUp value={m.value} suffix={m.suffix} />
              </dd>
            </div>
          ))}
        </Reveal>
      </Shell>

      <Marquee />
    </section>
  );
}
