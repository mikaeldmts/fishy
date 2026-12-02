export type Look = {
  skin: string;
  shirt: string;
  hair: string;
  hairstyle: "short" | "spiky" | "long" | "buzz" | "sidepart";
  face: "smile" | "neutral" | "happy" | "wink";
  outfit: "tee" | "hoodie" | "jacket" | "sweater" | "vest" | "dress";
  pants: "jeans" | "shorts" | "skirt";
  pantsColor: string;
  shoes: "sneakers" | "boots" | "flats";
  shoeColor: string;
  accessory: "none" | "glasses" | "sunglasses" | "cap" | "headphones" | "beanie";
};

export const SKIN_TONES = ["#f7cba9", "#eab68f", "#d79a6c", "#b97b4e", "#8d5a35", "#5f3a22"];
export const HAIR_COLORS = ["#2a1b12", "#54331a", "#8a5a2b", "#c78f3f", "#e3c57e", "#a83a2c", "#4b2f4a", "#d8d8d8"];
export const SHIRT_COLORS = ["#e2484c", "#f3a52a", "#3aa3e3", "#2fa36b", "#7a5cf0", "#e96bb0", "#f4f0e4", "#2b3a4a"];
export const PANTS_COLORS = ["#2f3b52", "#3d4a5c", "#6b4a2f", "#232a33", "#4a6b8a", "#787d85"];
export const SHOE_COLORS = ["#2b2b2b", "#4a3320", "#e8e8e8", "#7a2b2b", "#2b4a7a", "#5b5b5b"];

const HAIRSTYLES: Look["hairstyle"][] = ["short", "spiky", "long", "buzz", "sidepart"];
const FACES: Look["face"][] = ["smile", "neutral", "happy", "wink"];
const OUTFITS: Look["outfit"][] = ["tee", "hoodie", "jacket", "sweater", "vest", "dress"];
const PANTS: Look["pants"][] = ["jeans", "shorts", "skirt"];
const SHOES: Look["shoes"][] = ["sneakers", "boots", "flats"];
const ACCESSORIES: Look["accessory"][] = ["none", "glasses", "sunglasses", "cap", "headphones", "beanie"];

function pick<T>(arr: readonly T[], n: number): T {
  return arr[((n % arr.length) + arr.length) % arr.length];
}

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
  return {
    skin: pick(SKIN_TONES, next()),
    hair: pick(HAIR_COLORS, next()),
    shirt: pick(SHIRT_COLORS, next()),
    hairstyle: pick(HAIRSTYLES, next()),
    face: pick(FACES, next()),
    outfit: pick(OUTFITS, next()),
    pants: pick(PANTS, next()),
    pantsColor: pick(PANTS_COLORS, next()),
    shoes: pick(SHOES, next()),
    shoeColor: pick(SHOE_COLORS, next()),
    accessory: pick(ACCESSORIES, next()),
  };
}

export function normalizeLook(input: unknown): Look {
  const L = (input ?? {}) as Record<string, unknown>;
  const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  const numOr = (v: unknown, fallback: number) => (typeof v === "number" ? v : fallback);
  return {
    skin: isHex(L.skin)
      ? L.skin
      : pick(SKIN_TONES, numOr(L.skin, 0)),
    shirt: isHex(L.shirt)
      ? L.shirt
      : pick(SHIRT_COLORS, numOr(L.shirt, 0)),
    hair: isHex(L.hair)
      ? L.hair
      : pick(HAIR_COLORS, numOr(L.hair, 0)),
    hairstyle: HAIRSTYLES.includes(L.hairstyle as Look["hairstyle"])
      ? (L.hairstyle as Look["hairstyle"])
      : L.style === "long"
        ? "long"
        : L.style === "cap"
          ? "short"
          : "short",
    face: FACES.includes(L.face as Look["face"]) ? (L.face as Look["face"]) : "smile",
    outfit: OUTFITS.includes(L.outfit as Look["outfit"]) ? (L.outfit as Look["outfit"]) : "tee",
    pants: PANTS.includes(L.pants as Look["pants"]) ? (L.pants as Look["pants"]) : "jeans",
    pantsColor: isHex(L.pantsColor)
      ? L.pantsColor
      : isHex(L.pants)
        ? (L.pants as string)
        : pick(PANTS_COLORS, numOr(L.pants, 0)),
    shoes: SHOES.includes(L.shoes as Look["shoes"]) ? (L.shoes as Look["shoes"]) : "sneakers",
    shoeColor: isHex(L.shoeColor)
      ? L.shoeColor
      : isHex(L.shoes)
        ? (L.shoes as string)
        : pick(SHOE_COLORS, numOr(L.shoes, 0)),
    accessory: ACCESSORIES.includes(L.accessory as Look["accessory"])
      ? (L.accessory as Look["accessory"])
      : L.style === "cap"
        ? "cap"
        : "none",
  };
}

// Ported from Pixel Haven character-atlas.js (v5.9) avatar SVG generator.
export function avatarSvg(look: Look, dir: string = "front", frame: number = 0): string {
  const valid = (v: string | undefined, d: string) => (/^#[0-9a-f]{6}$/i.test(v || "") ? (v as string) : d);
  const shade = (hex: string, n: number) => {
    const a = parseInt(hex.slice(1), 16);
    return (
      "#" +
      [16, 8, 0]
        .map((k) => Math.max(0, Math.min(255, ((a >> k) & 255) + n)).toString(16).padStart(2, "0"))
        .join("")
    );
  };
  const skin = valid(look.skin, "#e8ad7d");
  const shirt = valid(look.shirt, "#4b86e8");
  const hair = valid(look.hair, "#493323");
  const style = look.hairstyle || "short";
  const outfit = look.outfit || "tee";
  const face = look.face || "smile";
  const accessory = look.accessory || "none";
  const back = dir.startsWith("back");
  const side = dir === "right" || dir === "left";
  const diag = dir.includes("-");
  const phase = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const bob = frame === 2 ? 1 : 0;
  const ink = "#34313b";
  const light = shade(skin, 22);
  const dark = shade(skin, -23);
  const fabric = shade(shirt, -28);
  const pants = valid(look.pantsColor, "#425674");
  const shoe = valid(look.shoeColor, "#1c2535");
  const bottom = look.pants || "jeans";
  const footwear = look.shoes || "sneakers";

  const p: string[] = [];
  const path = (d: string, fill: string, stroke: string = ink, w: number = 1.35) =>
    p.push('<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"/>');
  const ell = (cx: number, cy: number, rx: number, ry: number, fill: string) =>
    p.push('<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"/>');
  const line = (d: string, color: string, w: number = 1) => path(d, "none", color, w);

  // Bottoms and footwear
  for (const [x, step] of [
    [29, phase * 4],
    [46, -phase * 4],
  ] as [number, number][]) {
    path("M" + (x + step) + " 73 L" + (x + step + 12) + " 73 L" + (x + step + 12) + " " + (bottom === "shorts" ? 84 : 96) + " Q" + (x + step + 10) + " 100 " + (x + step + 3) + " 99 L" + (x + step - 1) + " 96 Z", bottom === "shorts" ? skin : pants);
    if (bottom === "shorts") path("M" + (x + step) + " 73 h12 v12 h-12 Z", pants);
    line("M" + (x + step + 3) + " 76 L" + (x + step + 3) + " 91", shade(pants, 25), 1.6);
    path("M" + (x + step - 2) + " 95 Q" + (x + step + 4) + " 92 " + (x + step + 12) + " 95 L" + (x + step + 15) + " 102 Q" + (x + step + 12) + " 105 " + (x + step - 4) + " 104 Z", shoe);
    if (footwear === "sneakers") line("M" + (x + step - 2) + " 101 L" + (x + step + 13) + " 101", "#f5ede3", 2);
    else if (footwear === "boots") path("M" + (x + step - 2) + " 88 h14 v13 h-14 Z", shade(shoe, -15));
    else line("M" + (x + step) + " 100 h12", shade(shoe, 38), 1.5);
  }
  if (bottom === "skirt") path("M25 73 L59 73 L66 89 Q43 97 19 89 Z", pants);

  // Jacket / hoodie / tee silhouette
  path("M27 48 Q32 43 40 44 L51 44 Q58 45 61 51 L63 76 Q48 81 23 76 L22 55 Q22 50 27 48 Z", shirt);
  path("M23 53 Q18 53 17 62 L16 77 Q20 82 25 78 L30 60 Z", fabric);
  path("M59 53 Q65 52 67 61 L68 77 Q63 82 59 78 L55 61 Z", shade(shirt, -18));
  path("M17 76 Q21 79 25 76 L25 83 Q21 86 17 82 Z", skin);
  path("M59 76 Q64 79 68 76 L68 83 Q64 86 59 82 Z", skin);
  line("M27 74 Q42 77 60 74", shade(shirt, -43), 2);
  if (outfit === "sweater") {
    path("M28 50 Q42 57 57 50 L59 74 Q43 79 26 74 Z", shirt);
    for (let k = 0; k < 4; k++) line("M" + (29 + k * 8) + " 69 v6", shade(shirt, -45), 1.3);
  } else if (outfit === "vest") {
    path("M29 48 L38 46 L42 72 L25 74 Z", fabric);
    path("M47 46 L58 48 L61 74 L45 72 Z", fabric);
    line("M43 49 v24", "#eee2d4", 2);
  } else if (outfit === "dress") {
    path("M27 51 Q43 46 59 51 L68 88 Q44 96 18 88 Z", shirt);
    line("M22 84 Q44 90 64 84", shade(shirt, 35), 2);
  } else if (outfit === "hoodie") {
    path("M29 46 Q40 39 53 46 L49 53 L33 53 Z", fabric);
    path("M32 69 Q42 66 53 69 L52 76 L33 76 Z", shade(shirt, -12));
    line("M39 52 L39 64 M46 52 L46 63", "#f2d5b5", 1.5);
  } else if (outfit === "jacket") {
    path("M27 48 L36 47 L41 75 L24 76 Z", fabric);
    path("M49 47 L59 48 L61 76 L44 75 Z", fabric);
    line("M42 49 L42 76", "#e7d6bd", 2);
    line("M29 62 L35 62 M51 62 L57 62", "#b8a9a1", 1.4);
  } else {
    path("M35 46 Q42 53 49 46 L47 51 Q42 55 37 51 Z", shade(shirt, -48), "none");
  }

  // Neck, face
  path("M36 41 L49 41 L48 50 Q42 53 37 49 Z", dark);
  const hx = side ? 32 : diag ? 29 : 26;
  const hw = side ? 28 : diag ? 32 : 36;
  path("M" + (hx + 5) + " 14 Q" + (hx + hw / 2) + " 8 " + (hx + hw - 4) + " 15 Q" + (hx + hw + 2) + " 23 " + (hx + hw - 1) + " 36 Q" + (hx + hw - 3) + " 45 " + (hx + hw / 2) + " 47 Q" + (hx + 3) + " 44 " + hx + " 35 Q" + (hx - 2) + " 22 " + (hx + 5) + " 14 Z", skin);
  path("M" + (hx + 2) + " 29 Q" + (hx + 4) + " 42 " + (hx + hw / 2) + " 44 Q" + (hx + hw - 4) + " 42 " + (hx + hw - 2) + " 34", "none", dark, 1.5);
  if (!back) {
    ell(hx + 1, 31, 3.5, 5, skin);
    ell(hx + hw - 1, 31, 3.5, 5, dark);
    if (side) {
      ell(hx + 19, 29, 2.3, 3.2, ink);
      ell(hx + 19.6, 28, 0.7, 1, "#fff");
      line("M" + (hx + 24) + " 37 q-3 3 -6 1", "#a45d60", 1.8);
    } else {
      const eye1 = hx + (diag ? 15 : 12);
      const eye2 = hx + (diag ? 26 : 26);
      ell(eye1, 29, 2.2, 3, ink);
      if (face === "wink") line("M" + (eye2 - 2) + " 29 l4 0", ink, 2);
      else ell(eye2, 29, 2.2, 3, ink);
      ell(eye1 + 0.6, 28.2, 0.7, 0.9, "#fff");
      if (face !== "wink") ell(eye2 + 0.6, 28.2, 0.7, 0.9, "#fff");
      line("M" + (hx + 20) + " 31 q2 2 0 4", dark, 1.2);
      if (face === "neutral") line("M" + (hx + 15) + " 39 l12 0", "#a45d60", 1.6);
      else if (face === "happy") path("M" + (hx + 14) + " 38 Q" + (hx + 20) + " 47 " + (hx + 27) + " 38 Q" + (hx + 20) + " 43 " + (hx + 14) + " 38 Z", "#a85b65", "none");
      else line("M" + (hx + 15) + " 38 Q" + (hx + 21) + " 44 " + (hx + 27) + " 38", "#a45d60", 1.8);
    }
    ell(hx + 9, 36, 4, 2, "#e89c9566");
  } else {
    path("M" + (hx + 4) + " 20 Q" + (hx + hw / 2) + " 9 " + (hx + hw - 4) + " 20 L" + (hx + hw - 3) + " 41 Q" + (hx + hw / 2) + " 48 " + (hx + 3) + " 40 Z", hair, "none");
  }

  // Hair
  const hairBase = "M" + (hx - 1) + " 27 Q" + (hx - 2) + " 8 " + (hx + 12) + " 8 Q" + (hx + hw / 2) + " 1 " + (hx + hw - 8) + " 9 Q" + (hx + hw + 3) + " 13 " + (hx + hw + 1) + " 27 L" + (hx + hw - 4) + " 22 Q" + (hx + hw / 2) + " 16 " + (hx + 7) + " 19 L" + (hx + 2) + " 29 Z";
  path(hairBase, hair);
  line("M" + (hx + 8) + " 14 Q" + (hx + hw / 2) + " 7 " + (hx + hw - 9) + " 14", shade(hair, 27), 2);
  if (style === "spiky") for (let i = 0; i < 4; i++) path("M" + (hx + 4 + i * 8) + " 13 l3 -" + (8 + (i % 2) * 4) + " l7 9 Z", hair, "none");
  if (style === "long") {
    path("M" + hx + " 19 Q" + (hx - 5) + " 30 " + (hx - 2) + " 52 L" + (hx + 6) + " 51 L" + (hx + 7) + " 23 Z", hair);
    path("M" + (hx + hw - 6) + " 21 Q" + (hx + hw + 6) + " 35 " + (hx + hw + 3) + " 52 L" + (hx + hw - 5) + " 52 Z", shade(hair, -8));
  }
  if (style === "sidepart") {
    path("M" + (hx + 2) + " 18 Q" + (hx + 13) + " 4 " + (hx + hw) + " 17 L" + (hx + hw - 6) + " 22 Q" + (hx + 17) + " 13 " + (hx + 2) + " 25 Z", hair);
    line("M" + (hx + 10) + " 13 Q" + (hx + 17) + " 10 " + (hx + 23) + " 12", shade(hair, 36), 2);
  }
  if (style === "buzz") path("M" + (hx + 2) + " 19 Q" + (hx + hw / 2) + " 9 " + (hx + hw - 2) + " 19", shade(hair, -10), "none");

  // Accessories
  if (accessory === "glasses" || accessory === "sunglasses") {
    path("M" + (hx + 7) + " 26 h12 v9 h-12 Z M" + (hx + 22) + " 26 h12 v9 h-12 Z", "none", ink, 2.2);
    if (accessory === "sunglasses") path("M" + (hx + 8) + " 27 h10 v7 h-10 Z M" + (hx + 23) + " 27 h10 v7 h-10 Z", "#26364a", "none");
    line("M" + (hx + 19) + " 28 h3", ink, 2);
    line("M" + (hx + 8) + " 27 l8 0", "#d3f5ff", 1);
  }
  if (accessory === "beanie") {
    path("M" + (hx - 2) + " 21 Q" + (hx + hw / 2) + " -5 " + (hx + hw + 2) + " 21 L" + (hx + hw + 2) + " 27 L" + (hx - 2) + " 27 Z", shade(shirt, -35));
    line("M" + hx + " 23 H" + (hx + hw), shade(shirt, 30), 3);
  }
  if (accessory === "cap") {
    path("M" + (hx - 2) + " 19 Q" + (hx + hw / 2) + " -1 " + (hx + hw + 3) + " 19 L" + (hx + hw) + " 23 L" + hx + " 23 Z", shade(shirt, -36));
    path("M" + (hx + hw - 6) + " 21 Q" + (hx + hw + 5) + " 19 " + (hx + hw + 14) + " 24 L" + (hx + hw + 8) + " 27 L" + (hx + hw - 5) + " 25 Z", shade(shirt, -50));
  }
  if (accessory === "headphones") {
    path("M" + (hx - 5) + " 28 Q" + (hx - 8) + " 1 " + (hx + hw / 2) + " 2 Q" + (hx + hw + 8) + " 2 " + (hx + hw + 5) + " 28", "none", "#263b55", 4);
    path("M" + (hx - 7) + " 25 h7 v15 h-7 Z M" + (hx + hw) + " 25 h7 v15 h-7 Z", "#405e76");
  }

  const flipAttr = dir === "left" || dir.endsWith("-left") ? 'translate(84 0) scale(-1 1)' : "";
  const transform = flipAttr ? flipAttr + " translate(0 " + bob + ")" : "translate(0 " + bob + ")";

  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="84" height="110" viewBox="0 0 84 110">' +
    '<g transform="' + transform + '">' + p.join("") + "</g></svg>"
  );
}
