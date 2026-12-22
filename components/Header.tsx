import Link from "next/link";
import Shell from "@/components/layout/Shell";
import ThemeToggle from "@/components/ThemeToggle";
import ScrollProgress from "@/components/ScrollProgress";

const NAV_ITEMS = [
  { href: "/#about", num: "01", label: "About" },
  { href: "/#work", num: "02", label: "Work" },
  { href: "/#skills", num: "03", label: "Skills" },
  { href: "/blog", num: "04", label: "Writing" },
  { href: "/#contact", num: "05", label: "Contact" },
] as const;

const navLink =
  "relative block whitespace-nowrap py-1 font-mono text-xs tracking-wide max-[639px]:text-[11px] text-muted transition-colors duration-200 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:text-ink hover:after:scale-x-100";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-rule-soft bg-bg/88 backdrop-blur-md backdrop-saturate-[1.4]">
      <Shell className="flex h-16 items-center justify-between gap-5">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2.5 font-mono text-[13px] tracking-tight"
          aria-label="Mohammed Khairallah, home"
        >
          <span className="inline-block size-2 rounded-full bg-ink" aria-hidden="true" />
          <span className="max-[639px]:hidden">khairallah.dev</span>
        </Link>
        <div className="flex min-w-0 items-center gap-7 max-[900px]:gap-[18px] max-[639px]:gap-3.5">
          <nav aria-label="Primary" className="min-w-0 overflow-x-auto [scrollbar-width:none]">
            <ul className="m-0 flex list-none gap-7 p-0 max-[900px]:gap-[18px] max-[639px]:gap-3.5">
              {NAV_ITEMS.map(({ href, num, label }) => (
                <li key={href}>
                  <Link href={href} className={navLink}>
                    <span className="mr-1.5 text-accent max-[900px]:hidden" aria-hidden="true">
                      {num}
                    </span>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <ThemeToggle />
        </div>
      </Shell>
      <ScrollProgress />
    </header>
  );
}
