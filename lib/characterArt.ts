import { getCharacter, getSkin, type CharacterDef, type SkinDef } from "./characters";

/**
 * Arte vetorial dos pescadores.
 *
 * Diferente do sprite de blocos antigo, cada personagem é montado em camadas
 * (capa, armadura, cabelo, rosto, arma e efeitos da skin) com gradientes e
 * curvas, no estilo dos RPGs de ação 2D. O SVG é renderizado com antialias no
 * canvas do Phaser e reaproveitado nos retratos da interface.
 */

interface Palette {
  outfit: string;
  outfitDark: string;
  trim: string;
  trimDark: string;
  hair: string;
  skin: string;
  skinHi: string;
  skinShade: string;
  metal: string;
  metalDark: string;
  accent: string;
  aura: string;
  cape: string;
  capeDark: string;
  boot: string;
  wood: string;
  woodDark: string;
  eye: string;
  /** sufixo único para os ids de gradiente */
  uidPl: string;
}

const SKIN_PALETTES: Record<
  string,
  Partial<Palette> & { hair?: string }
> = {
  clasico: {},
  dourado: {
    outfit: "#f7cf62",
    outfitDark: "#b98a22",
    trim: "#fff6d0",
    trimDark: "#d9a83a",
    hair: "#ffe08a",
    metal: "#e2b13c",
    metalDark: "#8a6314",
    aura: "#f7cf62",
    cape: "#e2b13c",
    capeDark: "#8a6314",
  },
  espirito: {
    outfit: "#8fe4f0",
    outfitDark: "#2b93ab",
    trim: "#eafcff",
    trimDark: "#74d3e3",
    hair: "#eafcff",
    metal: "#a5e6f0",
    metalDark: "#1f7188",
    aura: "#74d3e3",
    cape: "#45b8cd",
    capeDark: "#1a5668",
  },
  folhas: {
    outfit: "#7cbf6a",
    outfitDark: "#356b2e",
    trim: "#e6f7d8",
    trimDark: "#58a04c",
    hair: "#7c9a4a",
    metal: "#a8db95",
    metalDark: "#3f7a37",
    aura: "#a8db95",
    cape: "#3f7a37",
    capeDark: "#264d20",
  },
  estelar: {
    outfit: "#8a6bd9",
    outfitDark: "#3f2a82",
    trim: "#e6ddff",
    trimDark: "#6d4fbc",
    hair: "#d9d0ff",
    metal: "#c7b6f5",
    metalDark: "#4a2f8f",
    aura: "#a58ae8",
    cape: "#4a2f8f",
    capeDark: "#241a4d",
  },
  brasa: {
    outfit: "#ef7d5b",
    outfitDark: "#7d2a14",
    trim: "#ffd9b8",
    trimDark: "#d45f3c",
    hair: "#6b2b1c",
    metal: "#f79a76",
    metalDark: "#8a2f18",
    aura: "#f79a76",
    cape: "#8a2f18",
    capeDark: "#3d1208",
  },
};

const CHARACTER_BASE: Record<
  string,
  Pick<Palette, "outfit" | "outfitDark" | "trim" | "trimDark" | "hair" | "cape" | "capeDark" | "eye" | "aura">
> = {
  lira: {
    outfit: "#7cbf6a",
    outfitDark: "#3f7a37",
    trim: "#f7cf62",
    trimDark: "#b98a22",
    hair: "#e3c184",
    cape: "#3f7a37",
    capeDark: "#24491f",
    eye: "#4f8a3d",
    aura: "#a8db95",
  },
  ronan: {
    outfit: "#8a6bd9",
    outfitDark: "#4b3490",
    trim: "#c7b6f5",
    trimDark: "#6d4fbc",
    hair: "#3f4a55",
    cape: "#4b3490",
    capeDark: "#2a1d55",
    eye: "#8a6bd9",
    aura: "#a58ae8",
  },
  amy: {
    outfit: "#ef7d5b",
    outfitDark: "#b34a2c",
    trim: "#ffe08a",
    trimDark: "#d9a83a",
    hair: "#6b4429",
    cape: "#d45f3c",
    capeDark: "#7d2a14",
    eye: "#b9721f",
    aura: "#ffb08a",
  },
  dio: {
    outfit: "#45b8cd",
    outfitDark: "#1f7188",
    trim: "#a5e6f0",
    trimDark: "#2b93ab",
    hair: "#d7f4f9",
    cape: "#1f7188",
    capeDark: "#0d3d4d",
    eye: "#2b93ab",
    aura: "#a5e6f0",
  },
};

function clamp(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function shift(hex: string, amount: number) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  const r = clamp(((num >> 16) & 255) + amount * 255);
  const g = clamp(((num >> 8) & 255) + amount * 255);
  const b = clamp((num & 255) + amount * 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

const lighten = (hex: string, amount = 0.25) => shift(hex, amount);
const darken = (hex: string, amount = 0.22) => shift(hex, -amount);

function paletteFor(character: CharacterDef, skin: SkinDef): Palette {
  const base = CHARACTER_BASE[character.id] ?? CHARACTER_BASE.lira;
  const override = SKIN_PALETTES[skin.id] ?? {};
  return {
    outfit: override.outfit ?? base.outfit,
    outfitDark: override.outfitDark ?? base.outfitDark,
    trim: override.trim ?? base.trim,
    trimDark: override.trimDark ?? base.trimDark,
    hair: override.hair ?? base.hair,
    cape: override.cape ?? base.cape,
    capeDark: override.capeDark ?? base.capeDark,
    aura: override.aura ?? base.aura,
    eye: base.eye,
    skin: "#f6dfc1",
    skinHi: "#ffeed6",
    skinShade: "#d9b492",
    metal: override.metal ?? "#c3ced8",
    metalDark: override.metalDark ?? "#5c6773",
    accent: override.trimDark ?? base.trimDark,
    boot: darken(override.outfitDark ?? base.outfitDark, 0.12),
    wood: "#a8724c",
    woodDark: "#4d2f1c",
    uidPl: `${character.id}-${skin.id}`,
  };
}

function defs(p: Palette, uid: string) {
  return `<defs>
    <linearGradient id="o-${uid}" x1="0.1" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="${lighten(p.outfit, 0.24)}"/>
      <stop offset="0.45" stop-color="${p.outfit}"/>
      <stop offset="1" stop-color="${p.outfitDark}"/>
    </linearGradient>
    <linearGradient id="h-${uid}" x1="0.2" y1="0" x2="0.8" y2="1">
      <stop offset="0" stop-color="${lighten(p.hair, 0.34)}"/>
      <stop offset="0.5" stop-color="${p.hair}"/>
      <stop offset="1" stop-color="${darken(p.hair, 0.3)}"/>
    </linearGradient>
    <linearGradient id="s-${uid}" x1="0.3" y1="0" x2="0.7" y2="1">
      <stop offset="0" stop-color="${p.skinHi}"/>
      <stop offset="0.65" stop-color="${p.skin}"/>
      <stop offset="1" stop-color="${p.skinShade}"/>
    </linearGradient>
    <linearGradient id="m-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${lighten(p.metal, 0.5)}"/>
      <stop offset="0.45" stop-color="${p.metal}"/>
      <stop offset="1" stop-color="${p.metalDark}"/>
    </linearGradient>
    <linearGradient id="c-${uid}" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0" stop-color="${lighten(p.cape, 0.12)}"/>
      <stop offset="0.55" stop-color="${p.cape}"/>
      <stop offset="1" stop-color="${p.capeDark}"/>
    </linearGradient>
    <radialGradient id="a-${uid}" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="${p.aura}" stop-opacity="0.42"/>
      <stop offset="0.55" stop-color="${p.aura}" stop-opacity="0.14"/>
      <stop offset="1" stop-color="${p.aura}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="w-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${lighten(p.wood, 0.3)}"/>
      <stop offset="1" stop-color="${p.woodDark}"/>
    </linearGradient>
  </defs>`;
}

/* ------------------------------------------------------------------ */
/* partes compartilhadas                                              */
/* ------------------------------------------------------------------ */

function shadow() {
  return `<ellipse cx="120" cy="316" rx="58" ry="11" fill="#08161d" opacity="0.42"/>
  <ellipse cx="120" cy="315" rx="34" ry="6" fill="#08161d" opacity="0.32"/>`;
}

function legs(p: Palette) {
  const seam = `<path d="M120 214 v76" stroke="${darken(p.outfitDark, 0.2)}" stroke-width="2" opacity=".45"/>`;
  return `
  <path d="M103 206 C99 240 98 268 100 292 L117 292 C118 266 118 240 117 206 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.3)}" stroke-width="2"/>
  <path d="M123 206 C122 240 122 266 123 292 L140 292 C142 268 141 240 137 206 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.3)}" stroke-width="2"/>
  ${seam}
  <path d="M97 286 h21 v12 q0 8 -7 8 h-10 q-6 0 -6 -8 z" fill="${p.boot}" stroke="${darken(p.boot, 0.35)}" stroke-width="2"/>
  <path d="M122 286 h21 q6 0 6 8 v4 q0 8 -6 8 h-10 q-7 0 -7 -8 z" fill="${p.boot}" stroke="${darken(p.boot, 0.35)}" stroke-width="2"/>
  <path d="M96 300 h23 M121 300 h23" stroke="${lighten(p.boot, 0.22)}" stroke-width="2.5" opacity=".7"/>
  <path d="M100 280 h16 M124 280 h16" stroke="${p.trim}" stroke-width="3" opacity=".8"/>`;
}

function eyes(p: Palette) {
  return `
  <g stroke-linecap="round">
    <ellipse cx="110" cy="98" rx="7.6" ry="9" fill="#fffaf1"/>
    <ellipse cx="130" cy="98" rx="7.6" ry="9" fill="#fffaf1"/>
    <ellipse cx="111" cy="99" rx="5.1" ry="6.3" fill="${p.eye}"/>
    <ellipse cx="129" cy="99" rx="5.1" ry="6.3" fill="${p.eye}"/>
    <ellipse cx="111" cy="100.5" rx="2.5" ry="3.4" fill="#131c25"/>
    <ellipse cx="129" cy="100.5" rx="2.5" ry="3.4" fill="#131c25"/>
    <circle cx="108.8" cy="95.6" r="2" fill="#ffffff"/>
    <circle cx="126.8" cy="95.6" r="2" fill="#ffffff"/>
    <path d="M102.4 92.4 q7.4 -6.4 15.2 -1.6" fill="none" stroke="#2a1a10" stroke-width="2.6"/>
    <path d="M122.4 90.8 q7.8 -4.8 15.2 1.6" fill="none" stroke="#2a1a10" stroke-width="2.6"/>
    <path d="M103 89 q7 -4 13 0" fill="none" stroke="${darken(p.hair, 0.1)}" stroke-width="2.6" opacity=".85"/>
    <path d="M124 89 q7 -4 13 0" fill="none" stroke="${darken(p.hair, 0.1)}" stroke-width="2.6" opacity=".85"/>
  </g>`;
}

function face(p: Palette) {
  return `
  <ellipse cx="120" cy="103" rx="8" ry="4" fill="${p.aura}" opacity=".12"/>
  <ellipse cx="101" cy="98" rx="4.2" ry="7.6" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.15)}" stroke-width="1.6"/>
  <ellipse cx="139" cy="98" rx="4.2" ry="7.6" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.15)}" stroke-width="1.6"/>
  <path d="M100 74 Q98 106 106 121 Q112 131 120 131 Q128 131 134 121 Q142 106 140 74 Q136 56 120 56 Q104 56 100 74 Z" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.22)}" stroke-width="1.8"/>
  <path d="M108 126 q12 5 24 0" fill="none" stroke="${p.skinShade}" stroke-width="2" opacity=".55"/>
  ${eyes(p)}
  <path d="M118 111 q2 2 4 0" fill="none" stroke="${p.skinShade}" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M114 119 q6 4 12 0" fill="none" stroke="#b5635c" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="104" cy="110" rx="5" ry="3" fill="#e58f7d" opacity=".28"/>
  <ellipse cx="136" cy="110" rx="5" ry="3" fill="#e58f7d" opacity=".28"/>`;
}

function neck(p: Palette) {
  return `<path d="M112 118 h16 v14 q-8 6 -16 0 z" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.2)}" stroke-width="1.5"/>
  <ellipse cx="120" cy="133" rx="9" ry="4" fill="${darken(p.skinShade, 0.25)}" opacity=".4"/>`;
}

/* ------------------------------------------------------------------ */
/* personagens                                                        */
/* ------------------------------------------------------------------ */

function lira(p: Palette) {
  return `
  <path d="M95 128 C72 152 64 208 58 266 C84 256 104 252 120 252 C136 252 156 256 182 266 C176 208 168 152 145 128 Z" fill="url(#c-${p.uidPl})" opacity=".95"/>
  <path d="M120 132 L120 260" stroke="${p.capeDark}" stroke-width="3" opacity=".5"/>
  <g transform="translate(148 136) rotate(16)">
    <path d="M0 0 h18 v56 q-9 9 -18 0 z" fill="url(#w-${p.uidPl})" stroke="${p.woodDark}" stroke-width="2"/>
    <path d="M0 14 h18 M0 30 h18" stroke="${p.trimDark}" stroke-width="2" opacity=".7"/>
    <path d="M5 -12 L3 2 M9 -14 L9 2 M13 -12 L15 2" stroke="#f0dfb6" stroke-width="2"/>
    <path d="M3 -14 l3 -6 l3 6 z M9 -16 l3 -6 l3 6 z M15 -14 l3 -6 l3 6 z" fill="${p.trim}"/>
  </g>
  <path d="M100 62 C88 74 86 96 90 120 C92 136 96 146 100 148 C96 118 98 90 114 76 Z" fill="url(#h-${p.uidPl})"/>
  <path d="M138 62 C152 74 154 98 150 122 C148 138 144 148 140 150 C144 118 142 90 126 76 Z" fill="url(#h-${p.uidPl})"/>
  <path d="M146 106 C158 124 160 152 152 178 C148 190 142 198 136 202" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="12" stroke-linecap="round"/>
  <path d="M146 106 C158 124 160 152 152 178 C148 190 142 198 136 202" fill="none" stroke="${lighten(p.hair, 0.3)}" stroke-width="3" stroke-linecap="round" opacity=".5"/>
  <path d="M143 170 q10 2 9 10 q-2 8 -10 5" fill="none" stroke="${p.trim}" stroke-width="3"/>
  ${legs(p)}
  <path d="M93 135 Q120 124 147 135 L151 198 Q120 211 89 198 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.32)}" stroke-width="2.4"/>
  <path d="M95 141 Q120 131 145 141 L143 155 Q120 147 97 155 Z" fill="${p.trim}" opacity=".92"/>
  <path d="M97 143 L120 196 L143 143" fill="none" stroke="${p.trimDark}" stroke-width="4" opacity=".85"/>
  <path d="M89 196 h62 v12 q0 4 -4 4 h-54 q-4 0 -4 -4 z" fill="${darken(p.outfitDark, 0.18)}" stroke="${darken(p.outfitDark, 0.4)}" stroke-width="2"/>
  <rect x="113" y="195" width="14" height="14" rx="3" fill="${p.trim}" stroke="${p.trimDark}" stroke-width="2"/>
  <path d="M90 208 L87 246 Q120 260 153 246 L150 208 Q120 220 90 208 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.32)}" stroke-width="2"/>
  <path d="M96 216 q24 8 48 0" fill="none" stroke="${p.trim}" stroke-width="2.4" opacity=".75"/>
  <path d="M93 146 C84 158 79 172 77 186" fill="none" stroke="url(#o-${p.uidPl})" stroke-width="14" stroke-linecap="round"/>
  <path d="M77 184 C75 196 73 206 72 214" fill="none" stroke="${p.woodDark}" stroke-width="11" stroke-linecap="round"/>
  <path d="M77 184 C75 196 73 206 72 214" fill="none" stroke="${p.trimDark}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
  <path d="M148 146 C157 158 162 178 164 200" fill="none" stroke="url(#o-${p.uidPl})" stroke-width="14" stroke-linecap="round"/>
  <path d="M162 198 C165 204 166 208 167 212" fill="none" stroke="${p.woodDark}" stroke-width="10" stroke-linecap="round"/>
  <path d="M79 188 h12 M77 196 h11 M158 192 h12 M160 200 h11" stroke="${p.trim}" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="71" cy="221" r="7" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.2)}" stroke-width="1.5"/>
  <circle cx="167" cy="211" r="7" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.2)}" stroke-width="1.5"/>
  <path d="M86 140 q10 -6 18 2 l-4 12 q-9 2 -14 -4 z" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="1.6"/>
  <path d="M82 205 q8 4 16 0" fill="none" stroke="${p.woodDark}" stroke-width="2" opacity=".6"/>
  ${neck(p)}
  ${face(p)}
  <path d="M100 87 C96 62 108 52 120 52 C133 52 143 62 140 87 C136 70 130 64 124 74 C118 62 105 68 100 87 Z" fill="url(#h-${p.uidPl})" stroke="${darken(p.hair, 0.28)}" stroke-width="1.6"/>
  <path d="M104 84 q10 -8 22 -3" fill="none" stroke="${lighten(p.hair, 0.35)}" stroke-width="2.4" stroke-linecap="round" opacity=".65"/>
  <path d="M104 66 C110 58 128 56 136 66" fill="none" stroke="${lighten(p.hair, 0.35)}" stroke-width="3" stroke-linecap="round" opacity=".75"/>
  <path d="M139 92 q5 24 -2 42" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="9" stroke-linecap="round"/>
  <path d="M100 80 l-7 4" stroke="${p.trim}" stroke-width="2"/>
  <g stroke-linecap="round">
    <path d="M70 136 C40 178 40 272 70 306" fill="none" stroke="url(#w-${p.uidPl})" stroke-width="7"/>
    <path d="M70 138 C46 180 46 268 70 302" fill="none" stroke="${p.trim}" stroke-width="2.2" opacity=".75"/>
    <path d="M70 142 L70 302" stroke="#f5ead2" stroke-width="1.4" opacity=".95"/>
    <path d="M62 210 q10 -14 20 0" fill="none" stroke="${p.woodDark}" stroke-width="6"/>
    <path d="M60 206 q10 -10 24 0" fill="none" stroke="${p.trimDark}" stroke-width="2" opacity=".7"/>
  </g>`;
}

function ronan(p: Palette) {
  return `
  <path d="M99 126 C70 152 58 214 52 276 L188 276 C182 214 170 152 141 126 Z" fill="url(#c-${p.uidPl})"/>
  <path d="M120 130 L120 274" stroke="${p.capeDark}" stroke-width="4" opacity=".55"/>
  <path d="M92 100 C88 116 90 132 97 140 L104 132 C98 118 98 108 102 98 Z" fill="url(#h-${p.uidPl})"/>
  <path d="M148 100 C152 116 150 132 143 140 L136 132 C142 118 142 108 138 98 Z" fill="url(#h-${p.uidPl})"/>
  <path d="M74 140 C50 166 44 224 44 278 L60 278 C62 226 66 176 86 152 Z" fill="url(#c-${p.uidPl})" opacity=".9"/>
  ${legs(p)}
  <path d="M92 134 Q120 123 148 134 L152 196 Q120 210 88 196 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.35)}" stroke-width="2.6"/>
  <path d="M96 137 Q120 128 144 137 L146 156 Q120 147 94 156 Z" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="2"/>
  <path d="M104 141 L120 152 L136 141" fill="none" stroke="${lighten(p.metal, 0.45)}" stroke-width="2" opacity=".9"/>
  <path d="M104 161 L120 184 L136 161" fill="none" stroke="${p.trim}" stroke-width="3" opacity=".85"/>
  <path d="M101 190 L120 199 L139 190 L146 250 L120 262 L94 250 Z" fill="${p.trimDark}" stroke="${darken(p.trimDark, 0.3)}" stroke-width="2"/>
  <path d="M108 196 L120 202 L132 196" fill="none" stroke="${lighten(p.trim, 0.3)}" stroke-width="2.4"/>
  <ellipse cx="86" cy="148" rx="17" ry="12" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="2.2"/>
  <ellipse cx="86" cy="144" rx="13" ry="6" fill="${lighten(p.metal, 0.3)}" opacity=".5"/>
  <path d="M72 150 q14 8 28 0" fill="none" stroke="${p.trim}" stroke-width="2"/>
  <ellipse cx="154" cy="148" rx="17" ry="12" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="2.2"/>
  <ellipse cx="154" cy="144" rx="13" ry="6" fill="${lighten(p.metal, 0.3)}" opacity=".5"/>
  <path d="M140 150 q14 8 28 0" fill="none" stroke="${p.trim}" stroke-width="2"/>
  <path d="M80 152 C68 166 62 194 62 214" fill="none" stroke="url(#m-${p.uidPl})" stroke-width="15" stroke-linecap="round"/>
  <path d="M160 152 C172 166 178 194 178 214" fill="none" stroke="url(#m-${p.uidPl})" stroke-width="15" stroke-linecap="round"/>
  <path d="M60 206 h14 M174 206 h14" stroke="${p.trim}" stroke-width="3"/>
  <circle cx="62" cy="220" r="8" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="2"/>
  <circle cx="178" cy="220" r="8" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="2"/>
  ${neck(p)}
  ${face(p)}
  <path d="M100 84 C97 60 108 52 120 52 C132 52 143 60 140 84 C136 72 131 66 126 72 L122 62 L117 73 L112 62 L108 72 C105 68 102 72 100 84 Z" fill="url(#h-${p.uidPl})" stroke="${darken(p.hair, 0.3)}" stroke-width="1.6"/>
  <path d="M106 76 q8 -8 16 -4" fill="none" stroke="${lighten(p.hair, 0.3)}" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
  <path d="M101 70 q19 -18 38 0" fill="none" stroke="${p.trim}" stroke-width="4"/>
  <path d="M139 72 q6 20 1 34" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="8" stroke-linecap="round"/>
  <path d="M104 148 l-6 82" stroke="${p.metalDark}" stroke-width="2" opacity=".4"/>
  <g transform="translate(172 0) rotate(4)">
    <path d="M-8 150 L8 150 L10 288 L0 304 L-10 288 Z" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="2.2"/>
    <path d="M0 158 L0 292" stroke="#ffffff" stroke-width="2.2" opacity=".5"/>
    <path d="M-8 150 L8 150" stroke="${lighten(p.metal, 0.6)}" stroke-width="2.5"/>
    <rect x="-26" y="138" width="52" height="12" rx="6" fill="${p.trim}" stroke="${p.trimDark}" stroke-width="2"/>
    <path d="M-26 138 q-8 -8 -2 -14 q6 4 8 14 z M26 138 q8 -8 2 -14 q-6 4 -8 14 z" fill="${p.trim}" opacity=".9"/>
    <rect x="-6" y="116" width="12" height="24" rx="4" fill="${p.wood}" stroke="${p.woodDark}" stroke-width="2"/>
    <circle cx="0" cy="110" r="8" fill="${p.trim}" stroke="${p.trimDark}" stroke-width="2"/>
    <circle cx="0" cy="110" r="3" fill="${p.metalDark}" opacity=".6"/>
  </g>`;
}

function amy(p: Palette) {
  return `
  <path d="M96 118 C76 132 66 150 62 172 C58 148 66 124 82 112 Z" fill="url(#h-${p.uidPl})"/>
  <path d="M144 118 C164 132 174 150 178 172 C182 148 174 124 158 112 Z" fill="url(#h-${p.uidPl})"/>
  <path d="M88 198 C74 226 64 260 60 290 C88 302 152 302 180 290 C176 260 166 226 152 198 Z" fill="url(#c-${p.uidPl})" stroke="${darken(p.capeDark, 0.3)}" stroke-width="2.2"/>
  <path d="M96 202 C88 230 84 256 82 282 C102 290 138 290 158 282 C156 256 152 230 144 202 Z" fill="url(#o-${p.uidPl})" opacity=".92"/>
  <path d="M120 206 L120 288" stroke="${p.trimDark}" stroke-width="2.5" opacity=".5"/>
  <path d="M82 264 q38 14 76 0" fill="none" stroke="${p.trim}" stroke-width="3" opacity=".85"/>
  <path d="M86 282 q34 12 68 0" fill="none" stroke="${p.trim}" stroke-width="2" opacity=".6"/>
  ${legs(p)}
  <path d="M97 134 Q120 124 143 134 L146 176 Q120 186 94 176 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.3)}" stroke-width="2.2"/>
  <path d="M97 134 Q120 146 143 134" fill="none" stroke="${p.trim}" stroke-width="3.5"/>
  <path d="M101 140 L120 158 L139 140" fill="none" stroke="${p.trim}" stroke-width="2" opacity=".7"/>
  <path d="M93 168 Q120 180 147 168 L150 186 Q120 198 90 186 Z" fill="${p.trim}" stroke="${p.trimDark}" stroke-width="2"/>
  <path d="M120 184 l-10 12 l10 8 l10 -8 z" fill="${p.outfit}" stroke="${p.trimDark}" stroke-width="1.5"/>
  <path d="M148 178 C160 184 168 198 170 214" fill="none" stroke="${p.trimDark}" stroke-width="6" stroke-linecap="round"/>
  <path d="M148 178 C160 182 174 190 184 204" fill="none" stroke="${p.trim}" stroke-width="4" stroke-linecap="round" opacity=".9"/>
  <path d="M94 150 C82 162 74 190 73 212" fill="none" stroke="url(#s-${p.uidPl})" stroke-width="10" stroke-linecap="round"/>
  <path d="M146 150 C158 160 164 184 166 204" fill="none" stroke="url(#s-${p.uidPl})" stroke-width="10" stroke-linecap="round"/>
  <path d="M74 192 q12 -2 12 6 M72 200 q12 -2 12 6" fill="none" stroke="${p.trim}" stroke-width="3"/>
  <path d="M162 188 q-12 0 -10 8 M164 196 q-12 0 -10 8" fill="none" stroke="${p.trim}" stroke-width="3"/>
  <circle cx="72" cy="216" r="6.5" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.2)}" stroke-width="1.5"/>
  <circle cx="166" cy="210" r="6.5" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.2)}" stroke-width="1.5"/>
  <circle cx="166" cy="210" r="16" fill="none" stroke="${p.trim}" stroke-width="5"/>
  <circle cx="166" cy="210" r="16" fill="none" stroke="${lighten(p.trim, 0.4)}" stroke-width="2"/>
  <circle cx="166" cy="210" r="9" fill="none" stroke="${p.trimDark}" stroke-width="2" opacity=".85"/>
  <path d="M166 194 v32 M150 210 h32" stroke="${p.trimDark}" stroke-width="2.4" opacity=".85"/>
  <path d="M155 199 l22 22 M177 199 l-22 22" stroke="${p.trim}" stroke-width="1.4" opacity=".7"/>
  ${neck(p)}
  ${face(p)}
  <path d="M98 87 C93 60 106 52 120 52 C134 52 147 60 142 87 C137 68 130 62 124 74 C118 61 104 67 98 87 Z" fill="url(#h-${p.uidPl})" stroke="${darken(p.hair, 0.28)}" stroke-width="1.6"/>
  <path d="M104 82 q10 -8 22 -3" fill="none" stroke="${lighten(p.hair, 0.3)}" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>
  <path d="M104 64 q16 -10 32 0" fill="none" stroke="${lighten(p.hair, 0.3)}" stroke-width="3" opacity=".7"/>
  <path d="M101 86 C96 108 96 130 100 146" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="8" stroke-linecap="round"/>
  <path d="M139 86 C144 108 144 130 140 146" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="8" stroke-linecap="round"/>
  <circle cx="100" cy="104" r="3" fill="${p.trim}"/>
  <circle cx="140" cy="104" r="3" fill="${p.trim}"/>
  <circle cx="101" cy="122" r="2.4" fill="${p.trim}"/>
  <circle cx="139" cy="122" r="2.4" fill="${p.trim}"/>`;
}

function dio(p: Palette) {
  return `
  <path d="M97 126 C74 144 64 192 58 248 C84 240 104 236 120 236 C136 236 156 240 182 248 C176 192 166 144 143 126 Z" fill="url(#c-${p.uidPl})" opacity=".55"/>
  <path d="M120 134 L120 240" stroke="${p.capeDark}" stroke-width="3" opacity=".4"/>
  <path d="M102 62 C90 76 88 102 94 124" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="10" stroke-linecap="round"/>
  <path d="M138 62 C152 76 154 104 148 128" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="10" stroke-linecap="round"/>
  <path d="M148 118 C166 136 172 170 166 200 C163 214 156 222 150 224" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="11" stroke-linecap="round"/>
  <path d="M148 118 C166 136 172 170 166 200 C163 214 156 222 150 224" fill="none" stroke="${lighten(p.hair, 0.3)}" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>
  <ellipse cx="150" cy="206" rx="7" ry="5" fill="${p.trim}" opacity=".9"/>
  ${legs(p)}
  <path d="M92 134 Q120 123 148 134 L166 262 Q120 280 74 262 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.34)}" stroke-width="2.6"/>
  <path d="M96 139 Q120 129 144 139 L146 153 Q120 145 94 153 Z" fill="${p.trim}" opacity=".9"/>
  <path d="M120 152 L120 268" stroke="${p.trimDark}" stroke-width="3" opacity=".55"/>
  <circle cx="120" cy="196" r="17" fill="#0d2a33" opacity=".55" stroke="${p.trim}" stroke-width="2"/>
  <path d="M112 196 q8 -12 16 0 q-8 12 -16 0 z" fill="${p.trim}" opacity=".9"/>
  <path d="M120 183 v26" stroke="${p.trim}" stroke-width="1.5" opacity=".7"/>
  <path d="M90 142 C68 150 58 186 62 224 C76 230 88 224 94 212 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.34)}" stroke-width="2.2"/>
  <path d="M150 142 C172 150 182 186 178 224 C164 230 152 224 146 212 Z" fill="url(#o-${p.uidPl})" stroke="${darken(p.outfitDark, 0.34)}" stroke-width="2.2"/>
  <path d="M62 214 q12 8 24 2 l-2 10 q-12 6 -24 -2 z" fill="${p.outfitDark}" stroke="${p.trimDark}" stroke-width="1.6"/>
  <path d="M178 214 q-12 8 -24 2 l2 10 q12 6 24 -2 z" fill="${p.outfitDark}" stroke="${p.trimDark}" stroke-width="1.6"/>
  <path d="M64 216 q10 10 22 4" fill="none" stroke="${p.trim}" stroke-width="2.4" opacity=".8"/>
  <path d="M176 216 q-10 10 -22 4" fill="none" stroke="${p.trim}" stroke-width="2.4" opacity=".8"/>
  <circle cx="68" cy="226" r="6.5" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.2)}" stroke-width="1.5"/>
  <circle cx="172" cy="226" r="6.5" fill="url(#s-${p.uidPl})" stroke="${darken(p.skinShade, 0.2)}" stroke-width="1.5"/>
  <path d="M96 254 q24 6 48 0" fill="none" stroke="${p.trim}" stroke-width="2" opacity=".55"/>
  <circle cx="72" cy="152" r="9" fill="${p.trim}" opacity=".35"/>
  <circle cx="72" cy="152" r="5" fill="${p.trim}" opacity=".85"/>
  <circle cx="72" cy="152" r="2" fill="#ffffff"/>
  ${neck(p)}
  ${face(p)}
  <path d="M99 84 C96 60 108 52 120 52 C134 52 145 60 141 86 C137 68 132 62 126 72 C120 59 105 66 99 84 Z" fill="url(#h-${p.uidPl})" stroke="${darken(p.hair, 0.26)}" stroke-width="1.6"/>
  <path d="M105 78 q10 -8 22 -3" fill="none" stroke="${lighten(p.hair, 0.3)}" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
  <path d="M127 58 C142 62 144 86 138 110" fill="none" stroke="url(#h-${p.uidPl})" stroke-width="7" stroke-linecap="round"/>
  <path d="M103 64 q17 -9 33 0" fill="none" stroke="${lighten(p.hair, 0.3)}" stroke-width="3" opacity=".7"/>
  <path d="M119 55 q3 -10 10 -12 q-2 9 -6 13" fill="${p.trim}" opacity=".9"/>
  <g transform="translate(204 0) rotate(4)">
    <path d="M0 116 L0 320" stroke="url(#w-${p.uidPl})" stroke-width="9" stroke-linecap="round"/>
    <path d="M0 108 L0 314" stroke="${lighten(p.trim, 0.2)}" stroke-width="2" opacity=".55"/>
    <path d="M-4 128 q-12 -4 -10 -14 M4 150 q10 4 8 14" fill="none" stroke="${p.trim}" stroke-width="2.4"/>
    <path d="M-10 112 q-16 -18 0 -38 q16 20 0 38 z" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="1.8"/>
    <circle cx="0" cy="96" r="12" fill="url(#m-${p.uidPl})" stroke="${p.metalDark}" stroke-width="2"/>
    <circle cx="0" cy="96" r="6" fill="${p.trim}" opacity=".95"/>
    <circle cx="-2.5" cy="93" r="2" fill="#ffffff" opacity=".85"/>
  </g>`;
}

/* ------------------------------------------------------------------ */
/* efeitos das skins                                                  */
/* ------------------------------------------------------------------ */

function sparkle(x: number, y: number, size: number, color: string, opacity = 0.9) {
  return `<path d="M${x} ${y - size} L${x + size * 0.28} ${y - size * 0.28} L${x + size} ${y} L${x + size * 0.28} ${y + size * 0.28} L${x} ${y + size} L${x - size * 0.28} ${y + size * 0.28} L${x - size} ${y} L${x - size * 0.28} ${y - size * 0.28} Z" fill="${color}" opacity="${opacity}"/>`;
}

function leaf(x: number, y: number, angle: number, size: number, color: string, opacity = 0.9) {
  return `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 0 C${size * 0.7} ${-size * 0.55} ${size * 1.4} ${size * 0.2} ${size * 1.7} ${size * 0.55} C${size * 1.1} ${size * 1.05} ${size * 0.35} ${size * 0.75} 0 0 Z" fill="${color}" opacity="${opacity}"/><path d="M0 0 L${size * 1.5} ${size * 0.55}" stroke="${darken(color, 0.3)}" stroke-width="1"/></g>`;
}

function skinFx(characterId: string, p: Palette, skin: SkinDef) {
  const base = skin.id;
  const common = `<ellipse cx="120" cy="150" rx="96" ry="152" fill="url(#a-${p.uidPl})"/>`;
  switch (base) {
    case "dourado":
      return `${common}
      <path d="M102 62 Q120 48 138 62 L134 68 Q120 58 106 68 Z" fill="${p.trim}" stroke="${p.metalDark}" stroke-width="2"/>
      <path d="M120 52 l4 7 l8 1 l-6 6 l2 8 l-8 -4 l-8 4 l2 -8 l-6 -6 l8 -1 z" fill="${p.trim}" stroke="${p.metalDark}" stroke-width="1.6"/>
      <path d="M92 128 q28 12 56 0" fill="none" stroke="${p.metal}" stroke-width="4" opacity=".9"/>
      ${sparkle(58, 96, 6, p.trim, 0.95)}
      ${sparkle(176, 132, 5, p.trim, 0.85)}
      ${sparkle(70, 214, 4, p.trim, 0.7)}
      ${sparkle(170, 252, 5, p.trim, 0.8)}
      ${sparkle(96, 268, 3.4, p.trim, 0.6)}`;
    case "espirito":
      return `${common}
      <path d="M76 268 q14 24 44 24 q30 0 44 -24 q-6 -8 -16 -6 q8 16 -4 22 q-8 4 -12 -6 q4 -12 -12 -14 q-16 2 -12 14 q-4 10 -12 6 q-12 -6 -4 -22 q-10 -2 -16 6 Z" fill="${p.aura}" opacity=".35"/>
      <circle cx="62" cy="150" r="7" fill="none" stroke="${p.trim}" stroke-width="2" opacity=".8"/>
      <circle cx="180" cy="118" r="5" fill="none" stroke="${p.trim}" stroke-width="2" opacity=".75"/>
      <circle cx="168" cy="216" r="9" fill="none" stroke="${p.trim}" stroke-width="2" opacity=".6"/>
      <circle cx="78" cy="248" r="4" fill="${p.trim}" opacity=".6"/>
      <circle cx="86" cy="192" r="3" fill="${p.trim}" opacity=".5"/>`;
    case "folhas":
      return `${common}
      <path d="M80 138 q14 -18 34 -6 q-16 14 -34 6 Z" fill="${lighten(p.outfit, 0.2)}" stroke="${p.outfitDark}" stroke-width="1.6"/>
      <path d="M160 138 q-14 -18 -34 -6 q16 14 34 6 Z" fill="${lighten(p.outfit, 0.2)}" stroke="${p.outfitDark}" stroke-width="1.6"/>
      <path d="M108 56 q-12 -18 -20 -22 q4 14 12 24" fill="none" stroke="${p.woodDark}" stroke-width="4" stroke-linecap="round"/>
      <path d="M132 56 q12 -18 20 -22 q-4 14 -12 24" fill="none" stroke="${p.woodDark}" stroke-width="4" stroke-linecap="round"/>
      ${leaf(58, 118, -30, 9, p.outfit, 0.9)}
      ${leaf(176, 168, 150, 7, p.outfit, 0.8)}
      ${leaf(72, 244, 20, 8, p.outfit, 0.75)}
      ${leaf(166, 258, -140, 6, p.outfit, 0.7)}`;
    case "estelar":
      return `${common}
      <path d="M83 84 a38 38 0 1 0 74 0 a30 30 0 1 1 -74 0 z" fill="${p.trim}" opacity=".45"/>
      <circle cx="96" cy="70" r="2.4" fill="#fff8d8"/>
      <circle cx="154" cy="112" r="2" fill="#fff8d8"/>
      <circle cx="72" cy="188" r="2.2" fill="${p.trim}"/>
      <circle cx="176" cy="196" r="1.8" fill="${p.trim}"/>
      <circle cx="88" cy="262" r="2" fill="${p.trim}"/>
      <circle cx="158" cy="272" r="1.8" fill="${p.trim}"/>
      ${sparkle(64, 96, 5.5, p.trim, 0.95)}
      ${sparkle(182, 148, 4.5, p.trim, 0.85)}
      ${sparkle(78, 224, 4, p.trim, 0.7)}`;
    case "brasa":
      return `${common}
      <path d="M86 146 q-10 -22 4 -34 q2 16 10 20 q-2 -14 6 -22 q8 18 2 34 q-10 8 -22 2 Z" fill="${p.trim}" opacity=".85"/>
      <path d="M154 146 q10 -22 -4 -34 q-2 16 -10 20 q2 -14 -6 -22 q-8 18 -2 34 q10 8 22 2 Z" fill="${p.trim}" opacity=".85"/>
      <path d="M106 170 l7 20 l-8 6 M136 186 l-6 22" stroke="${p.trim}" stroke-width="2.4" opacity=".7" fill="none"/>
      <circle cx="66" cy="180" r="3.4" fill="${p.trim}" opacity=".85"/>
      <circle cx="176" cy="210" r="2.6" fill="${p.trim}" opacity=".75"/>
      <circle cx="82" cy="252" r="2.2" fill="${p.trim}" opacity=".65"/>
      <circle cx="164" cy="264" r="3" fill="${p.trim}" opacity=".7"/>`;
    default:
      return `${common}`;
  }
}

/* ------------------------------------------------------------------ */
/* API                                                                */
/* ------------------------------------------------------------------ */

export interface CharacterArtOptions {
  /** area visível; "full" = corpo inteiro, "bust" = retrato para avatar */
  frame?: "full" | "bust";
  /** tamanho de renderização do SVG, para nitidez no canvas */
  scale?: number;
}

export function characterArt(
  characterId?: string | null,
  skinId?: string | null,
  options: CharacterArtOptions = {},
): string {
  const character = getCharacter(characterId);
  const skin = getSkin(skinId);
  const p = paletteFor(character, skin);
  const uid = p.uidPl;

  const body =
    character.id === "ronan"
      ? ronan(p)
      : character.id === "amy"
        ? amy(p)
        : character.id === "dio"
          ? dio(p)
          : lira(p);

  const frame = options.frame ?? "full";
  const viewBox = frame === "bust" ? "60 42 120 118" : "0 0 240 340";
  const ratio = frame === "bust" ? 120 / 118 : 340 / 240;
  const width = frame === "bust" ? 360 : 480;
  const height = Math.round(width * ratio);
  const scale = options.scale ?? 1;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${Math.round(width * scale)}" height="${Math.round(height * scale)}" preserveAspectRatio="xMidYMid meet">
  ${defs(p, uid)}
  ${shadow()}
  ${skinFx(character.id, p, skin)}
  ${body}
  </svg>`;
}

export function characterArtDataUri(
  characterId?: string | null,
  skinId?: string | null,
  options: CharacterArtOptions = {},
) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(characterArt(characterId, skinId, options))}`;
}
