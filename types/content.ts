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

export type PostBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "quote"; text: string }
  | { type: "code"; text: string }
  | { type: "ul"; items: string[] };

export type PostFull = {
  date: string;
  tag: string;
  read: string;
  title: string;
  titleItalic: string;
  lede: string;
  body: PostBlock[];
};

export type PostSummary = {
  slug: string;
  date: string;
  title: string;
  titleItalic: string;
  excerpt: string;
  tag: string;
  read: string;
};
