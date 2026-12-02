"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const sizes = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
    xl: "max-w-5xl",
  } as const;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        aria-label="Fechar"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-night/70 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "pixel-panel relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-b-none sm:rounded-pixel",
          sizes[size],
        )}
      >
        <header className="flex items-center justify-between gap-3 border-b-[3px] border-ink/20 bg-sand-200/70 px-4 py-3">
          <h2 className="font-display text-lg">{title}</h2>
          <button
            onClick={onClose}
            className="pixel-btn pixel-btn-ghost pixel-btn-sm"
            aria-label="Fechar modal"
          >
            ✕
          </button>
        </header>
        <div className="scroll-thin flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && <footer className="border-t-[3px] border-ink/15 bg-sand-200/40 px-4 py-3">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
