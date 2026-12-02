import { db } from "@/lib/db";
import { handleRouteError, jsonOk, requireApiUser } from "@/lib/api";
import { maybeRefreshPrices } from "@/lib/economy";
import { BIOMES, BIOME_CHANGE_COST, CHARACTER_LIST, SKINS } from "@/lib/characters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const guard = await requireApiUser();
    if (guard.response) return guard.response;
    const user = guard.user;

    await maybeRefreshPrices();

    const [items, inventory] = await Promise.all([
      db.item.findMany({
        where: { isActive: true, tipo: { in: ["VARA", "ISCA", "SKIN", "DECORACAO"] } },
        include: { marketPrice: true },
        orderBy: [{ tipo: "asc" }, { precoBase: "asc" }],
      }),
      db.inventory.findMany({ where: { userId: user.id }, select: { itemId: true, quantidade: true } }),
    ]);

    const owned = new Map(inventory.map((i) => [i.itemId, i.quantidade]));

    return jsonOk({
      conchas: user.conchas,
      perolas: user.perolas,
      house: user.house,
      characterId: user.characterId,
      skinId: user.skinId,
      unlockedCharacters: user.unlockedCharacters,
      unlockedSkins: user.unlockedSkins,
      items: items.map((item) => ({
        id: item.id,
        nome: item.nome,
        descricao: item.descricao,
        tipo: item.tipo,
        raridade: item.raridade,
        precoBase: item.precoBase,
        preco: item.marketPrice?.precoAtual ?? item.precoBase,
        spriteUrl: item.spriteUrl,
        quantidade: owned.get(item.id) ?? 0,
        raridadeJogo: item.raridade,
      })),
      characters: CHARACTER_LIST.map((c) => ({
        id: c.id,
        nome: c.nome,
        titulo: c.titulo,
        vibe: c.vibe,
        descricao: c.descricao,
        resumo: c.resumo,
        tradeoff: c.tradeoff,
        custo: c.custoConchas,
        cor: c.cor,
        desbloqueado: c.id === "lira" || user.unlockedCharacters.includes(c.id),
        equipado: user.characterId === c.id,
      })),
      skins: SKINS.map((s) => ({
        ...s,
        desbloqueada: s.custoConchas === 0 || user.unlockedSkins.includes(s.id),
        equipada: user.skinId === s.id,
      })),
      biomas: BIOMES.map((b) => ({
        ...b,
        custo: BIOME_CHANGE_COST,
        atual: user.house?.bioma === b.id,
        liberado: (user.house?.levelCasa ?? 1) >= 3,
      })),
      custoTrocaBioma: BIOME_CHANGE_COST,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
