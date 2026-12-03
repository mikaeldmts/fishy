import {
  colorOf,
  normalizeFigure,
  parseFigure,
  styleOf,
  type Figure,
} from "./figure";

export type AvatarAction = "std" | "wlk" | "sit" | "wav" | "crr";

export type AvatarOptions = {
  /** 0 = norte (de costas), 2 = leste, 4 = sul (de frente), 6 = oeste. */
  direction?: number;
  headDirection?: number;
  action?: AvatarAction;
  frame?: number;
  headOnly?: boolean;
};

export const AVATAR_W = 64;
export const AVATAR_H = 110;

export function actionFrames(action: AvatarAction): number {
  return action === "wlk" || action === "wav" ? 4 : 2;
}

export function normalizeAction(value: unknown): AvatarAction {
  return value === "wlk" || value === "sit" || value === "wav" || value === "crr" ? value : "std";
}

function shade(hex: string, amount: number): string {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return hex;
  const channels = [16, 8, 0].map((shift) =>
    Math.max(0, Math.min(255, ((num >> shift) & 255) + amount)).toString(16).padStart(2, "0"),
  );
  return `#${channels.join("")}`;
}

type Geometry = {
  back: boolean;
  side: boolean;
  diagonal: boolean;
  mirror: boolean;
  faceShift: number;
  drop: number;
  headX: number;
  headY: number;
  headW: number;
  headH: number;
  torsoW: number;
  torsoTop: number;
  hipY: number;
  footY: number;
};

function geometryFor(direction: number, action: AvatarAction): Geometry {
  const dir = ((Math.trunc(direction) % 8) + 8) % 8;
  const side = dir === 2 || dir === 6;
  const back = dir === 0 || dir === 1 || dir === 7;
  const diagonal = dir % 2 === 1;
  const drop = action === "sit" ? 9 : 0;
  const torsoW = side ? 21 : diagonal ? 23 : 26;
  const headW = side ? 25 : diagonal ? 28 : 31;
  const headX = 32 - headW / 2 + (side ? 3 : 0);

  return {
    back,
    side,
    diagonal,
    mirror: dir >= 5,
    faceShift: side ? 7 : diagonal ? 3 : 0,
    drop,
    headX,
    headY: 12 + drop,
    headW,
    headH: 33,
    torsoW,
    torsoTop: 45 + drop,
    hipY: 79 + drop,
    footY: action === "sit" ? 99 : 104,
  };
}

export function renderAvatarSvg(figureValue: string, options: AvatarOptions = {}): string {
  const figure: Figure = parseFigure(normalizeFigure(figureValue));
  const action = normalizeAction(options.action);
  const frame = Math.abs(Math.trunc(options.frame ?? 0));
  const g = geometryFor(options.direction ?? 4, action);

  const skin = colorOf("hd", figure.hd?.colorId ?? 1);
  const skinDark = shade(skin, -26);
  const skinLight = shade(skin, 16);
  const hair = colorOf("hr", figure.hr?.colorId ?? 1);
  const hairDark = shade(hair, -24);
  const shirt = colorOf("ch", figure.ch?.colorId ?? 1);
  const shirtDark = shade(shirt, -30);
  const shirtLight = shade(shirt, 22);
  const pants = colorOf("lg", figure.lg?.colorId ?? 1);
  const pantsDark = shade(pants, -24);
  const shoe = colorOf("sh", figure.sh?.colorId ?? 1);
  const shoeDark = shade(shoe, -28);
  const hatColor = colorOf("ha", figure.ha?.colorId ?? 1);
  const glass = colorOf("he", figure.he?.colorId ?? 1);
  const accessory = colorOf("ca", figure.ca?.colorId ?? 1);

  const hairStyle = styleOf("hr", figure);
  const faceStyle = styleOf("fa", figure);
  const shirtStyle = styleOf("ch", figure);
  const pantsStyle = styleOf("lg", figure);
  const shoeStyle = styleOf("sh", figure);
  const hatStyle = styleOf("ha", figure);
  const glassStyle = styleOf("he", figure);
  const accessoryStyle = styleOf("ca", figure);

  // direção da cabeça: quando difere do corpo, o rosto olha para o lado
  const bodyDir = ((Math.trunc(options.direction ?? 4) % 8) + 8) % 8;
  const headDir = ((Math.trunc(options.headDirection ?? options.direction ?? 4) % 8) + 8) % 8;
  const headDelta = (headDir - bodyDir + 8) % 8;
  const headShift = headDelta === 0 ? 0 : headDelta <= 4 ? 2.5 : -2.5;

  const walking = action === "wlk";
  const sitting = action === "sit";
  const waving = action === "wav";
  const holding = action === "crr";

  const walkFrame = walking ? frame % 4 : 0;
  const legSwing = walking ? [4, 0, -4, 0][walkFrame] : 0;
  const armSwing = walking ? [-3, 0, 3, 0][walkFrame] : 0;
  const bob = walking ? [0, -1, 0, 1][walkFrame] : action === "std" ? (frame % 2 === 0 ? 0 : -1) : 0;
  const waveAngle = waving ? [-18, -6, 6, -6][frame % 4] : 0;

  const ink = "rgba(24, 20, 32, 0.55)";
  const out: string[] = [];

  const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0, stroke?: string, sw = 1) =>
    out.push(
      `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${fill}"${
        stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ""
      }/>`,
    );
  const path = (d: string, fill: string, stroke?: string, sw = 1) =>
    out.push(`<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : ""}/>`);
  const ellipse = (cx: number, cy: number, rx: number, ry: number, fill: string) =>
    out.push(`<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${fill}"/>`);
  const line = (d: string, color: string, width = 1.4, opacity = 1) =>
    out.push(
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`,
    );

  const torsoX = 32 - g.torsoW / 2;
  const shoulderY = g.torsoTop;
  const hipTop = g.hipY - 2;
  const torsoW = g.torsoW;

  // ---------------------------------------------------------------- mochila (atrás)
  if (accessoryStyle === "backpack" && !g.back) {
    rect(torsoX - 5, shoulderY + 4, torsoW + 10, 22, shade(accessory, -18), 5);
    rect(torsoX - 3, shoulderY + 8, 5, 14, accessory, 2);
  }

  // ---------------------------------------------------------------- pernas
  if (sitting) {
    const thighY = g.hipY - 4;
    const legW = g.side ? 11 : 12;
    rect(25, thighY, legW, 8, pantsDark, 3);
    rect(37, thighY, legW, 8, pants, 3);
    rect(32, thighY + 6, 6, 11, pantsDark, 2);
    rect(44, thighY + 6, 6, 12, pants, 2);
  } else if (pantsStyle === "skirt") {
    path(
      `M${torsoX + 1},${g.hipY - 10} L${torsoX + torsoW - 1},${g.hipY - 10} L${torsoX + torsoW + 3},${
        g.hipY + 3
      } L${torsoX - 3},${g.hipY + 3} Z`,
      pants,
    );
  }

  if (!sitting) {
    const legsEnd = pantsStyle === "shorts" ? g.footY - 22 : g.footY - 9;
    const legW = g.side ? 9 : 9;
    rect(21 + legSwing * 0.9, g.hipY - 9, legW, legsEnd - (g.hipY - 9), pants, 3);
    rect(34 - legSwing * 0.9, g.hipY - 9, legW, legsEnd - (g.hipY - 9), pants, 3);
    line(
      `M${24 + legSwing * 0.9},${g.hipY + 2} L${24 + legSwing * 0.9},${legsEnd - 4}`,
      pantsDark,
      1.4,
      0.75,
    );
    line(
      `M${37 - legSwing * 0.9},${g.hipY + 2} L${37 - legSwing * 0.9},${legsEnd - 4}`,
      pantsDark,
      1.4,
      0.75,
    );
    if (pantsStyle === "cargo") {
      rect(19 + legSwing * 0.9, g.hipY + 5, 6, 7, pantsDark, 1.5);
      rect(37 - legSwing * 0.9, g.hipY + 5, 6, 7, pantsDark, 1.5);
    }
    if (pantsStyle === "shorts") {
      // pernas de fora
      rect(22 + legSwing * 0.9, legsEnd - 1, 7, 12, skin, 3);
      rect(35 - legSwing * 0.9, legsEnd - 1, 7, 12, skin, 3);
    }
    if (pantsStyle === "skirt") {
      rect(22 + legSwing * 0.9, g.hipY + 1, 7, 16, skin, 3);
      rect(35 - legSwing * 0.9, g.hipY + 1, 7, 16, skin, 3);
    }
  }

  // ---------------------------------------------------------------- sapatos
  {
    const baseY = sitting ? g.footY - 6 : g.footY - 9;
    const shoeH = shoeStyle === "boots" ? 11 : shoeStyle === "sneakers" ? 7 : 5;
    const positions = sitting
      ? [
          { x: 30, w: 11, swing: 0 },
          { x: 42, w: 12, swing: 0 },
        ]
      : [
          { x: 20 + legSwing * 0.9, w: 12, swing: legSwing },
          { x: 33 - legSwing * 0.9, w: 12, swing: -legSwing },
        ];
    for (const spot of positions) {
      if (shoeStyle === "sandals") {
        rect(spot.x, baseY + 2, spot.w, 3, shoe, 1);
        line(`M${spot.x + 2},${baseY + 2} L${spot.x + 5},${baseY - 1}`, shoeDark, 2);
      } else {
        rect(spot.x - 1, baseY, spot.w + 2, shoeH, shoe, 2.5);
        if (shoeStyle === "sneakers") {
          rect(spot.x - 1, baseY + shoeH - 2, spot.w + 2, 2.5, "#f6efe4", 1);
          line(`M${spot.x + 2},${baseY + 2} L${spot.x + 6},${baseY + 2}`, shoeDark, 1.2, 0.8);
        } else if (shoeStyle === "boots") {
          rect(spot.x - 1, baseY - 2, spot.w + 2, 3, shoeDark, 1);
        } else {
          line(`M${spot.x},${baseY + shoeH - 1} L${spot.x + spot.w + 1},${baseY + shoeH - 1}`, shade(shoe, 46), 1.2);
        }
      }
    }
  }

  // ---------------------------------------------------------------- tronco
  const armSkin = skin;
  const sleeveless = shirtStyle === "vest" || shirtStyle === "tank";

  // braço de trás
  if (!g.side && !sleeveless) {
    rect(torsoX - 5, shoulderY + 3 + armSwing * 0.5, 7, 22, shirtDark, 3);
    rect(torsoX - 5, shoulderY + 21 + armSwing * 0.5, 7, 6, armSkin, 2.5);
  }

  path(
    `M${torsoX + 2},${shoulderY + 8}
     Q${torsoX + 1},${shoulderY + 1} ${torsoX + 8},${shoulderY - 1}
     L${torsoX + torsoW - 8},${shoulderY - 1}
     Q${torsoX + torsoW - 1},${shoulderY + 1} ${torsoX + torsoW - 2},${shoulderY + 8}
     L${torsoX + torsoW},${hipTop}
     Q${32},${hipTop + 4} ${torsoX},${hipTop} Z`,
    shirt,
  );
  // sombra lateral
  path(
    `M${torsoX + torsoW - 7},${shoulderY - 1} L${torsoX + torsoW - 8},${shoulderY - 1}
     Q${torsoX + torsoW - 1},${shoulderY + 1} ${torsoX + torsoW - 2},${shoulderY + 8}
     L${torsoX + torsoW},${hipTop} Q${32},${hipTop + 4} ${32},${hipTop + 3}
     L${32},${shoulderY + 2} Z`,
    shirtDark,
  );

  if (shirtStyle === "hoodie") {
    path(
      `M${torsoX + 4},${shoulderY} Q${32},${shoulderY - 9} ${torsoX + torsoW - 4},${shoulderY} L${
        torsoX + torsoW - 6
      },${shoulderY + 5} Q${32},${shoulderY - 2} ${torsoX + 6},${shoulderY + 5} Z`,
      shirtDark,
    );
    rect(28, shoulderY + 14, 15, 8, shirtDark, 3);
    line(`M${29},${shoulderY + 2} L${30},${shoulderY + 10}`, shirtLight, 1.6);
    line(`M${35},${shoulderY + 2} L${34},${shoulderY + 10}`, shirtLight, 1.6);
  } else if (shirtStyle === "jacket") {
    path(
      `M${32},${shoulderY} L${torsoX + torsoW - 3},${shoulderY + 2} L${torsoX + torsoW},${hipTop} L${
        torsoX + torsoW - 9
      },${hipTop + 1} L${32},${shoulderY + 8} Z`,
      shirtDark,
    );
    line(`M${32},${shoulderY + 1} L${32},${hipTop}`, shade(shirt, -58), 1.6);
    rect(30, shoulderY + 12, 4, 2, "#e8e2d2", 1);
  } else if (shirtStyle === "sweater") {
    for (let i = 0; i < 3; i++) {
      line(`M${torsoX + 3},${shoulderY + 12 + i * 6} Q${32},${shoulderY + 15 + i * 6} ${torsoX + torsoW - 3},${shoulderY + 12 + i * 6}`, shirtLight, 1.2, 0.75);
    }
    rect(torsoX + 1, hipTop - 4, torsoW - 2, 4, shirtLight, 1);
  } else if (shirtStyle === "tank") {
    path(
      `M${torsoX + 8},${shoulderY - 2} Q${32},${shoulderY + 8} ${torsoX + torsoW - 8},${shoulderY - 2} L${
        torsoX + torsoW - 6
      },${shoulderY + 6} Q${32},${shoulderY + 14} ${torsoX + 6},${shoulderY + 6} Z`,
      skin,
    );
  } else if (shirtStyle === "tee") {
    rect(torsoX + 7, shoulderY + 2, 12, 4, shirtLight, 2);
  }

  // ---------------------------------------------------------------- braço da frente
  if (!g.side && holding) {
    rect(torsoX + torsoW - 3, shoulderY + 14, 16, 7, shirt, 3.5);
    rect(torsoX + torsoW + 11, shoulderY + 14, 6, 7, skin, 3);
  } else if (!g.side && waving) {
    // braço levantado é desenhado depois da cabeça, senão fica escondido
  } else {
    const armX = torsoX + torsoW - 2;
    rect(armX, shoulderY + 3 - armSwing * 0.5, 7, sleeveless ? 24 : 20, sleeveless ? skin : shade(shirt, -14), 3);
    if (!sleeveless) rect(armX, shoulderY + 21 - armSwing * 0.5, 7, 6, skin, 2.5);
  }
  if (g.side) {
    rect(torsoX + torsoW - 4, shoulderY + 4 + armSwing * 0.5, 6, 22, sleeveless ? skin : shirt, 3);
    if (!sleeveless) rect(torsoX + torsoW - 4, shoulderY + 22 + armSwing * 0.5, 6, 5, skin, 2);
  }

  // ---------------------------------------------------------------- pescoço
  rect(28, shoulderY - 5, 8, 7, skinDark, 2);

  // ---------------------------------------------------------------- cabeça
  const headY = g.headY + bob * 0.5;
  const headX = g.headX;
  const hw = g.headW;
  const hh = g.headH;

  if (!options.headOnly) {
    // nada: cabeça desenhada abaixo
  }

  // cabelo comprido atrás do corpo
  if (hairStyle === "long" && !g.back) {
    rect(headX - 2, headY + 12, 8, 34, hairDark, 4);
    rect(headX + hw - 6, headY + 12, 8, 30, hairDark, 4);
  }
  if (hairStyle === "ponytail") {
    ellipse(headX - 4, headY + 22, 7, 13, hairDark);
  }

  // orelhas
  if (!g.back) {
    ellipse(headX + 1, headY + 20, 3, 4.5, skinDark);
    if (g.side) {
      ellipse(headX + hw - 2, headY + 20, 3, 4.5, skinDark);
    } else {
      ellipse(headX + hw - 1, headY + 20, 3, 4.5, skinDark);
    }
  }

  path(
    `M${headX + 2},${headY + 8}
     Q${headX + 1},${headY - 1} ${headX + hw / 2},${headY - 1}
     Q${headX + hw - 1},${headY - 1} ${headX + hw - 2},${headY + 8}
     L${headX + hw - 3},${headY + hh - 7}
     Q${headX + hw - 4},${headY + hh} ${headX + hw / 2},${headY + hh}
     Q${headX + 4},${headY + hh} ${headX + 3},${headY + hh - 7} Z`,
    skin,
  );
  // sombra do maxilar
  path(
    `M${headX + hw - 4},${headY + 12} Q${headX + hw - 4},${headY + hh} ${headX + hw / 2},${headY + hh}
     Q${headX + 4},${headY + hh} ${headX + 3},${headY + hh - 8} L${headX + 8},${headY + hh - 9}
     Q${headX + hw / 2},${headY + hh - 2} ${headX + hw - 8},${headY + hh - 10} Z`,
    skinDark,
  );

  // ---------------------------------------------------------------- rosto
  if (!g.back) {
    const eyeY = headY + 18;
    const fx = g.faceShift + headShift;
    const wink = faceStyle === "wink";
    const serious = faceStyle === "serious" || faceStyle === "neutral";
    ellipse(headX + hw / 2 - 6 + fx, eyeY, 2.2, 3, "#2a2230");
    if (wink) {
      line(`M${headX + hw / 2 + 4 + fx},${eyeY} L${headX + hw / 2 + 11 + fx},${eyeY}`, "#2a2230", 2);
    } else {
      ellipse(headX + hw / 2 + 7 + fx, eyeY, g.side ? 2 : 2.2, 3, "#2a2230");
    }
    if (faceStyle === "happy" || faceStyle === "smile") {
      line(`M${headX + hw / 2 - 6 + fx},${eyeY - 5} Q${headX + hw / 2 - 5 + fx},${eyeY - 7} ${headX + hw / 2 - 4 + fx},${eyeY - 5}`, "#3a2b24", 1.3);
      line(`M${headX + hw / 2 + 5 + fx},${eyeY - 5} Q${headX + hw / 2 + 6 + fx},${eyeY - 7} ${headX + hw / 2 + 7 + fx},${eyeY - 5}`, "#3a2b24", 1.3);
    }
    const mouthY = headY + 25;
    if (faceStyle === "happy") {
      path(
        `M${headX + hw / 2 - 5 + fx},${mouthY} Q${headX + hw / 2 + fx},${mouthY + 6} ${
          headX + hw / 2 + 5 + fx
        },${mouthY} Z`,
        "#8e4a51",
      );
      line(`M${headX + hw / 2 - 3 + fx},${mouthY + 3} L${headX + hw / 2 + 3 + fx},${mouthY + 3}`, "#f0d9d2", 1);
    } else if (faceStyle === "wink" || faceStyle === "smile") {
      line(
        `M${headX + hw / 2 - 4 + fx},${mouthY} Q${headX + hw / 2 + fx},${mouthY + 4} ${
          headX + hw / 2 + 4 + fx
        },${mouthY}`,
        "#8e4a51",
        1.8,
      );
    } else if (faceStyle === "serious") {
      line(`M${headX + hw / 2 - 4 + fx},${mouthY + 1} L${headX + hw / 2 + 4 + fx},${mouthY + 1}`, "#8e4a51", 1.5);
    } else {
      line(`M${headX + hw / 2 - 4 + fx},${mouthY + 2} L${headX + hw / 2 + 4 + fx},${mouthY}`, "#8e4a51", 1.5);
    }
    ellipse(headX + hw / 2 - 9 + fx, headY + 23, 3.2, 1.8, "rgba(214, 116, 112, 0.28)");
  }

  // ---------------------------------------------------------------- cabelo
  const capTop = headY - 3;
  const capBottom = headY + 13;
  if (g.back) {
    path(
      `M${headX + 2},${headY + 12} Q${headX + 1},${capTop - 1} ${headX + hw / 2},${capTop - 1}
       Q${headX + hw - 1},${capTop - 1} ${headX + hw - 2},${headY + 12}
       L${headX + hw - 4},${headY + hh - 9} Q${headX + hw / 2},${headY + hh - 2} ${headX + 4},${
         headY + hh - 9
       } Z`,
      hair,
    );
    line(
      `M${headX + 5},${headY + 7} Q${headX + hw / 2},${headY + 2} ${headX + hw - 5},${headY + 7}`,
      shade(hair, 28),
      1.6,
      0.9,
    );
    line(
      `M${headX + hw / 2},${headY + 4} L${headX + hw / 2},${headY + hh - 10}`,
      hairDark,
      1.4,
      0.55,
    );
  } else {
    if (hairStyle === "afro") {
      ellipse(headX + hw / 2, headY + 6, hw / 2 + 5, 15, hair);
      ellipse(headX + hw / 2 - 8, headY + 2, 8, 8, hairDark);
    }
    path(
      `M${headX - 1},${headY + 16}
       Q${headX - 2},${capTop} ${headX + hw / 2},${capTop}
       Q${headX + hw + 2},${capTop} ${headX + hw + 1},${headY + 16}
       L${headX + hw - 3},${capBottom + 4}
       Q${headX + hw - 6},${headY + 5} ${headX + hw / 2},${headY + 5}
       Q${headX + 6},${headY + 5} ${headX + 4},${capBottom + 4} Z`,
      hair,
    );
    line(
      `M${headX + 4},${headY + 6} Q${headX + hw / 2},${headY + 1} ${headX + hw - 3},${headY + 7}`,
      shade(hair, 30),
      2,
      0.85,
    );

    if (hairStyle === "spiky") {
      for (let i = 0; i < 4; i++) {
        const x = headX + 5 + i * 6;
        path(`M${x},${headY + 2} L${x + 2},${headY - 8 - (i % 2) * 3} L${x + 5},${headY + 2} Z`, hair);
      }
    } else if (hairStyle === "buzz") {
      path(
        `M${headX + 1},${headY + 10} Q${headX + hw / 2},${headY - 1} ${headX + hw - 1},${headY + 10} L${
          headX + hw - 3
        },${headY + 8} Q${headX + hw / 2},${headY + 3} ${headX + 3},${headY + 8} Z`,
        hairDark,
      );
    } else if (hairStyle === "sidepart") {
      path(
        `M${headX + 1},${headY + 8} Q${headX + 8},${headY - 4} ${headX + hw - 2},${headY + 2}
         L${headX + hw - 4},${headY + 9} Q${headX + hw / 2 + 4},${headY + 3} ${headX + 2},${headY + 12} Z`,
        shade(hair, 12),
      );
    } else if (hairStyle === "mohawk") {
      path(
        `M${headX + hw / 2 - 4},${headY - 1} L${headX + hw / 2 - 2},${headY - 12} L${
          headX + hw / 2
        },${headY - 2} L${headX + hw / 2 + 3},${headY - 13} L${headX + hw / 2 + 5},${headY - 1} Z`,
        shade(hair, 18),
      );
    } else if (hairStyle === "bowl") {
      rect(headX + 1, headY + 5, hw - 2, 9, hair, 4);
      line(`M${headX + 2},${headY + 13} L${headX + hw - 2},${headY + 13}`, hairDark, 1.4);
    } else if (hairStyle === "braids") {
      for (const [x, y] of [
        [headX + 2, headY + 18],
        [headX + hw - 4, headY + 18],
      ]) {
        rect(x, y, 4, 16, hair, 2);
        rect(x - 1, y + 14, 6, 3, shade(hair, 26), 1.5);
      }
    } else if (hairStyle === "long") {
      rect(headX - 3, headY + 14, 7, 22, hair, 3);
      rect(headX + hw - 4, headY + 14, 7, 20, hairDark, 3);
    } else if (hairStyle === "ponytail") {
      ellipse(headX + 1, headY + 14, 5, 5, hairDark);
    }
  }

  // ---------------------------------------------------------------- óculos
  if (glassStyle !== "none" && !g.back) {
    const eyeY = headY + 18;
    const fx = g.faceShift + headShift;
    const lens = glassStyle === "sunglasses" ? "#26364a" : "rgba(220, 244, 255, 0.5)";
    const cx1 = headX + hw / 2 - 7 + fx;
    const cx2 = headX + hw / 2 + 7 + fx;
    rect(cx1 - 5, eyeY - 4, 10, 8, lens, 2, glass, 1.2);
    rect(cx2 - 5, eyeY - 4, 10, 8, lens, 2, glass, 1.2);
    line(`M${cx1 + 5},${eyeY} L${cx2 - 5},${eyeY}`, glass, 1.2);
    line(`M${cx1 - 5},${eyeY} L${headX + 2},${eyeY - 1}`, glass, 1.1);
  }

  // ---------------------------------------------------------------- chapéu
  if (hatStyle !== "none") {
    const capBase = headY - 1;
    if (hatStyle === "cap") {
      path(
        `M${headX + 1},${headY + 10} Q${headX + hw / 2},${capBase + 1} ${headX + hw - 1},${headY + 10} L${
          headX + hw - 1
        },${headY + 13} L${headX + 1},${headY + 13} Z`,
        hatColor,
      );
      path(
        `M${headX + hw - 4},${headY + 10} Q${headX + hw + 11},${headY + 9} ${headX + hw + 10},${headY + 15} L${
          headX + hw - 5
        },${headY + 15} Z`,
        shade(hatColor, -26),
      );
      ellipse(headX + hw / 2, headY + 1, 1.6, 1.6, shade(hatColor, 34));
    } else if (hatStyle === "beanie") {
      path(
        `M${headX},${headY + 7} Q${headX + hw / 2},${headY - 7} ${headX + hw},${headY + 7} L${
          headX + hw
        },${headY + 12} L${headX},${headY + 12} Z`,
        hatColor,
      );
      rect(headX, headY + 9, hw, 5, shade(hatColor, 22), 2);
      ellipse(headX + hw / 2, headY - 7, 3, 3, shade(hatColor, 42));
    } else if (hatStyle === "straw") {
      ellipse(headX + hw / 2, headY + 8, hw / 2 + 10, 5, shade(hatColor, 12));
      path(
        `M${headX + 4},${headY + 8} Q${headX + hw / 2},${headY - 6} ${headX + hw - 4},${headY + 8} Z`,
        hatColor,
      );
      line(`M${headX + 4},${headY + 8} L${headX + hw - 4},${headY + 8}`, shade(hatColor, -42), 2);
    } else if (hatStyle === "band") {
      rect(headX - 1, headY + 7, hw + 2, 5, hatColor, 2);
      line(`M${headX + hw - 2},${headY + 11} L${headX + hw + 5},${headY + 15}`, shade(hatColor, -26), 2);
    }
  }

  // ---------------------------------------------------------------- acessórios
  if (accessoryStyle === "necklace") {
    line(`M${30},${shoulderY - 2} Q${32},${shoulderY + 5} ${34},${shoulderY - 2}`, accessory, 1.4);
    ellipse(32, shoulderY + 6, 2, 2, accessory);
  } else if (accessoryStyle === "scarf") {
    rect(26, shoulderY - 5, 12, 6, accessory, 3);
    rect(35, shoulderY + 1, 5, 14, accessory, 2);
    line(`M${27},${shoulderY - 2} L${37},${shoulderY - 2}`, shade(accessory, -26), 1.2);
  }

  // ---------------------------------------------------------------- braço que acena (por cima da cabeça)
  if (waving && !g.side) {
    out.push(
      `<g transform="rotate(${10 + waveAngle} ${torsoX + torsoW - 2} ${shoulderY + 8})">` +
        `<rect x="${torsoX + torsoW}" y="${shoulderY - 26}" width="8" height="34" rx="4" fill="${
          sleeveless ? skin : shade(shirt, -14)
        }"/>` +
        `<rect x="${torsoX + torsoW - 0.5}" y="${shoulderY - 33}" width="9" height="9" rx="4.5" fill="${skin}"/>` +
        `</g>`,
    );
  }

  // ---------------------------------------------------------------- vara de pesca
  if (holding) {
    const handX = torsoX + torsoW + 14;
    const handY = shoulderY + 17;
    out.push(
      `<path d="M${handX - 4},${handY + 2} Q${handX + 10},${handY - 24} ${handX + 6},${handY - 38}" fill="none" stroke="#7a4c25" stroke-width="2.4" stroke-linecap="round"/>`,
    );
    line(`M${handX + 6},${handY - 38} L${handX + 12},${handY - 46}`, "#e8e2d2", 1);
    ellipse(handX + 1, handY + 1, 3, 3, skin);
  }

  if (options.headOnly) {
    const content = out.join("");
    const transform = g.mirror ? `translate(64 0) scale(-1 1)` : "";
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="11 1 42 40">` +
      `<g transform="${transform}">${content}</g></svg>`
    );
  }

  const content = out.join("");
  const bodyTransform = g.mirror ? `translate(64 0) scale(-1 1)` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${AVATAR_W}" height="${AVATAR_H}" viewBox="0 0 ${AVATAR_W} ${AVATAR_H}">` +
    `<g transform="${bodyTransform}">${content}</g>` +
    `</svg>`
  );
}

const cache = new Map<string, string>();
const CACHE_LIMIT = 600;

export function avatarDataUri(figure: string, options: AvatarOptions = {}): string {
  const normalized = normalizeFigure(figure);
  const key = [
    normalized,
    options.direction ?? 4,
    options.headDirection ?? options.direction ?? 4,
    normalizeAction(options.action),
    Math.abs(Math.trunc(options.frame ?? 0)),
    options.headOnly ? 1 : 0,
  ].join("|");
  const hit = cache.get(key);
  if (hit) return hit;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderAvatarSvg(normalized, options))}`;
  if (cache.size > CACHE_LIMIT) cache.clear();
  cache.set(key, uri);
  return uri;
}
