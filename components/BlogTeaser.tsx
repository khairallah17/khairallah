import Link from "next/link";
import { POSTS } from "@/data/posts";
import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import SectionHead from "@/components/ui/SectionHead";
import { toIsoDate } from "@/lib/dates";
import { monoMeta, sectionPadding } from "@/lib/ui";
import { cn } from "@/lib/cn";

const teaserLink = cn(
  "group/teaser grid items-baseline gap-4 border-b border-rule py-7 transition-[padding] duration-200",
  "max-[900px]:grid-cols-[100px_1fr_24px] max-[900px]:gap-4",
  "md:grid-cols-[140px_1fr_100px_24px] md:gap-8",
  "hover:pl-3"
);

export default function BlogTeaser() {
  const recent = POSTS.slice(0, 3);

  return (
    <section id="writing" aria-labelledby="writing-heading" className={sectionPadding}>
      <Shell>
        <SectionHead num="04" title="Recent" italic="writing." id="writing-heading" />
        <Reveal>
          <ul className="m-0 list-none border-t border-rule p-0">
            {recent.map((p) => (
              <li key={p.slug} className="list-none">
                <Link className={teaserLink} href={`/blog/${p.slug}`}>
                  <time className={monoMeta} dateTime={toIsoDate(p.date)}>
                    {p.date}
                  </time>
                  <span className="font-serif text-[26px] font-light leading-tight tracking-tight [&_em]:italic [&_em]:text-muted [&_em]:[font-variation-settings:'SOFT'_100,'WONK'_1]">
                    {p.title} <em>{p.titleItalic}</em>
                  </span>
                  <span className={cn(monoMeta, "max-[900px]:hidden")}>{p.read}</span>
                  <span
                    className="font-mono text-muted transition-[transform,color] duration-200 group-hover/teaser:translate-x-0.5 group-hover/teaser:text-accent"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
        <Link
          className="mt-8 inline-flex items-center gap-2.5 border-b border-ink pb-1 font-mono text-xs tracking-widest text-ink uppercase transition-colors duration-200 hover:border-accent hover:text-accent"
          href="/blog"
        >
          All writing <span aria-hidden="true">→</span>
        </Link>
      </Shell>
    </section>
  );
}
