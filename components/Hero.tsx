import Link from "next/link";
import Reveal from "@/components/Reveal";
import Marquee from "@/components/Marquee";
import Shell from "@/components/layout/Shell";
import { btn, btnGhost, ctaRow } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { SHOW_UPWORK } from "@/lib/site";

export default function Hero() {
  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden pt-20 max-[900px]:pt-20 md:pt-[120px]"
    >
      <Shell>
        <Reveal
          as="dl"
          className="mb-14 grid grid-cols-2 gap-4 font-mono text-[11px] tracking-widest text-muted uppercase max-[900px]:mb-14 md:mb-20 md:grid-cols-4 md:gap-6"
        >
          <dt className="mb-1 block font-medium text-accent">Based</dt>
          <dd className="m-0">Paris, France</dd>
          <dt className="mb-1 block font-medium text-accent">Role</dt>
          <dd className="m-0">AI / ML engineer</dd>
          <dt className="mb-1 block font-medium text-accent">Focus</dt>
          <dd className="m-0">Agentic AI · Architecture</dd>
          <dt className="mb-1 block font-medium text-accent">Available</dt>
          <dd className="m-0">
            <time dateTime="2026-06">Jun 2026</time>
          </dd>
        </Reveal>

        <div className="max-w-full pb-24">
          <h1
            id="hero-heading"
            className={cn(
              "mb-12 font-serif text-[clamp(56px,9vw,132px)] font-light leading-[0.94] tracking-[-0.035em]",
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
                <em
                  className={cn(
                    "font-light italic text-muted",
                    "[font-variation-settings:'SOFT'_100,'WONK'_1]"
                  )}
                >
                  Khairallah
                </em>
              </span>
            </span>
          </h1>
          <p className="mb-10 max-w-[620px] text-pretty text-[19px] leading-normal text-ink-soft [&_em]:font-serif [&_em]:italic">
            I architect <em>Agentic AI</em> systems and ML infrastructure for enterprise workflows.
            From high-performance FastAPI microservices to containerized model pipelines, I design
            the seam where intelligent systems meet production reality.
          </p>
          <div className={ctaRow}>
            <a
              className={btn}
              href="https://cal.com/khairallah"
              target="_blank"
              rel="noopener noreferrer"
            >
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
            <p
              className={cn(
                "inline-flex animate-float items-center gap-2 rounded-full border border-rule px-3 py-1.5 font-mono text-[11px] tracking-widest text-muted uppercase"
              )}
              role="status"
            >
              <span
                className="size-1.5 animate-pulse-ring rounded-full bg-pulse"
                aria-hidden="true"
              />
              Available for projects
            </p>
          </div>
        </div>

        <Marquee />
      </Shell>
    </section>
  );
}
