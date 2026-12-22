import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import SectionHead from "@/components/ui/SectionHead";
import { toIsoDate } from "@/lib/dates";
import { monoMeta, sectionPadding } from "@/lib/ui";
import { cn } from "@/lib/cn";

const teaserLink = cn(
  "group/teaser grid items-baseline gap-4 border-b border-rule py-7 transition-[padding] duration-200",
  // Small screens: date on its own line above the title, so the extract gets the full width.
  "max-[899px]:grid-cols-[1fr_24px] max-[899px]:gap-x-4 max-[899px]:gap-y-2.5",
  "min-[900px]:grid-cols-[140px_1fr_100px_24px] min-[900px]:gap-8",
  "hover:pl-3"
);

export default function BlogTeaser() {
  const recent = getAllPosts().slice(0, 3);

  return (
    <section id="writing" aria-labelledby="writing-heading" className={sectionPadding}>
      <Shell>
        <SectionHead num="04" title="Recent" italic="writing." id="writing-heading" label="References" />
        <Reveal>
          <ul className="m-0 list-none border-t border-rule p-0">
            {recent.map((p, i) => (
              <li key={p.slug} className="list-none">
                <Link className={teaserLink} href={`/blog/${p.slug}`}>
                  <time className={cn(monoMeta, "max-[899px]:col-span-2")} dateTime={toIsoDate(p.date)}>
                    {p.date}
                  </time>
                  <div className="min-w-0">
                    <h3 className="m-0 font-serif text-[26px] font-light leading-tight tracking-tight [&_em]:italic [&_em]:text-muted [&_em]:[font-variation-settings:'SOFT'_100,'WONK'_1]">
                      <span className="mr-2.5 align-[0.35em] font-mono text-xs tracking-normal text-accent not-italic">
                        [{i + 1}]
                      </span>
                      {p.title} <em>{p.titleItalic}</em>
                    </h3>
                    {p.extract && (
                      <p className="mt-2.5 mb-0 line-clamp-2 max-w-[68ch] text-[15px] leading-relaxed text-ink-soft max-[899px]:line-clamp-3 max-[899px]:text-sm">
                        {p.extract}
                      </p>
                    )}
                  </div>
                  <span className={cn(monoMeta, "max-[899px]:hidden")}>{p.read}</span>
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
