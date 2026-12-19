export type Project = {
  n: string;
  name: string;
  italic: string;
  blurb: string;
  stack: string[];
  year: string;
  role: string;
  href: string;
};

export type SkillsRecord = Record<string, string[]>;

/** Front matter of a Markdown file in content/posts */
export type PostFrontmatter = {
  title: string;
  titleItalic?: string;
  date: string | Date;
  tag: string;
  tags?: string[];
  description: string;
};

export type PostMeta = {
  slug: string;
  /** Display format: "2026.06.03" */
  date: string;
  title: string;
  titleItalic: string;
  description: string;
  tag: string;
  tags: string[];
  read: string;
};

export type PostSummary = PostMeta & {
  /** Description, shortened: used on /blog */
  excerpt: string;
  /** Plain-text opening lines of the post body: used on the home page teaser */
  extract: string;
};

export type TocItem = { id: string; text: string; depth: 2 | 3 };

export type PostFull = PostMeta & { html: string; toc: TocItem[] };
