import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import PostList from "@/components/blog/PostList";
import { getAllPosts } from "@/lib/posts";
import { eyebrow, sectionTitle, shell } from "@/lib/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Writing",
  description: "Notes on AI architecture, ML infrastructure, and systems.",
};

export default function BlogPage() {
  return (
    <>
      <Header />
      <main id="main-content">
        <header className={cn(shell, "pt-[120px] pb-16")}>
          <Reveal>
            <p className={eyebrow}>04 —— Writing</p>
            <h1
              className={cn(
                sectionTitle,
                "mt-6 text-[clamp(48px,7vw,96px)] leading-[0.96] tracking-[-0.03em]"
              )}
            >
              Notes from the <em>workshop.</em>
            </h1>
            <p className="mt-7 max-w-[56ch] text-lg text-ink-soft">
              Thoughts on AI architecture, ML systems, and the soft skills no one teaches in school.
              Updated when I have something worth saying, not on a schedule.
            </p>
          </Reveal>
        </header>

        <Shell>
          <PostList posts={getAllPosts()} />
        </Shell>
      </main>
      <Footer />
    </>
  );
}
