import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PostEnhancements from "@/components/blog/PostEnhancements";
import TableOfContents from "@/components/blog/TableOfContents";
import PostWidget from "@/components/blog/widgets/PostWidget";
import { getAllPosts, getPost, getPostSlugs } from "@/lib/posts";
import { toIsoDate } from "@/lib/dates";
import { monoMeta, sectionTitle, shell } from "@/lib/ui";
import { cn } from "@/lib/cn";
import "katex/dist/katex.min.css";

type PageProps = {
  params: { slug: string };
};

export const dynamicParams = false;

export function generateStaticParams(): PageProps["params"][] {
  return getPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const post = await getPost(params.slug);
  if (!post) return { title: "Post not found" };
  const title = `${post.title} ${post.titleItalic}`.trim();
  return {
    title,
    description: post.description,
    keywords: post.tags,
    openGraph: {
      type: "article",
      title,
      description: post.description,
      publishedTime: toIsoDate(post.date),
      tags: post.tags,
    },
  };
}

export default async function PostPage({ params }: PageProps) {
  const post = await getPost(params.slug);
  if (!post) notFound();

  // Posts are sorted newest first: "newer" is the previous entry.
  const all = getAllPosts();
  const index = all.findIndex((p) => p.slug === post.slug);
  const newer = index > 0 ? all[index - 1] : null;
  const older = index < all.length - 1 ? all[index + 1] : null;

  return (
    <>
      <Header />
      <main id="main-content">
        <div
          className={cn(
            shell,
            "grid gap-16 py-20 pb-[120px] xl:grid-cols-[minmax(0,720px)_240px] xl:justify-center"
          )}
        >
          <article className="min-w-0">
            <nav aria-label="Post">
              <Link
                className="mb-14 inline-flex items-center gap-2 font-mono text-xs tracking-widest text-muted uppercase transition-colors duration-200 hover:text-accent"
                href="/blog"
              >
                ← All writing
              </Link>
            </nav>

            <header>
              <p className={cn(monoMeta, "mb-6 flex flex-wrap gap-5")}>
                <time dateTime={toIsoDate(post.date)}>{post.date}</time>
                <span className="text-accent">{post.tag}</span>
                <span>{post.read} read</span>
              </p>
              <h1
                className={cn(
                  sectionTitle,
                  "mb-8 text-[clamp(40px,5.5vw,68px)] leading-[1.02] tracking-[-0.025em]"
                )}
              >
                {post.title} <em>{post.titleItalic}</em>
              </h1>
              <p className="mb-12 font-serif text-[22px] font-light leading-normal text-ink-soft text-pretty">
                {post.description}
              </p>
            </header>

            <div id="post-body" className="post-prose">
              {post.segments.map((seg, i) =>
                seg.type === "html" ? (
                  <div key={i} className="contents" dangerouslySetInnerHTML={{ __html: seg.html }} />
                ) : (
                  <PostWidget key={i} name={seg.name} props={seg.props} fallback={seg.fallback} />
                )
              )}
            </div>
            <PostEnhancements targetId="post-body" />

            {post.tags.length > 0 && (
              <ul className="m-0 mt-16 flex list-none flex-wrap gap-2 p-0" aria-label="Tags">
                {post.tags.map((tag) => (
                  <li key={tag}>
                    <Link
                      href={`/blog?q=${encodeURIComponent(tag)}`}
                      className="block rounded-full border border-rule px-3 py-1 font-mono text-[11px] tracking-wide text-muted transition-colors duration-200 hover:border-ink hover:text-ink"
                    >
                      #{tag}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {(newer || older) && (
              <nav
                aria-label="More posts"
                className="mt-16 grid gap-6 border-t border-rule pt-8 sm:grid-cols-2"
              >
                {older ? (
                  <Link href={`/blog/${older.slug}`} className="group/nav block">
                    <span className={monoMeta}>← Older</span>
                    <span className="mt-2 block font-serif text-xl font-light leading-snug transition-colors duration-200 group-hover/nav:text-accent">
                      {older.title} <em className="italic text-muted">{older.titleItalic}</em>
                    </span>
                  </Link>
                ) : (
                  <span />
                )}
                {newer && (
                  <Link href={`/blog/${newer.slug}`} className="group/nav block sm:text-right">
                    <span className={monoMeta}>Newer →</span>
                    <span className="mt-2 block font-serif text-xl font-light leading-snug transition-colors duration-200 group-hover/nav:text-accent">
                      {newer.title} <em className="italic text-muted">{newer.titleItalic}</em>
                    </span>
                  </Link>
                )}
              </nav>
            )}

            <footer
              className={cn(
                monoMeta,
                "mt-16 flex items-center justify-between border-t border-rule pt-8 [&_a]:transition-colors [&_a]:duration-200 [&_a:hover]:text-accent"
              )}
            >
              <Link href="/blog">← Back to writing</Link>
              <a href="#main-content">Top ↑</a>
            </footer>
          </article>

          {post.toc.length > 2 && (
            <aside className="hidden xl:block">
              <TableOfContents items={post.toc} />
            </aside>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
