import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { HouseClient } from "@/components/game/HouseClient";
import type { AfkReportView } from "@/components/game/AfkPlanner";
import { HOUSE_LEVELS, nextHouseUpgrade } from "@/lib/fishing";
import { COOKED_ITEM_ID } from "@/lib/cooking";
import { parseAfkPlan } from "@/lib/afkPlan";
import { vitalsFrom } from "@/lib/vitals";

export const dynamic = "force-dynamic";
export const metadata = { title: "Minha casinha" };

export default async function HousePage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");

  const house = user.house ?? (await db.house.create({ data: { userId: user.id } }));

  const [inventory, visits24h, sessoes] = await Promise.all([
    db.inventory.findMany({
      where: { userId: user.id, quantidade: { gt: 0 } },
      include: { item: true },
    }),
    db.visit.count({
      where: { visitedId: user.id, createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
    }),
    db.fishingSession.count({ where: { userId: user.id, isActive: true } }),
  ]);

  const crus = inventory
    .filter((entry) => entry.item.tipo === "PEIXE")
    .reduce((sum, entry) => sum + entry.quantidade, 0);
  const assados = inventory.find((entry) => entry.itemId === COOKED_ITEM_ID)?.quantidade ?? 0;
  const vitals = vitalsFrom(user);
  const upgrade = nextHouseUpgrade(house.levelCasa);
  const casaAtual = HOUSE_LEVELS.find((level) => level.level === house.levelCasa) ?? HOUSE_LEVELS[0];

  return (
    <HouseClient
      nick={user.nick}
      characterId={user.characterId}
      skinId={user.skinId}
      levelCasa={house.levelCasa}
      levelLago={house.levelLago}
      casaNome={casaAtual.nome}
      bioma={house.bioma}
      conchas={user.conchas}
      crus={crus}
      assados={assados}
      hunger={vitals.hunger}
      health={vitals.health}
      visits24h={visits24h}
      sessoes={sessoes}
      afkPlan={parseAfkPlan(user.afkPlan)}
      afkReport={(user.lastAfkReport as unknown as AfkReportView | null) ?? null}
      nextUpgrade={
        upgrade
          ? {
              nome: upgrade.nome,
              custoConchas: upgrade.custoConchas,
              custoPerolas: upgrade.custoPerolas,
              materiais: upgrade.custoMateriais.map((material) => {
                const owned = inventory.find((entry) => entry.itemId === material.itemId);
                return {
                  nome:
                    owned?.item.nome ??
                    material.itemId.replace("material-", "").replace(/^\w/, (c) => c.toUpperCase()),
                  qtd: material.qtd,
                  possui: owned?.quantidade ?? 0,
                };
              }),
            }
          : null
      }
    />
  );
}
