"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { InventoryModal } from "./InventoryModal";
import { ShopModal } from "./ShopModal";
import { Avatar } from "./Avatar";
import {
  BagIcon,
  BrandMark,
  CartIcon,
  GemIcon,
  HomeIcon,
  LogOutIcon,
  ShellIcon,
  UserIcon,
  WavesIcon,
  FishIcon,
  StarIcon,
} from "@/components/ui/icons";
import { cn, formatCompact } from "@/lib/utils";

export interface HUDProps {
  nick: string;
  conchas: number;
  perolas: number;
  level: number;
  xpPct: number;
  xpFalta: number;
  isAdmin: boolean;
  characterId?: string | null;
  skinId?: string | null;
  hunger: number;
  health: number;
}

const links = [
  { href: "/lake", label: "Meu lago", Icon: FishIcon },
  { href: "/house", label: "Casa", Icon: HomeIcon },
  { href: "/collective", label: "Coletivo", Icon: WavesIcon },
  { href: "/inventory", label: "Mochila", Icon: BagIcon },
  { href: "/shop", label: "Loja", Icon: CartIcon },
];

function ResourcePill({
  Icon,
  value,
  label,
  tone,
}: {
  Icon: typeof ShellIcon;
  value: number;
  label: string;
  tone: "gold" | "rune";
}) {
  return (
    <span
      title={label}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-display text-xs leading-none",
        tone === "gold"
          ? "border-gold-400/35 bg-gold-400/10 text-gold-300"
          : "border-rune-400/35 bg-rune-400/10 text-rune-300",
      )}
    >
      <Icon size={13} />
      {formatCompact(value)}
    </span>
  );
}

export function HUD({
  nick,
  conchas,
  perolas,
  level,
  xpPct,
  xpFalta,
  isAdmin,
  characterId,
  skinId,
  hunger,
  health,
}: HUDProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07060d]/75 backdrop-blur-xl">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-water-400/60 to-transparent"
          aria-hidden
        />
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-5">
          <Link href="/lake" className="flex items-center gap-2.5" aria-label="Ir para o meu lago">
            <BrandMark size={34} />
            <span className="hidden flex-col leading-none sm:flex">
              <span className="font-display text-[17px] font-extrabold tracking-[0.18em] text-ink">FISHY</span>
              <span className="mt-0.5 text-[8px] uppercase tracking-[0.32em] text-water-300/60">lago idle</span>
            </span>
          </Link>

          <div className="hidden items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] py-1 pl-1 pr-3 md:flex">
            <Avatar characterId={characterId} skinId={skinId} size={36} />
            <div className="min-w-[7.5rem]">
              <div className="flex items-center gap-1.5">
                <span className="max-w-[6.5rem] truncate font-display text-[12px] font-bold tracking-wide text-ink/90">
                  {nick}
                </span>
                <span className="level-badge h-5 min-w-[1.25rem] text-[10px]" title={`Nível ${level}`}>
                  {level}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <div className="meter h-1.5 flex-1" title={`${xpFalta} XP para o nível ${level + 1}`}>
                  <div
                    className="meter-fill"
                    style={{ width: `${xpPct}%`, ["--meter" as string]: "#c4b5fd" }}
                  />
                </div>
                <span className="font-display text-[9px] text-water-200/60">{xpPct}%</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="flex flex-1 items-center gap-1" title={`Fome ${hunger}/100`}>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-300" />
                  <span className="meter h-1 flex-1">
                    <span
                      className="meter-fill block h-full"
                      style={{ width: `${Math.max(3, hunger)}%`, ["--meter" as string]: "#fbbf24" }}
                    />
                  </span>
                </span>
                <span className="flex flex-1 items-center gap-1" title={`Vida ${health}/100`}>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-coral-300" />
                  <span className="meter h-1 flex-1">
                    <span
                      className="meter-fill block h-full"
                      style={{ width: `${Math.max(3, health)}%`, ["--meter" as string]: "#fb7185" }}
                    />
                  </span>
                </span>
              </div>
            </div>
          </div>

          <nav className="hidden items-center gap-0.5 md:flex" aria-label="Navegação do jogo">
            {links.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className="tab"
                data-active={isActive(href)}
                aria-current={isActive(href) ? "page" : undefined}
              >
                <Icon size={13} />
                {label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                href="/admin"
                className="tab text-coral-400"
                data-active={isActive("/admin")}
                aria-current={isActive("/admin") ? "page" : undefined}
              >
                <StarIcon size={13} />
                Admin
              </Link>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <ResourcePill Icon={ShellIcon} value={conchas} label="Conchas" tone="gold" />
            <ResourcePill Icon={GemIcon} value={perolas} label="Pérolas — só por conquistas" tone="rune" />
            <span className="level-badge md:hidden" title={`Nível ${level}`}>
              {level}
            </span>

            <div className="mx-0.5 hidden h-6 w-px bg-white/10 sm:block" aria-hidden />

            <button
              onClick={() => setInventoryOpen(true)}
              className="quick-slot hidden sm:grid"
              aria-label="Abrir inventário"
              title="Mochila (rápida)"
            >
              <BagIcon size={16} />
            </button>
            <button
              onClick={() => setShopOpen(true)}
              className="quick-slot hidden sm:grid"
              aria-label="Abrir loja rápida"
              title="Loja (rápida)"
            >
              <CartIcon size={16} />
            </button>
            <Link
              href={`/profile/${nick}`}
              className="quick-slot hidden sm:grid"
              aria-label="Ver meu perfil"
              title={`@${nick}`}
            >
              <UserIcon size={16} />
            </Link>
            <form action="/api/auth/sign-out" method="post">
              <button type="submit" className="quick-slot" aria-label="Sair da conta" title="Sair">
                <LogOutIcon size={16} />
              </button>
            </form>
          </div>
        </div>
      </header>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#07060d]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
        aria-label="Navegação mobile"
      >
        <div className="grid grid-cols-6">
          {links.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center gap-1 py-2 text-[9px] uppercase tracking-[0.1em] transition-colors",
                  active ? "text-water-200" : "text-ink/50",
                )}
              >
                {active && (
                  <span
                    className="absolute inset-x-4 top-0 h-[2px] rounded-b bg-gradient-to-r from-blush-400 to-water-400"
                    aria-hidden
                  />
                )}
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
          <Link
            href={`/profile/${nick}`}
            aria-current={pathname.startsWith("/profile") ? "page" : undefined}
            className={cn(
              "relative flex flex-col items-center gap-1 py-2 text-[9px] uppercase tracking-[0.1em] transition-colors",
              pathname.startsWith("/profile") ? "text-water-200" : "text-ink/50",
            )}
          >
            {pathname.startsWith("/profile") && (
              <span
                className="absolute inset-x-4 top-0 h-[2px] rounded-b bg-gradient-to-r from-blush-400 to-water-400"
                aria-hidden
              />
            )}
            <UserIcon size={18} />
            Perfil
          </Link>
        </div>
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
