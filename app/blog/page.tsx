import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import { POSTS } from "@/data/posts";
import { toIsoDate } from "@/lib/dates";
import { eyebrow, monoMeta, sectionTitle, shell } from "@/lib/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Writing",
  description: "Notes on AI architecture, ML infrastructure, and systems.",
};

const postRow = cn(
  "group/post grid items-baseline gap-4 border-b border-rule py-9 transition-[padding] duration-200",
  "max-[900px]:grid-cols-[100px_1fr_24px] max-[900px]:gap-4 max-[900px]:py-6",
  "md:grid-cols-[140px_1fr_1fr_100px_24px] md:gap-8",
  "hover:pl-3"
);

export default function BlogPage() {
  return (
    <>
      <Header />
      <main id="main-content">
        <header className={cn(shell, "pt-[120px] pb-16")}>
          <Reveal>
            <p className={eyebrow}>04 —— Writing</p>
            <h1
              className={cn(
                sectionTitle,
                "mt-6 text-[clamp(48px,7vw,96px)] leading-[0.96] tracking-[-0.03em]"
              )}
            >
              Notes from the <em>workshop.</em>
            </h1>
            <p className="mt-7 max-w-[56ch] text-lg text-ink-soft">
              Thoughts on AI architecture, ML systems, and the soft skills no one teaches in school.
              Updated when I have something worth saying — never on a schedule.
            </p>
          </Reveal>
        </header>

        <Shell>
          <ul className="m-0 mt-14 list-none border-t border-rule p-0">
            {POSTS.map((p) => (
              <li key={p.slug} className="list-none">
                <Reveal>
                  <Link className={postRow} href={`/blog/${p.slug}`}>
                    <time className={monoMeta} dateTime={toIsoDate(p.date)}>
                      {p.date}
                    </time>
                    <div>
                      <h2 className="mb-1.5 font-serif text-[30px] font-light leading-tight tracking-tight [&_em]:italic [&_em]:text-muted [&_em]:[font-variation-settings:'SOFT'_100,'WONK'_1]">
                        {p.title} <em>{p.titleItalic}</em>
                      </h2>
                      <p className="m-0 max-w-[42ch] text-sm text-ink-soft max-[900px]:hidden">
                        {p.excerpt}
                      </p>
                    </div>
                    <span className={cn(monoMeta, "text-accent max-[900px]:hidden")}>{p.tag}</span>
                    <span className={cn(monoMeta, "text-right max-[900px]:hidden")}>{p.read}</span>
                    <span
                      className="font-mono text-muted transition-[transform,color] duration-200 group-hover/post:translate-x-0.5 group-hover/post:text-accent"
                      aria-hidden="true"
                    >
                      →
                    </span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </Shell>
      </main>
      <Footer />
    </>
  );
}
