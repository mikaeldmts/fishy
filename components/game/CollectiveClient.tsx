"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PhaserGame from "./PhaserGame";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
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
  bonus: { membros: number; descricao: string; raroBonus: number; doubleReward: boolean; bossChance: number; chestFinal: boolean };
  rods: RodOption[];
  baits: BaitOption[];
  sessions: SessionView[];
  peixes: { itemId: string; nome: string; quantidade: number; raridade: string }[];
  slots: number;
}

const marcos = [
  { membros: 5, label: "+5% Raro", icone: "🎣" },
  { membros: 15, label: "Cardume Dourado 2x", icone: "✨" },
  { membros: 30, label: "Boss do Lago", icone: "🐙" },
  { membros: 50, label: "Baú Coletivo", icone: "🎁" },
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl">{props.lake?.nome ?? "Lago Coletivo"}</h1>
          <p className="text-sm text-ink/60">
            {props.lake
              ? `${props.lake.bioma} · ${totalMembros}/${props.lake.vagasMax} vagas · ${props.lake.status}`
              : "Nenhum lago aberto agora — a administração abre novos lagos periodicamente."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {props.lake?.buffAtual && <Badge tone="gold">{props.lake.buffAtual}</Badge>}
          {props.lake?.bossAtivo && <Badge tone="coral">🐙 Kraken à vista</Badge>}
          {props.lake?.endsAt && (
            <Badge tone="water">
              termina {new Date(props.lake.endsAt).toLocaleDateString("pt-BR")}
            </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-3">
          <div className="relative">
            <PhaserGame
              mode="collective"
              characterId={props.characterId}
              skinId={props.skinId}
              bioma={props.lake?.bioma ?? props.bioma}
              levelCasa={props.levelCasa}
              nickname={props.nick}
              active={sessions.length > 0}
              ghosts={props.membros.map((membro) => ({
                nick: membro.nick,
                characterId: membro.characterId,
                skinId: membro.skinId,
                pescando: membro.pescando,
              }))}
            />
            <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1.5">
              <Badge tone="dark">{totalMembros} fantasmas</Badge>
              {props.souMembro && <Badge tone="leaf">você está na beira</Badge>}
            </div>
          </div>

          <Card title="Sua vara na beira" subtitle={`${props.slots} slots · bônus do lago aplicados no servidor`}>
            {props.lake ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] uppercase tracking-widest text-ink/55">Vara</span>
                    <select className="pixel-input" value={varaId} onChange={(event) => setVaraId(event.target.value)}>
                      {props.rods.map((rod) => (
                        <option key={rod.id} value={rod.id} disabled={!rod.owned}>
                          {rod.nome} · {rod.segundos}s {rod.owned ? "" : "(não possui)"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-display text-[11px] uppercase tracking-widest text-ink/55">Isca</span>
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

                <div className="mt-3 flex flex-wrap gap-2">
                  {!props.souMembro ? (
                    <Button onClick={entrar} loading={busy === "entrar"} variant="gold">
                      Entrar no lago
                    </Button>
                  ) : (
                    <>
                      <Button onClick={pescar} loading={busy === "pescar"} variant="gold">
                        Pescar aqui
                      </Button>
                      <Button
                        onClick={coletar}
                        loading={busy === "coletar"}
                        variant="water"
                        disabled={sessions.length === 0}
                      >
                        Coletar
                      </Button>
                      <Button onClick={sair} loading={busy === "sair"} variant="ghost">
                        Sair do lago
                      </Button>
                    </>
                  )}
                </div>

                {eventoTexto && (
                  <p className="mt-3 rounded-pixel border-2 border-rune-500/30 bg-rune-300/15 px-3 py-2 text-sm italic">
                    {eventoTexto}
                  </p>
                )}

                {sessions.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {sessions.map((session) => (
                      <li key={session.id} className="rounded-pixel border-2 border-ink/15 bg-white/60 px-3 py-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>{session.varaNome}</span>
                          <Badge tone="leaf">{session.attempts} tentativas</Badge>
                        </div>
                        <ProgressBar
                          className="mt-1"
                          value={Math.min(100, (session.elapsed / 3600) * 100)}
                          label={`${Math.floor(session.elapsed / 60)} min na água`}
                          tone="water"
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="text-sm text-ink/60">Assim que um lago abrir, ele aparece aqui com as 50 vagas.</p>
            )}
          </Card>

          <Card
            title="Caldeirão do lago"
            subtitle="Doar peixe aumenta sua contribuição e o prêmio final em Pérolas"
          >
            {props.souMembro ? (
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-[180px] flex-1">
                  <span className="mb-1 block font-display text-[11px] uppercase tracking-widest text-ink/55">Peixe/material</span>
                  <select className="pixel-input" value={peixeId} onChange={(event) => setPeixeId(event.target.value)}>
                    {props.peixes.length === 0 && <option value="">Mochila vazia</option>}
                    {props.peixes.map((peixe) => (
                      <option key={peixe.itemId} value={peixe.itemId}>
                        {peixe.nome} ({peixe.quantidade})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="w-24">
                  <span className="mb-1 block font-display text-[11px] uppercase tracking-widest text-ink/55">Qtd</span>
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
                  Doar ao caldeirão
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
                    className={`rounded-pixel border-2 px-2 py-2 text-center ${
                      atingido ? "border-leaf-500/50 bg-leaf-300/25" : "border-ink/10 bg-white/50"
                    }`}
                  >
                    <p className="text-lg leading-none" aria-hidden>{marco.icone}</p>
                    <p className="mt-1 font-display text-sm">{marco.membros}</p>
                    <p className="text-[10px] uppercase tracking-wider text-ink/55">{marco.label}</p>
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

        <div className="space-y-4">
          <Card title="Bônus ativos" subtitle={props.bonus.descricao}>
            <ul className="space-y-1 text-sm text-ink/70">
              <li>🎯 +{Math.round(props.bonus.raroBonus * 100)}% Raro</li>
              <li>✨ Cardume Dourado: {props.bonus.doubleReward ? "ativo (2x)" : "inativo"}</li>
              <li>🐙 Chance de boss: {Math.round(props.bonus.bossChance * 100)}%</li>
              <li>🎁 Baú coletivo: {props.bonus.chestFinal ? "garantido" : "a partir de 50"}</li>
            </ul>
            <p className="mt-2 text-[11px] text-ink/45">
              Bônus são calculados no backend a cada coleta e não se acumulam entre lagos.
            </p>
          </Card>

          <Card
            title="Ranking do lago"
            subtitle="Contribuição define as Pérolas do encerramento"
            action={<Badge tone="water">{totalMembros}</Badge>}
          >
            {props.membros.length === 0 ? (
              <p className="text-sm text-ink/60">Ninguém na beira ainda. Seja o primeiro.</p>
            ) : (
              <ol className="space-y-1.5">
                {props.membros.slice(0, 20).map((membro, index) => (
                  <li key={membro.userId} className="flex items-center gap-2 text-sm">
                    <span className="w-5 font-display text-ink/45">{index + 1}</span>
                    <Link href={`/profile/${membro.nick}`} className="truncate hover:underline">
                      {membro.nick}
                    </Link>
                    {membro.nick === props.nick && <Badge tone="leaf">você</Badge>}
                    <span className="ml-auto font-display text-xs text-gold-600">{formatNumber(membro.contribuicao)}</span>
                  </li>
                ))}
              </ol>
            )}
            {props.souMembro && (
              <p className="mt-2 border-t-2 border-ink/10 pt-2 text-xs text-ink/55">
                Sua contribuição: <strong>{formatNumber(props.minhaContribuicao)}</strong>
              </p>
            )}
          </Card>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-16 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2 rounded-pixel border-[3px] border-ink bg-cream px-4 py-3 text-sm shadow-pixel md:bottom-6">
          {toast}
        </div>
      )}
    </div>
  );
}
