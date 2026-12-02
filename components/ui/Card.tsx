import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface CardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  tone?: "light" | "dark";
}

export function Card({ title, subtitle, action, children, footer, className, tone = "light" }: CardProps) {
  return (
    <section className={cn(tone === "dark" ? "pixel-panel-dark" : "pixel-panel", "overflow-hidden", className)}>
      {(title || action) && (
        <header
          className={cn(
            "flex items-start justify-between gap-3 border-b-[3px] px-4 py-3",
            tone === "dark" ? "border-ink bg-night/60" : "border-ink/20 bg-sand-200/60",
          )}
        >
          <div>
            {title && <h2 className="font-display text-lg leading-tight">{title}</h2>}
            {subtitle && (
              <p className={cn("mt-0.5 text-xs", tone === "dark" ? "text-water-100/70" : "text-ink/60")}>
                {subtitle}
              </p>
            )}
          </div>
          {action}
        </header>
      )}
      <div className="px-4 py-4">{children}</div>
      {footer && (
        <footer
          className={cn(
            "border-t-[3px] px-4 py-3",
            tone === "dark" ? "border-ink bg-night/50" : "border-ink/15 bg-sand-200/40",
          )}
        >
          {footer}
        </footer>
      )}
    </section>
  );
}
