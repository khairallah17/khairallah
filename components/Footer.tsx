"use client";

import { useEffect, useState } from "react";
import Shell from "@/components/layout/Shell";

export default function Footer() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const tick = () => {
      setTime(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZone: "Europe/Paris",
        })
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <footer className="border-t border-rule py-8 font-mono text-[11px] tracking-widest text-muted uppercase">
      <Shell className="flex flex-wrap items-center justify-between gap-4">
        <p className="m-0">© 2026 · Mohammed Khairallah</p>
        <p className="m-0 tabular-nums">
          Paris · <time suppressHydrationWarning>{time || "—"}</time> CET
        </p>
        <p className="m-0">Built by hand · v2.4</p>
      </Shell>
    </footer>
  );
}
