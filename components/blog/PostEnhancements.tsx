"use client";

import { useEffect } from "react";

/**
 * Progressive enhancements for the server-rendered post HTML:
 * a copy button on every code block, and a "Copy TeX" button on every display equation
 * (KaTeX keeps the source in a MathML <annotation>).
 */
export default function PostEnhancements({ targetId }: { targetId: string }) {
  useEffect(() => {
    const root = document.getElementById(targetId);
    if (!root) return;

    const buttons: HTMLButtonElement[] = [];

    root.querySelectorAll<HTMLElement>("figure[data-rehype-pretty-code-figure]").forEach((figure) => {
      const pre = figure.querySelector("pre");
      if (!pre || figure.querySelector(".code-copy")) return;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "code-copy";
      button.textContent = "Copy";
      button.setAttribute("aria-label", "Copy code to clipboard");

      let timer: number | undefined;
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(pre.innerText);
          button.textContent = "Copied";
        } catch {
          button.textContent = "Failed";
        }
        window.clearTimeout(timer);
        timer = window.setTimeout(() => (button.textContent = "Copy"), 1600);
      });

      figure.appendChild(button);
      buttons.push(button);
    });

    root.querySelectorAll<HTMLElement>(".katex-display").forEach((eq) => {
      const tex = eq.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.trim();
      if (!tex || eq.querySelector(".eq-copy")) return;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "eq-copy";
      button.textContent = "Copy TeX";
      button.setAttribute("aria-label", "Copy equation as LaTeX");

      let timer: number | undefined;
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(tex);
          button.textContent = "Copied";
        } catch {
          button.textContent = "Failed";
        }
        window.clearTimeout(timer);
        timer = window.setTimeout(() => (button.textContent = "Copy TeX"), 1600);
      });

      eq.appendChild(button);
      buttons.push(button);
    });

    return () => buttons.forEach((b) => b.remove());
  }, [targetId]);

  return null;
}
