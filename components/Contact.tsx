import Reveal from "@/components/Reveal";
import Shell from "@/components/layout/Shell";
import { btn, btnGhost, ctaRow, monoMeta, sectionTitle } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { SHOW_RESUME, SHOW_UPWORK } from "@/lib/site";

const ALL_LINKS = [
  { label: "Cal.com", href: "https://cal.com/khairallah", text: "/khairallah" },
  {
    label: "Upwork",
    href: "https://upwork.com/freelancers/khairallahmohammed",
    text: "/khairallahmohammed",
  },
  { label: "GitHub", href: "https://github.com/khairallah17", text: "@khairallah17" },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/mohammedkhairallah",
    text: "/mohammedkhairallah",
  },
  { label: "Email", href: "mailto:hello@khairallah.dev", text: "hello@khairallah.dev" },
] as const;

const LINKS = ALL_LINKS.filter((link) => SHOW_UPWORK || link.label !== "Upwork");

export default function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="border-t border-rule py-[120px]"
    >
      <Shell>
        <Reveal>
          <h2
            id="contact-heading"
            className={cn(sectionTitle, "mb-12 max-w-[14ch] text-[clamp(48px,7vw,104px)] leading-[0.96] tracking-[-0.03em]")}
          >
            Have something <em>worth building?</em>
          </h2>
          <p>
            <a
              className="inline-block border-b border-rule pb-1.5 font-serif text-[clamp(24px,3vw,36px)] font-light italic transition-colors duration-200 hover:border-accent hover:text-accent"
              href="mailto:hello@khairallah.dev"
            >
              hello@khairallah.dev →
            </a>
          </p>
          <div className={cn(ctaRow, "mt-8")}>
            <a
              className={btn}
              href="https://cal.com/khairallah"
              target="_blank"
              rel="noopener noreferrer"
            >
              Book a 1–1 call <span className="arrow" aria-hidden="true">→</span>
            </a>
            {SHOW_UPWORK && (
              <a
                className={btnGhost}
                href="https://upwork.com/freelancers/khairallahmohammed"
                target="_blank"
                rel="noopener noreferrer"
              >
                Hire on Upwork
              </a>
            )}
          </div>
        </Reveal>

        <Reveal>
          <address
            className={cn(
              "not-italic",
              "mt-20 grid gap-8 border-t border-rule-soft pt-8",
              "max-[900px]:grid-cols-2 md:grid-cols-4"
            )}
          >
            {LINKS.map(({ label, href, text }) => (
              <div key={label}>
                <p className={cn(monoMeta, "mb-2")}>{label}</p>
                <p className="font-mono text-[13px]">
                  <a
                    className="border-b border-transparent transition-colors duration-200 hover:border-accent hover:text-accent"
                    href={href}
                    target={href.startsWith("mailto") ? undefined : "_blank"}
                    rel={href.startsWith("mailto") ? undefined : "noopener noreferrer"}
                  >
                    {text}
                  </a>
                </p>
              </div>
            ))}
            {SHOW_RESUME && (
              <div>
                <p className={cn(monoMeta, "mb-2")}>Resume</p>
                <p className="font-mono text-[13px]">
                  <a href="#" aria-disabled="true">
                    PDF, 2 pages ↓
                  </a>
                </p>
              </div>
            )}
          </address>
        </Reveal>
      </Shell>
    </section>
  );
}
