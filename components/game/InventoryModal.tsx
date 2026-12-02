"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatNumber } from "@/lib/utils";
import { BagIcon, FishIcon, ShellIcon } from "@/components/ui/icons";

export interface InventoryEntry {
  itemId: string;
  nome: string;
  descricao: string;
  raridade: string;
  tipo: string;
  quantidade: number;
  precoBase: number;
  precoAtual: number;
  spriteUrl: string | null;
  vendavel: boolean;
}

const filtros = [
  { id: "PEIXE", label: "Peixes" },
  { id: "TESOURO", label: "Tesouros" },
  { id: "MATERIAL", label: "Materiais" },
  { id: "OUTROS", label: "Outros" },
];

export function InventoryModal({
  open,
  onClose,
  onChanged,
}: {
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}) {
  const [items, setItems] = useState<InventoryEntry[]>([]);
  const [conchas, setConchas] = useState(0);
  const [valorTotal, setValorTotal] = useState(0);
  const [filtro, setFiltro] = useState("PEIXE");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/inventory", { cache: "no-store" });
      const data = await response.json();
      if (data.ok) {
        setItems(data.items ?? []);
        setConchas(data.conchas ?? 0);
        setValorTotal(data.valorTotal ?? 0);
      }
    } catch {
      setToast("Não foi possível carregar o inventário.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const vender = async (itemId: string, quantidade: number) => {
    setBusy(itemId);
    try {
      const response = await fetch("/api/shop/sell", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, quantidade }),
      });
      const data = await response.json();
      if (!data.ok) {
        setToast(data.error ?? "Falha na venda.");
        return;
      }
      setToast(data.mensagem ?? "Vendido!");
      setConchas(data.conchas ?? conchas);
      await load();
      onChanged?.();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const filtrados = items.filter((item) => {
    if (filtro === "OUTROS") return !["PEIXE", "TESOURO", "MATERIAL"].includes(item.tipo);
    return item.tipo === filtro;
  });

  return (
    <Modal open={open} onClose={onClose} title="Mochila de pesca" eyebrow="Acesso rápido" size="lg">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {filtros.map((f) => (
            <button
              key={f.id}
              onClick={() => setFiltro(f.id)}
              className={`pixel-btn pixel-btn-sm shrink-0 ${filtro === f.id ? "pixel-btn-water" : "pixel-btn-ghost"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 font-display text-[11px] uppercase tracking-[0.12em] text-ink/55">
          <span className="inline-flex items-center gap-1">
            <ShellIcon size={12} className="text-gold-600" /> {formatNumber(conchas)}
          </span>
          <span className="inline-flex items-center gap-1 text-gold-600">
            ≈ {formatNumber(valorTotal)} vendável
          </span>
        </div>
      </div>

      {toast && (
        <p role="status" className="mb-3 rounded-md border-2 border-leaf-600/40 bg-leaf-300/30 px-3 py-2 text-sm text-ink/80">
          {toast}
        </p>
      )}

      {loading ? (
        <p className="py-10 text-center text-sm text-ink/60">Abrindo a mochila…</p>
      ) : filtrados.length === 0 ? (
        <div className="py-10 text-center">
          <BagIcon size={28} className="mx-auto text-ink/25" />
          <p className="mt-2 font-display text-lg text-ink">Nada aqui ainda.</p>
          <p className="mt-1 text-sm text-ink/60">Deixe uma vara na água e volte para coletar.</p>
        </div>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {filtrados.map((item) => (
            <li key={item.itemId} className={`tile rarity-${item.raridade} flex gap-2.5 p-2.5`}>
              <span className="tile-sprite h-12 w-12" data-rarity={item.raridade}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.spriteUrl ?? "/sprites/fish.svg"}
                  alt=""
                  className="image-pixel h-9 w-9"
                />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate font-display text-[13px] leading-tight text-ink">{item.nome}</p>
                  <span className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 font-display text-[10px] text-ink/60">
                    x{item.quantidade}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Badge rarity={item.raridade}>{item.raridade}</Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] text-ink/55">
                    <ShellIcon size={11} /> {formatNumber(item.precoAtual)} un.
                  </span>
                </div>
                {item.vendavel && (
                  <div className="mt-2 flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => vender(item.itemId, 1)} loading={busy === item.itemId}>
                      Vender 1
                    </Button>
                    <Button
                      size="sm"
                      variant="gold"
                      onClick={() => vender(item.itemId, item.quantidade)}
                      loading={busy === item.itemId}
                      icon={<FishIcon size={11} />}
                    >
                      Vender tudo
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
