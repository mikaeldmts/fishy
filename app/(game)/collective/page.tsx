import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { CollectiveClient } from "@/components/game/CollectiveClient";
import { getCharacter } from "@/lib/characters";
import { collectiveBonus, getRod, rodSlots } from "@/lib/fishing";
import { getOpenLake, lakeDetails } from "@/lib/collective";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lago Coletivo" };

export default async function CollectivePage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");

  const house = user.house ?? (await db.house.create({ data: { userId: user.id } }));
  const character = getCharacter(user.characterId);
  const openLake = await getOpenLake();

  if (!openLake) {
    return (
      <CollectiveClient
        nick={user.nick}
        characterId={character.id}
        skinId={user.skinId}
        bioma={house.bioma}
        level={user.level}
        levelCasa={house.levelCasa}
        conchas={user.conchas}
        perolas={user.perolas}
        lake={null}
        membros={[]}
        souMembro={false}
        minhaContribuicao={0}
        bonus={collectiveBonus(0)}
        rods={[]}
        baits={[]}
        sessions={[]}
        peixes={[]}
        slots={rodSlots(house.levelCasa)}
      />
    );
  }

  const details = await lakeDetails(openLake.id);
  const [inventory, sessions] = await Promise.all([
    db.inventory.findMany({
      where: { userId: user.id, quantidade: { gt: 0 } },
      include: { item: true },
    }),
    db.fishingSession.findMany({
      where: { userId: user.id, isActive: true, local: "COLETIVO" },
      orderBy: { startedAt: "asc" },
    }),
  ]);

  const rods = [
    "vara-bambu",
    ...inventory.filter((entry) => entry.item.tipo === "VARA" && entry.itemId !== "vara-bambu").map((entry) => entry.itemId),
  ].map((id) => {
    const rod = getRod(id);
    return {
      id: rod.id,
      nome: rod.nome,
      segundos: Math.max(5, Math.round(rod.segundosPorPesca / character.modificadores.velocidade)),
      descricao: rod.descricao,
      owned: true,
    };
  });

  const baits = inventory
    .filter((entry) => entry.item.tipo === "ISCA")
    .map((entry) => ({ id: entry.itemId, nome: entry.item.nome, quantidade: entry.quantidade }));

  const peixes = inventory
    .filter((entry) => entry.item.tipo === "PEIXE" || entry.item.tipo === "MATERIAL")
    .map((entry) => ({
      itemId: entry.itemId,
      nome: entry.item.nome,
      quantidade: entry.quantidade,
      raridade: entry.item.raridade,
    }));

  const membro = details?.lake.members.find((entry) => entry.userId === user.id);

  return (
    <CollectiveClient
      nick={user.nick}
      characterId={character.id}
      skinId={user.skinId}
      bioma={house.bioma}
      level={user.level}
      levelCasa={house.levelCasa}
      conchas={user.conchas}
      perolas={user.perolas}
      lake={{
        id: openLake.id,
        nome: openLake.nome,
        bioma: openLake.bioma,
        status: openLake.status,
        buffAtual: openLake.buffAtual,
        bossAtivo: openLake.bossAtivo,
        vagasMax: openLake.vagasMax,
        endsAt: openLake.endsAt?.toISOString() ?? null,
      }}
      membros={
        details?.membros.map((membro) => ({
          userId: membro.userId,
          nick: membro.nick,
          characterId: membro.characterId,
          skinId: membro.skinId,
          spot: membro.spot,
          contribuicao: membro.contribuicao,
          pescando: membro.pescando,
          level: membro.level,
        })) ?? []
      }
      souMembro={Boolean(membro)}
      minhaContribuicao={membro?.contribuicao ?? 0}
      bonus={details?.bonus ?? collectiveBonus(openLake.membros)}
      rods={rods}
      baits={baits}
      sessions={sessions.map((session) => {
        const rod = getRod(session.varaId);
        return {
          id: session.id,
          local: session.local,
          varaId: session.varaId,
          varaNome: rod.nome,
          startedAt: session.startedAt.toISOString(),
          segundosPorPesca: Math.max(5, Math.round(rod.segundosPorPesca / character.modificadores.velocidade)),
        };
      })}
      peixes={peixes}
      slots={rodSlots(house.levelCasa)}
    />
  );
}
