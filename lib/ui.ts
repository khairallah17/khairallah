/** Shared Tailwind class groups for the portfolio design system */

export const shell = "mx-auto max-w-[1280px] px-8";

export const rule = "h-px border-0 bg-rule m-0";

export const eyebrow =
  "font-mono text-[11px] font-medium tracking-[0.14em] uppercase text-muted";

export const colLabel =
  "font-mono text-[11px] tracking-[0.12em] uppercase text-muted";

export const serifDisplay = "font-serif font-light [font-variation-settings:'SOFT'_50,'WONK'_0]";

export const serifItalic =
  "italic text-muted [font-variation-settings:'SOFT'_100,'WONK'_1]";

export const sectionPadding = "py-24";

export const sectionHeadGrid =
  "grid grid-cols-1 gap-3 mb-8 md:grid-cols-[200px_1fr] md:gap-10 md:mb-14";

export const sectionNum = "font-mono text-xs tracking-widest text-muted";

export const sectionTitle =
  "font-serif text-[clamp(34px,4.4vw,56px)] font-light leading-none tracking-tight [font-variation-settings:'SOFT'_50] [&_em]:italic [&_em]:text-muted [&_em]:[font-variation-settings:'SOFT'_100,'WONK'_1]";

export const btn =
  "inline-flex items-center gap-2.5 rounded-full border border-ink bg-ink px-[18px] py-3 font-mono text-xs tracking-widest uppercase text-bg transition-[background,color,transform] duration-200 hover:-translate-y-px hover:bg-transparent hover:text-ink [&_.arrow]:inline-block [&_.arrow]:transition-transform hover:[&_.arrow]:translate-x-1";

export const btnGhost =
  "inline-flex items-center gap-2.5 rounded-full border border-rule bg-transparent px-[18px] py-3 font-mono text-xs tracking-widest uppercase text-ink transition-[background,color,border-color,transform] duration-200 hover:-translate-y-px hover:border-ink hover:bg-bg-2 [&_.arrow]:inline-block [&_.arrow]:transition-transform hover:[&_.arrow]:translate-x-1";

export const ctaRow = "flex flex-wrap items-center gap-3";

export const monoMeta =
  "font-mono text-[11px] tracking-widest uppercase text-muted";

export const aboutProse =
  "font-serif text-[22px] font-light leading-[1.45] tracking-tight text-ink-soft text-pretty last:mb-0 [&:not(:last-child)]:mb-6 [&_em]:italic [&_em]:text-ink";

export const skipLink =
  "absolute -left-[9999px] top-3 z-[100] rounded bg-ink px-4 py-2.5 font-mono text-xs tracking-widest uppercase text-bg focus:left-8";
