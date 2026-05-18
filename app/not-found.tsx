import Link from "next/link";
import Header from "@/components/Header";
import Shell from "@/components/layout/Shell";
import { btn, btnGhost, ctaRow, eyebrow, sectionTitle } from "@/lib/ui";
import { cn } from "@/lib/cn";

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main-content" className="min-h-[60vh] py-[120px]">
        <Shell>
          <p className={eyebrow}>404 —— Not found</p>
          <h1 className={cn(sectionTitle, "my-6 text-[clamp(48px,7vw,96px)] leading-none tracking-[-0.03em]")}>
            That page <em>doesn&rsquo;t exist.</em>
          </h1>
          <p className="mb-8 max-w-[56ch] text-lg text-ink-soft">
            You may have followed an old link. Head back to the start, or check the writing index.
          </p>
          <nav className={ctaRow} aria-label="404 navigation">
            <Link className={btn} href="/">
              Home <span className="arrow" aria-hidden="true">→</span>
            </Link>
            <Link className={btnGhost} href="/blog">
              Writing
            </Link>
          </nav>
        </Shell>
      </main>
    </>
  );
}
