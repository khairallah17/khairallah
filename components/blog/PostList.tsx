"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { toIsoDate } from "@/lib/dates";
import { monoMeta } from "@/lib/ui";
import { cn } from "@/lib/cn";
import type { PostSummary } from "@/types/content";

const postRow = cn(
  "group/post grid items-baseline gap-4 border-b border-rule py-9 transition-[padding] duration-200",
  "max-[900px]:grid-cols-[100px_1fr_24px] max-[900px]:gap-4 max-[900px]:py-6",
  "md:grid-cols-[140px_1fr_1fr_100px_24px] md:gap-8",
  "hover:pl-3"
);

const chip = (active: boolean) =>
  cn(
    "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] tracking-widest uppercase transition-colors duration-200",
    active
      ? "border-ink bg-ink text-bg"
      : "border-rule text-muted hover:border-ink hover:text-ink"
  );

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function matchesQuery(post: PostSummary, query: string) {
  const haystack = normalize(
    [post.title, post.titleItalic, post.description, post.tag, ...post.tags].join(" ")
  );
  // Every word must appear somewhere ("rag fastapi" narrows, it doesn't widen).
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export default function PostList({ posts }: { posts: PostSummary[] }) {
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((p) => counts.set(p.tag, (counts.get(p.tag) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [posts]);

  // Restore filters from the URL (?tag=AI&q=rag) so filtered views can be shared.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tag = params.get("tag");
    if (tag && categories.some(([name]) => name === tag)) setCategory(tag);
    setQuery(params.get("q") ?? "");
  }, [categories]);

  // Keep the URL in sync without adding a history entry per keystroke.
  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("tag", category);
    if (query.trim()) params.set("q", query.trim());
    const search = params.toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [category, query]);

  const filtered = posts.filter(
    (p) => (!category || p.tag === category) && (!query.trim() || matchesQuery(p, query))
  );
  const isFiltered = category !== null || query.trim() !== "";

  const clear = () => {
    setCategory(null);
    setQuery("");
  };

  return (
    <div className="mt-14">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          <button
            type="button"
            className={chip(category === null)}
            aria-pressed={category === null}
            onClick={() => setCategory(null)}
          >
            All <span className="opacity-60">{posts.length}</span>
          </button>
          {categories.map(([name, count]) => (
            <button
              key={name}
              type="button"
              className={chip(category === name)}
              aria-pressed={category === name}
              onClick={() => setCategory(category === name ? null : name)}
            >
              {name} <span className="opacity-60">{count}</span>
            </button>
          ))}
        </div>

        <label className="relative block w-full sm:w-72">
          <span className="sr-only">Search posts</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Search posts, tags…"
            className="w-full border-0 border-b border-rule bg-transparent py-2 pr-8 font-mono text-[13px] text-ink outline-none transition-colors duration-200 placeholder:text-muted focus:border-ink"
          />
          <span
            className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2 font-mono text-xs text-muted"
            aria-hidden="true"
          >
            ⌕
          </span>
        </label>
      </div>

      <p className={cn(monoMeta, "mt-8 mb-4 flex items-center gap-4")} aria-live="polite">
        <span>
          {filtered.length} {filtered.length === 1 ? "post" : "posts"}
          {isFiltered && ` of ${posts.length}`}
        </span>
        {isFiltered && (
          <button
            type="button"
            onClick={clear}
            className="text-accent transition-colors duration-200 hover:text-ink"
          >
            Clear filters ×
          </button>
        )}
      </p>

      {filtered.length > 0 ? (
        <ul className="m-0 list-none border-t border-rule p-0">
          {filtered.map((p) => (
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
      ) : (
        <div className="border-t border-rule py-20 text-center">
          <p className="mb-5 font-serif text-[26px] font-light text-ink-soft">
            Nothing matches <em className="italic text-muted">that</em>, yet.
          </p>
          <button
            type="button"
            onClick={clear}
            className={cn(monoMeta, "text-accent transition-colors duration-200 hover:text-ink")}
          >
            Show all posts →
          </button>
        </div>
      )}
    </div>
  );
}
