"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminSidebar, type AdminSection } from "./AdminSidebar";
import { AdminTable, type Column } from "./AdminTable";
import { StatCard } from "./StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { formatNumber } from "@/lib/utils";

/* ----------------------------- tipos ----------------------------- */
interface Stats {
  totalUsers: number;
  onlineToday: number;
  totalCatches: number;
  conchasEmCirculacao: number;
  perolasEmCirculacao: number;
  lagosAtivos: number;
  itemMaisRaro: { nome: string; raridade: string; nick: string; quando: string } | null;
  novosPorDia: { dia: string; total: number }[];
}

interface AdminUser {
  id: string;
  nick: string;
  email: string | null;
  role: string;
  isBanned: boolean;
  level: number;
  conchas: number;
  perolas: number;
  createdAt: string;
  lastSeenAt: string;
  _count: { catches: number; sessions: number; visitsReceived: number };
}

interface AdminItem {
  id: string;
  nome: string;
  descricao: string;
  raridade: string;
  tipo: string;
  precoBase: number;
  bioma: string;
  spriteUrl: string | null;
  isActive: boolean;
  isGenerated: boolean;
  marketPrice: { precoAtual: number; oferta24h: number; demanda24h: number } | null;
}

interface EconomyPrice {
  itemId: string;
  nome: string;
  tipo: string;
  raridade: string;
  precoBase: number;
  precoAtual: number;
  precoSugerido: number;
  oferta24h: number;
  demanda24h: number;
  multiplicador: number;
}

interface LakeRow {
  id: string;
  nome: string;
  bioma: string;
  status: string;
  buffAtual: string | null;
  bossAtivo: boolean;
  vagasMax: number;
  endsAt: string | null;
  _count: { members: number; sessions: number };
}

interface LogRow {
  id: string;
  acao: string;
  detalhes: Record<string, unknown>;
  admin: string;
  quando: string;
}

const raridades = ["COMUM", "RARO", "EPICO", "LENDARIO", "MITICO"];
const tipos = ["PEIXE", "TESOURO", "MATERIAL", "VARA", "ISCA", "SKIN", "DECORACAO"];
const biomas = ["TODOS", "Floresta", "Gelo", "Vulcanico"];

const vazio = {
  nome: "",
  descricao: "",
  raridade: "COMUM",
  tipo: "PEIXE",
  precoBase: 30,
  bioma: "TODOS",
  spriteUrl: "",
};

export function AdminDashboard({ adminNick }: { adminNick: string }) {
  const [section, setSection] = useState<AdminSection>("dashboard");
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [busca, setBusca] = useState("");
  const [selecionado, setSelecionado] = useState<AdminUser | null>(null);
  const [grant, setGrant] = useState({ conchas: 0, perolas: 0 });

  const [items, setItems] = useState<AdminItem[]>([]);
  const [itemBusca, setItemBusca] = useState("");
  const [itemForm, setItemForm] = useState<{ id?: string } & typeof vazio>({ ...vazio });
  const [itemModal, setItemModal] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [prices, setPrices] = useState<EconomyPrice[]>([]);
  const [economyPaused, setEconomyPaused] = useState(false);
  const [precoEdit, setPrecoEdit] = useState<{ itemId: string; preco: number } | null>(null);

  const [lakes, setLakes] = useState<LakeRow[]>([]);
  const [novoLago, setNovoLago] = useState({ nome: "", bioma: "Floresta", horas: 48 });

  const [logs, setLogs] = useState<LogRow[]>([]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const api = useCallback(async (url: string, body?: unknown) => {
    const response = await fetch(url, body
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : { cache: "no-store" });
    return response.json();
  }, []);

  const carregar = useCallback(
    async (target: AdminSection) => {
      setLoading(true);
      try {
        if (target === "dashboard") {
          const json = await api("/api/admin/stats");
          if (json.ok) setStats(json.stats);
          else setToast(json.error ?? "Falha ao carregar estatísticas.");
        }
        if (target === "usuarios") {
          const json = await api(`/api/admin/users?q=${encodeURIComponent(busca)}`);
          if (json.ok) setUsers(json.users);
          else setToast(json.error ?? "Falha ao carregar usuários.");
        }
        if (target === "itens") {
          const json = await api(`/api/admin/items?q=${encodeURIComponent(itemBusca)}`);
          if (json.ok) setItems(json.items);
          else setToast(json.error ?? "Falha ao carregar itens.");
        }
        if (target === "economia") {
          const json = await api("/api/admin/economy");
          if (json.ok) {
            setPrices(json.prices);
            setEconomyPaused(Boolean(json.state?.isPaused));
          } else setToast(json.error ?? "Falha ao carregar economia.");
        }
        if (target === "coletivo") {
          const json = await api("/api/admin/collective");
          if (json.ok) setLakes(json.lakes);
          else setToast(json.error ?? "Falha ao carregar lagos.");
        }
        if (target === "logs") {
          const json = await api("/api/admin/logs");
          if (json.ok) setLogs(json.logs);
          else setToast(json.error ?? "Falha ao carregar logs.");
        }
      } catch {
        setToast("Falha de conexão com o servidor.");
      } finally {
        setLoading(false);
      }
    },
    [api, busca, itemBusca],
  );

  useEffect(() => {
    void carregar(section);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  const acaoUsuario = async (payload: Record<string, unknown>) => {
    setLoading(true);
    try {
      const json = await api("/api/admin/users", payload);
      setToast(json.ok ? json.mensagem ?? "Ação concluída." : json.error ?? "Falha na ação.");
      if (json.ok) await carregar("usuarios");
    } finally {
      setLoading(false);
    }
  };

  const salvarItem = async () => {
    setLoading(true);
    try {
      const payload = itemForm.id
        ? { action: "update", id: itemForm.id, item: itemForm }
        : { action: "create", item: itemForm };
      const json = await api("/api/admin/items", payload);
      setToast(json.ok ? json.mensagem : json.error ?? "Falha ao salvar item.");
      if (json.ok) {
        setItemModal(false);
        await carregar("itens");
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleItem = async (id: string) => {
    const json = await api("/api/admin/items", { action: "toggle", id });
    setToast(json.ok ? json.mensagem : json.error ?? "Falha.");
    if (json.ok) await carregar("itens");
  };

  const descreverItem = async (id: string) => {
    setLoading(true);
    try {
      const json = await api("/api/admin/items", { action: "describe", id });
      setToast(json.ok ? `Descrição (${json.fonte}): ${json.descricao}` : json.error ?? "Falha na IA.");
      if (json.ok) await carregar("itens");
    } finally {
      setLoading(false);
    }
  };

  const uploadSprite = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/admin/items", { method: "POST", body: form });
      const json = await response.json();
      if (json.ok) {
        setItemForm((prev) => ({ ...prev, spriteUrl: json.url }));
        setToast("Sprite enviado para o Vercel Blob.");
      } else setToast(json.error ?? "Falha no upload.");
    } finally {
      setUploading(false);
    }
  };

  const acaoEconomia = async (payload: Record<string, unknown>) => {
    setLoading(true);
    try {
      const json = await api("/api/admin/economy", payload);
      setToast(json.ok ? json.mensagem ?? "Economia atualizada." : json.error ?? "Falha.");
      if (json.ok) await carregar("economia");
    } finally {
      setLoading(false);
    }
  };

  const acaoLago = async (payload: Record<string, unknown>) => {
    setLoading(true);
    try {
      const json = await api("/api/admin/collective", payload);
      setToast(json.ok ? json.mensagem ?? "Ação concluída." : json.error ?? "Falha.");
      if (json.ok) await carregar("coletivo");
    } finally {
      setLoading(false);
    }
  };

  /* ----------------------------- colunas ----------------------------- */
  const userColumns: Column<AdminUser>[] = [
    {
      header: "Pescador",
      render: (user) => (
        <div>
          <Link href={`/profile/${user.nick}`} className="font-semibold hover:underline">
            {user.nick}
          </Link>
          <p className="text-[10px] text-ink/40">{user.email ?? "sem e-mail"}</p>
        </div>
      ),
    },
    {
      header: "Status",
      render: (user) => (
        <div className="flex flex-col gap-1">
          <Badge tone={user.role === "ADMIN" ? "coral" : "neutral"}>{user.role}</Badge>
          {user.isBanned && <Badge tone="coral">banido</Badge>}
        </div>
      ),
    },
    {
      header: "Saldos",
      render: (user) => (
        <div className="whitespace-nowrap text-xs">
          <p>🐚 {formatNumber(user.conchas)}</p>
          <p>💎 {formatNumber(user.perolas)}</p>
        </div>
      ),
    },
    { header: "Nível", render: (user) => <span className="font-display">{user.level}</span> },
    {
      header: "Ações",
      render: (user) => (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="ghost" onClick={() => setSelecionado(user)}>
            Saldos
          </Button>
          <Button
            size="sm"
            variant={user.isBanned ? "water" : "danger"}
            onClick={() => acaoUsuario({ action: user.isBanned ? "unban" : "ban", userId: user.id })}
          >
            {user.isBanned ? "Desbanir" : "Banir"}
          </Button>
          <Button
            size="sm"
            variant="wood"
            onClick={() =>
              acaoUsuario({
                action: user.role === "ADMIN" ? "demote" : "promote",
                userId: user.id,
              })
            }
          >
            {user.role === "ADMIN" ? "Rebaixar" : "Promover"}
          </Button>
        </div>
      ),
    },
  ];

  const itemColumns: Column<AdminItem>[] = [
    {
      header: "Item",
      render: (item) => (
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.spriteUrl ?? "/sprites/fish.svg"} alt="" className="image-pixel h-8 w-8" />
          <div>
            <p className="font-semibold">{item.nome}</p>
            <p className="text-[10px] text-ink/40">{item.id}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Tipo / raridade",
      render: (item) => (
        <div className="flex flex-col items-start gap-1">
          <span className="text-[10px] uppercase tracking-widest text-ink/50">{item.tipo}</span>
          <Badge rarity={item.raridade}>{item.raridade}</Badge>
        </div>
      ),
    },
    {
      header: "Preço",
      render: (item) => (
        <div className="text-xs">
          <p>base: {formatNumber(item.precoBase)}</p>
          <p className="text-gold-600">atual: {formatNumber(item.marketPrice?.precoAtual ?? item.precoBase)}</p>
        </div>
      ),
    },
    {
      header: "Status",
      render: (item) => (
        <div className="flex flex-col gap-1">
          <Badge tone={item.isActive ? "leaf" : "neutral"}>{item.isActive ? "ativo" : "inativo"}</Badge>
          {item.isGenerated && <Badge tone="rune">IA</Badge>}
        </div>
      ),
    },
    {
      header: "Ações",
      render: (item) => (
        <div className="flex flex-wrap gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setItemForm({
                id: item.id,
                nome: item.nome,
                descricao: item.descricao,
                raridade: item.raridade,
                tipo: item.tipo,
                precoBase: item.precoBase,
                bioma: item.bioma,
                spriteUrl: item.spriteUrl ?? "",
              });
              setItemModal(true);
            }}
          >
            Editar
          </Button>
          <Button size="sm" variant="ghost" onClick={() => descreverItem(item.id)}>
            IA
          </Button>
          <Button size="sm" variant={item.isActive ? "danger" : "water"} onClick={() => toggleItem(item.id)}>
            {item.isActive ? "Desativar" : "Ativar"}
          </Button>
        </div>
      ),
    },
  ];

  const priceColumns: Column<EconomyPrice>[] = [
    { header: "Item", render: (price) => <span className="font-semibold">{price.nome}</span> },
    {
      header: "Base → atual",
      render: (price) => (
        <div className="whitespace-nowrap text-xs">
          <p>{formatNumber(price.precoBase)} → <strong>{formatNumber(price.precoAtual)}</strong></p>
          <p className="text-ink/45">sugerido: {formatNumber(price.precoSugerido)}</p>
        </div>
      ),
    },
    {
      header: "Oferta / demanda",
      render: (price) => (
        <span className="text-xs">
          {formatNumber(price.oferta24h)} / {formatNumber(price.demanda24h)}
        </span>
      ),
    },
    {
      header: "Mult.",
      render: (price) => <span className="font-display text-sm">{price.multiplicador}x</span>,
    },
    {
      header: "Ações",
      render: (price) => (
        <div className="flex flex-wrap items-center gap-1">
          <input
            type="number"
            min={1}
            defaultValue={price.precoAtual}
            onChange={(event) => setPrecoEdit({ itemId: price.itemId, preco: Number(event.target.value) })}
            className="pixel-input w-24 px-2 py-1 text-xs"
            aria-label={`Novo preço de ${price.nome}`}
          />
          <Button
            size="sm"
            variant="gold"
            onClick={() =>
              acaoEconomia({
                action: "set-price",
                itemId: price.itemId,
                preco: precoEdit?.itemId === price.itemId ? precoEdit.preco : price.precoAtual,
              })
            }
          >
            Definir
          </Button>
          <Button size="sm" variant="ghost" onClick={() => acaoEconomia({ action: "reset", itemId: price.itemId })}>
            Reset
          </Button>
        </div>
      ),
    },
  ];

  const lakeColumns: Column<LakeRow>[] = [
    {
      header: "Lago",
      render: (lake) => (
        <div>
          <p className="font-semibold">{lake.nome}</p>
          <p className="text-[10px] uppercase tracking-widest text-ink/40">{lake.bioma}</p>
        </div>
      ),
    },
    {
      header: "Membros",
      render: (lake) => (
        <span className="text-xs">
          {lake._count.members}/{lake.vagasMax}
        </span>
      ),
    },
    {
      header: "Status",
      render: (lake) => (
        <div className="flex flex-col items-start gap-1">
          <Badge tone={lake.status === "ABERTO" ? "leaf" : "neutral"}>{lake.status}</Badge>
          {lake.bossAtivo && <Badge tone="coral">boss</Badge>}
          {lake.buffAtual && <span className="max-w-[180px] text-[10px] text-ink/50">{lake.buffAtual}</span>}
        </div>
      ),
    },
    {
      header: "Termina",
      render: (lake) => (
        <span className="text-xs">{lake.endsAt ? new Date(lake.endsAt).toLocaleString("pt-BR") : "—"}</span>
      ),
    },
    {
      header: "Ações",
      render: (lake) => (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="ghost" onClick={() => acaoLago({ action: "open", lakeId: lake.id })}>
            Abrir
          </Button>
          <Button size="sm" variant="ghost" onClick={() => acaoLago({ action: "close", lakeId: lake.id })}>
            Fechar
          </Button>
          <Button size="sm" variant="rune" onClick={() => acaoLago({ action: "event", lakeId: lake.id, evento: "cardume" })}>
            Cardume
          </Button>
          <Button size="sm" variant="primary" onClick={() => acaoLago({ action: "event", lakeId: lake.id, evento: "boss" })}>
            Boss
          </Button>
          <Button size="sm" variant="danger" onClick={() => acaoLago({ action: "end", lakeId: lake.id })}>
            Encerrar + prêmios
          </Button>
        </div>
      ),
    },
  ];

  const logColumns: Column<LogRow>[] = [
    { header: "Quando", render: (log) => <span className="whitespace-nowrap text-xs">{new Date(log.quando).toLocaleString("pt-BR")}</span> },
    { header: "Admin", render: (log) => <span className="font-display text-xs">@{log.admin}</span> },
    { header: "Ação", render: (log) => <Badge tone="water">{log.acao}</Badge> },
    {
      header: "Detalhes",
      render: (log) => (
        <code className="block max-w-[360px] overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-ink/55">
          {JSON.stringify(log.detalhes)}
        </code>
      ),
    },
  ];

  const maxNovos = Math.max(1, ...(stats?.novosPorDia.map((dia) => dia.total) ?? [1]));

  return (
    <div className="min-h-screen bg-sand-100 lg:flex">
      <AdminSidebar ativo={section} onSelect={setSection} adminNick={adminNick} />

      <div className="flex-1 px-3 py-4 sm:px-5 sm:py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl">
              {section === "dashboard" && "Dashboard"}
              {section === "usuarios" && "Usuários"}
              {section === "itens" && "Itens"}
              {section === "economia" && "Economia"}
              {section === "coletivo" && "Lago Coletivo"}
              {section === "logs" && "Logs de administração"}
            </h1>
            <p className="text-xs text-ink/55">
              Toda ação é registrada em AdminLog. Acesso restrito a role = ADMIN no banco.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {loading && <span className="font-display text-xs uppercase tracking-widest text-ink/40">carregando…</span>}
            <Button size="sm" variant="ghost" onClick={() => carregar(section)}>
              Atualizar
            </Button>
          </div>
        </div>

        {section === "dashboard" && (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard label="Usuários totais" value={formatNumber(stats?.totalUsers ?? 0)} tone="water" />
              <StatCard label="Ativos nas últimas 24h" value={formatNumber(stats?.onlineToday ?? 0)} tone="leaf" hint="lastSeenAt" />
              <StatCard label="Pescarias coletadas" value={formatNumber(stats?.totalCatches ?? 0)} />
              <StatCard label="Conchas em circulação" value={formatNumber(stats?.conchasEmCirculacao ?? 0)} tone="gold" />
              <StatCard label="Pérolas em circulação" value={formatNumber(stats?.perolasEmCirculacao ?? 0)} tone="rune" />
              <StatCard label="Lagos abertos" value={formatNumber(stats?.lagosAtivos ?? 0)} />
            </div>

            <div className="grid gap-3 lg:grid-cols-[1fr_1.4fr]">
              <Card title="Item mais raro da semana">
                {stats?.itemMaisRaro ? (
                  <div>
                    <Badge rarity={stats.itemMaisRaro.raridade}>{stats.itemMaisRaro.raridade}</Badge>
                    <p className="mt-2 font-display text-lg">{stats.itemMaisRaro.nome}</p>
                    <p className="text-xs text-ink/55">
                      por @{stats.itemMaisRaro.nick} · {new Date(stats.itemMaisRaro.quando).toLocaleString("pt-BR")}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-ink/60">Nenhum item raro pescado nos últimos 7 dias.</p>
                )}
              </Card>

              <Card title="Novos usuários por dia" subtitle="últimos 14 dias">
                <div className="flex h-32 items-end gap-1">
                  {(stats?.novosPorDia ?? []).map((dia) => (
                    <div key={dia.dia} className="flex flex-1 flex-col items-center gap-1">
                      <div
                        className="w-full rounded-t-sm border-2 border-ink/30 bg-water-400"
                        style={{ height: `${Math.max(4, (dia.total / maxNovos) * 100)}%` }}
                        title={`${dia.dia}: ${dia.total}`}
                      />
                      <span className="text-[8px] text-ink/40">{dia.dia.slice(8)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}

        {section === "usuarios" && (
          <div className="space-y-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void carregar("usuarios");
              }}
              className="flex gap-2"
            >
              <input
                value={busca}
                onChange={(event) => setBusca(event.target.value)}
                placeholder="Buscar por nick ou e-mail"
                className="pixel-input max-w-xs"
              />
              <Button size="sm" variant="water" type="submit">
                Buscar
              </Button>
            </form>

            <div className="pixel-panel overflow-hidden">
              <AdminTable columns={userColumns} rows={users} keyOf={(user) => user.id} empty="Nenhum usuário encontrado." />
            </div>

            {selecionado && (
              <Card
                title={`Ajustar saldos de @${selecionado.nick}`}
                action={<Button size="sm" variant="ghost" onClick={() => setSelecionado(null)}>Fechar</Button>}
              >
                <div className="flex flex-wrap items-end gap-2">
                  <label className="w-32">
                    <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Conchas (+/-)</span>
                    <input
                      type="number"
                      value={grant.conchas}
                      onChange={(event) => setGrant((prev) => ({ ...prev, conchas: Number(event.target.value) }))}
                      className="pixel-input"
                    />
                  </label>
                  <label className="w-32">
                    <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Pérolas (+/-)</span>
                    <input
                      type="number"
                      value={grant.perolas}
                      onChange={(event) => setGrant((prev) => ({ ...prev, perolas: Number(event.target.value) }))}
                      className="pixel-input"
                    />
                  </label>
                  <Button
                    variant="gold"
                    onClick={() =>
                      acaoUsuario({
                        action: "grant",
                        userId: selecionado.id,
                        conchas: grant.conchas,
                        perolas: grant.perolas,
                      })
                    }
                  >
                    Aplicar
                  </Button>
                  <span className="text-xs text-ink/50">
                    atual: 🐚 {formatNumber(selecionado.conchas)} · 💎 {formatNumber(selecionado.perolas)}
                  </span>
                </div>
              </Card>
            )}
          </div>
        )}

        {section === "itens" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void carregar("itens");
                }}
                className="flex gap-2"
              >
                <input
                  value={itemBusca}
                  onChange={(event) => setItemBusca(event.target.value)}
                  placeholder="Buscar item"
                  className="pixel-input max-w-xs"
                />
                <Button size="sm" variant="water" type="submit">
                  Buscar
                </Button>
              </form>
              <Button
                size="sm"
                variant="gold"
                className="ml-auto"
                onClick={() => {
                  setItemForm({ ...vazio });
                  setItemModal(true);
                }}
              >
                Novo item
              </Button>
            </div>

            <div className="pixel-panel overflow-hidden">
              <AdminTable columns={itemColumns} rows={items} keyOf={(item) => item.id} empty="Nenhum item." />
            </div>
          </div>
        )}

        {section === "economia" && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="water" onClick={() => acaoEconomia({ action: "refresh" })}>
                Forçar atualização
              </Button>
              <Button
                size="sm"
                variant={economyPaused ? "gold" : "ghost"}
                onClick={() => acaoEconomia({ action: economyPaused ? "resume" : "pause" })}
              >
                {economyPaused ? "Retomar economia" : "Pausar economia"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => acaoEconomia({ action: "decay" })}>
                Suavizar oferta/demanda
              </Button>
              <Button size="sm" variant="ghost" onClick={() => acaoEconomia({ action: "reset" })}>
                Resetar tudo
              </Button>
              {economyPaused && <Badge tone="coral">economia pausada</Badge>}
            </div>

            <div className="pixel-panel overflow-hidden">
              <AdminTable columns={priceColumns} rows={prices} keyOf={(price) => price.itemId} empty="Sem preços." />
            </div>
          </div>
        )}

        {section === "coletivo" && (
          <div className="space-y-3">
            <Card title="Criar lago coletivo">
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-[180px] flex-1">
                  <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Nome</span>
                  <input
                    value={novoLago.nome}
                    onChange={(event) => setNovoLago((prev) => ({ ...prev, nome: event.target.value }))}
                    className="pixel-input"
                    placeholder="Lago do Kraken"
                  />
                </label>
                <label className="w-36">
                  <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Bioma</span>
                  <select
                    value={novoLago.bioma}
                    onChange={(event) => setNovoLago((prev) => ({ ...prev, bioma: event.target.value }))}
                    className="pixel-input"
                  >
                    {["Floresta", "Gelo", "Vulcanico"].map((bioma) => (
                      <option key={bioma} value={bioma}>{bioma}</option>
                    ))}
                  </select>
                </label>
                <label className="w-24">
                  <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Horas</span>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={novoLago.horas}
                    onChange={(event) => setNovoLago((prev) => ({ ...prev, horas: Number(event.target.value) }))}
                    className="pixel-input"
                  />
                </label>
                <Button
                  variant="gold"
                  onClick={() => acaoLago({ action: "create", ...novoLago })}
                  disabled={novoLago.nome.trim().length < 3}
                >
                  Criar lago
                </Button>
              </div>
            </Card>

            <div className="pixel-panel overflow-hidden">
              <AdminTable columns={lakeColumns} rows={lakes} keyOf={(lake) => lake.id} empty="Nenhum lago criado." />
            </div>
          </div>
        )}

        {section === "logs" && (
          <div className="pixel-panel overflow-hidden">
            <AdminTable columns={logColumns} rows={logs} keyOf={(log) => log.id} empty="Nenhuma ação registrada." />
          </div>
        )}
      </div>

      <Modal open={itemModal} onClose={() => setItemModal(false)} title={itemForm.id ? "Editar item" : "Novo item"} size="lg">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Nome</span>
            <input
              value={itemForm.nome}
              onChange={(event) => setItemForm((prev) => ({ ...prev, nome: event.target.value }))}
              className="pixel-input"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Descrição</span>
            <textarea
              value={itemForm.descricao}
              onChange={(event) => setItemForm((prev) => ({ ...prev, descricao: event.target.value }))}
              className="pixel-input min-h-[80px]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Raridade</span>
            <select
              value={itemForm.raridade}
              onChange={(event) => setItemForm((prev) => ({ ...prev, raridade: event.target.value }))}
              className="pixel-input"
            >
              {raridades.map((raridade) => (
                <option key={raridade} value={raridade}>{raridade}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Tipo</span>
            <select
              value={itemForm.tipo}
              onChange={(event) => setItemForm((prev) => ({ ...prev, tipo: event.target.value }))}
              className="pixel-input"
            >
              {tipos.map((tipo) => (
                <option key={tipo} value={tipo}>{tipo}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Preço base</span>
            <input
              type="number"
              min={0}
              value={itemForm.precoBase}
              onChange={(event) => setItemForm((prev) => ({ ...prev, precoBase: Number(event.target.value) }))}
              className="pixel-input"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Bioma</span>
            <select
              value={itemForm.bioma}
              onChange={(event) => setItemForm((prev) => ({ ...prev, bioma: event.target.value }))}
              className="pixel-input"
            >
              {biomas.map((bioma) => (
                <option key={bioma} value={bioma}>{bioma}</option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Sprite (URL do Blob ou /sprites/…)</span>
            <input
              value={itemForm.spriteUrl}
              onChange={(event) => setItemForm((prev) => ({ ...prev, spriteUrl: event.target.value }))}
              className="pixel-input"
              placeholder="/sprites/fish.svg"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[11px] uppercase tracking-widest text-ink/55">Upload de sprite (Vercel Blob)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadSprite(file);
              }}
              className="text-xs"
            />
            {uploading && <span className="text-[11px] text-ink/50">enviando…</span>}
          </label>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          {itemForm.id && (
            <Button
              variant="ghost"
              onClick={() => descreverItem(itemForm.id as string)}
              loading={loading}
            >
              Gerar descrição com Groq
            </Button>
          )}
          <Button variant="ghost" onClick={() => setItemModal(false)}>
            Cancelar
          </Button>
          <Button variant="gold" onClick={salvarItem} loading={loading}>
            Salvar item
          </Button>
        </div>
      </Modal>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[110] w-[92%] max-w-lg -translate-x-1/2 rounded-2xl border border-white/15 bg-[#121020] px-4 py-3 text-sm text-ink shadow-[0_24px_48px_-20px_#000]">
          {toast}
        </div>
      )}
    </div>
  );
}
