import rawFigureData from "@/public/bobba/avatar/figuredata.json";

export type PartType = "hd" | "hr" | "ch" | "lg" | "sh" | "ha" | "he" | "fa" | "ca";

export type SetDef = { id: number; label: string; style: string };

type FigureDataType = {
  version: number;
  canvas: { width: number; height: number; headOnly: string };
  directions: number;
  actions: string[];
  gender: Record<"male" | "female", { hd: number }>;
  skinTones: Record<string, string>;
  palettes: Record<PartType, string[]>;
  specialColors: Partial<Record<PartType, Record<string, string>>>;
  sets: Record<PartType, SetDef[]>;
  defaults: Record<"male" | "female", string>;
};

export const FIGURE_DATA = rawFigureData as unknown as FigureDataType;

export type FigurePart = { type: PartType; setId: number; colorId: number };

/** Ordem canônica da figure string, igual à do cliente Habbo. */
export const PART_ORDER: PartType[] = ["hd", "hr", "ha", "he", "fa", "ch", "lg", "sh", "ca"];

export const REQUIRED_PARTS: PartType[] = ["hd", "hr", "ch", "lg", "sh", "fa"];

export type Figure = Partial<Record<PartType, FigurePart>>;

export const DEFAULT_FIGURE = FIGURE_DATA.defaults.male;

const partTypes = new Set<PartType>(PART_ORDER);

export function defaultFigureOf(gender: "male" | "female"): string {
  return FIGURE_DATA.defaults[gender];
}

export function figureGender(figure: string | Figure): "male" | "female" {
  const parts = typeof figure === "string" ? parseFigure(figure) : figure;
  return parts.hd?.setId === FIGURE_DATA.gender.female.hd ? "female" : "male";
}

export function partsOf(figure: string): Figure {
  return parseFigure(figure);
}

/** `hd-180-1.ch-255-66` -> Figure */
export function parseFigure(value: string): Figure {
  const figure: Figure = {};
  if (typeof value !== "string") return figure;
  for (const chunk of value.split(".")) {
    const [typeRaw, setRaw, colorRaw] = chunk.split("-");
    const type = typeRaw as PartType;
    if (!partTypes.has(type)) continue;
    const setId = Number(setRaw);
    const colorId = Number(colorRaw);
    if (!Number.isFinite(setId)) continue;
    figure[type] = {
      type,
      setId: Math.trunc(setId),
      colorId: Number.isFinite(colorId) ? Math.trunc(colorId) : 1,
    };
  }
  return figure;
}

export function serializeFigure(figure: Figure): string {
  const out: string[] = [];
  for (const type of PART_ORDER) {
    const part = figure[type];
    if (!part) continue;
    out.push(`${type}-${part.setId}-${part.colorId}`);
  }
  return out.join(".");
}

export function setDef(type: PartType, setId: number): SetDef | undefined {
  return FIGURE_DATA.sets[type]?.find((set) => set.id === setId);
}

/** Completa partes ausentes/inválidas com o conjunto padrão, devolvendo string canônica. */
export function normalizeFigure(value: unknown, fallback = DEFAULT_FIGURE): string {
  const source = typeof value === "string" && value.trim() ? parseFigure(value.trim()) : parseFigure(fallback);
  const fallbackParts = parseFigure(fallback);
  const figure: Figure = {};

  for (const type of PART_ORDER) {
    const candidate = source[type] ?? fallbackParts[type];
    const sets = FIGURE_DATA.sets[type];
    const set = candidate ? setDef(type, candidate.setId) : undefined;
    const pickedSet = set ?? sets[0];
    const colorId =
      candidate && Number.isInteger(candidate.colorId) && candidate.colorId > 0 && candidate.colorId <= 99
        ? candidate.colorId
        : 1;
    figure[type] = { type, setId: pickedSet.id, colorId };
  }

  return serializeFigure(figure);
}

/** Cor final de uma parte (ids especiais do Habbo + paleta do figuredata). */
export function colorOf(type: PartType, colorId: number): string {
  if (type === "hd") {
    const tone = FIGURE_DATA.skinTones[String(colorId)] ?? FIGURE_DATA.skinTones["1"];
    return tone;
  }
  const special = FIGURE_DATA.specialColors[type]?.[String(colorId)];
  if (special) return special;
  const palette = FIGURE_DATA.palettes[type];
  if (!palette?.length) return "#888888";
  const index = ((Math.trunc(colorId) - 1) % palette.length + palette.length) % palette.length;
  return palette[index];
}

export function styleOf(type: PartType, figure: Figure): string {
  const part = figure[type];
  return setDef(type, part?.setId ?? -1)?.style ?? FIGURE_DATA.sets[type][0].style;
}

export function withPart(figure: string, type: PartType, patch: Partial<FigurePart>): string {
  const parts = parseFigure(figure);
  const current = parts[type] ?? parseFigure(DEFAULT_FIGURE)[type];
  const sets = FIGURE_DATA.sets[type];
  const setId = patch.setId ?? current?.setId ?? sets[0].id;
  const colorId = patch.colorId ?? current?.colorId ?? 1;
  return normalizeFigure(serializeFigure({ ...parts, [type]: { type, setId, colorId } }));
}

/** Figure determinística a partir do nick (usada no cadastro). */
export function figureFromUsername(username: string): string {
  let h = 2166136261;
  for (let i = 0; i < username.length; i++) {
    h ^= username.toLowerCase().charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const next = (max: number) => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return Math.abs(h) % max;
  };

  const gender: "male" | "female" = next(2) === 0 ? "male" : "female";
  const pickSet = (type: PartType) => FIGURE_DATA.sets[type][next(FIGURE_DATA.sets[type].length)].id;
  const pickColor = (type: PartType) => next(FIGURE_DATA.palettes[type].length - 1) + 1;

  const figure: Figure = {
    hd: { type: "hd", setId: FIGURE_DATA.gender[gender].hd, colorId: next(5) + 1 },
    hr: { type: "hr", setId: pickSet("hr"), colorId: pickColor("hr") },
    ha: { type: "ha", setId: 0, colorId: 1 },
    he: { type: "he", setId: 0, colorId: 1 },
    fa: { type: "fa", setId: 1201 + next(4), colorId: 1 },
    ch: { type: "ch", setId: pickSet("ch"), colorId: pickColor("ch") },
    lg: { type: "lg", setId: pickSet("lg"), colorId: pickColor("lg") },
    sh: { type: "sh", setId: pickSet("sh"), colorId: pickColor("sh") },
    ca: { type: "ca", setId: 0, colorId: 1 },
  };

  return normalizeFigure(serializeFigure(figure));
}
