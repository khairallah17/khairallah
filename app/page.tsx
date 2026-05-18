import Header from "@/components/Header";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Projects from "@/components/Projects";
import Skills from "@/components/Skills";
import BlogTeaser from "@/components/BlogTeaser";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import { rule } from "@/lib/ui";

export default function HomePage() {
  return (
    <>
      <Header />
      <main id="main-content">
        <Hero />
        <hr className={rule} />
        <About />
        <hr className={rule} />
        <Projects />
        <hr className={rule} />
        <Skills />
        <hr className={rule} />
        <BlogTeaser />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
