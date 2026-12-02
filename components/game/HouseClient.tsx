"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "./Avatar";
import { AfkPlanner, type AfkReportView } from "./AfkPlanner";
import { VitalsCard } from "./VitalsCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FishIcon, HomeIcon, ShellIcon, SparkIcon, BoltIcon, ClockIcon } from "@/components/ui/icons";
import type { AfkPlan } from "@/lib/afkPlan";
import { cn, formatNumber } from "@/lib/utils";

export interface HouseClientProps {
  nick: string;
  characterId: string;
  skinId: string;
  levelCasa: number;
  levelLago: number;
  casaNome: string;
  bioma: string;
  conchas: number;
  crus: number;
  assados: number;
  hunger: number;
  health: number;
  visits24h: number;
  sessoes: number;
  afkPlan: AfkPlan;
  afkReport: AfkReportView | null;
  nextUpgrade: {
    nome: string;
    custoConchas: number;
    custoPerolas: number;
    materiais: { nome: string; qtd: number; possui: number }[];
  } | null;
}

export function HouseClient(props: HouseClientProps) {
  const router = useRouter();
  const [crus, setCrus] = useState(props.crus);
  const [assados, setAssados] = useState(props.assados);
  const [hunger, setHunger] = useState(props.hunger);
  const [health, setHealth] = useState(props.health);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cooking, setCooking] = useState(false);

  const cozinhar = async (quantidade: number) => {
    setBusy(`cook-${quantidade}`);
    setCooking(true);
    try {
      const response = await fetch("/api/house/food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cook", quantidade }),
      });
      const data = await response.json();
      setToast(data.ok ? data.mensagem : data.error ?? "A fornalha não acendeu.");
      if (data.ok) {
        setCrus(data.crus ?? crus);
        setAssados(data.assados ?? assados);
        router.refresh();
      }
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setTimeout(() => setCooking(false), 1600);
      setBusy(null);
    }
  };

  const comer = async () => {
    setBusy("eat");
    try {
      const response = await fetch("/api/house/food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "eat" }),
      });
      const data = await response.json();
      setToast(data.ok ? data.mensagem : data.error ?? "Não deu para comer agora.");
      if (data.ok) {
        setAssados(data.assados ?? assados);
        setCrus(data.crus ?? crus);
        if (data.vitals) {
          setHunger(data.vitals.hunger);
          setHealth(data.vitals.health);
        }
        router.refresh();
      }
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  const podeAssar = Math.floor(crus / 2);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar characterId={props.characterId} skinId={props.skinId} size={52} />
          <div>
            <p className="eyebrow text-water-100/65">Minha casinha · {props.bioma}</p>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl leading-tight text-cream sm:text-3xl">
              {props.casaNome}
              <span className="level-badge">Nv {props.levelCasa}</span>
            </h1>
            <p className="text-xs text-water-100/70">
              Fornalha acesa, peixe na mesa e um plano para quando você sair.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="pixel-chip">
            <ShellIcon size={13} /> {formatNumber(props.conchas)}
          </span>
          <span className="pixel-chip">
            <FishIcon size={13} /> {crus} crus · {assados} assados
          </span>
          <Link href="/lake" className="pixel-btn pixel-btn-ghost">
            <HomeIcon size={14} /> Voltar ao lago
          </Link>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {/* -------------------------------------------------------- */}
          {/* sala da casinha                                          */}
          {/* -------------------------------------------------------- */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0b0813] shadow-[0_28px_70px_-30px_#000]">
            {/* parede e piso */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,#3b2a52_0%,#1c1430_45%,#0b0813_100%)]" />
            <div className="absolute inset-x-0 bottom-0 h-[32%] bg-[linear-gradient(180deg,#3a2a3d,#22182a)]" />
            <div className="absolute inset-x-0 bottom-[32%] h-2 bg-[#120d1c]" />
            {Array.from({ length: 12 }).map((_, index) => (
              <span
                key={`floor-${index}`}
                className="absolute bottom-0 h-[32%] w-px bg-white/5"
                style={{ left: `${index * 8.5}%` }}
              />
            ))}

            {/* janela com o lago */}
            <div className="absolute left-[6%] top-[9%] h-[36%] w-[24%] overflow-hidden rounded-t-[46%] rounded-b-md border-[6px] border-[#2a1f36] bg-[linear-gradient(180deg,#1b2440,#2c1f45_55%,#123040)] shadow-inner">
              <div className="absolute right-3 top-2 h-5 w-5 rounded-full bg-[#fff3c4] shadow-[0_0_18px_6px_rgba(255,230,150,0.35)]" />
              <div className="absolute inset-x-0 top-[58%] h-px bg-white/20" />
              <div className="absolute inset-x-0 bottom-0 h-[40%] bg-[linear-gradient(180deg,#1d4c5c,#0d2733)]" />
              <span className="absolute bottom-2 left-3 h-1.5 w-8 rounded-full bg-white/15" />
              <span className="absolute bottom-4 right-4 h-1 w-6 rounded-full bg-white/10" />
              <div className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-[#2a1f36]" />
              <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-[#2a1f36]" />
            </div>
            {/* cortina */}
            <div className="absolute left-[4%] top-[7%] h-[40%] w-[4%] rounded-b-full bg-gradient-to-b from-blush-400/70 to-blush-500/20" />

            {/* luzinhas */}
            {[24, 46, 68].map((left, index) => (
              <div key={`bulb-${left}`} className="absolute top-[6%]" style={{ left: `${left}%` }}>
                <span className="block h-6 w-px bg-white/15" />
                <span
                  className="bulb-glow block h-2.5 w-2.5 rounded-full bg-[#ffd88a]"
                  style={{ animationDelay: `${index * 0.7}s` }}
                />
              </div>
            ))}

            {/* estante */}
            <div className="absolute left-[35%] top-[12%] h-[8%] w-[15%] rounded-sm border-b-4 border-[#4a3355] bg-[#2b1f39]">
              <span className="absolute bottom-1 left-1 h-3 w-2 rounded-sm bg-[#79d0c3]" />
              <span className="absolute bottom-1 left-4 h-2 w-2 rounded-full bg-[#ffb7d5]" />
              <span className="absolute bottom-1 left-7 h-3 w-1.5 rounded-sm bg-[#c4b5fd]" />
              <span className="absolute bottom-1 right-2 h-2 w-3 rounded-sm bg-[#ffd166]" />
            </div>

            {/* cama */}
            <div className="absolute bottom-[7%] left-[4%] h-[20%] w-[27%] rounded-xl border-2 border-[#2a1f36] bg-[#4b365c]">
              <div className="absolute inset-x-1 top-1 h-[45%] rounded-lg bg-[#6b4a74]" />
              <div className="absolute inset-x-0 bottom-0 h-[55%] rounded-b-xl bg-gradient-to-r from-blush-400/50 to-water-400/40" />
              <div className="absolute left-2 top-[32%] h-[34%] w-[22%] rounded-md bg-[#f7ecd9]/85" />
              <div className="absolute -top-1 left-1 h-2 w-2 rounded-full bg-[#ffd166]" />
            </div>

            {/* tapete + mesa */}
            <div className="absolute bottom-[6%] left-[36%] h-[12%] w-[28%] rounded-[50%] bg-[#5b3d6b]/50 blur-[1px]" />
            <div className="absolute bottom-[13%] left-[40%] w-[21%]">
              <div className="mx-auto h-2 w-[82%] rounded-sm bg-[#8a5a3b]" />
              <div className="mx-auto h-1 w-[70%] rounded-sm bg-[#5a3a26]" />
              <div className="absolute -top-2 left-1/2 flex -translate-x-1/2 gap-1">
                <span className="grid h-7 w-9 place-items-center rounded-[50%] border border-white/20 bg-[#d9c7b4] text-[#c2410c]">
                  <FishIcon size={16} />
                </span>
                <span className="grid h-7 w-9 place-items-center rounded-[50%] border border-white/20 bg-[#d9c7b4] text-[#c2410c]">
                  <FishIcon size={16} />
                </span>
              </div>
            </div>

            {/* fornalha */}
            <div className="absolute bottom-[10%] right-[6%] w-[24%]">
              <div className="relative mx-auto h-16 w-full rounded-t-[40%] border-2 border-[#3a2b45] bg-[linear-gradient(180deg,#5a4a63,#33263f)]">
                <div className="absolute left-1/2 top-3 h-7 w-[52%] -translate-x-1/2 overflow-hidden rounded-full border border-black/40 bg-[#160f1f]">
                  <span className={cn("forge-flame absolute inset-x-1 bottom-0 h-6", cooking && "forge-flame-hot")} />
                  <span className="forge-glow absolute inset-0" />
                </div>
                <div className="absolute -top-2 left-1/2 h-3 w-[18%] -translate-x-1/2 rounded-t-sm bg-[#3a2b45]" />
                <span className="absolute -right-1 -top-8 h-2 w-2 rounded-full bg-white/25 forge-steam" />
                <span className="absolute right-2 -top-10 h-1.5 w-1.5 rounded-full bg-white/20 forge-steam [animation-delay:1s]" />
                <span className="absolute -left-1 -top-9 h-1.5 w-1.5 rounded-full bg-white/20 forge-steam [animation-delay:2s]" />
              </div>
              <div className="mx-auto -mt-1 h-2 w-[86%] rounded-sm bg-[#241a2e]" />
              <p className="mt-1 text-center font-display text-[9px] uppercase tracking-[0.2em] text-ink/35">fornalha</p>
            </div>

            {/* gato */}
            <div className="absolute bottom-[6%] left-[31%] h-6 w-9">
              <span className="absolute bottom-0 left-0 h-4 w-7 rounded-[40%] bg-[#2a2233]" />
              <span className="absolute -top-1 left-1 h-4 w-4 rounded-full bg-[#342a3f]" />
              <span className="absolute -top-2 left-0 h-2 w-2 rotate-[-20deg] bg-[#342a3f]" />
              <span className="absolute -top-2 left-3 h-2 w-2 rotate-[20deg] bg-[#342a3f]" />
              <span className="cat-tail absolute -right-2 bottom-0 h-1 w-5 origin-left rounded-full bg-[#2a2233]" />
            </div>

            {/* avatar na sala */}
            <div className="absolute bottom-[3%] left-[54%] flex flex-col items-center">
              <div className="mb-1 rounded-xl border border-white/15 bg-[#120d1c]/85 px-2 py-1 text-center text-[9px] leading-tight text-ink/80 backdrop-blur">
                {cooking
                  ? "assando peixinhos…"
                  : hunger < 30
                    ? "tô com fome…"
                    : assados > 0
                      ? "cheiro de peixe assado!"
                      : "a fornalha tá esperando"}
              </div>
              <Avatar characterId={props.characterId} skinId={props.skinId} size={82} />
              <span className="mt-1 rounded border border-gold-400/50 bg-gold-300/20 px-1.5 font-display text-[9px] text-gold-200">
                @{props.nick}
              </span>
            </div>

            {/* vaga-lumes */}
            {[18, 62, 84, 47].map((left, index) => (
              <span
                key={`fly-${left}`}
                className="firefly absolute h-1 w-1 rounded-full bg-[#fff3b0]"
                style={{ left: `${left}%`, top: `${32 + index * 12}%`, animationDelay: `${index * 1.4}s` }}
              />
            ))}

            <div className="absolute left-3 top-3 flex gap-1.5">
              <span className="nameplate">
                <HomeIcon size={12} /> casinha nível {props.levelCasa}
              </span>
              <span className="nameplate">lago nível {props.levelLago}</span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card
              title="Fornalha"
              eyebrow="2 peixes crus = 1 assado"
              icon={<BoltIcon size={16} />}
              action={<Badge tone={podeAssar > 0 ? "gold" : "neutral"}>{podeAssar} receita(s)</Badge>}
            >
              <p className="text-sm leading-relaxed text-ink/70">
                Um peixe assado recupera <strong className="text-gold-300">26 de fome</strong> e{" "}
                <strong className="text-blush-300">6 de vida</strong>. Peixe cru desce, mas rende menos.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Button size="sm" variant="gold" onClick={() => cozinhar(2)} loading={busy === "cook-2"} disabled={podeAssar < 1}>
                  Assar 1
                </Button>
                <Button size="sm" variant="wood" onClick={() => cozinhar(6)} loading={busy === "cook-6"} disabled={podeAssar < 1}>
                  Assar 6
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => cozinhar(Math.min(12, Math.max(1, podeAssar)))}
                  loading={busy === `cook-${Math.min(12, Math.max(1, podeAssar))}`}
                  disabled={podeAssar < 1}
                >
                  Assar tudo
                </Button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="stat">
                  <p className="stat-value">{crus}</p>
                  <p className="stat-label">crus</p>
                </div>
                <div className="stat">
                  <p className="stat-value">{assados}</p>
                  <p className="stat-label">assados</p>
                </div>
                <div className="stat">
                  <p className="stat-value">{podeAssar}</p>
                  <p className="stat-label">receitas</p>
                </div>
              </div>
              <Button size="sm" variant="water" className="mt-2 w-full" onClick={comer} loading={busy === "eat"}>
                Comer agora
              </Button>
              {toast && (
                <p role="status" className="mt-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-ink/70">
                  {toast}
                </p>
              )}
            </Card>

            <Card title="Corpo e fome" eyebrow="Enquanto você joga ou dorme" icon={<SparkIcon size={16} />}>
              <VitalsCard
                hunger={hunger}
                health={health}
                assados={assados}
                crus={crus}
                onChanged={() => router.refresh()}
              />
            </Card>
          </div>
        </div>

        {/* ---------------------------------------------------------- */}
        {/* coluna lateral                                             */}
        {/* ---------------------------------------------------------- */}
        <aside className="min-w-0 space-y-4">
          <Card
            title="Plano AFK"
            eyebrow="O que o avatar faz enquanto você está fora"
            icon={<ClockIcon size={16} />}
          >
            <AfkPlanner
              initialPlan={props.afkPlan}
              initialReport={props.afkReport}
              hunger={hunger}
              crus={crus}
              assados={assados}
              sessoes={props.sessoes}
              onChanged={() => router.refresh()}
            />
          </Card>

          <Card title="Vida na casinha" eyebrow={`${props.visits24h} visitas nas últimas 24h`} icon={<HomeIcon size={16} />}>
            <ul className="space-y-1.5 text-[11px] text-ink/65">
              <li className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <span>Fornalha acesa</span>
                <Badge tone="leaf">sempre</Badge>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <span>Peixe na mesa</span>
                <Badge tone={assados > 0 ? "gold" : "neutral"}>{assados > 0 ? `${assados} assado(s)` : "vazia"}</Badge>
              </li>
              <li className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1">
                <span>Janela do lago</span>
                <Badge tone="rune">{props.bioma}</Badge>
              </li>
            </ul>
          </Card>

          {props.nextUpgrade ? (
            <Card title="Próxima melhoria" eyebrow={props.nextUpgrade.nome} icon={<HomeIcon size={16} />}>
              <ul className="space-y-1 text-xs">
                <li className="flex justify-between gap-2 text-ink/70">
                  <span>Conchas</span>
                  <span className={props.conchas >= props.nextUpgrade.custoConchas ? "text-leaf-400" : "text-coral-400"}>
                    {formatNumber(props.conchas)} / {formatNumber(props.nextUpgrade.custoConchas)}
                  </span>
                </li>
                {props.nextUpgrade.custoPerolas > 0 && (
                  <li className="flex justify-between gap-2 text-ink/70">
                    <span>Pérolas</span>
                    <span>{props.nextUpgrade.custoPerolas}</span>
                  </li>
                )}
                {props.nextUpgrade.materiais.map((material) => (
                  <li key={material.nome} className="flex justify-between gap-2 text-ink/70">
                    <span className="truncate">{material.nome}</span>
                    <span className={material.possui >= material.qtd ? "text-leaf-400" : "text-coral-400"}>
                      {material.possui}/{material.qtd}
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/lake" className="pixel-btn pixel-btn-gold pixel-btn-sm mt-2 inline-flex w-full justify-center">
                Melhorar no lago
              </Link>
            </Card>
          ) : (
            <p className="rail-card rail-card-gold text-sm text-gold-300">
              Santuário completo: a casinha já tem tudo, inclusive cheiro de peixe assado.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
