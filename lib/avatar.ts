export type Look = {
  skin: number;
  hair: number;
  shirt: number;
  pants: number;
  shoes: number;
  style: "short" | "long" | "cap" | "bangs";
};

export const SKIN_TONES = ["#f7cba9", "#eab68f", "#d79a6c", "#b97b4e", "#8d5a35", "#5f3a22"];

export const HAIR_COLORS = [
  "#2a1b12",
  "#54331a",
  "#8a5a2b",
  "#c78f3f",
  "#e3c57e",
  "#a83a2c",
  "#4b2f4a",
  "#d8d8d8",
];

export const SHIRT_COLORS = [
  "#e2484c",
  "#f3a52a",
  "#3aa3e3",
  "#2fa36b",
  "#7a5cf0",
  "#e96bb0",
  "#f4f0e4",
  "#2b3a4a",
];

export const PANTS_COLORS = ["#2f3b52", "#3d4a5c", "#6b4a2f", "#232a33", "#4a6b8a", "#787d85"];

export const SHOE_COLORS = ["#2b2b2b", "#4a3320", "#e8e8e8", "#7a2b2b", "#2b4a7a", "#5b5b5b"];

/** Gera um "look" estável a partir do nick (mesmo nick = mesmo avatar). */
export function lookFromUsername(username: string): Look {
  let h = 2166136261;
  for (let i = 0; i < username.length; i++) {
    h ^= username.toLowerCase().charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const next = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return Math.abs(h);
  };
  const styles: Look["style"][] = ["short", "long", "cap", "bangs"];
  return {
    skin: next() % SKIN_TONES.length,
    hair: next() % HAIR_COLORS.length,
    shirt: next() % SHIRT_COLORS.length,
    pants: next() % PANTS_COLORS.length,
    shoes: next() % SHOE_COLORS.length,
    style: styles[next() % styles.length],
  };
}

export function lookColors(look: Look) {
  return {
    skin: SKIN_TONES[look.skin % SKIN_TONES.length] ?? SKIN_TONES[0],
    hair: HAIR_COLORS[look.hair % HAIR_COLORS.length] ?? HAIR_COLORS[0],
    shirt: SHIRT_COLORS[look.shirt % SHIRT_COLORS.length] ?? SHIRT_COLORS[0],
    pants: PANTS_COLORS[look.pants % PANTS_COLORS.length] ?? PANTS_COLORS[0],
    shoes: SHOE_COLORS[look.shoes % SHOE_COLORS.length] ?? SHOE_COLORS[0],
    style: look.style ?? "short",
  };
}
