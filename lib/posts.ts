import "server-only";

import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeKatex from "rehype-katex";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import { toString } from "hast-util-to-string";
import { toString as mdastToString } from "mdast-util-to-string";
import type { Element, Root } from "hast";
import type { Root as MdRoot } from "mdast";
import type { PostFrontmatter, PostFull, PostSegment, PostSummary, PostWidget, TocItem } from "@/types/content";

const POSTS_DIR = path.join(process.cwd(), "content", "posts");
const WORDS_PER_MINUTE = 220;

/** Date | "2026-06-03" → "2026.06.03" (the site's display format) */
function formatDate(value: unknown): string {
  const iso =
    value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
  return iso.replaceAll("-", ".");
}

function readingTime(markdown: string): string {
  const prose = markdown
    .replace(/```[\s\S]*?```/g, " ") // code is skimmed, not read word by word
    .replace(/\$\$[\s\S]*?\$\$/g, " ");
  const words = prose.split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / WORDS_PER_MINUTE))} min`;
}

function excerpt(text: string, max = 160): string {
  if (!text) return text;
  return text.length > max ? text.slice(0, max - 2).replace(/\s+\S*$/, "") + "…" : text;
}

/**
 * Plain-text opening of the post body: the first prose paragraphs (no headings, code,
 * images or math) joined until there is enough to fill a short preview.
 */
function bodyExtract(markdown: string, target = 220, max = 280): string {
  const tree = unified().use(remarkParse).use(remarkGfm).use(remarkMath).parse(markdown) as MdRoot;
  const parts: string[] = [];
  let length = 0;

  for (const node of tree.children) {
    if (length >= target) break;
    if (node.type !== "paragraph") continue;
    // Raw TeX (e.g. \hat{y}) reads badly as plain text; image-only paragraphs have no prose.
    if (node.children.some((c) => c.type === "inlineMath" || c.type === "image")) continue;
    const text = mdastToString(node).replace(/\s+/g, " ").trim();
    if (text.length < 40 || /^source:/i.test(text)) continue;
    parts.push(text);
    length += text.length;
  }

  return excerpt(parts.join(" "), max);
}

/** Collects h2/h3 headings (after rehype-slug has given them ids) for the table of contents. */
function rehypeCollectToc(toc: TocItem[]) {
  return () => (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if ((node.tagName === "h2" || node.tagName === "h3") && node.properties?.id) {
        toc.push({
          id: String(node.properties.id),
          text: toString(node).trim(),
          depth: node.tagName === "h2" ? 2 : 3,
        });
      }
    });
  };
}

/** Lazy-load images and open external links in a new tab. */
function rehypeEnhanceElements() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName === "img") {
        node.properties = { ...node.properties, loading: "lazy", decoding: "async" };
      }
      if (node.tagName === "a" && typeof node.properties?.href === "string") {
        if (/^https?:\/\//.test(node.properties.href)) {
          node.properties = { ...node.properties, target: "_blank", rel: ["noopener", "noreferrer"] };
        }
      }
    });
  };
}

/**
 * `![alt](src)` followed by an italic line (the Chirpy caption convention) becomes
 * <figure><img><figcaption>…</figcaption></figure>. A lone image becomes a bare figure.
 */
function rehypeFigures() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "p" || !parent || index === undefined) return;
      const kids = node.children.filter((c) => !(c.type === "text" && !c.value.trim()));
      const [img, caption] = kids;
      if (img?.type !== "element" || img.tagName !== "img") return;
      if (kids.length > 2) return;
      if (caption && (caption.type !== "element" || caption.tagName !== "em")) return;

      const figure: Element = {
        type: "element",
        tagName: "figure",
        properties: { className: ["post-figure"] },
        children: caption
          ? [img, { type: "element", tagName: "figcaption", properties: {}, children: caption.children }]
          : [img],
      };
      parent.children[index] = figure;
    });
  };
}

/**
 * A fenced block with the language `widget` becomes an interactive figure:
 *
 *   ```widget cost-surface key=value
 *   optional text fallback (e.g. the original ASCII diagram)
 *   ```
 *
 * The block is swapped for a `<!--widget:N-->` marker; renderMarkdown then splits the
 * HTML on those markers so the page can render React components between HTML chunks.
 * Runs before rehype-pretty-code, so widget blocks are never highlighted as code.
 */
function rehypeWidgets(widgets: PostWidget[]) {
  return () => (tree: Root) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "pre" || !parent || index === undefined) return;
      const code = node.children.find((c): c is Element => c.type === "element" && c.tagName === "code");
      const classes = (code?.properties?.className as string[] | undefined) ?? [];
      if (!code || !classes.includes("language-widget")) return;

      const meta = String((code.data as { meta?: string } | undefined)?.meta ?? "").trim();
      const [name, ...rest] = meta.split(/\s+/);
      if (!name) throw new Error("widget block without a name");
      const props = Object.fromEntries(
        rest.map((kv) => {
          const [k, ...v] = kv.split("=");
          return [k, v.join("=") || "true"];
        })
      );
      const fallback = toString(code).replace(/\n$/, "");

      widgets.push({ name, props, fallback: fallback || undefined });
      parent.children[index] = { type: "comment", value: `widget:${widgets.length - 1}` };
    });
  };
}

async function renderMarkdown(markdown: string) {
  const toc: TocItem[] = [];
  const widgets: PostWidget[] = [];
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeCollectToc(toc))
    .use(rehypeAutolinkHeadings, {
      behavior: "append",
      properties: { className: ["heading-anchor"], ariaHidden: "true", tabIndex: -1 },
      content: { type: "text", value: "#" },
    })
    .use(rehypeKatex)
    .use(rehypeWidgets(widgets))
    .use(rehypePrettyCode, {
      theme: "vitesse-dark",
      keepBackground: false,
      defaultLang: { block: "plaintext" },
    })
    .use(rehypeFigures)
    .use(rehypeEnhanceElements)
    .use(rehypeStringify)
    .process(markdown);

  // Split the HTML on widget markers: [html, widget, html, widget, html ...]
  const segments: PostSegment[] = [];
  String(file)
    .split(/<!--widget:(\d+)-->/)
    .forEach((part, i) => {
      if (i % 2 === 1) segments.push({ type: "widget", ...widgets[Number(part)] });
      else if (part.trim()) segments.push({ type: "html", html: part });
    });

  return { segments, toc };
}

function readSource(slug: string) {
  const raw = fs.readFileSync(path.join(POSTS_DIR, `${slug}.md`), "utf8");
  const { data, content } = matter(raw);
  const fm = data as PostFrontmatter;
  return {
    content,
    meta: {
      slug,
      date: formatDate(fm.date),
      title: fm.title,
      titleItalic: fm.titleItalic ?? "",
      description: fm.description,
      tag: fm.tag,
      tags: fm.tags ?? [],
      read: readingTime(content),
    },
  };
}

export function getPostSlugs(): string[] {
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}

/** All posts, newest first. Used by /blog and the home page teaser. */
export const getAllPosts = cache((): PostSummary[] =>
  getPostSlugs()
    .map((slug) => {
      const { meta, content } = readSource(slug);
      return { ...meta, excerpt: excerpt(meta.description), extract: bodyExtract(content) };
    })
    .sort((a, b) => b.date.localeCompare(a.date))
);

export const getPost = cache(async (slug: string): Promise<PostFull | null> => {
  if (!getPostSlugs().includes(slug)) return null;
  const { meta, content } = readSource(slug);
  const { segments, toc } = await renderMarkdown(content);
  return { ...meta, segments, toc };
});
