"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export const adminSections = [
  { id: "dashboard", label: "Dashboard", icone: "📊" },
  { id: "usuarios", label: "Usuários", icone: "👥" },
  { id: "itens", label: "Itens", icone: "🎣" },
  { id: "economia", label: "Economia", icone: "🐚" },
  { id: "coletivo", label: "Lago Coletivo", icone: "🌊" },
  { id: "logs", label: "Logs", icone: "🧾" },
] as const;

export type AdminSection = (typeof adminSections)[number]["id"];

export function AdminSidebar({
  ativo,
  onSelect,
  adminNick,
}: {
  ativo: AdminSection;
  onSelect: (section: AdminSection) => void;
  adminNick: string;
}) {
  return (
    <aside className="border-b-[3px] border-ink bg-night text-cream lg:min-h-screen lg:w-60 lg:border-b-0 lg:border-r-[3px]">
      <div className="flex items-center justify-between gap-2 px-4 py-4">
        <Link href="/lake" className="flex items-center gap-2 font-display text-lg">
          <span aria-hidden>🎣</span> Fishy
        </Link>
        <span className="rounded-pixel border-2 border-coral-500/60 px-2 py-0.5 font-display text-[10px] uppercase tracking-widest text-coral-400">
          admin
        </span>
      </div>

      <nav className="no-scrollbar flex gap-1 overflow-x-auto px-2 pb-3 lg:flex-col lg:overflow-visible" aria-label="Seções do admin">
        {adminSections.map((section) => (
          <button
            key={section.id}
            onClick={() => onSelect(section.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-pixel px-3 py-2 text-left font-display text-xs uppercase tracking-wide transition-colors lg:w-full",
              ativo === section.id
                ? "bg-water-500 text-cream"
                : "text-water-100/65 hover:bg-white/10 hover:text-cream",
            )}
          >
            <span aria-hidden>{section.icone}</span>
            {section.label}
          </button>
        ))}
      </nav>

      <div className="hidden px-4 py-3 text-[11px] text-water-100/40 lg:block">
        <p>logado como</p>
        <p className="font-display text-xs text-water-100/80">@{adminNick}</p>
        <Link href="/lake" className="mt-2 inline-block text-water-300 hover:underline">
          ← voltar ao jogo
        </Link>
      </div>
    </aside>
  );
}
