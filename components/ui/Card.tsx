import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface CardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  tone?: "light" | "dark";
}

export function Card({
  title,
  subtitle,
  eyebrow,
  icon,
  action,
  children,
  footer,
  className,
  bodyClassName,
  tone = "light",
}: CardProps) {
  const dark = tone === "dark";

  return (
    <section className={cn(dark ? "panel-dark" : "panel", "overflow-hidden", className)}>
      {(title || action) && (
        <header className={cn("panel-head px-3.5 py-2.5", dark && "border-b-water-300/20")}>
          <div className="flex min-w-0 items-center gap-2.5">
            {icon && (
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-md border-2",
                  "border-white/15 bg-water-500/10 text-water-200",
                )}
              >
                {icon}
              </span>
            )}
            <div className="min-w-0">
              {eyebrow && <p className="eyebrow mb-0.5 text-water-200/70">{eyebrow}</p>}
              {title && (
                <h2 className={cn("truncate font-display text-[15px] leading-tight", dark ? "text-cream" : "text-cream")}>
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className={cn("mt-0.5 line-clamp-2 text-[11px] leading-snug", dark ? "text-water-100/65" : "text-cream/65")}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={cn("px-3.5 py-3.5", bodyClassName)}>{children}</div>
      {footer && (
        <footer
          className={cn(
            "border-t px-3.5 py-2.5",
            dark ? "border-white/10 bg-black/25" : "border-white/10 bg-white/[0.02]",
          )}
        >
          {footer}
        </footer>
      )}
    </section>
  );
}
