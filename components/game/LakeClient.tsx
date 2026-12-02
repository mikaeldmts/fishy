"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import PhaserGame, { type SceneActivityType } from "./PhaserGame";
import { Avatar } from "./Avatar";
import { AfkPlanner, type AfkReportView } from "./AfkPlanner";
import { VitalsCard } from "./VitalsCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  BagIcon,
  ChestIcon,
  ClockIcon,
  FishIcon,
  GemIcon,
  RodIcon,
  ShellIcon,
  SparkIcon,
  HomeIcon,
  BoltIcon,
  StarIcon,
  TrophyIcon,
  WavesIcon,
} from "@/components/ui/icons";
import { getSkin } from "@/lib/characters";
import { formatDuration, formatNumber } from "@/lib/utils";

export interface RodOption {
  id: string;
  nome: string;
  segundos: number;
  descricao: string;
  owned: boolean;
}

export interface BaitOption {
  id: string;
  nome: string;
  quantidade: number;
}

export interface SessionView {
  id: string;
  local: "PROPRIO" | "COLETIVO";
  varaId: string;
  varaNome: string;
  startedAt: string;
  segundosPorPesca: number;
  lakeNome?: string | null;
}

export interface LakeClientProps {
  nick: string;
  characterId: string;
  characterName: string;
  characterResumo: string;
  skinId: string;
  bioma: string;
  levelCasa: number;
  levelLago: number;
  conchas: number;
  perolas: number;
  level: number;
  xp: number;
  slots: number;
  rods: RodOption[];
  baits: BaitOption[];
  sessions: SessionView[];
  visits24h: number;
  visitantes: { nick: string; quando: string }[];
  proximoUpgrade: {
    nivel: number;
    nome: string;
    beneficio: string;
    custoConchas: number;
    custoPerolas: number;
    materiais: { itemId: string; nome: string; qtd: number; possui: number }[];
  } | null;
  casaAtual: { nome: string; beneficio: string };
  lakeAberto: { id: string; nome: string; membros: number; vagasMax: number } | null;
  conquistas: { nome: string; descricao: string }[];
  hunger: number;
  health: number;
  crus: number;
  assados: number;
  afkPlan: import("@/lib/afkPlan").AfkPlan;
  afkReport: AfkReportView | null;
}

interface DropView {
  itemId: string;
  nome: string;
  raridade: string;
  quantidade: number;
  precoBase: number;
}

interface ManualResponse {
  drops: DropView[];
  tentativas: number;
  conchas: number;
  xp: number;
  levelAnterior: number;
  level: number;
  cooldown: number;
  hunger: number;
  health: number;
  multiplicador: number;
}

interface CollectResponse {
  attempts: number;
  drops: DropView[];
  conchas: number;
  xp: number;
  perolas: number;
  level: number;
  levelAnterior: number;
  boss?: { nome: string } | null;
  conquistas: { nome: string; perolas: number }[];
  limitadoPor12h: boolean;
  bonusColetivo?: string;
  segundosCalculados: number;
}

export function LakeClient(props: LakeClientProps) {
  const router = useRouter();
  const [now, setNow] = useState(Date.now());
  const [varaId, setVaraId] = useState(props.rods.find((r) => r.owned)?.id ?? "vara-bambu");
  const [baitId, setBaitId] = useState<string>("");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [report, setReport] = useState<CollectResponse[] | null>(null);
  const [npc, setNpc] = useState<string | null>(null);
  const [activity, setActivity] = useState<{ type: SceneActivityType; seq: number }>({ type: "idle", seq: 0 });
  const [manual, setManual] = useState<ManualResponse | null>(null);
  const [manualUntil, setManualUntil] = useState(0);
  const [actionBusy, setActionBusy] = useState<string | null>(null);

  const trigger = (type: SceneActivityType) =>
    setActivity((current) => ({ type, seq: current.seq + 1 }));

  const manualRestante = Math.max(0, Math.ceil((manualUntil - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const vara = useMemo(
    () => props.rods.find((r) => r.id === varaId) ?? props.rods[0],
    [props.rods, varaId],
  );

  const sessions = props.sessions.map((session) => {
    const elapsed = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000));
    const capped = Math.min(elapsed, 12 * 3600);
    const attempts = Math.floor(capped / Math.max(5, session.segundosPorPesca));
    const dentro = capped % Math.max(5, session.segundosPorPesca);
    return {
      ...session,
      elapsed,
      attempts,
      proximoEm: Math.max(0, session.segundosPorPesca - dentro),
      pct: Math.round((dentro / Math.max(5, session.segundosPorPesca)) * 100),
      limitado: elapsed >= 12 * 3600,
    };
  });

  const totalPendente = sessions.reduce((sum, s) => sum + s.attempts, 0);
  const totalHoras = props.sessions.length
    ? Math.max(...sessions.map((s) => s.elapsed))
    : 0;

  const post = async (url: string, body?: unknown) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    return response.json();
  };

  const pescar = async () => {
    setBusy("pescar");
    try {
      const json = await post("/api/fishing/start", {
        local: "PROPRIO",
        varaId,
        baitId: baitId || null,
      });
      if (!json.ok) {
        setToast(json.error ?? "Não foi possível arremessar.");
        return;
      }
      setToast("Vara na água! Pode fechar a aba — o peixe continua entrando.");
      setBaitId("");
      trigger("fish");
      router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const pescarManual = async () => {
    setActionBusy("manual");
    try {
      const json = await post("/api/fishing/manual", { varaId });
      if (!json.ok) {
        setToast(json.error ?? "O peixe escapou. Tenta de novo.");
        return;
      }
      setManual(json as ManualResponse);
      setManualUntil(Date.now() + Number(json.cooldown ?? 6) * 1000);
      trigger("fish");
      router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setActionBusy(null);
    }
  };

  const venderPeixes = async () => {
    setActionBusy("sell");
    try {
      trigger("sell");
      const json = await post("/api/shop/sell-all", { tipos: ["PEIXE"] });
      setToast(json.ok ? json.mensagem : json.error ?? "Nada para vender.");
      if (json.ok) router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setActionBusy(null);
    }
  };

  const assarRapido = async () => {
    setActionBusy("cook");
    try {
      trigger("cook");
      const json = await post("/api/house/food", { action: "cook", quantidade: 6 });
      setToast(json.ok ? json.mensagem : json.error ?? "A fornalha não acendeu.");
      if (json.ok) router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setActionBusy(null);
    }
  };

  const coletar = async (sessionId?: string) => {
    setBusy(sessionId ?? "coletar");
    try {
      const json = await post("/api/fishing/collect", sessionId ? { sessionId } : { all: true });
      if (!json.ok) {
        setToast(json.error ?? "Nada para coletar ainda.");
        return;
      }
      setReport(json.reports ?? []);
      trigger("fish");
      router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const melhorarCasa = async () => {
    setBusy("casa");
    try {
      const json = await post("/api/house/upgrade", { action: "upgrade-casa" });
      setToast(json.ok ? json.mensagem : json.error ?? "Upgrade indisponível.");
      if (json.ok) router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const pedirDica = async () => {
    setBusy("npc");
    try {
      const json = await post("/api/ai/generate", {
        tipo: "npc",
        contexto: `nível ${props.level}, casa ${props.levelCasa}`,
      });
      setNpc(json.ok ? json.texto : "O Velho Pescador está dormindo. Tente mais tarde.");
    } catch {
      setNpc("O Velho Pescador está dormindo. Tente mais tarde.");
    } finally {
      setBusy(null);
    }
  };

  const relatorio = report
    ? report.reduce(
        (acc, item) => ({
          attempts: acc.attempts + item.attempts,
          conchas: acc.conchas + item.conchas,
          xp: acc.xp + item.xp,
          perolas: acc.perolas + item.perolas,
          limitado: acc.limitado || item.limitadoPor12h,
          drops: [...acc.drops, ...item.drops],
          conquistas: [...acc.conquistas, ...item.conquistas],
          bosses: [...acc.bosses, ...(item.boss ? [item.boss.nome] : [])],
        }),
        {
          attempts: 0,
          conchas: 0,
          xp: 0,
          perolas: 0,
          limitado: false,
          drops: [] as DropView[],
          conquistas: [] as { nome: string; perolas: number }[],
          bosses: [] as string[],
        },
      )
    : null;

  const upgradeMateriaisOk =
    props.proximoUpgrade?.materiais.every((material) => material.possui >= material.qtd) ?? false;
  const podeSubir =
    Boolean(props.proximoUpgrade) &&
    upgradeMateriaisOk &&
    props.conchas >= (props.proximoUpgrade?.custoConchas ?? 0) &&
    props.perolas >= (props.proximoUpgrade?.custoPerolas ?? 0);

  return (
    <div className="space-y-4">
      {/* ---------------------------------------------------------------- */}
      {/* cabeçalho                                                        */}
      {/* ---------------------------------------------------------------- */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar characterId={props.characterId} skinId={props.skinId} size={48} />
          <div>
            <p className="eyebrow text-water-100/65">Meu lago · {props.bioma}</p>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl leading-tight text-cream sm:text-3xl">
              {props.casaAtual.nome}
              <span className="level-badge">Nv {props.levelCasa}</span>
            </h1>
            <p className="text-xs text-water-100/70">
              {props.characterName} · {props.characterResumo}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="pixel-chip">
            <RodIcon size={13} /> {props.slots} {props.slots === 1 ? "vara" : "varas"}
          </span>
          <span className="pixel-chip">
            <WavesIcon size={13} /> lago Nv {props.levelLago}
          </span>
          <span className="pixel-chip">
            <FishIcon size={13} /> {props.visits24h} visitas 24h
          </span>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {/* ------------------------------------------------------------ */}
          {/* cena                                                         */}
          {/* ------------------------------------------------------------ */}
          <div className="scene-frame">
            <PhaserGame
              mode="lake"
              characterId={props.characterId}
              skinId={props.skinId}
              bioma={props.bioma}
              level={props.level}
              levelCasa={props.levelCasa}
              levelLago={props.levelLago}
              nickname={props.nick}
              active={sessions.length > 0}
              activity={activity}
            />

            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
              <span className="nameplate">
                <FishIcon size={13} /> @{props.nick}
                <span className="ml-1 rounded border border-gold-400/60 bg-gold-300/20 px-1 text-[9px] text-gold-300">
                  Nv {props.level}
                </span>
              </span>
              <span className="nameplate">{getSkin(props.skinId).nome}</span>
              <Badge tone={sessions.length > 0 ? "leaf" : "dark"}>
                {sessions.length > 0 ? "vara na água" : "em repouso"}
              </Badge>
            </div>

            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
              <div className="hidden rounded-md border-2 border-black/70 bg-[#061117]/85 px-2.5 py-1.5 backdrop-blur-sm sm:block">
                <p className="font-display text-[10px] uppercase tracking-[0.16em] text-water-100/70">
                  agora na beira
                </p>
                <p className="font-display text-sm text-cream">
                  {activity.type === "fish"
                    ? "pescando manualmente"
                    : activity.type === "sell"
                      ? "vendendo na lojinha"
                      : activity.type === "cook"
                        ? "assando na forja"
                        : activity.type === "eat"
                          ? "comendo na casinha"
                          : "passeando pela beira"}
                </p>
                <p className="mt-0.5 text-[10px] text-water-100/55">
                  manual = 2 tentativas + raro; AFK = 1 por ciclo
                  {totalPendente > 0 && (
                    <span className="ml-1 text-gold-300">· {formatNumber(totalPendente)} prontos</span>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {totalPendente > 0 && (
                  <button onClick={() => coletar()} disabled={busy === "coletar"} className="pixel-btn pixel-btn-gold">
                    <ChestIcon size={15} />
                    {busy === "coletar" ? "Recolhendo…" : `Coletar ${formatNumber(totalPendente)}`}
                  </button>
                )}
                <button
                  onClick={pescarManual}
                  disabled={actionBusy === "manual" || manualRestante > 0}
                  className="pixel-btn pixel-btn-gold"
                >
                  <RodIcon size={15} />
                  {actionBusy === "manual"
                    ? "Arremessando…"
                    : manualRestante > 0
                      ? `Manual em ${manualRestante}s`
                      : "Pescar manual"}
                </button>
              </div>
            </div>
          </div>

          {/* atalhos da beira: cada um move o avatar até o lugar certo */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              onClick={pescarManual}
              disabled={actionBusy === "manual" || manualRestante > 0}
              className="pixel-btn pixel-btn-gold justify-center"
            >
              <RodIcon size={14} />
              {manualRestante > 0 ? `manual ${manualRestante}s` : "Pescar manual"}
            </button>
            <button
              onClick={venderPeixes}
              disabled={actionBusy === "sell" || props.crus === 0}
              className="pixel-btn pixel-btn-water justify-center"
            >
              <ShellIcon size={14} />
              {actionBusy === "sell" ? "vendendo…" : `Vender ${props.crus}`}
            </button>
            <button
              onClick={assarRapido}
              disabled={actionBusy === "cook" || props.crus < 2}
              className="pixel-btn pixel-btn-wood justify-center"
            >
              <BoltIcon size={14} />
              {actionBusy === "cook" ? "assando…" : "Assar peixes"}
            </button>
            <Link href="/house" className="pixel-btn pixel-btn-ghost justify-center">
              <HomeIcon size={14} /> Casinha
            </Link>
          </div>

          {/* ------------------------------------------------------------ */}
          {/* toolbelt                                                     */}
          {/* ------------------------------------------------------------ */}
          <Card
            title="Rede AFK"
            eyebrow="Pesca automática enquanto você vive"
            icon={<RodIcon size={16} />}
            subtitle={`${vara?.segundos ?? 0}s por tentativa nesta vara · até 12h de pesca acumulada por coleta`}
            action={
              totalPendente > 0 ? (
                <Badge tone="gold">
                  <FishIcon size={11} /> {totalPendente} prontos
                </Badge>
              ) : null
            }
          >
            <div className="space-y-3">
              <div>
                <p className="eyebrow mb-1.5 text-ink/45">Vara equipada</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {props.rods.map((rod) => {
                    const active = rod.id === varaId;
                    return (
                      <button
                        key={rod.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setVaraId(rod.id)}
                        disabled={!rod.owned}
                        className={`tile flex items-center gap-2.5 px-2.5 py-2 text-left ${
                          active ? "border-water-400/60 ring-2 ring-water-400/40 ring-offset-2 ring-offset-[#0b0912]" : ""
                        }`}
                      >
                        <span className="tile-sprite h-9 w-9 text-water-700">
                          <RodIcon size={20} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-[13px] leading-tight text-ink">
                            {rod.nome}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-ink/50">
                            <ClockIcon size={10} /> {rod.segundos}s por peixe
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                <label className="block">
                  <span className="eyebrow mb-1.5 block text-ink/45">
                    Isca (opcional, consumida por arremesso)
                  </span>
                  <select className="pixel-input" value={baitId} onChange={(event) => setBaitId(event.target.value)}>
                    <option value="">Sem isca</option>
                    {props.baits.map((bait) => (
                      <option key={bait.id} value={bait.id}>
                        {bait.nome} ({bait.quantidade})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-wrap gap-2">
                  <Button onClick={pescar} loading={busy === "pescar"} variant="gold" size="lg">
                    Pescar no meu lago
                  </Button>
                  <Link href="/collective" className="pixel-btn pixel-btn-ghost">
                    <WavesIcon size={14} /> Coletivo
                  </Link>
                </div>
              </div>
            </div>
          </Card>

          {/* ------------------------------------------------------------ */}
          {/* redes ativas                                                 */}
          {/* ------------------------------------------------------------ */}
          {sessions.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {sessions.map((session) => (
                <div key={session.id} className="panel p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm text-ink">{session.varaNome}</p>
                      <p className="eyebrow mt-0.5 text-ink/40">
                        {session.local === "PROPRIO" ? "meu lago" : session.lakeNome ?? "lago coletivo"}
                      </p>
                    </div>
                    <span
                      className={`rounded-md border-2 px-2 py-0.5 font-display text-xs ${
                        session.attempts > 0
                          ? "border-leaf-600/60 bg-leaf-300/60 text-leaf-600"
                          : "border-white/10 bg-white/[0.05] text-ink/50"
                      }`}
                    >
                      {formatNumber(session.attempts)}
                    </span>
                  </div>

                  <div className="mt-2.5">
                    <ProgressBar
                      value={session.pct}
                      label={session.attempts > 0 ? "próximo peixe pronto" : `próximo em ${session.proximoEm}s`}
                      tone={session.attempts > 0 ? "gold" : "water"}
                    />
                  </div>

                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-ink/50">
                    <ClockIcon size={11} /> na água há {formatDuration(session.elapsed)}
                    {session.limitado && " · limite de 12h atingido"}
                  </p>

                  <Button
                    size="sm"
                    variant="gold"
                    className="mt-2.5 w-full"
                    onClick={() => coletar(session.id)}
                    loading={busy === session.id}
                    disabled={session.attempts < 1}
                  >
                    {session.attempts < 1 ? `Aguarde ${session.proximoEm}s` : "Coletar esta vara"}
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-ink/60">
                  <FishIcon size={18} />
                </span>
                <div>
                  <p className="font-display text-sm text-ink">O lago está parado</p>
                  <p className="text-xs text-ink/55">Escolha uma vara acima e arremesse. O tempo trabalha por você.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* -------------------------------------------------------------- */}
        {/* coluna lateral                                                 */}
        {/* -------------------------------------------------------------- */}
        <aside className="min-w-0 space-y-4">
          <Card title="Corpo e fome" eyebrow="Comer mantém a vida e as recompensas" icon={<BoltIcon size={16} />}>
            <VitalsCard
              hunger={props.hunger}
              health={props.health}
              assados={props.assados}
              crus={props.crus}
              onChanged={() => {
                trigger("eat");
                router.refresh();
              }}
            />
            <div className="mt-2 flex gap-1.5">
              <Button
                size="sm"
                variant="wood"
                onClick={assarRapido}
                loading={actionBusy === "cook"}
                disabled={props.crus < 2}
                icon={<BoltIcon size={12} />}
              >
                Assar 6
              </Button>
              <Link href="/house" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
                <HomeIcon size={12} /> Ver fornalha
              </Link>
            </div>
          </Card>

          <Card title="Plano AFK" eyebrow="O que o avatar faz enquanto você está fora" icon={<ClockIcon size={16} />}>
            <AfkPlanner
              initialPlan={props.afkPlan}
              initialReport={props.afkReport}
              hunger={props.hunger}
              crus={props.crus}
              assados={props.assados}
              sessoes={props.sessions.length}
              compact
              onChanged={() => router.refresh()}
            />
          </Card>

          <Card
            title="Minha casinha"
            eyebrow={props.casaAtual.nome}
            icon={<ChestIcon size={16} />}
            action={<Badge tone="gold">Nv {props.levelCasa}</Badge>}
          >
            <p className="text-sm leading-relaxed text-ink/70">{props.casaAtual.beneficio}</p>

            {props.proximoUpgrade ? (
              <div className="rail-card rail-card-gold mt-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="eyebrow text-ink/45">Próxima melhoria</p>
                    <p className="font-display text-sm text-ink">
                      {props.proximoUpgrade.nome} <span className="text-ink/45">Nv {props.proximoUpgrade.nivel}</span>
                    </p>
                  </div>
                  <Badge tone={podeSubir ? "leaf" : "neutral"}>{podeSubir ? "pronto" : "reunir"}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink/60">{props.proximoUpgrade.beneficio}</p>

                <ul className="mt-2 space-y-1 text-xs">
                  <li className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-ink/70">
                      <ShellIcon size={12} /> Conchas
                    </span>
                    <span
                      className={
                        props.conchas >= props.proximoUpgrade.custoConchas ? "text-leaf-600" : "text-coral-600"
                      }
                    >
                      {formatNumber(props.conchas)} / {formatNumber(props.proximoUpgrade.custoConchas)}
                    </span>
                  </li>
                  {props.proximoUpgrade.custoPerolas > 0 && (
                    <li className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-ink/70">
                        <GemIcon size={12} /> Pérolas
                      </span>
                      <span
                        className={
                          props.perolas >= props.proximoUpgrade.custoPerolas ? "text-leaf-600" : "text-coral-600"
                        }
                      >
                        {formatNumber(props.perolas)} / {props.proximoUpgrade.custoPerolas}
                      </span>
                    </li>
                  )}
                  {props.proximoUpgrade.materiais.map((material) => (
                    <li key={material.itemId} className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 text-ink/70">
                        <span className="h-2 w-2 shrink-0 rounded-sm bg-wood-500" aria-hidden />
                        <span className="truncate">{material.nome}</span>
                      </span>
                      <span
                        className={material.possui >= material.qtd ? "text-leaf-600" : "text-coral-600"}
                      >
                        {material.possui}/{material.qtd}
                      </span>
                    </li>
                  ))}
                </ul>

                <Button
                  size="sm"
                  variant={podeSubir ? "gold" : "wood"}
                  className="mt-2.5 w-full"
                  onClick={melhorarCasa}
                  loading={busy === "casa"}
                >
                  Melhorar casa
                </Button>
              </div>
            ) : (
              <p className="rail-card rail-card-gold mt-3 text-sm text-gold-600">
                Santuário Lendário completo. O lago agradece.
              </p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="stat">
                <p className="stat-value">{props.slots}</p>
                <p className="stat-label">slots de vara</p>
              </div>
              <div className="stat">
                <p className="stat-value">{props.levelLago}</p>
                <p className="stat-label">nível do lago</p>
              </div>
            </div>
          </Card>

          <Card title="Beira do lago" eyebrow="Visitas e eventos" icon={<WavesIcon size={16} />}>
            {props.visits24h > 0 ? (
              <p className="rail-card rail-card-water flex items-center gap-2 text-sm text-ink/75">
                <WavesIcon size={16} className="text-water-600" />
                <span>
                  <strong>{props.visits24h}</strong>{" "}
                  {props.visits24h === 1 ? "pescador passou" : "pescadores passaram"} por aqui nas últimas 24h.
                </span>
              </p>
            ) : (
              <p className="text-sm text-ink/60">
                Ninguém passou por aqui hoje. Que tal visitar um vizinho pelo ranking?
              </p>
            )}

            {props.visitantes.length > 0 && (
              <ul className="mt-2 space-y-1">
                {props.visitantes.slice(0, 4).map((visitante, index) => (
                  <li
                    key={`${visitante.nick}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-xs"
                  >
                    <Link href={`/profile/${visitante.nick}`} className="truncate font-semibold hover:underline">
                      @{visitante.nick}
                    </Link>
                    <span className="text-ink/40">{new Date(visitante.quando).toLocaleDateString("pt-BR")}</span>
                  </li>
                ))}
              </ul>
            )}

            {props.lakeAberto && (
              <div className="rail-card rail-card-rune mt-3">
                <p className="flex items-center gap-1.5 font-display text-sm text-rune-600">
                  <WavesIcon size={14} /> {props.lakeAberto.nome}
                </p>
                <p className="text-xs text-ink/60">
                  {props.lakeAberto.membros}/{props.lakeAberto.vagasMax} pescadores na beira
                </p>
                <Link href="/collective" className="pixel-btn pixel-btn-rune pixel-btn-sm mt-2">
                  Entrar no coletivo
                </Link>
              </div>
            )}
          </Card>

          <Card title="Velho Pescador" eyebrow="Conselhos do lago" icon={<SparkIcon size={16} />}>
            <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm italic leading-relaxed text-ink/75">
              {npc ?? "“Peixe grande não tem pressa, filho. Deixe a vara e vá viver.”"}
            </p>
            <Button size="sm" variant="ghost" className="mt-2" onClick={pedirDica} loading={busy === "npc"}>
              Pedir conselho
            </Button>
          </Card>

          {props.conquistas.length > 0 && (
            <Card title="Conquistas recentes" eyebrow="Cada uma rende pérolas" icon={<TrophyIcon size={16} />}>
              <ul className="flex flex-wrap gap-1.5">
                {props.conquistas.map((conquista) => (
                  <li key={conquista.nome}>
                    <Badge tone="gold">
                      <StarIcon size={11} /> {conquista.nome}
                    </Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}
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

      <Modal
        open={Boolean(manual)}
        onClose={() => setManual(null)}
        title="Pescaria manual"
        eyebrow="Arremesso consciente"
        size="lg"
      >
        {manual && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="stat">
                <p className="stat-value">{manual.drops.reduce((sum, drop) => sum + drop.quantidade, 0)}</p>
                <p className="stat-label">peixes</p>
              </div>
              <div className="stat">
                <p className="stat-value">+{formatNumber(manual.conchas)}</p>
                <p className="stat-label">conchas</p>
              </div>
              <div className="stat">
                <p className="stat-value">+{formatNumber(manual.xp)}</p>
                <p className="stat-label">XP</p>
              </div>
              <div className="stat">
                <p className="stat-value">{Math.round(manual.multiplicador * 100)}%</p>
                <p className="stat-label">vigor</p>
              </div>
            </div>

            <p className="rounded-lg border border-gold-500/30 bg-gold-400/10 px-3 py-2 text-[11px] text-gold-200">
              Manual rende {manual.tentativas} tentativas por arremesso e mais chance de raro. Próximo em{" "}
              {manual.cooldown}s. A fome foi para {manual.hunger}.
            </p>

            <ul className="grid gap-1.5 sm:grid-cols-2">
              {manual.drops.map((drop) => (
                <li key={drop.itemId} className={`tile rarity-${drop.raridade} flex items-center gap-2 px-2.5 py-1.5`}>
                  <span className="tile-sprite h-8 w-8 text-ink/60" data-rarity={drop.raridade}>
                    <FishIcon size={16} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-ink">
                    {drop.quantidade}x {drop.nome}
                  </span>
                  <Badge rarity={drop.raridade}>{drop.raridade}</Badge>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={() => setManual(null)}>Fechar</Button>
              <Link href="/house" className="pixel-btn pixel-btn-gold">
                <BoltIcon size={13} /> Assar / comer
              </Link>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(report)}
        onClose={() => setReport(null)}
        title="Relatório da coleta"
        eyebrow="A rede subiu"
        size="lg"
      >
        {relatorio && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Tentativas", value: formatNumber(relatorio.attempts), Icon: RodIcon },
                { label: "Conchas", value: `+${formatNumber(relatorio.conchas)}`, Icon: ShellIcon },
                { label: "XP", value: `+${formatNumber(relatorio.xp)}`, Icon: SparkIcon },
                { label: "Pérolas", value: `+${formatNumber(relatorio.perolas)}`, Icon: GemIcon },
              ].map(({ label, value, Icon }) => (
                <div key={label} className="stat">
                  <Icon size={14} className="mx-auto mb-1 text-ink/40" />
                  <p className="stat-value">{value}</p>
                  <p className="stat-label">{label}</p>
                </div>
              ))}
            </div>

            {relatorio.limitado && (
              <p className="rounded-md border-2 border-gold-500/50 bg-gold-300/25 px-3 py-2 text-xs text-ink/75">
                Você ficou mais de 12h fora: o cálculo considera no máximo 12h por coleta (anti-exploit).
              </p>
            )}

            {relatorio.bosses.length > 0 && (
              <p className="rounded-md border-2 border-rune-500/40 bg-rune-300/25 px-3 py-2 text-sm text-rune-600">
                O {relatorio.bosses[0]} apareceu no lago coletivo! +3 Pérolas.
              </p>
            )}

            <div>
              <h3 className="eyebrow mb-2 text-ink/45">O que subiu na rede</h3>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {relatorio.drops.length === 0 && (
                  <li className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-ink/60">
                    Só água. Acontece.
                  </li>
                )}
                {relatorio.drops.map((drop) => (
                  <li key={drop.itemId} className={`tile rarity-${drop.raridade} flex items-center gap-2 px-2.5 py-1.5`}>
                    <span className="tile-sprite h-8 w-8 text-ink/60" data-rarity={drop.raridade}>
                      <FishIcon size={16} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-ink">
                      {drop.quantidade}x {drop.nome}
                    </span>
                    <Badge rarity={drop.raridade}>{drop.raridade}</Badge>
                  </li>
                ))}
              </ul>
            </div>

            {relatorio.conquistas.length > 0 && (
              <div className="rail-card rail-card-gold">
                <p className="font-display text-sm text-gold-600">Novas conquistas</p>
                <ul className="mt-1 space-y-0.5 text-sm text-ink/75">
                  {relatorio.conquistas.map((conquista) => (
                    <li key={conquista.nome} className="flex items-center gap-1.5">
                      <StarIcon size={12} className="text-gold-500" /> {conquista.nome}
                      <span className="text-gold-600">+{conquista.perolas} pérolas</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setReport(null)}>
                Fechar
              </Button>
              <Link href="/inventory" className="pixel-btn pixel-btn-water">
                <BagIcon size={14} /> Ver mochila
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
