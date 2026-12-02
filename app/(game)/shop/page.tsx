import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { ShopCatalog } from "@/components/game/ShopCatalog";
import { BIOMES, BIOME_CHANGE_COST, CHARACTER_LIST, SKINS } from "@/lib/characters";
import { maybeRefreshPrices } from "@/lib/economy";

export const dynamic = "force-dynamic";
export const metadata = { title: "Loja" };

export default async function ShopPage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");

  const [items, inventory] = await Promise.all([
    maybeRefreshPrices().then(() =>
      db.item.findMany({
        where: { isActive: true, tipo: { in: ["VARA", "ISCA", "DECORACAO"] } },
        include: { marketPrice: true },
        orderBy: { precoBase: "asc" },
      }),
    ),
    db.inventory.findMany({ where: { userId: user.id }, select: { itemId: true, quantidade: true } }),
  ]);

  const owned = new Map(inventory.map((entry) => [entry.itemId, entry.quantidade]));

  return (
    <ShopCatalog
      conchas={user.conchas}
      perolas={user.perolas}
      characterId={user.characterId}
      skinId={user.skinId}
      levelCasa={user.house?.levelCasa ?? 1}
      items={items.map((item) => ({
        id: item.id,
        nome: item.nome,
        descricao: item.descricao,
        tipo: item.tipo,
        raridade: item.raridade,
        preco: item.marketPrice?.precoAtual ?? item.precoBase,
        spriteUrl: item.spriteUrl,
        quantidade: owned.get(item.id) ?? 0,
      }))}
      characters={CHARACTER_LIST.map((character) => ({
        id: character.id,
        nome: character.nome,
        titulo: character.titulo,
        vibe: character.vibe,
        descricao: character.descricao,
        resumo: character.resumo,
        tradeoff: character.tradeoff,
        custo: character.custoConchas,
        cor: character.cor,
        desbloqueado: character.id === "lira" || user.unlockedCharacters.includes(character.id),
        equipado: user.characterId === character.id,
      }))}
      skins={SKINS.map((skin) => ({
        ...skin,
        desbloqueada: skin.custoConchas === 0 || user.unlockedSkins.includes(skin.id),
        equipada: user.skinId === skin.id,
      }))}
      biomas={BIOMES.map((biome) => ({
        id: biome.id,
        nome: biome.nome,
        descricao: biome.descricao,
        custo: BIOME_CHANGE_COST,
        atual: user.house?.bioma === biome.id,
        liberado: (user.house?.levelCasa ?? 1) >= 3,
        cor: biome.cor,
        corAgua: biome.corAgua,
        exclusivos: biome.exclusivos,
      }))}
    />
  );
}
