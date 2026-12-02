import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getPublicProfile, getSessionUser } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import PhaserGame from "@/components/game/PhaserGame";
import { ProfileVisit } from "@/components/game/ProfileVisit";
import { getCharacter, getSkin } from "@/lib/characters";
import { getRod, progressoDaSessao } from "@/lib/fishing";
import { formatDate, formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ nick: string }> }) {
  const { nick } = await params;
  return {
    title: `${nick} — perfil`,
    description: `Perfil público de ${nick} no Fishy: personagem, conquistas e os peixes mais raros.`,
  };
}

export default async function ProfilePage({ params }: { params: Promise<{ nick: string }> }) {
  const { nick } = await params;
  const [profile, viewer] = await Promise.all([getPublicProfile(nick), getSessionUser()]);
  if (!profile) notFound();

  const character = getCharacter(profile.characterId);
  const skin = getSkin(profile.skinId);
  const activeSession = await db.fishingSession.findFirst({
    where: { userId: profile.id, isActive: true },
    orderBy: { startedAt: "asc" },
  });
  const rod = getRod(activeSession?.varaId);
  const segundosPorPesca = Math.max(
    5,
    Math.round(rod.segundosPorPesca / character.modificadores.velocidade),
  );
  const progresso = activeSession ? progressoDaSessao(activeSession.startedAt, segundosPorPesca) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge tone="water">Perfil público</Badge>
          <h1 className="mt-2 text-3xl">{profile.nick}</h1>
          <p className="text-sm text-ink/60">
            {character.nome} · skin {skin.nome} · nível {profile.level} · desde {formatDate(profile.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/ranking" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
            Ranking
          </Link>
          <ProfileVisit nick={profile.nick} logado={Boolean(viewer)} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          <div className="relative">
            <PhaserGame
              mode="visit"
              characterId={profile.characterId}
              skinId={profile.skinId}
              bioma={profile.house?.bioma ?? "Floresta"}
              levelCasa={profile.house?.levelCasa ?? 1}
              levelLago={profile.house?.levelLago ?? 1}
              nickname={profile.nick}
              active={Boolean(activeSession)}
              ghosts={[]}
            />
            <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1.5">
              <Badge tone="dark">fantasma offline</Badge>
              <Badge tone={activeSession ? "leaf" : "neutral"}>
                {activeSession ? "pescando agora" : "vara recolhida"}
              </Badge>
              <Badge tone="water">{profile.house?.bioma ?? "Floresta"}</Badge>
            </div>
          </div>
          <p className="text-xs text-ink/50">
            Este bonequinho é um fantasma offline: o servidor devolveu o estado atual do jogador e o Phaser
            anima a pesca em loop, sem WebSocket.{" "}
            {progresso ? `Próxima captura simulada em ${progresso.proximoEm}s.` : "Sem vara na água no momento."}
          </p>

          <Card title="Peixes mais raros" subtitle="Top 3 por raridade no histórico">
            {profile.top3.length === 0 ? (
              <p className="text-sm text-ink/60">Ainda não pescou nada raro o suficiente para aparecer aqui.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-3">
                {profile.top3.map((item, index) => (
                  <li key={item.id} className="rounded-pixel border-2 border-ink/15 bg-white/70 p-2 text-center">
                    <p className="font-display text-xs text-ink/45">#{index + 1}</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.spriteUrl ?? "/sprites/fish.svg"}
                      alt=""
                      className="image-pixel mx-auto h-10 w-10"
                    />
                    <p className="mt-1 truncate text-sm font-semibold">{item.nome}</p>
                    <Badge rarity={item.raridade} className="mt-1">{item.raridade}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Ficha do pescador">
            <dl className="grid grid-cols-2 gap-2 text-center">
              {[
                { label: "Nível", value: formatNumber(profile.level) },
                { label: "Arremessos", value: formatNumber(profile.catches) },
                { label: "Horas no lago", value: `${profile.horasPescando}h` },
                { label: "Tipos de item", value: formatNumber(profile.itemCount) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-pixel border-2 border-ink/10 bg-white/60 px-2 py-2">
                  <dt className="text-[10px] uppercase tracking-widest text-ink/45">{stat.label}</dt>
                  <dd className="font-display text-lg">{stat.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-ink/55">
              Casa nível {profile.house?.levelCasa ?? 1} · lago nível {profile.house?.levelLago ?? 1}
            </p>
            <p className="mt-1 text-xs text-ink/45">
              Personagem: {character.nome} ({character.resumo})
            </p>
          </Card>

          <Card title="Conquistas" subtitle={`${profile.achievements.length} desbloqueadas`}>
            {profile.achievements.length === 0 ? (
              <p className="text-sm text-ink/60">Nenhuma conquista ainda. Paciência é uma virtude de pescador.</p>
            ) : (
              <ul className="space-y-1.5">
                {profile.achievements.map((achievement) => (
                  <li
                    key={achievement.id}
                    className="flex items-start justify-between gap-2 rounded-pixel border-2 border-ink/10 bg-white/60 px-2.5 py-1.5"
                  >
                    <div>
                      <p className="text-sm font-semibold">🏅 {achievement.nome}</p>
                      <p className="text-[11px] text-ink/55">{achievement.descricao}</p>
                    </div>
                    <span className="whitespace-nowrap text-[10px] uppercase tracking-widest text-ink/35">
                      {formatDate(achievement.unlockedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
