"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { ShopCatalog, type ShopCatalogProps } from "./ShopCatalog";

interface ShopData
  extends Omit<ShopCatalogProps, "compact" | "onChanged" | "items" | "characters" | "skins" | "biomas"> {
  house?: { levelCasa: number } | null;
  items: ShopCatalogProps["items"];
  characters: ShopCatalogProps["characters"];
  skins: ShopCatalogProps["skins"];
  biomas: ShopCatalogProps["biomas"];
}

export function ShopModal({
  open,
  onClose,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const [data, setData] = useState<ShopData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/shop", { cache: "no-store" });
      const json = await response.json();
      if (json.ok) setData(json as ShopData);
      else setError(json.error ?? "Não foi possível abrir a loja.");
    } catch {
      setError("Não foi possível abrir a loja.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  return (
    <Modal open={open} onClose={onClose} title="Loja do Velho Pescador" eyebrow="Acesso rápido" size="xl">
      {loading && !data ? (
        <div className="space-y-3 py-4">
          <div className="skeleton h-16 w-full" />
          <div className="skeleton h-10 w-full" />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="skeleton h-48" />
            <div className="skeleton h-48" />
            <div className="skeleton h-48" />
            <div className="skeleton h-48" />
          </div>
        </div>
      ) : error ? (
        <p className="rounded-xl border border-coral-500/30 bg-coral-500/10 px-3 py-2 text-sm text-ink/80">{error}</p>
      ) : data ? (
        <ShopCatalog
          compact
          conchas={data.conchas}
          perolas={data.perolas}
          characterId={data.characterId}
          skinId={data.skinId}
          levelCasa={data.house?.levelCasa ?? 1}
          items={data.items}
          characters={data.characters.map((character) => ({
            ...character,
            vibe: character.vibe ?? "",
          }))}
          skins={data.skins}
          biomas={data.biomas}
          onChanged={() => {
            void load();
            onChanged?.();
          }}
        />
      ) : null}
    </Modal>
  );
}
