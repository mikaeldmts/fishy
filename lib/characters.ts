export type CharacterId = "lira" | "ronan" | "amy" | "dio";

export interface CharacterModifiers {
  /** multiplicador aplicado ao peso do bucket Comum */
  comum: number;
  /** multiplicador aplicado ao peso do bucket Raro */
  raro: number;
  /** multiplicador aplicado ao peso do bucket Tesouro */
  tesouro: number;
  /** multiplicador aplicado ao peso do bucket Lendário/Mítico */
  lendario: number;
  /** multiplicador de velocidade (1 = normal, 0.8 = 20% mais lento) */
  velocidade: number;
  /** multiplicador de XP ganho por coleta */
  xp: number;
  /** pode manter sessões no lago próprio e no coletivo ao mesmo tempo */
  doisLocais: boolean;
  /** bônus de raridade exclusivo do lago coletivo */
  coletivoRaro: number;
}

export interface CharacterDef {
  id: CharacterId;
  nome: string;
  titulo: string;
  descricao: string;
  custoConchas: number;
  cor: string;
  corSecundaria: string;
  /** sprite desenhado proceduralmente no Phaser */
  visual: { chapeu: string; cabelo: string; corpo: string; detalhe: string };
  modificadores: CharacterModifiers;
  resumo: string;
  tradeoff: string;
}

/**
 * 4 personagens desbloqueáveis com Conchas.
 * Regra de ouro: todos são laterais (nenhum estritamente melhor).
 */
export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  lira: {
    id: "lira",
    nome: "Lira Arqueira",
    titulo: "Olhos de Falcão",
    descricao:
      "Lira enxerga o brilho de um baú no fundo lamacento antes de qualquer um. Troca a fartura de peixes comuns por garimpo de tesouros.",
    custoConchas: 0,
    cor: "#7cbf6a",
    corSecundaria: "#f7cf62",
    visual: { chapeu: "#3f7a37", cabelo: "#e3c184", corpo: "#7cbf6a", detalhe: "#f7cf62" },
    modificadores: {
      comum: 0.9,
      raro: 1,
      tesouro: 1.15,
      lendario: 1,
      velocidade: 1,
      xp: 1,
      doisLocais: false,
      coletivoRaro: 1,
    },
    resumo: "+15% Tesouro • -10% Comum",
    tradeoff: "Menos peixe comum no balde, mais relíquia antiga na mochila.",
  },
  ronan: {
    id: "ronan",
    nome: "Ronan Cavaleiro",
    titulo: "Paciência de Pedra",
    descricao:
      "Ronan não pesca: ele negocia com o rio. Cada arremesso fica na água o dobro do tempo, mas o que sobe tem escamas raras.",
    custoConchas: 3200,
    cor: "#8a6bd9",
    corSecundaria: "#c7b6f5",
    visual: { chapeu: "#5c6773", cabelo: "#3f4a55", corpo: "#8a6bd9", detalhe: "#c7b6f5" },
    modificadores: {
      comum: 1,
      raro: 1.2,
      tesouro: 0.9,
      lendario: 1,
      velocidade: 0.8,
      xp: 1,
      doisLocais: false,
      coletivoRaro: 1,
    },
    resumo: "+20% Raro • pesca 20% mais lenta",
    tradeoff: "Coleta mais devagar, porém com qualidade acima da média.",
  },
  amy: {
    id: "amy",
    nome: "Amy Dançarina",
    titulo: "Passos de Maré",
    descricao:
      "Amy transforma cada captura em festa. A vila inteira comenta, e a experiência rendida vira conquista na certa.",
    custoConchas: 5400,
    cor: "#ef7d5b",
    corSecundaria: "#ffe08a",
    visual: { chapeu: "#d45f3c", cabelo: "#6b4429", corpo: "#ef7d5b", detalhe: "#ffe08a" },
    modificadores: {
      comum: 1,
      raro: 1,
      tesouro: 1,
      lendario: 1,
      velocidade: 1,
      xp: 1.3,
      doisLocais: false,
      coletivoRaro: 1,
    },
    resumo: "+30% XP",
    tradeoff: "Sobe de nível mais rápido; sorte idêntica à de todo mundo.",
  },
  dio: {
    id: "dio",
    nome: "Dio Mago",
    titulo: "Duas Águas",
    descricao:
      "Dio aprendeu a dividir a atenção: enquanto o boneco pesca na varanda, um clone de água doce trabalha no lago coletivo.",
    custoConchas: 8600,
    cor: "#45b8cd",
    corSecundaria: "#a5e6f0",
    visual: { chapeu: "#1f7188", cabelo: "#d7f4f9", corpo: "#45b8cd", detalhe: "#a5e6f0" },
    modificadores: {
      comum: 1,
      raro: 1,
      tesouro: 1,
      lendario: 1,
      velocidade: 1,
      xp: 1,
      doisLocais: true,
      coletivoRaro: 1,
    },
    resumo: "Pesca em 2 locais ao mesmo tempo",
    tradeoff: "Nenhum bônus de sorte: o ganho é de tempo, não de qualidade.",
  },
};

export const CHARACTER_LIST = Object.values(CHARACTERS);

export function getCharacter(id?: string | null): CharacterDef {
  if (id && id in CHARACTERS) return CHARACTERS[id as CharacterId];
  return CHARACTERS.lira;
}

export interface SkinDef {
  id: string;
  nome: string;
  descricao: string;
  custoConchas: number;
  /** partículas puramente estéticas no Phaser */
  particulas: "none" | "sparkle" | "bubbles" | "leaves" | "stars" | "fire";
  corParticula: string;
  corAura: string;
}

/**
 * Skins são 100% cosméticas. Nenhuma altera loot, velocidade ou preço.
 * Isso é regra de design anti pay-to-win (ver docs/GAME_DESIGN.md).
 */
export const SKINS: SkinDef[] = [
  {
    id: "clasico",
    nome: "Clássico",
    descricao: "A roupa de sempre, cheirando a lama de lago.",
    custoConchas: 0,
    particulas: "none",
    corParticula: "#ffffff",
    corAura: "#fdf6e3",
  },
  {
    id: "dourado",
    nome: "Escamas de Ouro",
    descricao: "Brilha tanto que os peixes pedem autógrafo. Só estética.",
    custoConchas: 2500,
    particulas: "sparkle",
    corParticula: "#f7cf62",
    corAura: "#e2b13c",
  },
  {
    id: "espirito",
    nome: "Espírito do Lago",
    descricao: "Uma aura azulada que flutua com bolhas de água. Só estética.",
    custoConchas: 4200,
    particulas: "bubbles",
    corParticula: "#a5e6f0",
    corAura: "#45b8cd",
  },
  {
    id: "folhas",
    nome: "Guardião da Floresta",
    descricao: "Folhas de carvalho te seguem. Só estética.",
    custoConchas: 3800,
    particulas: "leaves",
    corParticula: "#a8db95",
    corAura: "#7cbf6a",
  },
  {
    id: "estelar",
    nome: "Noite Estelar",
    descricao: "Estrelinhas pairam ao seu redor. Só estética.",
    custoConchas: 6800,
    particulas: "stars",
    corParticula: "#c7b6f5",
    corAura: "#8a6bd9",
  },
  {
    id: "brasa",
    nome: "Brasa Vulcânica",
    descricao: "Fagulhas quentes sobem do seu chapéu. Só estética.",
    custoConchas: 6800,
    particulas: "fire",
    corParticula: "#f79a76",
    corAura: "#ef7d5b",
  },
];

export function getSkin(id?: string | null): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export const BIOMES = [
  {
    id: "Floresta",
    nome: "Floresta",
    descricao: "Águas calmas, folhas na superfície e o coaxar dos sapos.",
    cor: "#7cbf6a",
    corAgua: "#2b93ab",
    exclusivos: ["peixe-folha", "tartaruga-musgo", "enguia-verde"],
  },
  {
    id: "Gelo",
    nome: "Gelo",
    descricao: "Um espelho fino de gelo esconde peixes de escamas translúcidas.",
    cor: "#a5e6f0",
    corAgua: "#74d3e3",
    exclusivos: ["peixe-cristal", "trufa-neve", "bacalhau-glacial"],
  },
  {
    id: "Vulcanico",
    nome: "Vulcânico",
    descricao: "A água ferve baixinho. Peixes com veios de lava brilham no fundo.",
    cor: "#ef7d5b",
    corAgua: "#6d4fbc",
    exclusivos: ["peixe-brasa", "enguia-magma", "carvao-vivo"],
  },
] as const;

export type BiomeId = (typeof BIOMES)[number]["id"];

export function getBiome(id?: string | null) {
  return BIOMES.find((b) => b.id === id) ?? BIOMES[0];
}

export const BIOME_CHANGE_COST = 1200;
