/**
 * Seed do Fishy.
 * Usa DATABASE_URL_UNPOOLED (conexão direta) — ideal para migrations/seed.
 *
 *   npx prisma db push
 *   npm run db:seed
 *
 * Idempotente: pode rodar quantas vezes quiser.
 */
import { PrismaClient, Rarity, ItemType } from "@prisma/client";

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
});

type SeedItem = {
  id: string;
  nome: string;
  descricao: string;
  raridade: Rarity;
  tipo: ItemType;
  precoBase: number;
  bioma?: string;
  spriteUrl?: string;
};

const withSprite = (items: SeedItem[], spriteUrl: string): SeedItem[] =>
  items.map((item) => ({ ...item, spriteUrl }));

/* ------------------------------------------------------------------ */
/* 40 PEIXES                                                           */
/* ------------------------------------------------------------------ */
const peixes: SeedItem[] = withSprite([
  // FLORESTA
  { id: "peixe-lambari", nome: "Lambari", descricao: "Pequeno, prateado e sempre em cardume. O primeiro amigo de todo pescador.", raridade: "COMUM", tipo: "PEIXE", precoBase: 22, bioma: "Floresta" },
  { id: "peixe-folha", nome: "Peixe-Folha", descricao: "Se disfarça de folha caída. Só aparece no bioma Floresta.", raridade: "COMUM", tipo: "PEIXE", precoBase: 34, bioma: "Floresta" },
  { id: "tartaruga-musgo", nome: "Tartaruga de Musgo", descricao: "Lenta, antiga e coberta de verde. Nada com a pressa de quem já viu tudo.", raridade: "RARO", tipo: "PEIXE", precoBase: 190, bioma: "Floresta" },
  { id: "enguia-verde", nome: "Enguia Verde", descricao: "Escorrega entre as raízes como um pensamento ruim.", raridade: "RARO", tipo: "PEIXE", precoBase: 210, bioma: "Floresta" },
  { id: "traira", nome: "Traíra", descricao: "Mandona do lago. Morde qualquer coisa que se mexa.", raridade: "COMUM", tipo: "PEIXE", precoBase: 38, bioma: "Floresta" },
  { id: "pacu", nome: "Pacu", descricao: "Gordinho, come fruta caída e vive feliz.", raridade: "COMUM", tipo: "PEIXE", precoBase: 30, bioma: "Floresta" },
  { id: "dourado-do-rio", nome: "Dourado do Rio", descricao: "Dourado de verdade, mas não é ouro. Quase.", raridade: "RARO", tipo: "PEIXE", precoBase: 240, bioma: "Floresta" },
  { id: "carpa-espelho", nome: "Carpa Espelho", descricao: "As escamas refletem o céu. Dizem que dá sorte a quem devolve.", raridade: "EPICO", tipo: "PEIXE", precoBase: 620, bioma: "Floresta" },
  { id: "pintado-selvagem", nome: "Pintado Selvagem", descricao: "Pintas como um mapa antigo. Puxa forte.", raridade: "RARO", tipo: "PEIXE", precoBase: 280, bioma: "Floresta" },
  { id: "peixe-lua", nome: "Peixe-Lua", descricao: "Redondo, pálido, aparece nas noites de lua cheia.", raridade: "EPICO", tipo: "PEIXE", precoBase: 700, bioma: "Floresta" },
  { id: "pirarucu", nome: "Pirarucu", descricao: "Gigante dócil das águas calmas. Um troféu de respeito.", raridade: "LENDARIO", tipo: "PEIXE", precoBase: 1900, bioma: "Floresta" },
  { id: "peixe-espirito", nome: "Peixe-Espírito", descricao: "Translúcido, aparece só quando o lago está em silêncio absoluto.", raridade: "MITICO", tipo: "PEIXE", precoBase: 4200, bioma: "Floresta" },

  // GELO
  { id: "peixe-cristal", nome: "Peixe de Cristal", descricao: "Escamas de gelo que não derretem na mão.", raridade: "COMUM", tipo: "PEIXE", precoBase: 40, bioma: "Gelo" },
  { id: "trufa-neve", nome: "Trufa da Neve", descricao: "Um bolinho branco que boia. Ninguém sabe explicar.", raridade: "COMUM", tipo: "PEIXE", precoBase: 44, bioma: "Gelo" },
  { id: "bacalhau-glacial", nome: "Bacalhau Glacial", descricao: "Frio até no nome. Excelente na sopa.", raridade: "COMUM", tipo: "PEIXE", precoBase: 48, bioma: "Gelo" },
  { id: "sardinha-polar", nome: "Sardinha Polar", descricao: "Viaja em cardumes que parecem nuvens brancas.", raridade: "COMUM", tipo: "PEIXE", precoBase: 26, bioma: "Gelo" },
  { id: "solha-gelada", nome: "Solha Gelada", descricao: "Achatada como uma pedra de rio congelada.", raridade: "COMUM", tipo: "PEIXE", precoBase: 32, bioma: "Gelo" },
  { id: "esturjao-boreal", nome: "Esturjão Boreal", descricao: "Peixe de armadura. Antigo como a própria geada.", raridade: "RARO", tipo: "PEIXE", precoBase: 260, bioma: "Gelo" },
  { id: "peixe-aurora", nome: "Peixe-Aurora", descricao: "Faixas verdes e roxas correm pelo corpo. Hipnotizante.", raridade: "EPICO", tipo: "PEIXE", precoBase: 780, bioma: "Gelo" },
  { id: "narval-anão", nome: "Narval Anão", descricao: "Um chifre de gelo e um mau humor eterno.", raridade: "LENDARIO", tipo: "PEIXE", precoBase: 2100, bioma: "Gelo" },

  // VULCÂNICO
  { id: "peixe-brasa", nome: "Peixe-Brasa", descricao: "Brilha laranja no fundo escuro. Cuidado ao segurar.", raridade: "COMUM", tipo: "PEIXE", precoBase: 42, bioma: "Vulcanico" },
  { id: "enguia-magma", nome: "Enguia de Magma", descricao: "Deixa um rastro de calor na água. Nada devagar.", raridade: "RARO", tipo: "PEIXE", precoBase: 300, bioma: "Vulcanico" },
  { id: "carvao-vivo", nome: "Carvão Vivo", descricao: "Parece uma pedra preta até piscar os olhos.", raridade: "COMUM", tipo: "PEIXE", precoBase: 36, bioma: "Vulcanico" },
  { id: "peixe-vulcao", nome: "Peixe-Vulcão", descricao: "Solta uma fumaça fina pela boca. Melhor não inalar.", raridade: "RARO", tipo: "PEIXE", precoBase: 320, bioma: "Vulcanico" },
  { id: "salamandra-do-lago", nome: "Salamandra do Lago", descricao: "Anfíbio de escamas quentes que dorme nas pedras.", raridade: "RARO", tipo: "PEIXE", precoBase: 340, bioma: "Vulcanico" },
  { id: "peixe-obsidiana", nome: "Peixe-Obsidiana", descricao: "Preto e cortante. Um troféu de vidro vulcânico.", raridade: "EPICO", tipo: "PEIXE", precoBase: 820, bioma: "Vulcanico" },
  { id: "serpente-de-cinza", nome: "Serpente de Cinza", descricao: "Some na fumaça e reaparece do outro lado do lago.", raridade: "EPICO", tipo: "PEIXE", precoBase: 900, bioma: "Vulcanico" },
  { id: "fênix-das-aguas", nome: "Fênix das Águas", descricao: "Renasce das brasas do lago. Ninguém pescou duas.", raridade: "MITICO", tipo: "PEIXE", precoBase: 5200, bioma: "Vulcanico" },

  // TODOS OS BIOMAS
  { id: "peixe-prata", nome: "Peixe-Prata", descricao: "O clássico absoluto. Sempre tem um no balde.", raridade: "COMUM", tipo: "PEIXE", precoBase: 20, bioma: "TODOS" },
  { id: "tilapia", nome: "Tilápia", descricao: "Simpática, resistente e ótima na frigideira.", raridade: "COMUM", tipo: "PEIXE", precoBase: 24, bioma: "TODOS" },
  { id: "bagre-bigode", nome: "Bagre de Bigode", descricao: "Bigodes longos que sentem a lama antes de você.", raridade: "COMUM", tipo: "PEIXE", precoBase: 28, bioma: "TODOS" },
  { id: "lambari-dourado", nome: "Lambari Dourado", descricao: "Pequeno, brilhante, sortudo. Atrai olhares.", raridade: "COMUM", tipo: "PEIXE", precoBase: 46, bioma: "TODOS" },
  { id: "robalo", nome: "Robalo", descricao: "Elegante e desconfiado. Um peixe de gente fina.", raridade: "RARO", tipo: "PEIXE", precoBase: 180, bioma: "TODOS" },
  { id: "tainha", nome: "Tainha", descricao: "Sobe o rio na maré certa. Paciência recompensada.", raridade: "RARO", tipo: "PEIXE", precoBase: 165, bioma: "TODOS" },
  { id: "peixe-palhaço", nome: "Peixe-Palhaço", descricao: "Faz graça na rede e todo mundo perdoa.", raridade: "RARO", tipo: "PEIXE", precoBase: 175, bioma: "TODOS" },
  { id: "baiacu", nome: "Baiacu", descricao: "Infla quando fica nervoso. Não faça carinho.", raridade: "RARO", tipo: "PEIXE", precoBase: 200, bioma: "TODOS" },
  { id: "peixe-anjo", nome: "Peixe-Anjo", descricao: "Listras elegantes e um jeito de quem abençoa o lago.", raridade: "EPICO", tipo: "PEIXE", precoBase: 580, bioma: "TODOS" },
  { id: "estrela-do-mar", nome: "Estrela do Rio", descricao: "Não é peixe, mas ninguém tem coragem de corrigir.", raridade: "EPICO", tipo: "PEIXE", precoBase: 640, bioma: "TODOS" },
  { id: "peixe-serra", nome: "Peixe-Serra", descricao: "Um nariz cheio de dentes. Respeite.", raridade: "LENDARIO", tipo: "PEIXE", precoBase: 1750, bioma: "TODOS" },
  { id: "celacanto", nome: "Celacanto", descricao: "Fóssil vivo. O Velho Pescador chora quando vê um.", raridade: "LENDARIO", tipo: "PEIXE", precoBase: 2400, bioma: "TODOS" },
], "/sprites/fish.svg");

/* ------------------------------------------------------------------ */
/* 12 TESOUROS (estilo Minecraft)                                      */
/* ------------------------------------------------------------------ */
const tesouros: SeedItem[] = withSprite([
  { id: "tridente-antigo", nome: "Tridente Antigo", descricao: "Ferrugem e orgulho. Já pertenceu a algum deus do mar apressado.", raridade: "EPICO", tipo: "TESOURO", precoBase: 900, bioma: "TODOS" },
  { id: "bau-afundado", nome: "Baú Afundado", descricao: "Trancado, molhado e cheio de possibilidades. A chave sumiu no lago.", raridade: "RARO", tipo: "TESOURO", precoBase: 520, bioma: "TODOS" },
  { id: "garrafa-mapa", nome: "Garrafa com Mapa", descricao: "Um mapa rabiscado aponta para... outro lago. Clássico.", raridade: "RARO", tipo: "TESOURO", precoBase: 480, bioma: "TODOS" },
  { id: "espada-coral", nome: "Espada de Coral", descricao: "Afiada? Não muito. Mas ninguém discute com um coral armado.", raridade: "RARO", tipo: "TESOURO", precoBase: 560, bioma: "TODOS" },
  { id: "anfora-rachada", nome: "Ânfora Rachada", descricao: "Ainda tem cheiro de azeite de 300 anos atrás.", raridade: "RARO", tipo: "TESOURO", precoBase: 430, bioma: "TODOS" },
  { id: "moeda-naufragio", nome: "Moeda de Naufrágio", descricao: "Uma moeda com um rosto que ninguém reconhece.", raridade: "RARO", tipo: "TESOURO", precoBase: 610, bioma: "TODOS" },
  { id: "coroa-algas", nome: "Coroa de Algas", descricao: "O rei do lago usa uma dessas. Ele não foi convidado.", raridade: "EPICO", tipo: "TESOURO", precoBase: 1150, bioma: "TODOS" },
  { id: "sino-farol", nome: "Sino do Farol", descricao: "Ainda toca baixinho quando a maré fica estranha.", raridade: "EPICO", tipo: "TESOURO", precoBase: 1300, bioma: "TODOS" },
  { id: "roda-timao", nome: "Roda de Timão", descricao: "De um navio que nunca voltou. Cheira a madeira molhada.", raridade: "EPICO", tipo: "TESOURO", precoBase: 1050, bioma: "TODOS" },
  { id: "amuleto-concha", nome: "Amuleto de Concha", descricao: "Dizem que traz sorte no amor. Aos peixes, talvez.", raridade: "LENDARIO", tipo: "TESOURO", precoBase: 2600, bioma: "TODOS" },
  { id: "bau-kraken", nome: "Baú do Kraken", descricao: "Arranhões de ventosa no metal. É melhor não abrir sozinho.", raridade: "LENDARIO", tipo: "TESOURO", precoBase: 3200, bioma: "TODOS" },
  { id: "lanterna-fantasma", nome: "Lanterna Fantasma", descricao: "Acende sozinha quando alguém mente perto do lago.", raridade: "MITICO", tipo: "TESOURO", precoBase: 5000, bioma: "TODOS" },
], "/sprites/treasure.svg");

/* ------------------------------------------------------------------ */
/* 8 MATERIAIS (upgrade de casa)                                       */
/* ------------------------------------------------------------------ */
const materiais: SeedItem[] = withSprite([
  { id: "material-madeira", nome: "Madeira de Maré", descricao: "Tábuas que boiaram o suficiente para virar casa.", raridade: "COMUM", tipo: "MATERIAL", precoBase: 35, bioma: "Floresta" },
  { id: "material-pedra", nome: "Pedra de Rio", descricao: "Lisa, redonda e teimosa. Base de qualquer deck.", raridade: "COMUM", tipo: "MATERIAL", precoBase: 38, bioma: "TODOS" },
  { id: "material-fibra", nome: "Fibra de Junco", descricao: "Serve para amarrar, tramar e remendar rede.", raridade: "COMUM", tipo: "MATERIAL", precoBase: 30, bioma: "TODOS" },
  { id: "material-coral", nome: "Coral Vivo", descricao: "Rosa e quente. Elemento raro de construção.", raridade: "RARO", tipo: "MATERIAL", precoBase: 220, bioma: "TODOS" },
  { id: "material-escama", nome: "Escama Reforçada", descricao: "Escama grossa que vira telha. Não pergunte como.", raridade: "RARO", tipo: "MATERIAL", precoBase: 175, bioma: "TODOS" },
  { id: "material-ambar", nome: "Âmbar do Lago", descricao: "Dourado, morno e com um inseto dentro. Charmoso.", raridade: "RARO", tipo: "MATERIAL", precoBase: 260, bioma: "Vulcanico" },
  { id: "material-osso", nome: "Osso Marinho", descricao: "De algum peixe enorme. Ótimo para vigas.", raridade: "RARO", tipo: "MATERIAL", precoBase: 240, bioma: "Gelo" },
  { id: "material-vidro-marinho", nome: "Vidro Marinho", descricao: "Arredondado pelo mar, verde como garrafa antiga.", raridade: "EPICO", tipo: "MATERIAL", precoBase: 460, bioma: "TODOS" },
], "/sprites/material.svg");

/* ------------------------------------------------------------------ */
/* LOJA (varas, iscas, skins, decorações)                              */
/* ------------------------------------------------------------------ */
const loja: SeedItem[] = [
  { id: "vara-bambu", nome: "Vara de Bambu", descricao: "Sua primeira vara. 90s por tentativa.", raridade: "COMUM", tipo: "VARA", precoBase: 0, spriteUrl: "/sprites/rod.svg" },
  { id: "vara-fibra", nome: "Vara de Fibra", descricao: "60s por tentativa. Mais rápida, mesma sorte.", raridade: "COMUM", tipo: "VARA", precoBase: 350, spriteUrl: "/sprites/rod.svg" },
  { id: "vara-carbono", nome: "Vara de Carbono", descricao: "42s por tentativa. Leve como promessa.", raridade: "RARO", tipo: "VARA", precoBase: 1500, spriteUrl: "/sprites/rod.svg" },
  { id: "vara-cristal", nome: "Vara de Cristal", descricao: "30s por tentativa. Brilha no fundo do lago.", raridade: "EPICO", tipo: "VARA", precoBase: 6000, spriteUrl: "/sprites/rod.svg" },
  { id: "vara-lendaria", nome: "Vara do Velho Pescador", descricao: "22s por tentativa. Relíquia de família.", raridade: "LENDARIO", tipo: "VARA", precoBase: 25000, spriteUrl: "/sprites/rod.svg" },
  { id: "isca-brilhante", nome: "Isca Brilhante", descricao: "+15% Raro durante uma sessão de pesca.", raridade: "COMUM", tipo: "ISCA", precoBase: 400, spriteUrl: "/sprites/bait.svg" },
  { id: "isca-lendaria", nome: "Isca do Fundo", descricao: "+25% Tesouro durante uma sessão. Cheira mal e funciona.", raridade: "RARO", tipo: "ISCA", precoBase: 950, spriteUrl: "/sprites/bait.svg" },
  { id: "isca-doce", nome: "Isca Doce", descricao: "+8% Raro. Peixes com dente doce adoram.", raridade: "COMUM", tipo: "ISCA", precoBase: 220, spriteUrl: "/sprites/bait.svg" },
  { id: "skin-dourado", nome: "Skin: Escamas de Ouro", descricao: "Aparência dourada com partículas. Zero vantagem.", raridade: "EPICO", tipo: "SKIN", precoBase: 2500, spriteUrl: "/sprites/avatar.svg" },
  { id: "skin-espirito", nome: "Skin: Espírito do Lago", descricao: "Aura azul com bolhas. Zero vantagem.", raridade: "EPICO", tipo: "SKIN", precoBase: 4200, spriteUrl: "/sprites/avatar.svg" },
  { id: "skin-folhas", nome: "Skin: Guardião da Floresta", descricao: "Folhas flutuantes. Zero vantagem.", raridade: "RARO", tipo: "SKIN", precoBase: 3800, spriteUrl: "/sprites/avatar.svg" },
  { id: "skin-estelar", nome: "Skin: Noite Estelar", descricao: "Estrelinhas ao redor. Zero vantagem.", raridade: "LENDARIO", tipo: "SKIN", precoBase: 6800, spriteUrl: "/sprites/avatar.svg" },
  { id: "skin-brasa", nome: "Skin: Brasa Vulcânica", descricao: "Fagulhas subindo. Zero vantagem.", raridade: "LENDARIO", tipo: "SKIN", precoBase: 6800, spriteUrl: "/sprites/avatar.svg" },
  { id: "decor-lanterna", nome: "Lanterna de Deck", descricao: "Decoração: uma luz quente na beira do lago.", raridade: "COMUM", tipo: "DECORACAO", precoBase: 800, spriteUrl: "/sprites/decor.svg" },
  { id: "decor-ponte", nome: "Ponte de Madeira", descricao: "Decoração: uma pontezinha charmosa.", raridade: "RARO", tipo: "DECORACAO", precoBase: 2000, spriteUrl: "/sprites/decor.svg" },
  { id: "decor-estatua", nome: "Estátua do Pescador", descricao: "Decoração: homenagem a você mesmo.", raridade: "EPICO", tipo: "DECORACAO", precoBase: 5000, spriteUrl: "/sprites/decor.svg" },
];

/* ------------------------------------------------------------------ */
/* COMIDAS (produzidas na fornalha)                                    */
/* ------------------------------------------------------------------ */
const comidas: SeedItem[] = withSprite(
  [
    {
      id: "peixe-assado",
      nome: "Peixe Assado",
      descricao: "Dourado na fornalha da casinha. Recupera fome e um pouco de vida.",
      raridade: "COMUM",
      tipo: "COMIDA",
      precoBase: 45,
      bioma: "TODOS",
    },
  ],
  "/sprites/fish.svg",
);

const todosOsItens = [...peixes, ...tesouros, ...materiais, ...loja, ...comidas];

const conquistas = [
  { id: "pescarias-100", nome: "Cem Redes", descricao: "Complete 100 pescarias (100 tentativas coletadas).", condicao: "100 tentativas coletadas", recompensaPerolas: 5 },
  { id: "tesouro-1", nome: "Caçador de Relíquias", descricao: "Encontre seu primeiro tesouro estilo Minecraft.", condicao: "1 item do tipo TESOURO", recompensaPerolas: 4 },
  { id: "streak-7", nome: "Sete Sóis", descricao: "Pesque por 7 dias seguidos.", condicao: "streakDays >= 7", recompensaPerolas: 10 },
  { id: "venda-10x", nome: "Olho para Negócio", descricao: "Venda um peixe por 10x o preço base de um peixe comum.", condicao: "venda >= 10x preço base comum", recompensaPerolas: 6 },
  { id: "visitas-10", nome: "Bom Vizinho", descricao: "Visite 10 lagos de outros jogadores.", condicao: "10 visitas realizadas", recompensaPerolas: 5 },
  { id: "coletivo-1", nome: "Festa no Lago", descricao: "Participe de um lago coletivo.", condicao: "1 participação em lago coletivo", recompensaPerolas: 4 },
  { id: "mitico-1", nome: "Lenda das Águas", descricao: "Pesque um item mítico.", condicao: "1 item MITICO", recompensaPerolas: 15 },
  { id: "nivel-10", nome: "Pescador Experiente", descricao: "Alcance o nível 10.", condicao: "level >= 10", recompensaPerolas: 8 },
];

async function main() {
  console.log("🎣 Seed do Fishy iniciando...");

  for (const item of todosOsItens) {
    await prisma.item.upsert({
      where: { id: item.id },
      update: {
        nome: item.nome,
        descricao: item.descricao,
        raridade: item.raridade,
        tipo: item.tipo,
        precoBase: item.precoBase,
        bioma: item.bioma ?? "TODOS",
        spriteUrl: item.spriteUrl,
      },
      create: {
        id: item.id,
        nome: item.nome,
        descricao: item.descricao,
        raridade: item.raridade,
        tipo: item.tipo,
        precoBase: item.precoBase,
        bioma: item.bioma ?? "TODOS",
        spriteUrl: item.spriteUrl,
      },
    });
  }
  console.log(`  ✓ ${peixes.length} peixes, ${tesouros.length} tesouros, ${materiais.length} materiais`);

  for (const item of todosOsItens) {
    await prisma.marketPrice.upsert({
      where: { itemId: item.id },
      update: {},
      create: {
        itemId: item.id,
        precoAtual: item.precoBase,
        oferta24h: 20,
        demanda24h: 20,
      },
    });
  }
  console.log(`  ✓ ${todosOsItens.length} preços de mercado`);

  for (const conquista of conquistas) {
    await prisma.achievement.upsert({
      where: { id: conquista.id },
      update: { nome: conquista.nome, descricao: conquista.descricao, condicao: conquista.condicao },
      create: conquista,
    });
  }
  console.log(`  ✓ ${conquistas.length} conquistas`);

  await prisma.economyState.upsert({
    where: { id: "global" },
    update: {},
    create: { id: "global" },
  });

  const lagoAberto = await prisma.collectiveLake.findFirst({ where: { status: "ABERTO" } });
  if (!lagoAberto) {
    await prisma.collectiveLake.create({
      data: {
        nome: "Lago do Kraken",
        bioma: "Floresta",
        vagasMax: 50,
        status: "ABERTO",
        buffAtual: "Águas calmas — reúna 5 pescadores para o primeiro bônus",
        endsAt: new Date(Date.now() + 48 * 3600 * 1000),
      },
    });
    console.log("  ✓ Lago Coletivo: Lago do Kraken (48h)");
  }

  console.log("✅ Seed concluído.");
}

main()
  .catch((error) => {
    console.error("❌ Seed falhou:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
