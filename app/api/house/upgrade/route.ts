import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { HOUSE_LEVELS, lakeUpgradeCost, nextHouseUpgrade, rodSlots } from "@/lib/fishing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum(["upgrade-casa", "upgrade-lago"]),
});

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;

    const house = user.house ?? (await db.house.create({ data: { userId: user.id } }));

    if (parsed.data.action === "upgrade-casa") {
      const upgrade = nextHouseUpgrade(house.levelCasa);
      if (!upgrade) throw new GameError("Sua casa já é um Santuário Lendário (nível 5).", 409);

      if (user.conchas < upgrade.custoConchas) {
        throw new GameError(`Faltam ${upgrade.custoConchas - user.conchas} Conchas.`, 422);
      }
      if (user.perolas < upgrade.custoPerolas) {
        throw new GameError(`Faltam ${upgrade.custoPerolas - user.perolas} Pérolas.`, 422);
      }

      for (const material of upgrade.custoMateriais) {
        const owned = await db.inventory.findUnique({
          where: { userId_itemId: { userId: user.id, itemId: material.itemId } },
        });
        if (!owned || owned.quantidade < material.qtd) {
          throw new GameError(`Faltam ${material.qtd - (owned?.quantidade ?? 0)} de ${material.itemId}.`, 422);
        }
      }

      const updated = await db.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: user.id },
          data: {
            conchas: { decrement: upgrade.custoConchas },
            perolas: { decrement: upgrade.custoPerolas },
          },
        });
        for (const material of upgrade.custoMateriais) {
          await tx.inventory.update({
            where: { userId_itemId: { userId: user.id, itemId: material.itemId } },
            data: { quantidade: { decrement: material.qtd } },
          });
        }
        return tx.house.update({
          where: { userId: user.id },
          data: {
            levelCasa: upgrade.level,
            levelLago: Math.max(house.levelLago, upgrade.level),
          },
        });
      });

      return jsonOk({
        house: updated,
        slots: rodSlots(updated.levelCasa),
        mensagem: `${upgrade.nome} construída! ${upgrade.beneficio}`,
      });
    }

    // upgrade-lago (cosmético, limitado a 5)
    if (house.levelLago >= 5) throw new GameError("Seu lago já está no nível máximo.", 409);
    const custo = lakeUpgradeCost(house.levelLago);
    if (user.conchas < custo.conchas) throw new GameError(`Faltam ${custo.conchas - user.conchas} Conchas.`, 422);

    const pedra = await db.inventory.findUnique({
      where: { userId_itemId: { userId: user.id, itemId: "material-pedra" } },
    });
    if (!pedra || pedra.quantidade < custo.pedras) {
      throw new GameError(`Faltam ${custo.pedras - (pedra?.quantidade ?? 0)} Pedras de Rio.`, 422);
    }

    const updated = await db.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { conchas: { decrement: custo.conchas } } });
      await tx.inventory.update({
        where: { userId_itemId: { userId: user.id, itemId: "material-pedra" } },
        data: { quantidade: { decrement: custo.pedras } },
      });
      return tx.house.update({ where: { userId: user.id }, data: { levelLago: { increment: 1 } } });
    });

    return jsonOk({
      house: updated,
      mensagem: `Lago aprofundado para o nível ${updated.levelLago}. Mais vida na água (cosmético).`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function GET() {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const house = guard.user.house;
    return jsonOk({
      house,
      niveis: HOUSE_LEVELS,
      proximo: nextHouseUpgrade(house?.levelCasa ?? 1),
      custoLago: lakeUpgradeCost(house?.levelLago ?? 1),
      slots: rodSlots(house?.levelCasa ?? 1),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
