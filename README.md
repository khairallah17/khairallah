# Khairallah — Portfolio (Next.tsx)

Minimalist editorial portfolio with a blog, built with **Next.js 14 (App Router, TypeScript)**, React 18, and Tailwind CSS v4.

## Stack

- Next.js 14 (App Router, **TypeScript**)
- React 18
- Tailwind CSS v4 (design tokens in `app/globals.css`)
- Blog: Markdown files rendered at build time with unified (remark-gfm, remark-math → KaTeX, rehype-pretty-code → Shiki)
- Google Fonts: Fraunces · Inter · JetBrains Mono

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build & deploy

```bash
npm run build
npm start
```

Deploys cleanly to **Vercel** (zero config), Netlify, or any Node host.

## Project structure

```
app/
  layout.tsx           # Root layout, fonts, metadata
  globals.css          # Tailwind theme tokens + blog prose styles (.post-prose)
  page.tsx             # Home (hero, about, projects, skills, writing teaser, contact)
  blog/
    page.tsx           # Blog index (newest first)
    [slug]/page.tsx    # Single post: statically generated from content/posts
components/
  Header, Hero, Marquee, About, Projects, Skills, BlogTeaser, Contact, Footer, Reveal
  blog/
    TableOfContents.tsx  # Sticky "On this page" with active-section highlight
    PostEnhancements.tsx # Copy buttons on code blocks
content/
  posts/*.md           # Blog posts (file name = URL slug)
public/
  blog/<slug>/         # Images used by posts
lib/
  posts.ts             # Reads + renders posts (front matter, Markdown, math, code, TOC)
types/
  content.ts           # Project, Post*, TocItem, SkillsRecord types
data/
  projects.ts
  skills.ts
```

## Writing a blog post

Create `content/posts/my-post.md`. It will be served at `/blog/my-post`.

```md
---
title: "Linear regression,"          # the upright part of the title
titleItalic: "from scratch"          # optional, rendered in italic after it
date: 2026-06-03
tag: Machine Learning                # shown on the index
tags: [machine-learning, python]     # shown under the post
description: "One or two sentences: used as the lede, the index excerpt and the meta description."
---

## 1. First section
```

Reading time and the table of contents (from `##` and `###` headings) are generated automatically. Supported:

- **GitHub-flavoured Markdown**: tables, task lists, strikethrough, autolinks.
- **Math** with KaTeX: inline `$\theta_0$` and display blocks `$$ … $$`.
- **Code** highlighted by Shiki at build time; add `{2,4-5}` after the language to highlight lines (e.g. ```` ```python {3} ````).
- **Images**: put them in `public/blog/<slug>/` and reference `/blog/<slug>/file.png`. An italic line directly under an image becomes its caption.

## Adding your portrait

Drop your image in `public/` (e.g. `public/portrait.jpg`) and uncomment the `<Portrait />` block in `components/Hero.tsx`.

## Links to update

- Email → `hello@khairallah.dev` (search and replace)
- Cal.com → `https://cal.com/khairallah`
- Upwork → `https://upwork.com/freelancers/khairallahmohammed`
- GitHub → `https://github.com/khairallah17`
- LinkedIn → `https://linkedin.com/in/mohammedkhairallah`

## Type checking

```bash
npm run typecheck
```

Fully typed: `types/content.ts` defines `Project`, `PostFrontmatter`, `PostSummary`, `PostFull`, `TocItem`, and `SkillsRecord`.

## License

MIT — use freely.
