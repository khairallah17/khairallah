"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Theme colours read from the CSS tokens, refreshed when data-theme changes. */
export type Palette = {
  bg: string;
  ink: string;
  inkSoft: string;
  muted: string;
  rule: string;
  accent: string;
  /** next/font family list for JetBrains Mono, usable in ctx.font */
  mono: string;
  dark: boolean;
};

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    bg: v("--color-bg"),
    ink: v("--color-ink"),
    inkSoft: v("--color-ink-soft"),
    muted: v("--color-muted"),
    rule: v("--color-rule"),
    accent: v("--color-accent"),
    mono: v("--font-mono") || "ui-monospace, monospace",
    dark: document.documentElement.dataset.theme === "dark",
  };
}

/** Palette as a ref (for animation loops that shouldn't re-render) kept in sync with the theme. */
export function usePaletteRef(): RefObject<Palette | null> {
  const ref = useRef<Palette | null>(null);
  useEffect(() => {
    ref.current = readPalette();
    const observer = new MutationObserver(() => {
      ref.current = readPalette();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  return ref;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    const onChange = () => setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** True while the element is on screen. `once` keeps it true after the first sighting. */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  { once = false, rootMargin = "0px" }: { once?: boolean; rootMargin?: string } = {}
): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) observer.disconnect();
      },
      { rootMargin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, once, rootMargin]);
  return inView;
}

/**
 * Runs `draw(t, dt)` on every animation frame while `active`, sizing the canvas to its
 * CSS box at device pixel ratio. When `active` is false (off screen, tab hidden or
 * reduced motion) the loop stops; `draw` is still called once so a still frame shows.
 */
export function useCanvasLoop(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  draw: (ctx: CanvasRenderingContext2D, size: { w: number; h: number }, t: number, dt: number) => void,
  active: boolean
) {
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let size = { w: 0, h: 0 };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = { w: rect.width, h: rect.height };
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (!active) drawRef.current(ctx, size, performance.now() / 1000, 0);
    });
    resizeObserver.observe(canvas);

    // Theme switched while paused: repaint the still frame in the new colours.
    // (Registered after usePaletteRef's observer, so the palette is already updated.)
    const themeObserver = new MutationObserver(() => {
      if (!active) drawRef.current(ctx, size, performance.now() / 1000, 0);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!document.hidden) drawRef.current(ctx, size, now / 1000, dt);
      frame = requestAnimationFrame(loop);
    };

    if (active) frame = requestAnimationFrame(loop);
    else drawRef.current(ctx, size, performance.now() / 1000, 0);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [canvasRef, active]);
}

/** Small deterministic PRNG so layouts are identical on server and client. */
export function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
