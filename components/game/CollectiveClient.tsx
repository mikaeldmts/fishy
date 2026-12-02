"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PhaserGame from "./PhaserGame";
import { Avatar } from "./Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  ChestIcon,
  ClockIcon,
  FishIcon,
  GemIcon,
  RodIcon,
  SparkIcon,
  TrophyIcon,
  WavesIcon,
} from "@/components/ui/icons";
import { getSkin } from "@/lib/characters";
import { formatNumber } from "@/lib/utils";
import type { RodOption, BaitOption, SessionView } from "./LakeClient";

export interface CollectiveMemberView {
  userId: string;
  nick: string;
  characterId: string;
  skinId: string;
  spot: number | null;
  contribuicao: number;
  pescando: boolean;
  level: number;
}

export interface CollectiveClientProps {
  nick: string;
  characterId: string;
  skinId: string;
  bioma: string;
  level: number;
  levelCasa: number;
  conchas: number;
  perolas: number;
  lake: {
    id: string;
    nome: string;
    bioma: string;
    status: string;
    buffAtual: string | null;
    bossAtivo: boolean;
    vagasMax: number;
    endsAt: string | null;
  } | null;
  membros: CollectiveMemberView[];
  souMembro: boolean;
  minhaContribuicao: number;
  bonus: {
    membros: number;
    descricao: string;
    raroBonus: number;
    doubleReward: boolean;
    bossChance: number;
    chestFinal: boolean;
  };
  rods: RodOption[];
  baits: BaitOption[];
  sessions: SessionView[];
  peixes: { itemId: string; nome: string; quantidade: number; raridade: string }[];
  slots: number;
}

const marcos = [
  { membros: 5, label: "+5% Raro", Icon: FishIcon },
  { membros: 15, label: "Cardume 2x", Icon: SparkIcon },
  { membros: 30, label: "Boss do lago", Icon: WavesIcon },
  { membros: 50, label: "Baú coletivo", Icon: ChestIcon },
];

export function CollectiveClient(props: CollectiveClientProps) {
  const router = useRouter();
  const [now, setNow] = useState(Date.now());
  const [varaId, setVaraId] = useState(props.rods.find((r) => r.owned)?.id ?? "vara-bambu");
  const [baitId, setBaitId] = useState("");
  const [peixeId, setPeixeId] = useState(props.peixes[0]?.itemId ?? "");
  const [peixeQtd, setPeixeQtd] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [eventoTexto, setEventoTexto] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const sessions = props.sessions.map((session) => {
    const elapsed = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000));
    const capped = Math.min(elapsed, 12 * 3600);
    const attempts = Math.floor(capped / Math.max(5, session.segundosPorPesca));
    return { ...session, elapsed, attempts };
  });

  const post = async (url: string, body?: unknown) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    return response.json();
  };

  const entrar = async () => {
    if (!props.lake) return;
    setBusy("entrar");
    try {
      const json = await post("/api/collective/join", { lakeId: props.lake.id });
      if (json.ok) {
        setEventoTexto(json.evento ?? null);
        setToast(json.mensagem ?? "Você entrou no lago.");
        router.refresh();
      } else setToast(json.error ?? "Não foi possível entrar.");
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const sair = async () => {
    if (!props.lake) return;
    setBusy("sair");
    try {
      const json = await post("/api/collective/leave", { lakeId: props.lake.id });
      setToast(json.ok ? json.mensagem : json.error ?? "Não foi possível sair.");
      if (json.ok) router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const pescar = async () => {
    if (!props.lake) return;
    setBusy("pescar");
    try {
      const json = await post("/api/fishing/start", {
        local: "COLETIVO",
        lakeId: props.lake.id,
        varaId,
        baitId: baitId || null,
      });
      if (json.ok) {
        setToast("Vara fincada na beira do lago coletivo.");
        router.refresh();
      } else setToast(json.error ?? "Não foi possível pescar aqui.");
    } finally {
      setBusy(null);
    }
  };

  const coletar = async () => {
    setBusy("coletar");
    try {
      const json = await post("/api/fishing/collect", { all: true });
      if (json.ok) {
        const totals = json.totals;
        setToast(
          `Coletado: ${formatNumber(totals.tentativas)} tentativas, +${formatNumber(totals.conchas)} Conchas, +${formatNumber(totals.xp)} XP.`,
        );
        router.refresh();
      } else setToast(json.error ?? "Nada para coletar ainda.");
    } finally {
      setBusy(null);
    }
  };

  const doar = async () => {
    if (!props.lake || !peixeId) return;
    setBusy("doar");
    try {
      const json = await post("/api/collective/contribute", {
        lakeId: props.lake.id,
        itemId: peixeId,
        quantidade: peixeQtd,
      });
      setToast(json.ok ? json.mensagem : json.error ?? "Não foi possível doar.");
      if (json.ok) router.refresh();
    } finally {
      setBusy(null);
    }
  };

  const totalMembros = props.membros.length;
  const proximoMarco = marcos.find((marco) => totalMembros < marco.membros);
  const totalAttempts = sessions.reduce((sum, session) => sum + session.attempts, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-water-100/65">Lago coletivo</p>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl leading-tight text-cream sm:text-3xl">
            {props.lake?.nome ?? "Nenhum lago aberto"}
            {props.lake?.bossAtivo && <Badge tone="coral">Kraken à vista</Badge>}
          </h1>
          <p className="text-xs text-water-100/70">
            {props.lake
              ? `${props.lake.bioma} · ${totalMembros}/${props.lake.vagasMax} vagas · ${props.lake.status.toLowerCase()}`
              : "A administração abre novos lagos periodicamente."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {props.lake?.buffAtual && <Badge tone="gold">{props.lake.buffAtual}</Badge>}
          {props.lake?.endsAt && (
            <span className="pixel-chip">
              <ClockIcon size={12} /> até {new Date(props.lake.endsAt).toLocaleDateString("pt-BR")}
            </span>
          )}
          <span className="pixel-chip">
            <WavesIcon size={13} /> {totalMembros} pescadores
          </span>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="scene-frame">
            <PhaserGame
              mode="collective"
              characterId={props.characterId}
              skinId={props.skinId}
              bioma={props.lake?.bioma ?? props.bioma}
              level={props.level}
              levelCasa={props.levelCasa}
              nickname={props.nick}
              active={sessions.length > 0}
              ghosts={props.membros.map((membro) => ({
                nick: membro.nick,
                characterId: membro.characterId,
                skinId: membro.skinId,
                level: membro.level,
                spot: membro.spot,
                pescando: membro.pescando,
              }))}
            />

            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
              <span className="nameplate">
                <WavesIcon size={13} /> {props.lake?.bioma ?? props.bioma}
                <span className="ml-1 rounded border border-gold-400/60 bg-gold-300/20 px-1 text-[9px] text-gold-300">
                  Nv {props.level}
                </span>
              </span>
              <span className="nameplate">{getSkin(props.skinId).nome}</span>
              <Badge tone="dark">{totalMembros} fantasmas</Badge>
              {props.souMembro && <Badge tone="leaf">você está na beira</Badge>}
            </div>

            {sessions.length > 0 && (
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
                <div className="hidden rounded-md border-2 border-black/70 bg-[#061117]/85 px-2.5 py-1.5 backdrop-blur-sm sm:block">
                  <p className="font-display text-[10px] uppercase tracking-[0.16em] text-water-100/70">
                    sua rede na beira
                  </p>
                  <p className="font-display text-sm text-cream">
                    {formatNumber(totalAttempts)} tentativas prontas
                  </p>
                </div>
                <button
                  onClick={coletar}
                  disabled={busy === "coletar" || totalAttempts < 1}
                  className="pixel-btn pixel-btn-gold"
                >
                  <ChestIcon size={15} /> {busy === "coletar" ? "Recolhendo…" : "Coletar tudo"}
                </button>
              </div>
            )}
          </div>

          <Card
            title="Sua vara na beira"
            eyebrow="Preparar a pescaria"
            icon={<RodIcon size={16} />}
            subtitle={`${props.slots} slots · bônus do lago aplicados no servidor`}
            action={totalAttempts > 0 ? <Badge tone="gold">{totalAttempts} prontos</Badge> : null}
          >
            {props.lake ? (
              <div className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="eyebrow mb-1.5 block text-ink/45">Vara</span>
                    <select className="pixel-input" value={varaId} onChange={(event) => setVaraId(event.target.value)}>
                      {props.rods.map((rod) => (
                        <option key={rod.id} value={rod.id} disabled={!rod.owned}>
                          {rod.nome} · {rod.segundos}s {rod.owned ? "" : "(não possui)"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="eyebrow mb-1.5 block text-ink/45">Isca</span>
                    <select className="pixel-input" value={baitId} onChange={(event) => setBaitId(event.target.value)}>
                      <option value="">Sem isca</option>
                      {props.baits.map((bait) => (
                        <option key={bait.id} value={bait.id}>
                          {bait.nome} ({bait.quantidade})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  {!props.souMembro ? (
                    <Button onClick={entrar} loading={busy === "entrar"} variant="gold">
                      <WavesIcon size={14} /> Entrar no lago
                    </Button>
                  ) : (
                    <>
                      <Button onClick={pescar} loading={busy === "pescar"} variant="gold">
                        Pescar aqui
                      </Button>
                      <Button onClick={coletar} loading={busy === "coletar"} variant="water" disabled={sessions.length === 0}>
                        Coletar
                      </Button>
                      <Button onClick={sair} loading={busy === "sair"} variant="ghost">
                        Sair do lago
                      </Button>
                    </>
                  )}
                </div>

                {eventoTexto && (
                  <p className="rail-card rail-card-rune text-sm italic text-ink/75">{eventoTexto}</p>
                )}

                {sessions.length > 0 && (
                  <ul className="space-y-2">
                    {sessions.map((session) => (
                      <li key={session.id} className="rail-card">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-display text-ink">{session.varaNome}</span>
                          <Badge tone="leaf">{session.attempts} tentativas</Badge>
                        </div>
                        <ProgressBar
                          className="mt-1.5"
                          value={Math.min(100, (session.elapsed / 3600) * 100)}
                          label={`${Math.floor(session.elapsed / 60)} min na água`}
                          tone="water"
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="text-sm text-ink/60">Assim que um lago abrir, ele aparece aqui com as 50 vagas.</p>
            )}
          </Card>

          <Card
            title="Caldeirão do lago"
            eyebrow="Contribuição"
            icon={<ChestIcon size={16} />}
            subtitle="Doar peixe aumenta sua contribuição e o prêmio final em Pérolas"
          >
            {props.souMembro ? (
              <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_auto]">
                <label className="block">
                  <span className="eyebrow mb-1.5 block text-ink/45">Peixe ou material</span>
                  <select className="pixel-input" value={peixeId} onChange={(event) => setPeixeId(event.target.value)}>
                    {props.peixes.length === 0 && <option value="">Mochila vazia</option>}
                    {props.peixes.map((peixe) => (
                      <option key={peixe.itemId} value={peixe.itemId}>
                        {peixe.nome} ({peixe.quantidade})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="eyebrow mb-1.5 block text-ink/45">Qtd</span>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={peixeQtd}
                    onChange={(event) => setPeixeQtd(Math.max(1, Number(event.target.value) || 1))}
                    className="pixel-input"
                  />
                </label>
                <Button variant="wood" onClick={doar} loading={busy === "doar"} disabled={!peixeId}>
                  Doar
                </Button>
              </div>
            ) : (
              <p className="text-sm text-ink/60">Entre no lago para contribuir com o caldeirão.</p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {marcos.map((marco) => {
                const atingido = totalMembros >= marco.membros;
                return (
                  <div
                    key={marco.membros}
                    className={`rounded-md border-2 px-2 py-2 text-center ${
                      atingido
                        ? "border-leaf-600/50 bg-leaf-300/40"
                        : "border-white/10 bg-white/[0.04]"
                    }`}
                  >
                    <marco.Icon size={16} className={`mx-auto ${atingido ? "text-leaf-600" : "text-ink/35"}`} />
                    <p className="mt-1 font-display text-sm text-ink">{marco.membros}</p>
                    <p className="text-[9px] uppercase tracking-[0.1em] text-ink/55">{marco.label}</p>
                  </div>
                );
              })}
            </div>
            {proximoMarco && (
              <p className="mt-2 text-xs text-ink/55">
                Faltam {proximoMarco.membros - totalMembros} pescadores para {proximoMarco.label}.
              </p>
            )}
          </Card>
        </div>

        <aside className="min-w-0 space-y-4">
          <Card title="Bônus ativos" eyebrow="Calculados no servidor" icon={<SparkIcon size={16} />} subtitle={props.bonus.descricao}>
            <ul className="space-y-1.5 text-sm text-ink/75">
              <li className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <span className="flex items-center gap-1.5">
                  <FishIcon size={13} className="text-water-300" /> Raro
                </span>
                <strong className="font-display text-water-200">+{Math.round(props.bonus.raroBonus * 100)}%</strong>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <span className="flex items-center gap-1.5">
                  <SparkIcon size={13} className="text-gold-300" /> Cardume Dourado
                </span>
                <strong className="font-display text-gold-300">
                  {props.bonus.doubleReward ? "2x" : "inativo"}
                </strong>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <span className="flex items-center gap-1.5">
                  <WavesIcon size={13} className="text-rune-300" /> Boss
                </span>
                <strong className="font-display text-rune-300">
                  {Math.round(props.bonus.bossChance * 100)}%
                </strong>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <span className="flex items-center gap-1.5">
                  <ChestIcon size={13} className="text-wood-600" /> Baú coletivo
                </span>
                <strong className="font-display text-wood-600">
                  {props.bonus.chestFinal ? "garantido" : "a partir de 50"}
                </strong>
              </li>
            </ul>
            <p className="mt-2 text-[11px] leading-relaxed text-ink/45">
              Bônus são recalculados no backend a cada coleta e não se acumulam entre lagos.
            </p>
          </Card>

          <Card
            title="Ranking do lago"
            eyebrow="Contribuição"
            icon={<TrophyIcon size={16} />}
            action={<Badge tone="water">{totalMembros}</Badge>}
            subtitle="A contribuição define as Pérolas do encerramento"
          >
            {props.membros.length === 0 ? (
              <p className="text-sm text-ink/60">Ninguém na beira ainda. Seja o primeiro.</p>
            ) : (
              <ol className="space-y-1.5">
                {props.membros.slice(0, 20).map((membro, index) => (
                  <li
                    key={membro.userId}
                    className={`flex items-center gap-2 rounded-md border-2 px-2 py-1 text-sm ${
                      membro.nick === props.nick
                        ? "border-gold-500/60 bg-gold-300/25"
                        : "border-white/10 bg-white/[0.04]"
                    }`}
                  >
                    <span className="w-4 text-center font-display text-[11px] text-ink/40">{index + 1}</span>
                    <Avatar characterId={membro.characterId} skinId={membro.skinId} size={26} ring={false} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/profile/${membro.nick}`} className="block truncate text-[13px] leading-tight hover:underline">
                        {membro.nick}
                        {membro.pescando && <span className="ml-1 text-[10px] text-leaf-600">• na água</span>}
                      </Link>
                      <span className="block truncate text-[10px] leading-tight text-ink/45">
                        Nv {membro.level} · {getSkin(membro.skinId).nome}
                      </span>
                    </div>
                    <span className="font-display text-xs text-gold-600">{formatNumber(membro.contribuicao)}</span>
                  </li>
                ))}
              </ol>
            )}
            {props.souMembro && (
              <p className="mt-2 flex items-center justify-between border-t-2 border-ink/10 pt-2 text-xs text-ink/55">
                <span>Sua contribuição</span>
                <strong className="font-display text-ink">{formatNumber(props.minhaContribuicao)}</strong>
              </p>
            )}
          </Card>

          <div className="panel flex items-center justify-between gap-2 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-ink/60">
              <GemIcon size={13} /> Pérolas vêm de conquistas e do coletivo
            </span>
            <Link href="/shop" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
              Loja
            </Link>
          </div>
        </aside>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2 animate-pop rounded-2xl border border-white/15 bg-[#121020]/95 px-4 py-3 text-sm text-ink shadow-[0_24px_48px_-20px_#000] backdrop-blur-xl md:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
