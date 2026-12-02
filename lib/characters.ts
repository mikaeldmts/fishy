export type CharacterId = "lira" | "ronan" | "amy" | "dio" | "nina" | "taro" | "bibi" | "kai";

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

export type CharacterRarity = "COMUM" | "RARO" | "EPICO" | "LENDARIO" | "MITICO";

export interface CharacterDef {
  id: CharacterId;
  nome: string;
  titulo: string;
  descricao: string;
  custoConchas: number;
  cor: string;
  corSecundaria: string;
  /** paleta usada por componentes legados */
  visual: { chapeu: string; cabelo: string; corpo: string; detalhe: string };
  modificadores: CharacterModifiers;
  resumo: string;
  tradeoff: string;
  /** apelido carinhoso mostrado na loja */
  vibe: string;
}

/**
 * 8 avatares desbloqueáveis com Conchas.
 * Regra de ouro: todos são laterais (nenhum estritamente melhor).
 */
export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  lira: {
    id: "lira",
    nome: "Lira",
    titulo: "Pescadora Sonhadora",
    descricao:
      "Lira enxerga o brilho de um baú no fundo lamacento antes de qualquer um. Troca a fartura de peixes comuns por garimpo de tesouros.",
    custoConchas: 0,
    cor: "#7cbf6a",
    corSecundaria: "#ffd166",
    visual: { chapeu: "#3f7a37", cabelo: "#8b5a3c", corpo: "#7cbf6a", detalhe: "#ffd166" },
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
    vibe: "a fofa dos tesouros",
  },
  ronan: {
    id: "ronan",
    nome: "Ronan",
    titulo: "Cavaleiro de Pedra",
    descricao:
      "Ronan não pesca: ele negocia com o rio. Cada arremesso fica na água o dobro do tempo, mas o que sobe tem escamas raras.",
    custoConchas: 3200,
    cor: "#8a6bd9",
    corSecundaria: "#d8c8ff",
    visual: { chapeu: "#5c6773", cabelo: "#3f4a55", corpo: "#8a6bd9", detalhe: "#d8c8ff" },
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
    vibe: "o grandão gentil",
  },
  amy: {
    id: "amy",
    nome: "Amy",
    titulo: "Estrela do Deck",
    descricao:
      "Amy transforma cada captura em festa. A vila inteira comenta, e a experiência rendida vira conquista na certa.",
    custoConchas: 5400,
    cor: "#ef7d5b",
    corSecundaria: "#ffe08a",
    visual: { chapeu: "#d45f3c", cabelo: "#5b3524", corpo: "#ef7d5b", detalhe: "#ffe08a" },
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
    vibe: "a estrelinha do lago",
  },
  dio: {
    id: "dio",
    nome: "Dio",
    titulo: "Mago das Duas Águas",
    descricao:
      "Dio aprendeu a dividir a atenção: enquanto o boneco pesca na varanda, um clone de água doce trabalha no lago coletivo.",
    custoConchas: 8600,
    cor: "#45b8cd",
    corSecundaria: "#d7f4f9",
    visual: { chapeu: "#1f7188", cabelo: "#7fd6e8", corpo: "#45b8cd", detalhe: "#d7f4f9" },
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
    vibe: "o maguinho disciplinado",
  },
  nina: {
    id: "nina",
    nome: "Nina",
    titulo: "Piratinha do Rio",
    descricao:
      "Nina chegou remando num barril e nunca mais saiu. Fareja tesouro como quem fareja biscoito e adora um mapinha rasgado.",
    custoConchas: 5200,
    cor: "#2b6f9b",
    corSecundaria: "#7dd3fc",
    visual: { chapeu: "#1f4f6b", cabelo: "#2f2a3d", corpo: "#2b6f9b", detalhe: "#7dd3fc" },
    modificadores: {
      comum: 0.95,
      raro: 1,
      tesouro: 1.18,
      lendario: 1,
      velocidade: 1,
      xp: 1,
      doisLocais: false,
      coletivoRaro: 1.05,
    },
    resumo: "+18% Tesouro • -5% Comum",
    tradeoff: "Prefere baús a peixinhos; a rede vem um pouco mais vazia de comum.",
    vibe: "a piratinha do coração",
  },
  taro: {
    id: "taro",
    nome: "Taro",
    titulo: "Cozinheiro do Lago",
    descricao:
      "Taro pesca pensando no jantar. Conhece cada peixe pelo sabor e sempre tem um caldinho pronto para os vizinhos.",
    custoConchas: 7400,
    cor: "#c9805c",
    corSecundaria: "#ffe6a3",
    visual: { chapeu: "#8a4f36", cabelo: "#241b26", corpo: "#c9805c", detalhe: "#ffe6a3" },
    modificadores: {
      comum: 1.1,
      raro: 1.05,
      tesouro: 0.95,
      lendario: 0.9,
      velocidade: 1,
      xp: 1.05,
      doisLocais: false,
      coletivoRaro: 1,
    },
    resumo: "+10% Comum • +5% Raro • -10% Lendário",
    tradeoff: "A mesa fica cheia de peixe bom, mas as lendas fogem da panela.",
    vibe: "o cozinheiro fofinho",
  },
  bibi: {
    id: "bibi",
    nome: "Bibi",
    titulo: "Jardineira do Junco",
    descricao:
      "Bibi trata o lago como horta: poda, rega e conversa com as plantas. O deck dela é o mais florido da vila.",
    custoConchas: 9600,
    cor: "#5f9e5a",
    corSecundaria: "#c6f6d5",
    visual: { chapeu: "#3f7a37", cabelo: "#231a22", corpo: "#5f9e5a", detalhe: "#c6f6d5" },
    modificadores: {
      comum: 0.9,
      raro: 1,
      tesouro: 1.2,
      lendario: 1,
      velocidade: 1,
      xp: 1,
      doisLocais: false,
      coletivoRaro: 1.1,
    },
    resumo: "+20% Tesouro • +10% Raro no coletivo",
    tradeoff: "A horta atrai relíquias; peixe comum fica em segundo plano.",
    vibe: "a jardineira calminha",
  },
  kai: {
    id: "kai",
    nome: "Kai",
    titulo: "Sereio Estelar",
    descricao:
      "Kai diz que veio de uma constelação que só aparece em noites de neblina. Ninguém acredita, todos pedem selfie.",
    custoConchas: 12400,
    cor: "#3f3a72",
    corSecundaria: "#d8b4fe",
    visual: { chapeu: "#2a2650", cabelo: "#d8b4fe", corpo: "#3f3a72", detalhe: "#8bf0b8" },
    modificadores: {
      comum: 1,
      raro: 1.15,
      tesouro: 1.1,
      lendario: 1,
      velocidade: 0.9,
      xp: 1,
      doisLocais: false,
      coletivoRaro: 1,
    },
    resumo: "+15% Raro • +10% Tesouro • 10% mais lento",
    tradeoff: "Escamas encantadas custam tempo: a rede demora um pouquinho mais.",
    vibe: "o sereio descolado",
  },
};

export const CHARACTER_LIST = Object.values(CHARACTERS);

export function getCharacter(id?: string | null): CharacterDef {
  if (id && id in CHARACTERS) return CHARACTERS[id as CharacterId];
  return CHARACTERS.lira;
}

export type SkinRarity = CharacterRarity;
export type SkinCategory = "Fofa" | "Aquática" | "Mística" | "Festiva" | "Tech";

export type SkinParticles =
  | "none"
  | "sparkle"
  | "bubbles"
  | "leaves"
  | "stars"
  | "fire"
  | "hearts"
  | "notes"
  | "confetti"
  | "snow"
  | "rainbow";

export interface SkinDef {
  id: string;
  nome: string;
  descricao: string;
  custoConchas: number;
  /** partículas puramente estéticas no Phaser */
  particulas: SkinParticles;
  corParticula: string;
  corAura: string;
  raridade: SkinRarity;
  categoria: SkinCategory;
}

/**
 * Skins são 100% cosméticas. Nenhuma altera loot, velocidade ou preço.
 * Isso é regra de design anti pay-to-win (ver docs/GAME_DESIGN.md).
 */
export const SKINS: SkinDef[] = [
  {
    id: "clasico",
    nome: "Clássico",
    descricao: "A roupinha de sempre, cheirando a lama de lago. Fofa e point.",
    custoConchas: 0,
    particulas: "none",
    corParticula: "#ffffff",
    corAura: "#e9e3ff",
    raridade: "COMUM",
    categoria: "Fofa",
  },
  {
    id: "mare",
    nome: "Maré de Brilho",
    descricao: "Tecido molhado de maré mansa com brilho de sol na água.",
    custoConchas: 900,
    particulas: "sparkle",
    corParticula: "#a5e8ff",
    corAura: "#67e8f9",
    raridade: "COMUM",
    categoria: "Aquática",
  },
  {
    id: "pijama",
    nome: "Pijama de Nuvem",
    descricao: "Para pescar dormindo. Fofo até dizer chega.",
    custoConchas: 1100,
    particulas: "snow",
    corParticula: "#f3e8ff",
    corAura: "#c4b5fd",
    raridade: "COMUM",
    categoria: "Fofa",
  },
  {
    id: "pipas",
    nome: "Céu de Pipas",
    descricao: "Boné de domingo e confete de festa no quintal.",
    custoConchas: 1300,
    particulas: "confetti",
    corParticula: "#7dd3fc",
    corAura: "#7dd3fc",
    raridade: "COMUM",
    categoria: "Festiva",
  },
  {
    id: "patinho",
    nome: "Patinho de Borracha",
    descricao: "Amarelinho, borrachudo, absoluto. Faz barulhinho na água.",
    custoConchas: 1500,
    particulas: "bubbles",
    corParticula: "#fff4c2",
    corAura: "#fde68a",
    raridade: "COMUM",
    categoria: "Fofa",
  },
  {
    id: "algodao",
    nome: "Algodão-Doce",
    descricao: "Cabelo de açúcar, bow gigante e um cheirinho de parque.",
    custoConchas: 1900,
    particulas: "hearts",
    corParticula: "#ff9ecb",
    corAura: "#ff9ecb",
    raridade: "RARO",
    categoria: "Fofa",
  },
  {
    id: "jardim",
    nome: "Jardim Secreto",
    descricao: "Flores na orelha e folhinhas te seguindo pelo deck.",
    custoConchas: 2300,
    particulas: "leaves",
    corParticula: "#86efac",
    corAura: "#86efac",
    raridade: "RARO",
    categoria: "Mística",
  },
  {
    id: "sorvete",
    nome: "Sorvete de Nuvem",
    descricao: "Casaco de neve e um sorvete que nunca derrete.",
    custoConchas: 2600,
    particulas: "snow",
    corParticula: "#ffe0f0",
    corAura: "#ffe0f0",
    raridade: "RARO",
    categoria: "Fofa",
  },
  {
    id: "gatinho",
    nome: "Gatinho Fofo",
    descricao: "Orelhinhas, blush e um coraçãozinho por arremesso.",
    custoConchas: 2900,
    particulas: "hearts",
    corParticula: "#fcd34d",
    corAura: "#fcd34d",
    raridade: "RARO",
    categoria: "Fofa",
  },
  {
    id: "junina",
    nome: "Festa Junina",
    descricao: "Chapéu de palha, xadrez e confete o ano inteiro.",
    custoConchas: 3200,
    particulas: "confetti",
    corParticula: "#ffd166",
    corAura: "#ffd166",
    raridade: "RARO",
    categoria: "Festiva",
  },
  {
    id: "morango",
    nome: "Coração de Morango",
    descricao: "Vermelho docinho com lacinho e coraçõezinhos no ar.",
    custoConchas: 3500,
    particulas: "hearts",
    corParticula: "#ff8fb3",
    corAura: "#ff8fb3",
    raridade: "RARO",
    categoria: "Fofa",
  },
  {
    id: "coelhinho",
    nome: "Coelhinho",
    descricao: "Orelhas compridas que balançam quando você arremessa.",
    custoConchas: 3800,
    particulas: "hearts",
    corParticula: "#ffb3d1",
    corAura: "#ffb3d1",
    raridade: "RARO",
    categoria: "Fofa",
  },
  {
    id: "abelha",
    nome: "Abelhinha",
    descricao: "Listras amarelas, anteninhas e muito zumbido fofo.",
    custoConchas: 4100,
    particulas: "sparkle",
    corParticula: "#ffd166",
    corAura: "#ffd166",
    raridade: "RARO",
    categoria: "Fofa",
  },
  {
    id: "folhas",
    nome: "Guardião da Floresta",
    descricao: "Broto na cabeça e folhas de carvalho te seguindo.",
    custoConchas: 3800,
    particulas: "leaves",
    corParticula: "#a8db95",
    corAura: "#7cbf6a",
    raridade: "RARO",
    categoria: "Mística",
  },
  {
    id: "dourado",
    nome: "Escamas de Ouro",
    descricao: "Coroa, capa dourada e brilho de quem tem autoestima.",
    custoConchas: 4200,
    particulas: "sparkle",
    corParticula: "#ffd166",
    corAura: "#e2b13c",
    raridade: "EPICO",
    categoria: "Festiva",
  },
  {
    id: "espirito",
    nome: "Espírito do Lago",
    descricao: "Auréola, bolhas e aquela vibe de aparição boazinha.",
    custoConchas: 4600,
    particulas: "bubbles",
    corParticula: "#a5e6f0",
    corAura: "#67e8f9",
    raridade: "EPICO",
    categoria: "Aquática",
  },
  {
    id: "sereia",
    nome: "Sereia Pop",
    descricao: "Escamas de sereia, cabelo de algas e bolhinhas cintilantes.",
    custoConchas: 5200,
    particulas: "bubbles",
    corParticula: "#5eead4",
    corAura: "#5eead4",
    raridade: "EPICO",
    categoria: "Aquática",
  },
  {
    id: "estrela",
    nome: "Estrela do Mar",
    descricao: "Segura uma estrelinha e atrai estrelas de verdade.",
    custoConchas: 5600,
    particulas: "stars",
    corParticula: "#ffd166",
    corAura: "#ffd166",
    raridade: "EPICO",
    categoria: "Mística",
  },
  {
    id: "fada",
    nome: "Fada do Orvalho",
    descricao: "Asas de luz, cabelo lilás e purpurina em cada gesto.",
    custoConchas: 6000,
    particulas: "sparkle",
    corParticula: "#e9c7ff",
    corAura: "#d8b4fe",
    raridade: "EPICO",
    categoria: "Mística",
  },
  {
    id: "cyber",
    nome: "Cyberpesca",
    descricao: "Fone neon, jaqueta escura e umas estrelinhas digitais.",
    custoConchas: 6400,
    particulas: "stars",
    corParticula: "#5eead4",
    corAura: "#22d3ee",
    raridade: "EPICO",
    categoria: "Tech",
  },
  {
    id: "estelar",
    nome: "Noite Estelar",
    descricao: "Cabelo de céu, auréola e estrelinhas pairando ao redor.",
    custoConchas: 6800,
    particulas: "stars",
    corParticula: "#c7b6f5",
    corAura: "#a78bfa",
    raridade: "LENDARIO",
    categoria: "Mística",
  },
  {
    id: "brasa",
    nome: "Brasa Glam",
    descricao: "Chifrinhos, cabelo de fogo e fagulhas subindo do chapéu.",
    custoConchas: 7200,
    particulas: "fire",
    corParticula: "#ff9a6b",
    corAura: "#ff7ab6",
    raridade: "LENDARIO",
    categoria: "Festiva",
  },
  {
    id: "principe",
    nome: "Príncipe do Mar",
    descricao: "Coroa, azul royal e um jeitinho de quem manda na maré.",
    custoConchas: 7800,
    particulas: "sparkle",
    corParticula: "#93c5fd",
    corAura: "#93c5fd",
    raridade: "LENDARIO",
    categoria: "Aquática",
  },
  {
    id: "sakura",
    nome: "Sakura",
    descricao: "Cabelo rosa, flor de cerejeira e pétalas dançando no vento.",
    custoConchas: 8400,
    particulas: "leaves",
    corParticula: "#ffb7d5",
    corAura: "#ffb7d5",
    raridade: "LENDARIO",
    categoria: "Mística",
  },
  {
    id: "amor",
    nome: "Chuva de Amor",
    descricao: "Rosa chiclete, lacinho enorme e corações por todo lado.",
    custoConchas: 9000,
    particulas: "hearts",
    corParticula: "#ff6fa5",
    corAura: "#ff6fa5",
    raridade: "LENDARIO",
    categoria: "Fofa",
  },
  {
    id: "aurora",
    nome: "Aurora Boreal",
    descricao: "Verde-água, cabelo mint e um arco-íris particular.",
    custoConchas: 11000,
    particulas: "rainbow",
    corParticula: "#6ee7b7",
    corAura: "#6ee7b7",
    raridade: "MITICO",
    categoria: "Mística",
  },
  {
    id: "neon",
    nome: "Neon Abissal",
    descricao: "Anteninhas, cabelo ciano e um glow de aquário futurista.",
    custoConchas: 12000,
    particulas: "stars",
    corParticula: "#67e8f9",
    corAura: "#67e8f9",
    raridade: "MITICO",
    categoria: "Tech",
  },
];

export function getSkin(id?: string | null): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export const SKIN_CATEGORIES: SkinCategory[] = ["Fofa", "Aquática", "Mística", "Festiva", "Tech"];

export const RARITY_WEIGHT: Record<SkinRarity, number> = {
  COMUM: 1,
  RARO: 2,
  EPICO: 3,
  LENDARIO: 4,
  MITICO: 5,
};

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
