"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FishIcon, ShellIcon, GemIcon, BagIcon, ChestIcon, RodIcon, HomeIcon } from "@/components/ui/icons";
import { cn, formatNumber } from "@/lib/utils";

export interface InvItem {
  itemId: string;
  nome: string;
  descricao: string;
  raridade: string;
  tipo: string;
  quantidade: number;
  precoAtual: number;
  spriteUrl: string | null;
}

const RARITY_WEIGHT: Record<string, number> = { COMUM: 0, RARO: 1, EPICO: 2, LENDARIO: 3, MITICO: 4 };

const tabs = [
  { id: "TODOS", label: "Todos", tipos: [] as string[] },
  { id: "PEIXE", label: "Peixes", tipos: ["PEIXE"] },
  { id: "COMIDA", label: "Comida", tipos: ["COMIDA"] },
  { id: "TESOURO", label: "Tesouros", tipos: ["TESOURO"] },
  { id: "MATERIAL", label: "Materiais", tipos: ["MATERIAL"] },
  { id: "EQUIP", label: "Equipamentos", tipos: ["VARA", "ISCA", "SKIN", "DECORACAO"] },
];

const vendavel = (tipo: string) => ["PEIXE", "TESOURO", "MATERIAL"].includes(tipo);

export function InventoryClient({
  initialItems,
  conchasIniciais,
  perolas,
}: {
  initialItems: InvItem[];
  conchasIniciais: number;
  perolas: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [conchas, setConchas] = useState(conchasIniciais);
  const [tab, setTab] = useState("TODOS");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"valor" | "raridade" | "nome" | "quantidade">("valor");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const aba = tabs.find((item) => item.id === tab) ?? tabs[0];

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const lista = items
      .filter((item) => (aba.tipos.length === 0 ? true : aba.tipos.includes(item.tipo)))
      .filter((item) => !termo || item.nome.toLowerCase().includes(termo) || item.descricao.toLowerCase().includes(termo));

    return lista.sort((a, b) => {
      if (ordem === "nome") return a.nome.localeCompare(b.nome);
      if (ordem === "quantidade") return b.quantidade - a.quantidade;
      if (ordem === "raridade") {
        return (RARITY_WEIGHT[b.raridade] ?? 0) - (RARITY_WEIGHT[a.raridade] ?? 0) || b.precoAtual - a.precoAtual;
      }
      return b.precoAtual * b.quantidade - a.precoAtual * a.quantidade;
    });
  }, [items, aba, busca, ordem]);

  const peixes = items.filter((item) => item.tipo === "PEIXE").reduce((sum, item) => sum + item.quantidade, 0);
  const assados = items.filter((item) => item.tipo === "COMIDA").reduce((sum, item) => sum + item.quantidade, 0);
  const totalItens = items.reduce((sum, item) => sum + item.quantidade, 0);
  const valorTotal = items.filter((item) => vendavel(item.tipo)).reduce((sum, item) => sum + item.precoAtual * item.quantidade, 0);

  const vender = async (item: InvItem, quantidade: number) => {
    setBusy(item.itemId);
    try {
      const response = await fetch("/api/shop/sell", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.itemId, quantidade }),
      });
      const data = await response.json();
      if (!data.ok) {
        setToast(data.error ?? "Falha na venda.");
        return;
      }
      setConchas(data.conchas ?? conchas);
      setItems((atuais) =>
        atuais
          .map((entry) =>
            entry.itemId === item.itemId ? { ...entry, quantidade: entry.quantidade - quantidade } : entry,
          )
          .filter((entry) => entry.quantidade > 0),
      );
      setToast(data.mensagem ?? "Vendido!");
      router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const venderTudo = async (tipos: string[]) => {
    setBusy(`bulk-${tipos.join("-")}`);
    try {
      const response = await fetch("/api/shop/sell-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipos }),
      });
      const data = await response.json();
      if (!data.ok) {
        setToast(data.error ?? "Falha na venda.");
        return;
      }
      setConchas(data.conchas ?? conchas);
      setItems((atuais) => atuais.filter((entry) => !tipos.includes(entry.tipo)));
      setToast(data.mensagem ?? "Vendido!");
      router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-water-100/65">Sua produção</p>
          <h1 className="text-2xl leading-tight text-cream sm:text-3xl">Mochila de pesca</h1>
          <p className="max-w-xl text-xs leading-relaxed text-water-100/70">
            Filtre, ordene e venda em lote. Peixe assado não estraga — e mata a fome na casinha.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="pixel-chip">
            <BagIcon size={13} /> {formatNumber(totalItens)} itens
          </span>
          <span className="pixel-chip border-gold-500/60 bg-gold-300/25">
            <ShellIcon size={13} /> {formatNumber(conchas)}
          </span>
          <span className="pixel-chip border-rune-500/50 bg-rune-300/25">
            <GemIcon size={13} /> {formatNumber(perolas)}
          </span>
          <span className="pixel-chip">
            <ShellIcon size={13} /> {formatNumber(valorTotal)} vendável
          </span>
        </div>
      </header>

      <div className="panel flex flex-wrap items-center gap-2 p-3">
        <div className="no-scrollbar -mx-1 flex w-full gap-1.5 overflow-x-auto px-1 sm:w-auto">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn("pixel-btn pixel-btn-sm shrink-0", tab === item.id ? "pixel-btn-water" : "pixel-btn-ghost")}
            >
              {item.label}
              <span className="ml-1 opacity-60">
                {item.tipos.length === 0
                  ? totalItens
                  : items.filter((entry) => item.tipos.includes(entry.tipo)).reduce((sum, entry) => sum + entry.quantidade, 0)}
              </span>
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-1 flex-wrap items-center justify-end gap-1.5">
          <input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar na mochila…"
            className="pixel-input h-8 min-w-[9rem] flex-1 px-2.5 text-xs sm:max-w-[13rem]"
          />
          <select
            value={ordem}
            onChange={(event) => setOrdem(event.target.value as typeof ordem)}
            className="pixel-input h-8 w-auto px-2 text-xs"
            aria-label="Ordenar"
          >
            <option value="valor">Maior valor</option>
            <option value="raridade">Raridade</option>
            <option value="quantidade">Quantidade</option>
            <option value="nome">Nome</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          size="sm"
          variant="gold"
          onClick={() => venderTudo(["PEIXE"])}
          loading={busy === "bulk-PEIXE"}
          disabled={peixes === 0}
          icon={<FishIcon size={12} />}
        >
          Vender todos os peixes ({peixes})
        </Button>
        <Button
          size="sm"
          variant="wood"
          onClick={() => venderTudo(["TESOURO", "MATERIAL"])}
          loading={busy === "bulk-TESOURO-MATERIAL"}
          disabled={!items.some((item) => item.tipo === "TESOURO" || item.tipo === "MATERIAL")}
          icon={<ChestIcon size={12} />}
        >
          Vender tesouros e materiais
        </Button>
        <Link href="/house" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
          <HomeIcon size={12} /> Fornalha · {assados} assado(s)
        </Link>
      </div>

      {toast && (
        <p role="status" className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-ink/75">
          {toast}
        </p>
      )}

      {filtrados.length === 0 ? (
        <div className="panel px-4 py-12 text-center">
          <BagIcon size={30} className="mx-auto text-ink/25" />
          <p className="mt-2 font-display text-lg text-ink">Nada aqui ainda.</p>
          <p className="mt-1 text-sm text-ink/60">
            {busca ? "Nenhum item combina com essa busca." : "Pesque, colete ou asse um peixe para encher a mochila."}
          </p>
          <Link href="/lake" className="pixel-btn pixel-btn-gold pixel-btn-sm mt-3 inline-flex">
            <FishIcon size={13} /> Pescar agora
          </Link>
        </div>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((item) => (
            <li key={item.itemId} className={`tile rarity-${item.raridade} flex gap-2.5 p-2.5`}>
              <span className="tile-sprite h-12 w-12" data-rarity={item.raridade}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.spriteUrl ?? "/sprites/fish.svg"} alt="" className="image-pixel h-9 w-9" />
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
                  {item.tipo === "COMIDA" ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-gold-300">
                      <HomeIcon size={11} /> pronto para comer
                    </span>
                  ) : vendavel(item.tipo) ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-ink/55">
                      <ShellIcon size={11} /> {formatNumber(item.precoAtual)} un.
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-ink/40">
                      <RodIcon size={11} /> equipamento
                    </span>
                  )}
                </div>
                {vendavel(item.tipo) && (
                  <div className="mt-2 flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => vender(item, 1)} loading={busy === item.itemId}>
                      Vender 1
                    </Button>
                    <Button
                      size="sm"
                      variant="gold"
                      onClick={() => vender(item, item.quantidade)}
                      loading={busy === item.itemId}
                      icon={<FishIcon size={11} />}
                    >
                      Tudo
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

