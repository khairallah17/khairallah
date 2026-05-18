import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { POSTS_DB } from "@/data/posts";
import { toIsoDate } from "@/lib/dates";
import type { PostBlock } from "@/types/content";
import type { ReactNode } from "react";
import { monoMeta, sectionTitle, shell } from "@/lib/ui";
import { cn } from "@/lib/cn";

type PageProps = {
  params: { slug: string };
};

export function generateStaticParams(): PageProps["params"][] {
  return Object.keys(POSTS_DB).map((slug) => ({ slug }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const post = POSTS_DB[params.slug];
  if (!post) return { title: "Post not found" };
  return {
    title: `${post.title} ${post.titleItalic}`,
    description: post.lede,
  };
}

const proseH2 =
  "mt-14 mb-4 font-serif text-[28px] font-normal tracking-tight first:mt-0";
const proseP = "mb-5 text-[17px] leading-[1.7] text-ink-soft text-pretty last:mb-0 [&_strong]:font-medium [&_strong]:text-ink";
const proseQuote =
  "my-8 border-l-2 border-accent py-1 pl-6 font-serif text-[22px] font-light leading-normal text-ink italic";
const prosePre =
  "my-8 overflow-x-auto rounded bg-code-bg p-6 font-mono text-[13px] leading-relaxed text-code-fg";
const proseUl = "mb-6 list-disc pl-5 [&_li]:mb-1.5 [&_li]:text-[17px] [&_li]:leading-[1.7] [&_li]:text-ink-soft";

function renderInline(text: string, keyBase = ""): ReactNode[] {
  const parts: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < text.length) {
    if (text.slice(i, i + 2) === "**") {
      const end = text.indexOf("**", i + 2);
      if (end > -1) {
        parts.push(<strong key={`${keyBase}-${key++}`}>{text.slice(i + 2, end)}</strong>);
        i = end + 2;
        continue;
      }
    }
    if (text[i] === "*") {
      const end = text.indexOf("*", i + 1);
      if (end > -1) {
        parts.push(<em key={`${keyBase}-${key++}`}>{text.slice(i + 1, end)}</em>);
        i = end + 1;
        continue;
      }
    }
    let next = text.length;
    const boldStart = text.indexOf("**", i);
    if (boldStart > -1) next = Math.min(next, boldStart);
    const emStart = text.indexOf("*", i);
    if (emStart > -1) next = Math.min(next, emStart);
    parts.push(<span key={`${keyBase}-${key++}`}>{text.slice(i, next)}</span>);
    i = next;
  }

  return parts;
}

function PostBody({ blocks }: { blocks: PostBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        switch (block.type) {
          case "p":
            return (
              <p key={index} className={proseP}>
                {renderInline(block.text, `p${index}`)}
              </p>
            );
          case "h2":
            return (
              <h2 key={index} className={proseH2}>
                {block.text}
              </h2>
            );
          case "quote":
            return (
              <blockquote key={index} className={proseQuote}>
                {block.text}
              </blockquote>
            );
          case "code":
            return (
              <pre key={index} className={prosePre}>
                <code className="bg-transparent p-0 text-inherit">{block.text}</code>
              </pre>
            );
          case "ul":
            return (
              <ul key={index} className={proseUl}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInline(item, `ul${index}-${itemIndex}`)}</li>
                ))}
              </ul>
            );
          default:
            return null;
        }
      })}
    </>
  );
}

export default function PostPage({ params }: PageProps) {
  const post = POSTS_DB[params.slug];
  if (!post) notFound();

  return (
    <>
      <Header />
      <main id="main-content">
        <article className={cn(shell, "mx-auto max-w-[720px] py-20 pb-[120px]")}>
          <nav aria-label="Post">
            <Link
              className="mb-14 inline-flex items-center gap-2 font-mono text-xs tracking-widest text-muted uppercase transition-colors duration-200 hover:text-accent"
              href="/blog"
            >
              ← All writing
            </Link>
          </nav>

          <header>
            <p className={cn(monoMeta, "mb-6 flex gap-5 [&_.tag]:text-accent")}>
              <time dateTime={toIsoDate(post.date)}>{post.date}</time>
              <span className="tag">{post.tag}</span>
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
              {post.lede}
            </p>
          </header>

          <PostBody blocks={post.body} />

          <footer
            className={cn(
              monoMeta,
              "mt-20 flex items-center justify-between border-t border-rule pt-8 [&_a]:transition-colors [&_a]:duration-200 [&_a:hover]:text-accent"
            )}
          >
            <Link href="/blog">← Back to writing</Link>
            <Link href="/#top">Top ↑</Link>
          </footer>
        </article>
      </main>
      <Footer />
    </>
  );
}
