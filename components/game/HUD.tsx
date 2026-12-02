"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { UserButton } from "@clerk/nextjs";
import { InventoryModal } from "./InventoryModal";
import { ShopModal } from "./ShopModal";
import { cn, formatCompact } from "@/lib/utils";

export interface HUDProps {
  nick: string;
  conchas: number;
  perolas: number;
  level: number;
  xpPct: number;
  xpFalta: number;
  isAdmin: boolean;
}

const links = [
  { href: "/lake", label: "Meu lago", icon: "🏡" },
  { href: "/collective", label: "Coletivo", icon: "🌊" },
  { href: "/inventory", label: "Mochila", icon: "🎒" },
  { href: "/shop", label: "Loja", icon: "🛒" },
];

export function HUD({ nick, conchas, perolas, level, xpPct, xpFalta, isAdmin }: HUDProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const clerkReady = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="sticky top-0 z-40 border-b-[3px] border-ink/30 bg-deep text-cream">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-3 py-2 sm:gap-4 sm:px-5">
          <Link href="/lake" className="flex items-center gap-2 font-display text-lg">
            <span aria-hidden>🎣</span>
            <span className="hidden sm:inline">Fishy</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navegação do jogo">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-pixel px-3 py-1.5 font-display text-xs uppercase tracking-wide transition-colors",
                  isActive(link.href) ? "bg-water-500 text-cream" : "text-water-100/70 hover:bg-white/10 hover:text-cream",
                )}
              >
                {link.label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                href="/admin"
                className={cn(
                  "rounded-pixel px-3 py-1.5 font-display text-xs uppercase tracking-wide",
                  isActive("/admin") ? "bg-coral-500 text-ink" : "text-coral-400 hover:bg-white/10",
                )}
              >
                Admin
              </Link>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <span className="pixel-chip border-gold-400/60 bg-gold-300/15 text-gold-300" title="Conchas">
              🐚 {formatCompact(conchas)}
            </span>
            <span className="pixel-chip border-rune-400/60 bg-rune-300/15 text-rune-300" title="Pérolas — só por conquistas">
              💎 {formatCompact(perolas)}
            </span>

            <div className="hidden w-28 sm:block" title={`${xpFalta} XP para o nível ${level + 1}`}>
              <div className="flex items-center justify-between font-display text-[9px] uppercase tracking-widest text-water-100/60">
                <span>Nv {level}</span>
                <span>{xpPct}%</span>
              </div>
              <div className="mt-0.5 h-2 overflow-hidden rounded-pixel border-2 border-ink/60 bg-night">
                <div className="h-full bg-gold-400" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            <button
              onClick={() => setInventoryOpen(true)}
              className="pixel-btn pixel-btn-ghost pixel-btn-sm"
              aria-label="Abrir inventário"
              title="Inventário"
            >
              🎒
            </button>
            <button
              onClick={() => setShopOpen(true)}
              className="pixel-btn pixel-btn-gold pixel-btn-sm"
              aria-label="Abrir loja rápida"
              title="Loja rápida"
            >
              🛒
            </button>
            <Link
              href={`/profile/${nick}`}
              className="hidden font-display text-xs uppercase tracking-wide text-water-100/70 hover:text-cream sm:inline"
            >
              @{nick}
            </Link>
            {clerkReady ? (
              <UserButton afterSignOutUrl="/" />
            ) : (
              <Link href="/sign-in" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* navegação mobile */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t-[3px] border-ink/40 bg-deep text-cream md:hidden"
        aria-label="Navegação mobile"
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex flex-col items-center gap-0.5 py-2 text-[10px] uppercase tracking-wider",
              isActive(link.href) ? "text-gold-300" : "text-water-100/60",
            )}
          >
            <span aria-hidden className="text-base leading-none">{link.icon}</span>
            {link.label}
          </Link>
        ))}
        <Link
          href={`/profile/${nick}`}
          className={cn(
            "flex flex-col items-center gap-0.5 py-2 text-[10px] uppercase tracking-wider",
            pathname.startsWith("/profile") ? "text-gold-300" : "text-water-100/60",
          )}
        >
          <span aria-hidden className="text-base leading-none">👤</span>
          Perfil
        </Link>
      </nav>

      <InventoryModal
        open={inventoryOpen}
        onClose={() => setInventoryOpen(false)}
        onChanged={() => router.refresh()}
      />
      <ShopModal open={shopOpen} onClose={() => setShopOpen(false)} onChanged={() => router.refresh()} />
    </>
  );
}
