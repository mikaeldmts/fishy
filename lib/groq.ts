import Groq from "groq-sdk";
import type { Item } from "@prisma/client";
import { db } from "./db";

/**
 * Cliente Groq — usado SOMENTE para criatividade (textos).
 * Nunca calcula preço, loot, ranking ou qualquer regra de jogo.
 *
 * Regras:
 *  - GROQ_API_KEY só existe no backend (esta lib nunca é importada por client).
 *  - Cache obrigatório no Neon (tabela AiCache): o mesmo texto não é gerado 2x.
 *  - Se a Groq falhar/estourar limite, usa fallback local e o jogo continua.
 *  - Máximo 1 chamada por ação do usuário (throttle na rota /api/ai/generate).
 */

export const GROQ_MODELS = {
  criativo: "llama-3.3-70b-versatile",
  rapido: "llama-3.1-8b-instant",
} as const;

export type GroqTier = keyof typeof GROQ_MODELS;

let client: Groq | null = null;

function getClient(): Groq | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  if (!client) client = new Groq({ apiKey, timeout: 12_000, maxRetries: 0 });
  return client;
}

export interface GenerateOptions {
  /** chave de cache única (ex: "item:peixe-folha:descricao") */
  chave: string;
  tipo: string;
  prompt: string;
  sistema?: string;
  fallback: string;
  modelo?: GroqTier;
  maxTokens?: number;
  temperatura?: number;
}

export interface GenerateResult {
  texto: string;
  fonte: "cache" | "groq" | "fallback";
  modelo?: string;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("groq-timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

const SYSTEM_PT =
  "Você é o Velho Pescador, narrador de um jogo cozy de pesca em pixel art. Escreva em português do Brasil, com tom aconchegante, humor leve e no máximo 45 palavras. Nunca use markdown, emojis, listas ou aspas.";

/** Lê do cache, senão chama a Groq uma única vez, senão cai no fallback. */
export async function generateCached(options: GenerateOptions): Promise<GenerateResult> {
  const { chave, tipo, prompt, fallback, modelo = "rapido", maxTokens = 120, temperatura = 0.8 } = options;

  try {
    const cached = await db.aiCache.findUnique({ where: { chave } });
    if (cached?.texto) return { texto: cached.texto, fonte: "cache", modelo: cached.modelo ?? undefined };
  } catch {
    // cache indisponível: segue
  }

  const groq = getClient();
  if (!groq) return { texto: fallback, fonte: "fallback" };

  try {
    const completion = await withTimeout(
      groq.chat.completions.create({
        model: GROQ_MODELS[modelo],
        temperature: temperatura,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: options.sistema ?? SYSTEM_PT },
          { role: "user", content: prompt },
        ],
      }),
      12_000,
    );

    const texto = completion.choices[0]?.message?.content?.trim().replace(/^"|"$/g, "");
    if (!texto) return { texto: fallback, fonte: "fallback" };

    try {
      await db.aiCache.upsert({
        where: { chave },
        update: { texto, modelo: GROQ_MODELS[modelo] },
        create: { chave, tipo, texto, modelo: GROQ_MODELS[modelo] },
      });
    } catch (error) {
      console.error("[groq-cache]", error);
    }

    return { texto, fonte: "groq", modelo: GROQ_MODELS[modelo] };
  } catch (error) {
    console.error("[groq]", error instanceof Error ? error.message : error);
    return { texto: fallback, fonte: "fallback" };
  }
}

/** Fallback determinístico para descrição de item. */
export function fallbackItemDescription(item: Pick<Item, "nome" | "raridade" | "tipo" | "bioma">): string {
  const raridade = item.raridade.toLowerCase();
  const local = item.bioma === "TODOS" ? "em qualquer lago" : `no bioma ${item.bioma}`;
  switch (item.tipo) {
    case "TESOURO":
      return `Um achado ${raridade} resgatado do fundo ${local}. ${item.nome} ainda guarda a história de quem o perdeu.`;
    case "MATERIAL":
      return `${item.nome} de qualidade ${raridade}, encontrado ${local}. Serve para deixar sua casinha mais bonita e firme.`;
    case "VARA":
      return `${item.nome}: pesca mais rápida, sem mexer na sua sorte.`;
    case "ISCA":
      return `${item.nome}: atrai cardumes por algum tempo. O efeito é temporário, como todo bom segredo de pescador.`;
    default:
      return `Um ${item.nome.toLowerCase()} ${raridade} ${local}. Bonito na rede e melhor ainda na sopa.`;
  }
}

export function fallbackEventText(lakeName: string, membros: number): string {
  const opcoes = [
    `Uma neblina dourada desce sobre o ${lakeName}. ${membros} pescadores juram ter visto escamas brilhando fundo.`,
    `O ${lakeName} soluça água morna e o cardume dourado aparece. Hoje a rede volta cheia, dizem os antigos.`,
    `Tempestade misteriosa no ${lakeName}! Raios iluminam o Kraken Bebê brincando entre as ondas.`,
  ];
  return opcoes[membros % opcoes.length];
}

/** Textos do NPC Velho Pescador (com cache por contexto). */
export async function npcLine(contexto: string): Promise<GenerateResult> {
  return generateCached({
    chave: `npc:${contexto}`,
    tipo: "npc",
    modelo: "rapido",
    prompt: `O Velho Pescador dá uma dica curta para um jogador no contexto "${contexto}" do jogo Fishy (pesca idle, lago, tesouros). Uma frase, no máximo 30 palavras.`,
    fallback:
      "O Velho Pescador coça a barba: “Paciência, filho. Peixe grande não tem pressa e nem relógio.”",
  });
}
