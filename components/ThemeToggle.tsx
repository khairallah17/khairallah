"use client";

import { useEffect, useState } from "react";
import {
  THEME_STORAGE_KEY,
  applyTheme,
  readPreference,
  type ThemePreference,
} from "@/lib/theme";

const ORDER: ThemePreference[] = ["system", "light", "dark"];

const LABELS: Record<ThemePreference, string> = {
  system: "Theme: system",
  light: "Theme: light",
  dark: "Theme: dark",
};

function Icon({ pref }: { pref: ThemePreference }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (pref === "light") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    );
  }
  if (pref === "dark") {
    return (
      <svg {...common}>
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
      </svg>
    );
  }
  // system: half-filled circle
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Cycles System → Light → Dark. "System" follows the OS live. */
export default function ThemeToggle() {
  // null until mounted: the server can't know the visitor's preference.
  const [pref, setPref] = useState<ThemePreference | null>(null);

  useEffect(() => {
    setPref(readPreference());

    // Another tab changed the theme.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== THEME_STORAGE_KEY) return;
      const next = readPreference();
      setPref(next);
      applyTheme(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // While on "system", follow OS changes (e.g. automatic dark mode at sunset).
  useEffect(() => {
    if (pref !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [pref]);

  const cycle = () => {
    const current = pref ?? "system";
    const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
    try {
      if (next === "system") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage blocked (private mode): the choice still applies for this page view.
    }
    setPref(next);
    applyTheme(next);
  };

  const shown = pref ?? "system";
  const nextLabel = ORDER[(ORDER.indexOf(shown) + 1) % ORDER.length];

  return (
    <button
      type="button"
      onClick={cycle}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-rule text-muted transition-colors duration-200 hover:border-ink hover:text-ink"
      aria-label={`${LABELS[shown]}. Switch to ${nextLabel}.`}
      title={`${LABELS[shown]} (click for ${nextLabel})`}
    >
      <span className={pref === null ? "opacity-0" : "opacity-100"}>
        <Icon pref={shown} />
      </span>
    </button>
  );
}
