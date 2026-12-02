import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getPublicProfile, getSessionUser } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/game/Avatar";
import PhaserGame from "@/components/game/PhaserGame";
import { ProfileVisit } from "@/components/game/ProfileVisit";
import { getCharacter, getSkin } from "@/lib/characters";
import { getRod, progressoDaSessao } from "@/lib/fishing";
import { formatDate, formatNumber } from "@/lib/utils";
import {
  ChestIcon,
  FishIcon,
  RodIcon,
  StarIcon,
  TrophyIcon,
  UserIcon,
  WavesIcon,
} from "@/components/ui/icons";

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar characterId={profile.characterId} skinId={profile.skinId} size={56} />
          <div>
            <p className="eyebrow text-water-100/65">Perfil público</p>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl leading-tight text-cream sm:text-3xl">
              {profile.nick}
              <span className="level-badge">Nv {profile.level}</span>
            </h1>
            <p className="text-xs text-water-100/70">
              {character.nome} · skin {skin.nome} · nível {profile.level} · desde {formatDate(profile.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/ranking" className="pixel-btn pixel-btn-ghost pixel-btn-sm">
            <TrophyIcon size={13} /> Ranking
          </Link>
          <ProfileVisit nick={profile.nick} logado={Boolean(viewer)} />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="scene-frame">
            <PhaserGame
              mode="visit"
              characterId={profile.characterId}
              skinId={profile.skinId}
              bioma={profile.house?.bioma ?? "Floresta"}
              level={profile.level}
              levelCasa={profile.house?.levelCasa ?? 1}
              levelLago={profile.house?.levelLago ?? 1}
              nickname={profile.nick}
              active={Boolean(activeSession)}
              ghosts={[]}
            />
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
              <span className="nameplate">
                <FishIcon size={13} /> @{profile.nick}
                <span className="ml-1 rounded border border-gold-400/60 bg-gold-300/20 px-1 text-[9px] text-gold-300">
                  Nv {profile.level}
                </span>
              </span>
              <span className="nameplate">{skin.nome}</span>
              <Badge tone={activeSession ? "leaf" : "dark"}>
                {activeSession ? "pescando agora" : "vara recolhida"}
              </Badge>
            </div>
            <div className="pointer-events-none absolute right-3 top-3 hidden sm:block">
              <Badge tone="water">{profile.house?.bioma ?? "Floresta"}</Badge>
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-water-100/65">
            <WavesIcon size={12} /> Fantasma offline: o servidor devolve o estado atual e o Phaser anima a pesca em
            loop, sem WebSocket.
            {progresso ? ` Próxima captura simulada em ${progresso.proximoEm}s.` : " Sem vara na água agora."}
          </p>

          <Card title="Peixes mais raros" eyebrow="Top 3 do histórico" icon={<FishIcon size={16} />}>
            {profile.top3.length === 0 ? (
              <p className="text-sm text-ink/60">Ainda não pescou nada raro o suficiente para aparecer aqui.</p>
            ) : (
              <ul className="grid gap-2.5 sm:grid-cols-3">
                {profile.top3.map((item, index) => (
                  <li key={item.id} className={`tile rarity-${item.raridade} p-2 text-center`}>
                    <p className="font-display text-[10px] text-ink/40">#{index + 1}</p>
                    <span className="tile-sprite mx-auto my-1 h-12 w-12" data-rarity={item.raridade}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.spriteUrl ?? "/sprites/fish.svg"}
                        alt=""
                        className="image-pixel h-9 w-9"
                      />
                    </span>
                    <p className="truncate text-sm font-semibold text-ink">{item.nome}</p>
                    <Badge rarity={item.raridade} className="mt-1">
                      {item.raridade}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card title="Ficha do pescador" eyebrow={character.titulo} icon={<UserIcon size={16} />}>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Nível", value: formatNumber(profile.level), Icon: StarIcon },
                { label: "Arremessos", value: formatNumber(profile.catches), Icon: RodIcon },
                { label: "Horas no lago", value: `${profile.horasPescando}h`, Icon: WavesIcon },
                { label: "Tipos de item", value: formatNumber(profile.itemCount), Icon: ChestIcon },
              ].map((stat) => (
                <div key={stat.label} className="stat">
                  <stat.Icon size={14} className="mx-auto mb-1 text-ink/35" />
                  <p className="stat-value">{stat.value}</p>
                  <p className="stat-label">{stat.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-ink/55">
              Casa nível {profile.house?.levelCasa ?? 1} · lago nível {profile.house?.levelLago ?? 1}
            </p>
            <p className="mt-1 text-xs text-ink/45">
              {character.nome} — {character.resumo}
            </p>
          </Card>

          <Card
            title="Conquistas"
            eyebrow={`${profile.achievements.length} desbloqueadas`}
            icon={<TrophyIcon size={16} />}
          >
            {profile.achievements.length === 0 ? (
              <p className="text-sm text-ink/60">
                Nenhuma conquista ainda. Paciência é uma virtude de pescador.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {profile.achievements.map((achievement) => (
                  <li key={achievement.id} className="rail-card rail-card-gold flex items-start justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                        <StarIcon size={12} className="text-gold-500" /> {achievement.nome}
                      </p>
                      <p className="text-[11px] leading-snug text-ink/55">{achievement.descricao}</p>
                    </div>
                    <span className="whitespace-nowrap text-[10px] uppercase tracking-[0.12em] text-ink/35">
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
