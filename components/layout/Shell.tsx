import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { shell } from "@/lib/ui";

type ShellProps = {
  children: ReactNode;
  className?: string;
};

export default function Shell({ children, className }: ShellProps) {
  return <div className={cn(shell, className)}>{children}</div>;
}
