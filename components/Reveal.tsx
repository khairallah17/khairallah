"use client";

import {
  useEffect,
  useRef,
  useState,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

type RevealProps = {
  children: ReactNode;
  className?: string;
  stagger?: boolean;
  as?: ElementType;
} & HTMLAttributes<HTMLElement>;

const STAGGER_DELAYS = [
  "[&>*:nth-child(1)]:delay-[50ms]",
  "[&>*:nth-child(2)]:delay-[120ms]",
  "[&>*:nth-child(3)]:delay-[190ms]",
  "[&>*:nth-child(4)]:delay-[260ms]",
  "[&>*:nth-child(5)]:delay-[330ms]",
  "[&>*:nth-child(6)]:delay-[400ms]",
] as const;

export default function Reveal({
  children,
  className,
  stagger = false,
  as: Tag = "div",
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || seen) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setSeen(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    io.observe(node);
    return () => io.disconnect();
  }, [seen]);

  return (
    <Tag
      ref={ref}
      className={cn(
        "transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:translate-y-0 motion-reduce:opacity-100",
        seen ? "is-seen translate-y-0 opacity-100" : "translate-y-5 opacity-0",
        stagger &&
          "[&>*]:transition-[opacity,transform] [&>*]:duration-700 [&>*]:ease-[cubic-bezier(0.2,0.8,0.2,1)]",
        stagger && !seen && "[&>*]:translate-y-3.5 [&>*]:opacity-0",
        stagger && seen && "[&>*]:translate-y-0 [&>*]:opacity-100",
        stagger && seen && STAGGER_DELAYS,
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
