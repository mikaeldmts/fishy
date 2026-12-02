import { z } from "zod";
import { db } from "@/lib/db";
import { GameError, handleRouteError, jsonOk, parseJson, requireApiUser } from "@/lib/api";
import { BIOMES, BIOME_CHANGE_COST, CHARACTERS, SKINS, type CharacterId } from "@/lib/characters";
import { registerDemand } from "@/lib/economy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  type: z.enum(["item", "character", "skin", "biome"]),
  id: z.string().min(1).max(64),
  quantidade: z.number().int().min(1).max(50).optional(),
});

export async function POST(request: Request) {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    const parsed = await parseJson(request, schema);
    if (parsed.response) return parsed.response;
    const { type, id } = parsed.data;
    const quantidade = parsed.data.quantidade ?? 1;

    if (type === "character") {
      const character = CHARACTERS[id as CharacterId];
      if (!character) throw new GameError("Personagem desconhecido.", 404);
      if (user.characterId === id) throw new GameError("Esse personagem já está equipado.", 409);
      if (user.unlockedCharacters.includes(id) || character.custoConchas === 0) {
        await db.user.update({ where: { id: user.id }, data: { characterId: id } });
        return jsonOk({ equipado: id, conchas: user.conchas, mensagem: `${character.nome} assumiu o deck.` });
      }
      if (user.conchas < character.custoConchas) {
        throw new GameError(`Faltam ${character.custoConchas - user.conchas} Conchas.`, 422);
      }
      const updated = await db.user.update({
        where: { id: user.id },
        data: {
          conchas: { decrement: character.custoConchas },
          characterId: id,
          unlockedCharacters: { push: id },
        },
      });
      return jsonOk({
        equipado: id,
        conchas: updated.conchas,
        mensagem: `${character.nome} desbloqueada! ${character.resumo}`,
      });
    }

    if (type === "skin") {
      const skin = SKINS.find((s) => s.id === id);
      if (!skin) throw new GameError("Skin desconhecida.", 404);
      if (user.skinId === id) throw new GameError("Essa skin já está equipada.", 409);
      if (user.unlockedSkins.includes(id) || skin.custoConchas === 0) {
        await db.user.update({ where: { id: user.id }, data: { skinId: id } });
        return jsonOk({ equipado: id, conchas: user.conchas, mensagem: `${skin.nome} equipada. Puramente estética.` });
      }
      if (user.conchas < skin.custoConchas) {
        throw new GameError(`Faltam ${skin.custoConchas - user.conchas} Conchas.`, 422);
      }
      const updated = await db.user.update({
        where: { id: user.id },
        data: {
          skinId: id,
          conchas: { decrement: skin.custoConchas },
          unlockedSkins: { push: id },
        },
      });
      return jsonOk({ equipado: id, conchas: updated.conchas, mensagem: `${skin.nome} desbloqueada e equipada.` });
    }

    if (type === "biome") {
      const biome = BIOMES.find((b) => b.id === id);
      if (!biome) throw new GameError("Bioma desconhecido.", 404);
      const house = user.house ?? (await db.house.create({ data: { userId: user.id } }));
      if (house.levelCasa < 3) throw new GameError("O bioma é liberado no nível 3 da casa (Chalé).", 403);
      if (house.bioma === id) throw new GameError("Você já pesca nesse bioma.", 409);
      if (user.conchas < BIOME_CHANGE_COST) {
        throw new GameError(`Trocar de bioma custa ${BIOME_CHANGE_COST} Conchas.`, 422);
      }
      const [updatedUser, updatedHouse] = await db.$transaction([
        db.user.update({ where: { id: user.id }, data: { conchas: { decrement: BIOME_CHANGE_COST } } }),
        db.house.update({ where: { userId: user.id }, data: { bioma: biome.id } }),
      ]);
      return jsonOk({
        bioma: updatedHouse.bioma,
        conchas: updatedUser.conchas,
        mensagem: `Agora seu lago é de ${biome.nome}. Peixes exclusivos podem aparecer.`,
      });
    }

    // item de loja (vara, isca, skin decorativa, decoração)
    const item = await db.item.findUnique({ where: { id }, include: { marketPrice: true } });
    if (!item || !item.isActive) throw new GameError("Item indisponível.", 404);
    if (!["VARA", "ISCA", "DECORACAO", "SKIN"].includes(item.tipo)) {
      throw new GameError("Esse item não é vendido na loja.", 422);
    }

    const preco = item.marketPrice?.precoAtual ?? item.precoBase;
    const total = preco * quantidade;
    if (user.conchas < total) throw new GameError(`Faltam ${total - user.conchas} Conchas.`, 422);

    const existing = await db.inventory.findUnique({
      where: { userId_itemId: { userId: user.id, itemId: item.id } },
    });

    if (item.tipo === "VARA" && existing && existing.quantidade > 0) {
      throw new GameError("Você já tem essa vara.", 409);
    }
    if (item.tipo === "DECORACAO" && quantidade > 10) throw new GameError("Máximo de 10 decorações iguais.", 422);

    const updatedUser = await db.$transaction(async (tx) => {
      const fresh = await tx.user.findUnique({ where: { id: user.id }, select: { conchas: true } });
      if (!fresh || fresh.conchas < total) throw new GameError("Conchas insuficientes.", 422);

      await tx.user.update({ where: { id: user.id }, data: { conchas: { decrement: total } } });
      await tx.inventory.upsert({
        where: { userId_itemId: { userId: user.id, itemId: item.id } },
        update: { quantidade: { increment: quantidade } },
        create: { userId: user.id, itemId: item.id, quantidade },
      });

      if (item.tipo === "DECORACAO") {
        const house = await tx.house.findUnique({ where: { userId: user.id } });
        const decoracoes = Array.isArray(house?.decoracoes) ? (house?.decoracoes as unknown[]) : [];
        await tx.house.update({
          where: { userId: user.id },
          data: { decoracoes: [...decoracoes, ...Array(quantidade).fill(item.id)] as never },
        });
      }

      if (item.tipo === "SKIN") {
        const skinId = item.id.replace("skin-", "");
        await tx.user.update({
          where: { id: user.id },
          data: { unlockedSkins: { push: skinId }, skinId },
        });
      }

      // comprar aumenta demanda -> preço sobe um pouco
      await registerDemand(tx, item.id, quantidade);

      return tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { conchas: true } });
    });

    return jsonOk({
      itemId: item.id,
      quantidade,
      custo: total,
      conchas: updatedUser.conchas,
      mensagem: `${item.nome} comprado por ${total} Conchas.`,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
