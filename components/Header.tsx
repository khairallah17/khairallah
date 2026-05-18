import Link from "next/link";
import Shell from "@/components/layout/Shell";
const NAV_ITEMS = [
  { href: "/#about", num: "01", label: "About" },
  { href: "/#work", num: "02", label: "Work" },
  { href: "/#skills", num: "03", label: "Skills" },
  { href: "/blog", num: "04", label: "Writing" },
  { href: "/#contact", num: "05", label: "Contact" },
] as const;

const navLink =
  "relative py-1 font-mono text-xs tracking-wide text-muted transition-colors duration-200 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:text-ink hover:after:scale-x-100";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-rule-soft bg-bg/88 backdrop-blur-md backdrop-saturate-[1.4]">
      <Shell className="flex h-16 items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 font-mono text-[13px] tracking-tight"
          aria-label="Mohammed Khairallah — home"
        >
          <span className="inline-block size-2 rounded-full bg-ink" aria-hidden="true" />
          khairallah.dev
        </Link>
        <nav aria-label="Primary">
          <ul className="m-0 flex list-none gap-7 p-0 max-[900px]:gap-[18px]">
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
      </Shell>
    </header>
  );
}
