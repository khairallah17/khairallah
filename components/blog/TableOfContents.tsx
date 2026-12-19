"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "@/types/content";
import { cn } from "@/lib/cn";

/** Sticky "On this page" list that highlights the section currently being read. */
export default function TableOfContents({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    const headings = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      // Treat a heading as "current" once it reaches the top fifth of the viewport.
      { rootMargin: "-80px 0px -75% 0px" }
    );

    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page" className="sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto">
      <p className="mb-4 font-mono text-[11px] tracking-[0.14em] text-muted uppercase">
        On this page
      </p>
      <ol className="m-0 list-none border-l border-rule p-0">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              className={cn(
                "-ml-px block border-l py-1.5 text-[13px] leading-snug transition-colors duration-200",
                item.depth === 3 ? "pl-7" : "pl-4",
                active === item.id
                  ? "border-accent text-ink"
                  : "border-transparent text-muted hover:text-ink"
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
