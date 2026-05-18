# Khairallah — Portfolio (Next.tsx)

Minimalist editorial portfolio with a blog, built with **Next.tsx 14 (App Router, TypeScript)**, React 18, and plain CSS.

## Stack

- Next.tsx 14 (App Router, **TypeScript**)
- React 18
- Plain CSS (no Tailwind, no UI lib)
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
  globals.css        # Design tokens + all styles
  page.tsx             # Home (hero, about, projects, skills, writing teaser, contact)
  blog/
    page.tsx           # Blog index
    [slug]/page.tsx    # Single post (dynamic route)
components/
  Header.tsx          # Sticky header + nav
  Hero.tsx            # Hero w/ animated headline + CTA buttons
  Marquee.tsx         # Auto-scrolling keyword band
  About.tsx           # About + facts
  Projects.tsx        # Selected work list (animated rule rows)
  Skills.tsx          # Skills grid
  BlogTeaser.tsx      # Last 3 posts on the home page
  Contact.tsx         # CTAs (Cal.com, Upwork) + contact tiles
  Footer.tsx          # Footer w/ live clock
  Reveal.tsx          # IntersectionObserver-based reveal-on-scroll
types/
  content.ts          # Project, Post, SkillsRecord types
data/
  projects.tsx
  skills.tsx
  posts.tsx            # Both index entries + full post bodies
```

## Adding a new blog post

1. Open `data/posts.tsx`.
2. Add a new entry to the `POSTS` array (top of the file) — this drives the index.
3. Add the matching full content to `POSTS_DB`, keyed by `slug`. Supported block types: `p`, `h2`, `quote`, `code`, `ul`.

Inline markdown: `**bold**` and `*italic*` inside `p` and `ul` work out of the box.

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

Fully typed: `types/content.ts` defines `Project`, `PostFull`, `PostBlock`, and `SkillsRecord`. Data files import these types.

## License

MIT — use freely.
