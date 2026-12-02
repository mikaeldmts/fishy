"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import PhaserGame from "./PhaserGame";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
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
}

interface DropView {
  itemId: string;
  nome: string;
  raridade: string;
  quantidade: number;
  precoBase: number;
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

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const vara = useMemo(() => props.rods.find((r) => r.id === varaId) ?? props.rods[0], [props.rods, varaId]);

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
      router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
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
      const json = await post("/api/ai/generate", { tipo: "npc", contexto: `nível ${props.level}, casa ${props.levelCasa}` });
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

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-3">
          <div className="relative">
            <PhaserGame
              mode="lake"
              characterId={props.characterId}
              skinId={props.skinId}
              bioma={props.bioma}
              levelCasa={props.levelCasa}
              levelLago={props.levelLago}
              nickname={props.nick}
              active={sessions.length > 0}
            />
            <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1.5">
              <Badge tone="dark">@{props.nick}</Badge>
              <Badge tone="water">{props.bioma}</Badge>
              <Badge tone="gold">Casa {props.levelCasa}</Badge>
            </div>
            <div className="pointer-events-none absolute bottom-2 right-2">
              <Badge tone={sessions.length > 0 ? "leaf" : "dark"}>
                {sessions.length > 0 ? "vara na água" : "em repouso"}
              </Badge>
            </div>
          </div>

          <Card
            title="Arremessar"
            subtitle={`${props.slots} ${props.slots === 1 ? "slot" : "slots"} de vara · ${props.characterName} · ${props.characterResumo}`}
            action={totalPendente > 0 ? <Badge tone="gold">{totalPendente} tentativas prontas</Badge> : null}
          >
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
                <span className="mb-1 block font-display text-[11px] uppercase tracking-widest text-ink/55">
                  Isca (opcional, consumida)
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
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-ink/50">
              {vara?.segundos}s por tentativa nesta vara. O servidor calcula até 12h de pesca por coleta —
              você pode fechar o jogo e voltar depois.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={pescar} loading={busy === "pescar"} variant="gold">
                Pescar no meu lago
              </Button>
              <Button
                onClick={() => coletar()}
                loading={busy === "coletar"}
                variant="water"
                disabled={sessions.length === 0}
              >
                Coletar tudo
              </Button>
              <Link href="/collective" className="pixel-btn pixel-btn-ghost">
                Ir ao lago coletivo
              </Link>
            </div>
          </Card>

          {sessions.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {sessions.map((session) => (
                <div key={session.id} className="pixel-panel p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-sm">{session.varaNome}</p>
                      <p className="text-[11px] uppercase tracking-widest text-ink/45">
                        {session.local === "PROPRIO" ? "meu lago" : session.lakeNome ?? "lago coletivo"}
                      </p>
                    </div>
                    <Badge tone={session.attempts > 0 ? "leaf" : "neutral"}>
                      {session.attempts} peixes
                    </Badge>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={session.pct} label={`próximo em ${session.proximoEm}s`} tone="water" />
                  </div>
                  <p className="mt-1 text-[11px] text-ink/50">
                    na água há {formatDuration(session.elapsed)} {session.limitado && "· limite de 12h atingido"}
                  </p>
                  <Button
                    size="sm"
                    variant="gold"
                    className="mt-2 w-full"
                    onClick={() => coletar(session.id)}
                    loading={busy === session.id}
                    disabled={session.attempts < 1}
                  >
                    {session.attempts < 1 ? `Aguarde ${session.proximoEm}s` : "Coletar esta vara"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card
            title="Minha casinha"
            subtitle={props.casaAtual.nome}
            action={<Badge tone="gold">Nv {props.levelCasa}</Badge>}
          >
            <p className="text-sm text-ink/70">{props.casaAtual.beneficio}</p>

            {props.proximoUpgrade ? (
              <div className="mt-3 rounded-pixel border-2 border-ink/15 bg-white/60 p-3">
                <p className="font-display text-sm">
                  Próximo: {props.proximoUpgrade.nome} (Nv {props.proximoUpgrade.nivel})
                </p>
                <p className="mt-0.5 text-xs text-ink/60">{props.proximoUpgrade.beneficio}</p>
                <ul className="mt-2 space-y-0.5 text-xs">
                  <li className={props.conchas >= props.proximoUpgrade.custoConchas ? "text-leaf-600" : "text-coral-600"}>
                    🐚 {formatNumber(props.proximoUpgrade.custoConchas)} Conchas
                  </li>
                  {props.proximoUpgrade.custoPerolas > 0 && (
                    <li className={props.perolas >= props.proximoUpgrade.custoPerolas ? "text-leaf-600" : "text-coral-600"}>
                      💎 {props.proximoUpgrade.custoPerolas} Pérolas
                    </li>
                  )}
                  {props.proximoUpgrade.materiais.map((material) => (
                    <li
                      key={material.itemId}
                      className={material.possui >= material.qtd ? "text-leaf-600" : "text-coral-600"}
                    >
                      🪵 {material.nome}: {material.possui}/{material.qtd}
                    </li>
                  ))}
                </ul>
                <Button
                  size="sm"
                  variant="wood"
                  className="mt-2 w-full"
                  onClick={melhorarCasa}
                  loading={busy === "casa"}
                >
                  Melhorar casa
                </Button>
              </div>
            ) : (
              <p className="mt-3 text-sm text-gold-600">Santuário Lendário completo. O lago agradece.</p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-pixel border-2 border-ink/10 bg-white/60 px-2 py-1.5">
                <p className="font-display text-base">{props.slots}</p>
                <p className="uppercase tracking-widest text-ink/45">slots de vara</p>
              </div>
              <div className="rounded-pixel border-2 border-ink/10 bg-white/60 px-2 py-1.5">
                <p className="font-display text-base">{props.levelLago}</p>
                <p className="uppercase tracking-widest text-ink/45">nível do lago</p>
              </div>
            </div>
          </Card>

          <Card title="Avisos do deck" subtitle="Visitas e eventos">
            {props.visits24h > 0 ? (
              <p className="rounded-pixel border-2 border-water-500/40 bg-water-100/60 px-3 py-2 text-sm">
                <strong>{props.visits24h}</strong> {props.visits24h === 1 ? "pescador visitou" : "pescadores visitaram"} seu lago nas últimas 24h.
              </p>
            ) : (
              <p className="text-sm text-ink/60">Ninguém passou por aqui hoje. Que tal visitar um vizinho?</p>
            )}

            {props.visitantes.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-ink/65">
                {props.visitantes.slice(0, 4).map((visitante, index) => (
                  <li key={`${visitante.nick}-${index}`} className="flex items-center justify-between gap-2">
                    <Link href={`/profile/${visitante.nick}`} className="hover:underline">
                      @{visitante.nick}
                    </Link>
                    <span className="text-ink/40">{new Date(visitante.quando).toLocaleDateString("pt-BR")}</span>
                  </li>
                ))}
              </ul>
            )}

            {props.lakeAberto && (
              <div className="mt-3 rounded-pixel border-2 border-rune-500/30 bg-rune-300/15 px-3 py-2">
                <p className="font-display text-sm">🌊 {props.lakeAberto.nome}</p>
                <p className="text-xs text-ink/60">
                  {props.lakeAberto.membros}/{props.lakeAberto.vagasMax} pescadores na beira
                </p>
                <Link href="/collective" className="pixel-btn pixel-btn-water pixel-btn-sm mt-2">
                  Entrar no coletivo
                </Link>
              </div>
            )}
          </Card>

          <Card title="Velho Pescador" subtitle="Conselhos com IA (cacheada)">
            {npc ? (
              <p className="rounded-pixel border-2 border-ink/15 bg-white/70 px-3 py-2 text-sm italic">{npc}</p>
            ) : (
              <p className="text-sm text-ink/60">
                “Peixe grande não tem pressa, filho. Deixe a vara e vá viver.”
              </p>
            )}
            <Button size="sm" variant="ghost" className="mt-2" onClick={pedirDica} loading={busy === "npc"}>
              Pedir conselho
            </Button>
          </Card>

          {props.conquistas.length > 0 && (
            <Card title="Conquistas recentes" subtitle="Cada uma rende Pérolas">
              <ul className="flex flex-wrap gap-1.5">
                {props.conquistas.map((conquista) => (
                  <li key={conquista.nome}>
                    <Badge tone="gold">🏅 {conquista.nome}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-16 left-1/2 z-50 w-[92%] max-w-md -translate-x-1/2 rounded-pixel border-[3px] border-ink bg-cream px-4 py-3 text-sm shadow-pixel md:bottom-6">
          {toast}
        </div>
      )}

      <Modal open={Boolean(report)} onClose={() => setReport(null)} title="Relatório da coleta" size="lg">
        {relatorio && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Tentativas", value: formatNumber(relatorio.attempts) },
                { label: "Conchas", value: `+${formatNumber(relatorio.conchas)}` },
                { label: "XP", value: `+${formatNumber(relatorio.xp)}` },
                { label: "Pérolas", value: `+${formatNumber(relatorio.perolas)}` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-pixel border-2 border-ink/15 bg-white/70 px-2 py-1.5 text-center">
                  <p className="font-display text-lg leading-tight">{stat.value}</p>
                  <p className="text-[10px] uppercase tracking-widest text-ink/45">{stat.label}</p>
                </div>
              ))}
            </div>

            {relatorio.limitado && (
              <p className="rounded-pixel border-2 border-gold-500/50 bg-gold-300/25 px-3 py-2 text-xs">
                Você ficou mais de 12h fora: o cálculo considera no máximo 12h por coleta (anti-exploit).
              </p>
            )}

            {relatorio.bosses.length > 0 && (
              <p className="rounded-pixel border-2 border-rune-500/40 bg-rune-300/25 px-3 py-2 text-sm">
                🐙 O {relatorio.bosses[0]} apareceu no lago coletivo! +3 Pérolas.
              </p>
            )}

            <div>
              <h3 className="font-display text-sm uppercase tracking-widest text-ink/55">O que subiu na rede</h3>
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {relatorio.drops.length === 0 && <li className="text-sm text-ink/60">Só água. Acontece.</li>}
                {relatorio.drops.map((drop) => (
                  <li
                    key={drop.itemId}
                    className="flex items-center justify-between gap-2 rounded-pixel border-2 border-ink/10 bg-white/70 px-2.5 py-1.5 text-sm"
                  >
                    <span className="truncate">
                      {drop.quantidade}x {drop.nome}
                    </span>
                    <Badge rarity={drop.raridade}>{drop.raridade}</Badge>
                  </li>
                ))}
              </ul>
            </div>

            {relatorio.conquistas.length > 0 && (
              <div className="rounded-pixel border-2 border-gold-500/40 bg-gold-300/20 px-3 py-2">
                <p className="font-display text-sm">Novas conquistas</p>
                <ul className="mt-1 space-y-0.5 text-sm">
                  {relatorio.conquistas.map((conquista) => (
                    <li key={conquista.nome}>
                      🏅 {conquista.nome} <span className="text-gold-600">+{conquista.perolas} 💎</span>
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
                Ver mochila
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
