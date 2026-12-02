"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LakeScene } from "@/components/marketing/LakeScene";
import { characterArtDataUri } from "@/lib/characterArt";
import { getSkin } from "@/lib/characters";
import { cn } from "@/lib/utils";

export interface GhostPlayer {
  nick: string;
  characterId: string;
  skinId: string;
  level?: number;
  spot?: number | null;
  pescando?: boolean;
}

export type SceneActivityType = "idle" | "fish" | "sell" | "cook" | "eat";

export interface SceneActivity {
  type: SceneActivityType;
  seq: number;
}

export interface PhaserGameProps {
  mode?: "lake" | "collective" | "visit";
  characterId: string;
  skinId: string;
  bioma: string;
  level?: number;
  levelCasa?: number;
  levelLago?: number;
  ghosts?: GhostPlayer[];
  nickname?: string;
  active?: boolean;
  activity?: SceneActivity;
  className?: string;
}

interface BiomeVisual {
  skyTop: number;
  skyMid: number;
  skyBottom: number;
  mountainFar: number;
  mountainNear: number;
  water: number;
  waterDeep: number;
  waterLight: number;
  land: number;
  sand: number;
  glow: number;
  grass: number;
  aurora: number[];
  night: boolean;
}

const BIOME_VISUALS: Record<string, BiomeVisual> = {
  Floresta: {
    skyTop: 0x120d24,
    skyMid: 0x2b1e4a,
    skyBottom: 0x6d4a7c,
    mountainFar: 0x2a2144,
    mountainNear: 0x1c1730,
    water: 0x1d5f6b,
    waterDeep: 0x0c3441,
    waterLight: 0x4fd1c5,
    land: 0x2f5f45,
    sand: 0x6b5a45,
    glow: 0xffd166,
    grass: 0x1a3a2c,
    aurora: [0x8b5cf6, 0xf0abfc, 0x38bdf8],
    night: true,
  },
  Gelo: {
    skyTop: 0x0e1a33,
    skyMid: 0x1d3a5c,
    skyBottom: 0x6aa9c9,
    mountainFar: 0x2f5375,
    mountainNear: 0x1d3552,
    water: 0x2a7f9e,
    waterDeep: 0x123a52,
    waterLight: 0xa5f3fc,
    land: 0x9fd7e8,
    sand: 0xdfeef7,
    glow: 0xbfe9ff,
    grass: 0x2f6a7c,
    aurora: [0x7dd3fc, 0xc4b5fd, 0xa5f3fc],
    night: true,
  },
  Vulcanico: {
    skyTop: 0x1c0f1f,
    skyMid: 0x481d3b,
    skyBottom: 0x9c3f46,
    mountainFar: 0x3a1b2f,
    mountainNear: 0x24101f,
    water: 0x3a2350,
    waterDeep: 0x160f22,
    waterLight: 0xff9a6b,
    land: 0x4a2a2a,
    sand: 0x6b3a2f,
    glow: 0xff9a6b,
    grass: 0x2a1620,
    aurora: [0xff7ab6, 0xff9a6b, 0xa78bfa],
    night: true,
  },
};

const FISH_NAMES = ["um lambari", "uma tilápia", "um bagre bigode", "um peixe-prata", "algo brilhante", "um baú afundado"];

const PLATE_FONT = '"Nunito", "Segoe UI", system-ui, sans-serif';

export default function PhaserGame({
  mode = "lake",
  characterId,
  skinId,
  bioma,
  level = 1,
  levelCasa = 1,
  levelLago = 1,
  ghosts = [],
  nickname,
  active = false,
  activity,
  className,
}: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const ghostsRef = useRef(ghosts);
  ghostsRef.current = ghosts;
  const activityRef = useRef<SceneActivity | undefined>(activity);
  activityRef.current = activity;
  const ghostKey = useMemo(
    () =>
      ghosts
        .slice(0, 24)
        .map((g) => `${g.nick}:${g.characterId}:${g.skinId}:${g.level ?? 0}:${g.pescando ? 1 : 0}`)
        .join("|"),
    [ghosts],
  );

  useEffect(() => {
    let destroyed = false;
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;

    (async () => {
      try {
        const PhaserModule: any = await import("phaser");
        const Phaser = PhaserModule?.default ?? PhaserModule;
        if (destroyed || !containerRef.current) return;

        const W = 960;
        const H = 460;
        const palette = BIOME_VISUALS[bioma] ?? BIOME_VISUALS.Floresta;
        const horizon = mode === "collective" ? 168 : 182;
        const dockY = horizon + 52;
        const tint = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

        const sceneConfig = {
          key: `FishyLake-${Math.random().toString(36).slice(2)}`,
          create(this: any) {
            const scene = this;
            const state: any = { bobber: { x: 0, y: 0 }, t: 0 };

            scene.cameras.main.fadeIn(380, 5, 4, 9);

            /* ---------------------------------------------------------- */
            /* texturas                                                    */
            /* ---------------------------------------------------------- */
            if (!scene.textures.exists("fy-water")) {
              const wg = scene.make.graphics({ x: 0, y: 0, add: false });
              wg.fillStyle(palette.water, 1).fillRect(0, 0, 64, 64);
              for (let row = 0; row < 8; row++) {
                wg.fillStyle(palette.waterDeep, 0.5).fillRect(0, row * 8 + 3, 64, 2);
                wg.fillStyle(palette.waterLight, 0.16).fillRect((row % 2) * 14, row * 8 + 1, 22, 1);
              }
              wg.fillStyle(0xffffff, 0.08).fillRect(0, 0, 64, 1);
              wg.generateTexture("fy-water", 64, 64);
              wg.destroy();
            }
            if (!scene.textures.exists("fy-spark")) {
              const sg = scene.make.graphics({ x: 0, y: 0, add: false });
              sg.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4);
              sg.fillStyle(0xffffff, 0.5).fillRect(1, 0, 2, 4);
              sg.generateTexture("fy-spark", 4, 4);
              sg.destroy();
            }
            if (!scene.textures.exists("fy-fish")) {
              const fg = scene.make.graphics({ x: 0, y: 0, add: false });
              fg.fillStyle(0x0b0a14, 1).fillRect(0, 2, 12, 5);
              fg.fillStyle(0x0b0a14, 1).fillRect(10, 0, 4, 9);
              fg.generateTexture("fy-fish", 16, 10);
              fg.destroy();
            }
            if (!scene.textures.exists("fy-firefly")) {
              const ff = scene.make.graphics({ x: 0, y: 0, add: false });
              ff.fillStyle(0xfff3b0, 1).fillRect(0, 0, 3, 3);
              ff.fillStyle(0xffffff, 0.6).fillRect(1, 0, 1, 1);
              ff.generateTexture("fy-firefly", 3, 3);
              ff.destroy();
            }

            const addSpark = (x: number, y: number, color: number, radius = 3) => {
              const g = scene.add.graphics({ x, y }).setDepth(24);
              g.fillStyle(color, 0.9).fillRect(-radius, -1, radius * 2, 2);
              g.fillStyle(color, 0.9).fillRect(-1, -radius, 2, radius * 2);
              g.fillStyle(0xffffff, 0.8).fillRect(-1, -1, 2, 2);
              scene.tweens.add({
                targets: g,
                alpha: { from: 0.9, to: 0.15 },
                scale: { from: 1, to: 0.6 },
                duration: 900 + Math.random() * 900,
                yoyo: true,
                repeat: -1,
                delay: Math.random() * 800,
                ease: "Sine.easeInOut",
              });
              return g;
            };

            /* ---------------------------------------------------------- */
            /* céu, aurora, estrelas, lua                                  */
            /* ---------------------------------------------------------- */
            const sky = scene.add.graphics().setDepth(0);
            const top = Phaser.Display.Color.ValueToColor(palette.skyTop);
            const mid = Phaser.Display.Color.ValueToColor(palette.skyMid);
            const bottom = Phaser.Display.Color.ValueToColor(palette.skyBottom);
            const bands = 26;
            for (let i = 0; i < bands; i++) {
              const t = i / (bands - 1);
              const a = t < 0.55 ? top : mid;
              const b = t < 0.55 ? mid : bottom;
              const localT = t < 0.55 ? t / 0.55 : (t - 0.55) / 0.45;
              const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, 99, Math.round(localT * 99));
              sky.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
              sky.fillRect(0, Math.floor((horizon / bands) * i), W, Math.ceil(horizon / bands) + 1);
            }

            // estrelas
            const stars = scene.add.graphics().setDepth(1);
            for (let i = 0; i < 64; i++) {
              const sx = (i * 149 + 31) % W;
              const sy = 6 + ((i * 71) % Math.max(30, horizon - 58));
              const big = i % 11 === 0;
              stars.fillStyle(0xffffff, big ? 0.85 : 0.18 + ((i * 13) % 40) / 100);
              stars.fillRect(sx, sy, big ? 2 : 1, big ? 2 : 1);
            }
            for (let i = 0; i < 5; i++) addSpark(70 + i * 190, 26 + ((i * 37) % 54), 0xffffff, 2);

            // aurora em faixas suaves
            const aurora = scene.add.graphics().setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
            palette.aurora.forEach((color, band) => {
              for (let x = 0; x < W; x += 8) {
                const wave = Math.sin((x + band * 120) / 95) * 12 + Math.sin((x + band * 40) / 43) * 4;
                const y = 24 + band * 26 + wave;
                aurora.fillStyle(color, 0.1 - band * 0.015);
                aurora.fillRect(x, y, 10, 34 + band * 6);
                aurora.fillStyle(color, 0.08 - band * 0.012);
                aurora.fillRect(x + 2, y + 10, 6, 18);
              }
            });
            scene.tweens.add({
              targets: aurora,
              alpha: { from: 0.55, to: 0.95 },
              duration: 9000,
              yoyo: true,
              repeat: -1,
              ease: "Sine.easeInOut",
            });

            // lua
            const moonX = W - 138;
            const moonY = 66;
            const moonGlow = scene.add.circle(moonX, moonY, 58, palette.glow, 0.14).setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
            scene.tweens.add({ targets: moonGlow, alpha: 0.3, scale: 1.15, duration: 4200, yoyo: true, repeat: -1 });
            const moon = scene.add.graphics().setDepth(2);
            moon.fillStyle(0xfff6d8, 1).fillCircle(moonX, moonY, 30);
            moon.fillStyle(0xfff9e8, 1).fillCircle(moonX - 6, moonY - 5, 24);
            moon.fillStyle(0xe8d9b0, 0.6).fillCircle(moonX + 9, moonY + 8, 5);
            moon.fillStyle(0xe8d9b0, 0.45).fillCircle(moonX - 6, moonY + 10, 3);
            moon.fillStyle(0xe8d9b0, 0.4).fillCircle(moonX + 2, moonY - 12, 4);

            // nuvens
            const cloudLayer = scene.add.graphics().setDepth(2);
            const drawCloud = (x: number, y: number, scale = 1, alpha = 0.5) => {
              cloudLayer.fillStyle(0xffffff, alpha);
              cloudLayer.fillEllipse(x, y, 62 * scale, 16 * scale);
              cloudLayer.fillEllipse(x + 16 * scale, y - 8 * scale, 44 * scale, 22 * scale);
              cloudLayer.fillEllipse(x + 32 * scale, y - 2 * scale, 30 * scale, 15 * scale);
              cloudLayer.fillStyle(0xffffff, alpha * 0.5);
              cloudLayer.fillEllipse(x + 8 * scale, y - 10 * scale, 24 * scale, 8 * scale);
            };
            drawCloud(96, 62, 0.9, 0.28);
            drawCloud(342, 44, 0.7, 0.2);
            drawCloud(604, 82, 1, 0.26);
            scene.tweens.add({ targets: cloudLayer, x: 58, duration: 48000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

            /* ---------------------------------------------------------- */
            /* montanhas e ilha                                            */
            /* ---------------------------------------------------------- */
            const hills = scene.add.graphics().setDepth(3);
            const drawHill = (cx: number, baseY: number, width: number, height: number, color: number) => {
              const steps = 18;
              for (let i = 0; i < steps; i++) {
                const t = i / steps;
                const stepW = width * (1 - t) + 8;
                hills.fillStyle(color, 1);
                hills.fillRect(cx - stepW / 2, baseY - (t + 0.06) * height, stepW, height / steps + 2);
              }
            };
            drawHill(120, horizon + 4, 420, 104, palette.mountainFar);
            drawHill(470, horizon + 4, 380, 78, palette.mountainNear);
            drawHill(820, horizon + 4, 430, 112, palette.mountainFar);
            // neve/brilho no topo
            hills.fillStyle(palette.waterLight, 0.18);
            hills.fillRect(96, horizon - 92, 46, 3);
            hills.fillRect(800, horizon - 100, 40, 3);
            hills.fillRect(452, horizon - 68, 34, 2);

            // pinheiros distantes
            const drawPine = (x: number, baseY: number, h: number, color: number) => {
              hills.fillStyle(color, 1);
              for (let i = 0; i < 4; i++) {
                const w = (h - i * (h / 5)) * 0.55;
                hills.fillRect(x - w / 2, baseY - (i + 1) * (h / 5), w, h / 5 + 1);
              }
              hills.fillRect(x - 1, baseY - 2, 2, 4);
            };
            drawPine(62, horizon + 2, 30, 0x141127);
            drawPine(88, horizon + 2, 22, 0x141127);
            drawPine(910, horizon + 2, 26, 0x141127);

            // ilhota com lanterna
            const island = scene.add.graphics().setDepth(3);
            island.fillStyle(0x161327, 1).fillEllipse(760, horizon + 14, 96, 20);
            island.fillStyle(palette.land, 0.8).fillEllipse(760, horizon + 12, 82, 14);
            island.fillStyle(0xa97f5c, 1).fillRect(756, horizon - 12, 4, 26);
            island.fillStyle(palette.glow, 0.95).fillRect(753, horizon - 20, 10, 8);
            island.fillStyle(0xfff6d8, 0.5).fillCircle(758, horizon - 16, 16);

            // névoa do horizonte
            const mist = scene.add.graphics().setDepth(4);
            for (let i = 0; i < 4; i++) {
              mist.fillStyle(0xffffff, 0.035);
              mist.fillRect(0, horizon - 10 + i * 5, W, 3);
            }

            /* ---------------------------------------------------------- */
            /* água                                                        */
            /* ---------------------------------------------------------- */
            const water = scene.add
              .tileSprite(0, horizon + 2, W, H - horizon - 2, "fy-water")
              .setOrigin(0, 0)
              .setDepth(5);
            water.setAlpha(0.97);

            const waterFX = scene.add.graphics().setDepth(6);
            // reflexo da lua
            for (let i = 0; i < 16; i++) {
              const y = horizon + 14 + i * 9;
              const w = 26 + Math.sin(i * 1.3) * 12 + i * 1.5;
              waterFX.fillStyle(palette.glow, 0.1 - i * 0.004);
              waterFX.fillRect(moonX - w / 2 + Math.sin(i) * 6, y, w, 2);
            }
            // reflexo da lanterna
            for (let i = 0; i < 8; i++) {
              waterFX.fillStyle(0xffd166, 0.08 - i * 0.007);
              waterFX.fillRect(754 + Math.sin(i * 1.6) * 4, horizon + 22 + i * 9, 12, 2);
            }
            // brilhos soltos
            for (let i = 0; i < 26; i++) {
              waterFX.fillStyle(0xffffff, 0.1 + (i % 4) * 0.03);
              waterFX.fillRect((i * 137) % W, horizon + 18 + ((i * 47) % (H - horizon - 40)), 8 + (i % 3) * 6, 1);
            }

            // vitórias-régias
            const lilies = scene.add.graphics().setDepth(7);
            const lilySpots = [
              [150, 286],
              [214, 318],
              [92, 348],
              [282, 372],
              [700, 306],
              [792, 344],
              [870, 288],
              [630, 386],
            ];
            lilySpots.forEach(([x, y], i) => {
              lilies.fillStyle(0x2f6b52, 1).fillEllipse(x, y, 26 - i * 0.8, 10 - i * 0.2);
              lilies.fillStyle(0x3f8a66, 1).fillEllipse(x - 2, y - 1, 20 - i * 0.6, 7);
              lilies.fillStyle(palette.waterDeep, 1).fillRect(x + 8, y - 1, 5, 4);
              if (i % 3 === 0) {
                lilies.fillStyle(0xffb7d5, 1).fillRect(x - 3, y - 5, 4, 3);
                lilies.fillStyle(0xffe6a3, 1).fillRect(x - 2, y - 4, 2, 1);
              }
            });

            // patinho
            const duck = scene.add.graphics().setDepth(8);
            duck.fillStyle(0xffd166, 1).fillEllipse(0, 0, 22, 12);
            duck.fillStyle(0xffe6a3, 1).fillEllipse(-2, -5, 11, 9);
            duck.fillStyle(0xff9a6b, 1).fillRect(3, -5, 6, 2);
            duck.fillStyle(0x2b1d3a, 1).fillRect(1, -7, 2, 2);
            duck.setPosition(430, 300);
            scene.tweens.add({
              targets: duck,
              x: 520,
              duration: 16000,
              yoyo: true,
              repeat: -1,
              ease: "Sine.easeInOut",
            });
            scene.tweens.add({ targets: duck, y: 296, duration: 2200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

            /* ---------------------------------------------------------- */
            /* margem, casa e deck                                         */
            /* ---------------------------------------------------------- */
            const shore = scene.add.graphics().setDepth(9);
            shore.fillStyle(palette.land, 1).fillRect(0, horizon + 2, W, 16);
            shore.fillStyle(palette.sand, 0.9).fillRect(0, horizon + 14, W, 6);
            shore.fillStyle(0x05040a, 0.4).fillRect(0, horizon + 20, W, 4);

            // casa
            const house = scene.add.graphics().setDepth(10);
            const drawHouse = (x: number, baseY: number, lvl: number) => {
              const wall = 0x6b4a35;
              const wallDark = 0x4a3022;
              const roof = 0x7e3b52;
              const roofDark = 0x5a2740;
              house.fillStyle(0x05040a, 0.35).fillRect(x - 10, baseY, 150, 8);
              // corpo
              house.fillStyle(wall, 1).fillRect(x, baseY - 74, 96, 74);
              house.fillStyle(wallDark, 0.55).fillRect(x + 70, baseY - 74, 26, 74);
              for (let p = 1; p < 5; p++) {
                house.fillStyle(wallDark, 0.35).fillRect(x, baseY - 74 + p * 15, 96, 2);
              }
              // telhado
              house.fillStyle(roof, 1).fillRect(x - 14, baseY - 82, 124, 10);
              house.fillStyle(roof, 1).fillRect(x - 6, baseY - 94, 108, 14);
              house.fillStyle(roofDark, 1).fillRect(x + 6, baseY - 104, 84, 12);
              house.fillStyle(roofDark, 1).fillRect(x + 30, baseY - 112, 38, 10);
              house.fillStyle(0xffffff, 0.14).fillRect(x - 14, baseY - 82, 124, 2);
              // porta
              house.fillStyle(wallDark, 1).fillRect(x + 14, baseY - 42, 22, 42);
              house.fillStyle(0xffd166, 1).fillRect(x + 30, baseY - 24, 3, 3);
              // janelas
              house.fillStyle(palette.glow, 0.95).fillRect(x + 52, baseY - 56, 24, 20);
              house.fillStyle(0xfff6d8, 0.5).fillRect(x + 53, baseY - 55, 10, 8);
              house.fillStyle(wallDark, 1).fillRect(x + 63, baseY - 56, 2, 20);
              house.fillStyle(wallDark, 1).fillRect(x + 52, baseY - 47, 24, 2);
              // varanda
              house.fillStyle(0x8a5a3b, 1).fillRect(x + 6, baseY - 6, 84, 5);
              house.fillStyle(0x5a3a26, 1).fillRect(x + 10, baseY - 1, 4, 8);
              house.fillStyle(0x5a3a26, 1).fillRect(x + 82, baseY - 1, 4, 8);
              // chaminé
              house.fillStyle(wallDark, 1).fillRect(x + 74, baseY - 126, 18, 26);
              house.fillStyle(roofDark, 1).fillRect(x + 71, baseY - 130, 24, 6);
              // luzinhas
              if (lvl >= 2) {
                for (let i = 0; i < 7; i++) {
                  house.fillStyle(i % 2 === 0 ? 0xffd166 : 0xff8fbd, 0.9);
                  house.fillRect(x - 6 + i * 17, baseY - 86, 3, 3);
                }
              }
              if (lvl >= 3) {
                // segunda janela + floreiras
                house.fillStyle(palette.glow, 0.9).fillRect(x + 16, baseY - 70, 16, 12);
                house.fillStyle(0x7cbf6a, 1).fillRect(x + 52, baseY - 32, 24, 4);
                house.fillStyle(0xff8fbd, 1).fillRect(x + 56, baseY - 35, 3, 3);
                house.fillStyle(0xffd166, 1).fillRect(x + 64, baseY - 34, 3, 3);
              }
              if (lvl >= 4) {
                house.fillStyle(wall, 1).fillRect(x + 96, baseY - 56, 34, 56);
                house.fillStyle(roof, 1).fillRect(x + 92, baseY - 64, 42, 10);
                house.fillStyle(palette.glow, 0.9).fillRect(x + 104, baseY - 44, 16, 14);
              }
              if (lvl >= 5 || levelLago >= 4) {
                house.fillStyle(0xffd166, 0.2).fillCircle(x + 48, baseY - 46, 54);
                house.fillStyle(0xc4b5fd, 1).fillRect(x + 40, baseY - 122, 4, 16);
                house.fillStyle(0xf0abfc, 1).fillRect(x + 40, baseY - 122, 12, 8);
              }
            };
            drawHouse(74, horizon + 14, levelCasa);

            // cerca
            const fence = scene.add.graphics().setDepth(10);
            for (let i = 0; i < 7; i++) {
              fence.fillStyle(0x6b4a35, 1).fillRect(214 + i * 18, horizon - 6, 4, 22);
              fence.fillStyle(0x8a5a3b, 1).fillRect(214 + i * 18, horizon - 4, 4, 2);
            }
            fence.fillStyle(0x8a5a3b, 1).fillRect(212, horizon - 1, 128, 3);

            // deck
            const deck = scene.add.graphics().setDepth(11);
            const deckX = 28;
            const deckW = 904;
            deck.fillStyle(0x05040a, 0.35).fillRect(deckX + 8, dockY + 12, deckW, 10);
            for (let i = 0; i < Math.ceil(deckW / 20); i++) {
              deck.fillStyle(i % 2 === 0 ? 0xa97f5c : 0x8f6849, 1);
              deck.fillRect(deckX + i * 20, dockY, 20, 16);
              deck.fillStyle(0x6b4a35, 1).fillRect(deckX + i * 20, dockY + 14, 20, 3);
            }
            deck.fillStyle(0xffffff, 0.16).fillRect(deckX, dockY, deckW, 2);
            for (let i = 0; i < 7; i++) {
              deck.fillStyle(0x5a3a26, 1).fillRect(deckX + 30 + i * 132, dockY + 16, 7, 30);
              deck.fillStyle(0x3f2a1c, 1).fillRect(deckX + 30 + i * 132, dockY + 42, 7, 4);
            }
            // corda
            deck.lineStyle(2, 0xd8b394, 0.6);
            deck.beginPath();
            deck.moveTo(deckX + 40, dockY + 17);
            deck.lineTo(deckX + 160, dockY + 24);
            deck.lineTo(deckX + 280, dockY + 17);
            deck.strokePath();

            // lanternas do deck
            const addLantern = (x: number, y: number) => {
              const lantern = scene.add.graphics().setDepth(14);
              lantern.fillStyle(0x3f2a1c, 1).fillRect(x - 1, y - 18, 2, 18);
              lantern.fillStyle(0x5a3a26, 1).fillRect(x - 6, y - 18, 12, 3);
              lantern.fillStyle(0xffd166, 1).fillRect(x - 5, y - 14, 10, 11);
              lantern.fillStyle(0xfff6d8, 1).fillRect(x - 3, y - 12, 5, 6);
              lantern.fillStyle(0x3f2a1c, 1).fillRect(x - 6, y - 3, 12, 2);
              const glow = scene.add.circle(x, y - 9, 20, 0xffd166, 0.12).setDepth(13).setBlendMode(Phaser.BlendModes.ADD);
              scene.tweens.add({ targets: glow, alpha: 0.26, scale: 1.18, duration: 2100 + x, yoyo: true, repeat: -1 });
            };
            addLantern(deckX + 46, dockY);
            addLantern(deckX + 804, dockY);

            /* ---------------------------------------------------------- */
            /* lojinha, forja e pontos de passeio                          */
            /* ---------------------------------------------------------- */
            const fishX = 556;
            const shopX = 846;
            const forgeX = 248;
            const homeX = 178;

            // lojinha da beira
            const stall = scene.add.graphics().setDepth(13);
            stall.fillStyle(0x05040a, 0.4).fillRect(shopX - 74, dockY + 10, 148, 8);
            stall.fillStyle(0x6b4a35, 1).fillRect(shopX - 66, dockY - 62, 5, 64);
            stall.fillStyle(0x6b4a35, 1).fillRect(shopX + 61, dockY - 62, 5, 64);
            stall.fillStyle(0x8a5a3b, 1).fillRect(shopX - 70, dockY - 38, 140, 12);
            stall.fillStyle(0xa97f5c, 1).fillRect(shopX - 70, dockY - 38, 140, 3);
            stall.fillStyle(0x4a3022, 1).fillRect(shopX - 66, dockY - 26, 132, 26);
            // toldo listrado
            for (let i = 0; i < 7; i++) {
              stall.fillStyle(i % 2 === 0 ? 0xf3a7c9 : 0xf7f1ff, 1);
              stall.fillRect(shopX - 74 + i * 21, dockY - 72, 21, 10);
              stall.fillRect(shopX - 74 + i * 21, dockY - 62, 21, 4);
            }
            stall.fillStyle(0x5a2740, 1).fillRect(shopX - 74, dockY - 76, 148, 4);
            // peixinhos na bancada
            stall.fillStyle(0x9ad7e6, 1).fillRect(shopX - 40, dockY - 34, 16, 6);
            stall.fillStyle(0xffb7a0, 1).fillRect(shopX - 8, dockY - 35, 14, 7);
            stall.fillStyle(0xc4b5fd, 1).fillRect(shopX + 26, dockY - 33, 15, 5);
            // caixotes
            stall.fillStyle(0x8f6849, 1).fillRect(shopX - 52, dockY - 8, 24, 10);
            stall.fillStyle(0x6b4a35, 1).fillRect(shopX - 52, dockY - 8, 24, 2);
            stall.fillStyle(0x8f6849, 1).fillRect(shopX - 18, dockY - 6, 18, 8);
            const stallGlow = scene.add.circle(shopX, dockY - 84, 34, 0xffd166, 0.12).setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
            scene.tweens.add({ targets: stallGlow, alpha: 0.24, scale: 1.12, duration: 3200, yoyo: true, repeat: -1 });

            // atendente da lojinha (fica atrás do balcão)
            const keeper = scene.add.graphics().setDepth(12);
            keeper.fillStyle(0x2a1f36, 0.35).fillEllipse(shopX + 12, dockY - 24, 26, 6);
            keeper.fillStyle(0x6b4a74, 1).fillRect(shopX + 4, dockY - 50, 16, 24);
            keeper.fillStyle(0xf7ecd9, 1).fillRect(shopX + 3, dockY - 58, 18, 9);
            keeper.fillStyle(0x3a2b45, 1).fillRect(shopX + 5, dockY - 54, 3, 3);
            keeper.fillStyle(0x3a2b45, 1).fillRect(shopX + 15, dockY - 54, 3, 3);
            keeper.fillStyle(0xffb7a0, 1).fillRect(shopX + 8, dockY - 49, 7, 2);
            keeper.fillStyle(0xffd166, 0.9).fillRect(shopX + 6, dockY - 62, 14, 4);
            scene.tweens.add({
              targets: keeper,
              y: 2,
              duration: 1800,
              yoyo: true,
              repeat: -1,
              ease: "Sine.easeInOut",
            });

            // fornalha ao ar livre
            const forge = scene.add.graphics().setDepth(13);
            forge.fillStyle(0x05040a, 0.4).fillRect(forgeX - 34, dockY + 10, 72, 8);
            forge.fillStyle(0x4a4350, 1).fillRect(forgeX - 30, dockY - 52, 60, 56);
            forge.fillStyle(0x5f5668, 1).fillRect(forgeX - 34, dockY - 56, 68, 6);
            forge.fillStyle(0x2c2734, 1).fillRect(forgeX - 18, dockY - 36, 36, 26);
            forge.fillStyle(0xff9a4c, 1).fillRect(forgeX - 13, dockY - 27, 26, 17);
            forge.fillStyle(0xffd166, 1).fillRect(forgeX - 7, dockY - 22, 14, 12);
            forge.fillStyle(0x3a2b45, 1).fillRect(forgeX - 6, dockY - 86, 12, 30);
            forge.fillStyle(0x2c2734, 1).fillRect(forgeX - 10, dockY - 90, 20, 5);
            const forgeGlow = scene.add.circle(forgeX, dockY - 20, 48, 0xff8a4c, 0.16).setDepth(12).setBlendMode(Phaser.BlendModes.ADD);
            scene.tweens.add({ targets: forgeGlow, alpha: 0.34, scale: 1.1, duration: 1700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
            scene.add.particles(forgeX - 4, dockY - 92, "fy-spark", {
              speedY: { min: -22, max: -10 },
              speedX: { min: -6, max: 8 },
              lifespan: 2400,
              frequency: 620,
              quantity: 1,
              scale: { start: 1.5, end: 0 },
              alpha: { start: 0.25, end: 0 },
              tint: 0xd8cfe8,
            }).setDepth(13);

            const sign = (x: number, y: number, text: string, color = "#f7f4ff") => {
              const label = scene.add
                .text(x, y, text, {
                  fontFamily: PLATE_FONT,
                  fontSize: "9px",
                  fontStyle: "800",
                  color,
                  backgroundColor: "#0b0912",
                  padding: { x: 5, y: 2 },
                })
                .setOrigin(0.5, 0.5)
                .setDepth(24)
                .setAlpha(0.9);
              return label;
            };
            sign(shopX, dockY - 92, "LOJINHA", "#ffd166");
            sign(forgeX, dockY - 104, "FORJA", "#ffb18a");
            sign(homeX, dockY - 2, "CASINHA", "#c4b5fd");
            sign(fishX, dockY - 2, "PESCA", "#a5f3fc");

            // balde e caixa no deck
            const props = scene.add.graphics().setDepth(13);
            props.fillStyle(0x6b4a35, 1).fillRect(deckX + 434, dockY - 14, 18, 14);
            props.fillStyle(0x8f6849, 1).fillRect(deckX + 434, dockY - 14, 18, 3);
            props.fillStyle(0xc9a27e, 1).fillRect(deckX + 438, dockY - 18, 2, 4);
            props.fillRect(deckX + 446, dockY - 18, 2, 4);
            props.fillStyle(0x8f6849, 1).fillRect(deckX + 386, dockY - 12, 26, 12);
            props.fillStyle(0xa97f5c, 1).fillRect(deckX + 386, dockY - 12, 26, 2);
            props.fillStyle(0xff8fbd, 1).fillRect(deckX + 396, dockY - 16, 6, 4);

            // barquinho
            if (levelCasa >= 4) {
              const boat = scene.add.graphics().setDepth(8);
              boat.fillStyle(0x8f6849, 1).fillEllipse(0, 0, 54, 14);
              boat.fillStyle(0xa97f5c, 1).fillRect(-20, -6, 40, 7);
              boat.fillStyle(0x5a3a26, 1).fillRect(-2, -24, 3, 18);
              boat.fillStyle(0xffd166, 1).fillRect(2, -24, 14, 10);
              boat.setPosition(180, 392);
              scene.tweens.add({ targets: boat, x: 260, duration: 11000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
              scene.tweens.add({ targets: boat, y: 388, duration: 2600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
            }

            /* ---------------------------------------------------------- */
            /* fumaça e vaga-lumes                                         */
            /* ---------------------------------------------------------- */
            scene.add
              .particles(148, horizon - 118, "fy-spark", {
                speedY: { min: -18, max: -8 },
                speedX: { min: -6, max: 6 },
                lifespan: 2600,
                frequency: 460,
                quantity: 1,
                scale: { start: 1.4, end: 0 },
                alpha: { start: 0.22, end: 0 },
                tint: 0xd8cfe8,
              })
              .setDepth(10);

            scene.add
              .particles(0, 0, "fy-firefly", {
                x: { min: 60, max: W - 40 },
                y: { min: horizon + 20, max: H - 50 },
                lifespan: 5200,
                frequency: 520,
                quantity: 1,
                speedX: { min: -12, max: 12 },
                speedY: { min: -14, max: 6 },
                scale: { start: 0.9, end: 0 },
                alpha: { start: 0.9, end: 0 },
                tint: [0xfff3b0, 0xc4b5fd, 0xa5f3fc],
              })
              .setDepth(22);

            /* ---------------------------------------------------------- */
            /* personagens                                                 */
            /* ---------------------------------------------------------- */
            let playerX = fishX;
            const playerFoot = dockY + 15;
            const playerHeight = 86;
            let playerSprite: any = null;
            let playerPlate: any = null;
            let playerShadow: any = null;
            let playerGlow: any = null;
            let playerEmitter: any = null;
            let walkTween: any = null;
            let walking = false;
            let playerAction: SceneActivityType | "walk" = active ? "fish" : "idle";
            let seenActivity = activityRef.current?.seq ?? 0;

            type SpriteSpec = {
              characterId: string;
              skinId: string;
              skinNome: string;
              nick: string;
              level: number;
              x: number;
              foot: number;
              height: number;
              player: boolean;
              bobX: number;
              bobY: number;
              xp?: number;
            };

            const specs: SpriteSpec[] = [];

            const ghostList = ghostsRef.current.slice(0, 9);
            const ghostSlots = [
              [64, 0],
              [150, 1],
              [236, 2],
              [76, 3],
              [326, 4],
              [418, 5],
              [816, 6],
              [896, 7],
              [700, 8],
            ];
            ghostList.forEach((ghost, index) => {
              const slot = ghostSlots[index] ?? [60 + index * 80, index % 2];
              const deep = slot[1] % 2 === 0;
              const h = deep ? 52 : 46;
              specs.push({
                characterId: ghost.characterId,
                skinId: ghost.skinId,
                skinNome: getSkin(ghost.skinId).nome,
                nick: ghost.nick,
                level: ghost.level ?? 1,
                x: slot[0],
                foot: H - (deep ? 40 : 24),
                height: h,
                player: false,
                bobX: slot[0] + 28 + (index % 3) * 10,
                bobY: horizon + 96 + (index % 4) * 18,
              });
            });

            specs.push({
              characterId,
              skinId,
              skinNome: getSkin(skinId).nome,
              nick: nickname ?? "você",
              level,
              x: playerX,
              foot: playerFoot,
              height: playerHeight,
              player: true,
              bobX: playerX + 96,
              bobY: horizon + 132,
            });

            const loaders = new Map<string, (() => void)[]>();

            const ensureTexture = (key: string, artCharacter: string, artSkin: string, then: () => void) => {
              if (scene.textures.exists(key)) {
                then();
                return;
              }
              const waiting = loaders.get(key);
              if (waiting) {
                waiting.push(then);
                return;
              }
              loaders.set(key, [then]);
              const image = new Image();
              image.onload = () => {
                const canvas = document.createElement("canvas");
                canvas.width = 640;
                canvas.height = 800;
                const ctx = canvas.getContext("2d");
                if (ctx) {
                  ctx.imageSmoothingEnabled = false;
                  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
                  scene.textures.addCanvas(key, canvas);
                  const texture = scene.textures.get(key);
                  if (texture?.setFilter) texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
                }
                (loaders.get(key) ?? []).forEach((fn) => fn());
                loaders.delete(key);
              };
              image.onerror = () => {
                const callbacks = loaders.get(key) ?? [];
                loaders.delete(key);
                callbacks.forEach((fn) => fn());
              };
              image.src = characterArtDataUri(artCharacter, artSkin, { scale: 2 });
            };

            const buildPlate = (spec: SpriteSpec, aura: number, depth: number) => {
              const plate = scene.add.container(spec.x, spec.foot - spec.height - 10).setDepth(depth);
              const name = scene.add
                .text(0, 0, spec.nick, {
                  fontFamily: PLATE_FONT,
                  fontSize: spec.player ? "10px" : "8px",
                  fontStyle: "800",
                  color: "#f7f4ff",
                })
                .setOrigin(0, 0.5);
              name.setShadow(0, 1, "#05040a", 3, true, true);

              const levelLabel = scene.add
                .text(0, 0, `${spec.level}`, {
                  fontFamily: PLATE_FONT,
                  fontSize: "7px",
                  fontStyle: "800",
                  color: "#1b0a27",
                })
                .setOrigin(0.5, 0.5);

              const chipW = Math.max(14, levelLabel.width + 5);
              const width = Math.max(46, chipW + name.width + 12);
              const bg = scene.add.graphics();
              bg.fillStyle(0x05040a, spec.player ? 0.9 : 0.76).fillRoundedRect(-width / 2, -8, width, 16, 6);
              bg.lineStyle(1.2, spec.player ? 0xffd166 : aura, spec.player ? 1 : 0.75);
              bg.strokeRoundedRect(-width / 2, -8, width, 16, 6);
              bg.fillStyle(spec.player ? 0xffd166 : aura, 1).fillRoundedRect(-width / 2 + 1.5, -6.5, chipW, 13, 3);
              bg.fillStyle(0xffffff, 0.18).fillRoundedRect(-width / 2 + 1.5, -6.5, chipW, 5, 2);

              levelLabel.setPosition(-width / 2 + 1.5 + chipW / 2, 0);
              name.setPosition(-width / 2 + chipW + 8, 0);
              plate.add([bg, levelLabel, name]);

              if (spec.player) {
                const star = scene.add
                  .text(0, -14, "✦", { fontFamily: PLATE_FONT, fontSize: "9px", color: "#ffd166" })
                  .setOrigin(0.5);
                plate.add(star);
              }

              plate.setAlpha(0);
              scene.tweens.add({ targets: plate, alpha: 1, duration: 420, delay: 120 });
              return plate;
            };

            specs.forEach((spec, specIndex) => {
              const skin = getSkin(spec.skinId);
              const key = `fy-hero-${spec.characterId}-${spec.skinId}`;
              const aura = tint(skin.corAura);

              ensureTexture(key, spec.characterId, spec.skinId, () => {
                if (destroyed || !scene.textures.exists(key)) return;

                const shadow = scene.add.graphics().setDepth(spec.player ? 18 : 14);
                shadow.fillStyle(0x05040a, spec.player ? 0.4 : 0.28);
                shadow.fillEllipse(0, 1, spec.height * 0.34, spec.height * 0.08);
                shadow.setPosition(spec.x, spec.foot);

                if (spec.player) {
                  playerShadow = shadow;
                  const glow = scene.add
                    .ellipse(spec.x, spec.foot - spec.height * 0.45, spec.height * 0.62, spec.height * 0.95, aura, 0.1)
                    .setDepth(12)
                    .setBlendMode(Phaser.BlendModes.ADD);
                  playerGlow = glow;
                  scene.tweens.add({
                    targets: glow,
                    alpha: 0.22,
                    scaleX: 1.08,
                    scaleY: 1.03,
                    duration: 2400,
                    yoyo: true,
                    repeat: -1,
                    ease: "Sine.easeInOut",
                  });
                }

                const sprite = scene.add.image(spec.x, spec.foot, key).setOrigin(0.5, 1);
                sprite.setDisplaySize(spec.height * 0.8, spec.height);
                sprite.setDepth(spec.player ? 20 : 15 + specIndex * 0.01);
                if (spec.player) playerSprite = sprite;

                scene.tweens.add({
                  targets: sprite,
                  y: spec.foot - (spec.player ? 3 : 2),
                  duration: 1600 + specIndex * 90,
                  yoyo: true,
                  repeat: -1,
                  ease: "Sine.easeInOut",
                });

                const plate = buildPlate(spec, aura, spec.player ? 32 : 28);
                if (spec.player) {
                  playerPlate = plate;
                } else {
                  scene.tweens.add({
                    targets: plate,
                    y: plate.y - 2,
                    duration: 1600 + specIndex * 90,
                    yoyo: true,
                    repeat: -1,
                    ease: "Sine.easeInOut",
                  });
                }

                if (spec.player) {
                  // vara + linha desenhadas no loop
                } else {
                  const handX = spec.x + spec.height * 0.2;
                  const handY = spec.foot - spec.height * 0.42;
                  const rod = scene.add.graphics().setDepth(16);
                  rod.lineStyle(2, 0x8f6849, 1).lineBetween(handX, handY, handX + 26, handY - 26);
                  rod.lineStyle(1, 0xf4f1ff, 0.35).lineBetween(handX + 26, handY - 26, spec.bobX, spec.bobY);
                  rod.fillStyle(0xff8fbd, 1).fillCircle(spec.bobX, spec.bobY, 2.5);
                  rod.lineStyle(1, aura, 0.35).strokeEllipse(spec.bobX, spec.bobY + 4, 18, 5);
                }

                if (skin.particulas !== "none") {
                  const config: any = {
                    speedY: { min: -24, max: -8 },
                    speedX: { min: -8, max: 8 },
                    lifespan: 2600,
                    frequency: spec.player ? 320 : 620,
                    quantity: 1,
                    scale: { start: 0.9, end: 0 },
                    alpha: { start: 0.8, end: 0 },
                    tint: tint(skin.corParticula),
                    blendMode: "ADD",
                    emitZone: {
                      type: "random",
                      source: new Phaser.Geom.Rectangle(
                        -spec.height * 0.16,
                        -spec.height * 0.92,
                        spec.height * 0.32,
                        spec.height * 0.85,
                      ),
                      quantity: 1,
                    },
                  };
                  if (skin.particulas === "leaves" || skin.particulas === "snow") {
                    config.speedY = { min: 8, max: 22 };
                    config.gravityY = 8;
                    config.blendMode = "NORMAL";
                  }
                  if (skin.particulas === "fire") config.gravityY = -10;
                  if (skin.particulas === "bubbles" || skin.particulas === "confetti") config.blendMode = "NORMAL";
                  const emitter = scene.add.particles(spec.x, spec.foot, "fy-spark", config).setDepth(19);
                  if (spec.player) playerEmitter = emitter;
                }
              });
            });

            /* ---------------------------------------------------------- */
            /* vida na beira: andar e agir                                 */
            /* ---------------------------------------------------------- */
            const say = (text: string, x: number, y: number) => {
              if (destroyed) return;
              const bubble = scene.add
                .text(x, y, text, {
                  fontFamily: PLATE_FONT,
                  fontSize: "10px",
                  fontStyle: "700",
                  color: "#0b0912",
                  backgroundColor: "#f7f4ff",
                  padding: { x: 6, y: 3 },
                })
                .setOrigin(0.5, 1)
                .setDepth(46)
                .setAlpha(0);
              scene.tweens.add({
                targets: bubble,
                alpha: 1,
                y: y - 10,
                duration: 260,
                yoyo: true,
                hold: 2100,
                onComplete: () => bubble.destroy(),
              });
            };

            const coins = scene.add.particles(0, 0, "fy-spark", {
              speed: { min: 30, max: 80 },
              angle: { min: 220, max: 320 },
              gravityY: 140,
              lifespan: 900,
              scale: { start: 1.4, end: 0 },
              tint: [0xffd166, 0xfff3b0, 0xff8fbd],
              emitting: false,
              quantity: 1,
            }).setDepth(24);

            const walkTo = (x: number, onArrive?: () => void) => {
              if (!playerSprite) {
                playerX = x;
                onArrive?.();
                return;
              }
              const distance = Math.abs(playerSprite.x - x);
              if (distance < 3) {
                onArrive?.();
                return;
              }
              walking = true;
              playerAction = "walk";
              playerSprite.setFlipX(x < playerSprite.x);
              walkTween?.stop();
              walkTween = scene.tweens.add({
                targets: playerSprite,
                x,
                duration: Math.min(2400, 420 + distance * 3.4),
                ease: "Sine.easeInOut",
                onComplete: () => {
                  if (destroyed) return;
                  walking = false;
                  playerX = playerSprite.x;
                  onArrive?.();
                },
              });
            };

            const performActivity = (type: SceneActivityType) => {
              if (!playerSprite) return;
              if (type === "idle") {
                playerAction = "idle";
                return;
              }
              const destino =
                type === "fish" ? fishX : type === "sell" ? shopX - 34 : type === "cook" ? forgeX + 42 : homeX;
              const viagem =
                type === "fish"
                  ? "indo para a beirada pescar…"
                  : type === "sell"
                    ? "levando os peixes para a lojinha…"
                    : type === "cook"
                      ? "voltando para acender a forja…"
                      : "entrando na casinha para comer…";
              say(viagem, playerSprite.x, playerFoot - playerHeight - 26);
              walkTo(destino, () => {
                if (destroyed) return;
                if (type === "fish") {
                  playerAction = "fish";
                  say("vara na água… agora é esperar", playerSprite.x, playerFoot - playerHeight - 26);
                  scene.time.delayedCall(520, () => {
                    if (!destroyed) splash.explode(6, state.bobber.x || playerSprite.x + 90, state.bobber.y || horizon + 132);
                  });
                  return;
                }
                playerAction = "idle";
                if (type === "sell") {
                  say("peixinhos vendidos! +conchas", playerSprite.x, playerFoot - playerHeight - 26);
                  coins.explode(10, playerSprite.x + 14, playerFoot - 24);
                } else if (type === "cook") {
                  say("fogo aceso: peixe assando", playerSprite.x, playerFoot - playerHeight - 26);
                  coins.explode(6, forgeX, dockY - 24);
                } else {
                  say("comendo quentinho na casinha", playerSprite.x, playerFoot - playerHeight - 26);
                }
                scene.time.delayedCall(4200, () => {
                  if (!destroyed && playerAction !== "fish" && !walking) playerAction = "idle";
                });
              });
            };

            // passeio ambiente: a beira nunca fica parada
            scene.time.addEvent({
              delay: 13000,
              loop: true,
              callback: () => {
                if (destroyed || walking || !playerSprite || playerAction !== "idle") return;
                if (activityRef.current && activityRef.current.seq !== seenActivity) return;
                const spots = [fishX, shopX - 34, forgeX + 42, homeX];
                const alvo = spots[Math.floor(Math.random() * spots.length)];
                if (Math.abs(playerSprite.x - alvo) < 24) return;
                say("passeando pela beira…", playerSprite.x, playerFoot - playerHeight - 26);
                walkTo(alvo, () => {
                  if (destroyed) return;
                  playerAction = "idle";
                  if (Math.abs(playerSprite.x - (shopX - 34)) < 8) say("conferindo a lojinha…", playerSprite.x, playerFoot - playerHeight - 26);
                  else if (Math.abs(playerSprite.x - (forgeX + 42)) < 8) say("a forja tá quentinha", playerSprite.x, playerFoot - playerHeight - 26);
                });
              },
            });

            /* ---------------------------------------------------------- */
            /* vara do jogador                                             */
            /* ---------------------------------------------------------- */
            const rodGfx = scene.add.graphics().setDepth(23);
            const splash = scene.add.particles(0, 0, "fy-spark", {
              speed: { min: 30, max: 95 },
              angle: { min: 210, max: 330 },
              gravityY: 200,
              lifespan: 700,
              scale: { start: 1.1, end: 0 },
              tint: [0xd7f4f9, 0xa5f6f0, 0xffffff],
              emitting: false,
              quantity: 1,
            }).setDepth(24);

            /* ---------------------------------------------------------- */
            /* peixinhos pulando e balões                                  */
            /* ---------------------------------------------------------- */
            scene.time.addEvent({
              delay: 5200,
              loop: true,
              callback: () => {
                if (destroyed) return;
                const fx = 120 + Math.random() * (W - 240);
                const fy = horizon + 70 + Math.random() * 110;
                const fish = scene.add.image(fx, fy, "fy-fish").setAlpha(0.8).setDepth(22).setScale(1.3);
                scene.tweens.add({
                  targets: fish,
                  y: fy - 42,
                  angle: 24,
                  duration: 620,
                  ease: "Sine.easeOut",
                  yoyo: true,
                  onComplete: () => {
                    splash.explode(6, fx, fy);
                    fish.destroy();
                  },
                });
              },
            });

            if (ghostList.length > 0) {
              const plates = ghostList.map((ghost, index) => ({
                nick: ghost.nick,
                x: (ghostSlots[index] ?? [60 + index * 80])[0],
                y: H - 90,
              }));
              scene.time.addEvent({
                delay: 7600,
                loop: true,
                callback: () => {
                  if (destroyed) return;
                  const ghost = plates[Math.floor(Math.random() * plates.length)];
                  if (!ghost) return;
                  const fish = FISH_NAMES[Math.floor(Math.random() * FISH_NAMES.length)];
                  const balloon = scene.add
                    .text(ghost.x, ghost.y, `${ghost.nick} pescou ${fish}`, {
                      fontFamily: PLATE_FONT,
                      fontSize: "11px",
                      fontStyle: "700",
                      color: "#0b0912",
                      backgroundColor: "#f7f4ff",
                      padding: { x: 7, y: 4 },
                    })
                    .setOrigin(0.5)
                    .setAlpha(0)
                    .setDepth(40);
                  scene.tweens.add({
                    targets: balloon,
                    alpha: 1,
                    y: ghost.y - 16,
                    duration: 380,
                    yoyo: true,
                    hold: 2400,
                    onComplete: () => balloon.destroy(),
                  });
                },
              });
            }

            /* ---------------------------------------------------------- */
            /* primeiro plano                                              */
            /* ---------------------------------------------------------- */
            const nearShore = scene.add.graphics().setDepth(26);
            nearShore.fillStyle(0x05040a, 0.85).fillRect(0, H - 40, W, 40);
            nearShore.fillStyle(palette.grass, 1).fillEllipse(W / 2, H - 30, W + 120, 46);
            for (let i = 0; i < 34; i++) {
              const gx = (i * 83) % W;
              const gh = 6 + ((i * 7) % 14);
              nearShore.fillStyle(palette.grass, 1).fillRect(gx, H - 40 - gh, 2, gh);
              nearShore.fillStyle(palette.land, 0.8).fillRect(gx, H - 40 - gh, 1, gh);
            }
            for (let i = 0; i < 12; i++) {
              const sx = (i * 197 + 40) % W;
              nearShore.fillStyle(0x3a3450, 0.8).fillEllipse(sx, H - 34, 8, 3);
            }
            // juncos na beira
            for (let i = 0; i < 9; i++) {
              const rx = 24 + i * 112 + (i % 2) * 24;
              const rh = 26 + (i % 4) * 10;
              const reed = scene.add.graphics().setDepth(27);
              reed.lineStyle(2, 0x2f6b52, 1).lineBetween(rx, H - 36, rx + 3, H - 36 - rh);
              reed.fillStyle(0x8f6849, 1).fillRect(rx + 1, H - 38 - rh, 4, 8);
              reed.fillStyle(0x3f8a66, 0.9).fillRect(rx + 2, H - 34 - rh, 3, rh - 6);
            }

            // vinheta
            const vignette = scene.add.graphics().setDepth(50);
            vignette.fillStyle(0x05040a, 0.34).fillRect(0, 0, W, 10);
            vignette.fillStyle(0x05040a, 0.3).fillRect(0, 0, 8, H);
            vignette.fillStyle(0x05040a, 0.3).fillRect(W - 8, 0, 8, H);
            vignette.fillStyle(0x05040a, 0.42).fillRect(0, H - 8, W, 8);

            /* ---------------------------------------------------------- */
            /* loop                                                        */
            /* ---------------------------------------------------------- */
            scene.__fishy = state;
            scene.__fishy.updateVisuals = (time: number) => {
              const t = time / 1000;
              water.tilePositionX += 0.18;
              water.tilePositionY = Math.sin(t * 0.55) * 2;
              aurora.x = Math.sin(t * 0.08) * 14;
              duck.rotation = Math.sin(t * 1.1) * 0.04;

              // novas ordens vindas do React (pescar, vender, assar, comer)
              const incoming = activityRef.current;
              if (incoming && incoming.seq !== seenActivity) {
                seenActivity = incoming.seq;
                performActivity(incoming.type);
              }

              const px = playerSprite?.x ?? playerX;
              const foot = playerSprite?.y ?? playerFoot;
              const h = playerHeight;
              const facing = playerSprite?.flipX ? -1 : 1;
              const fishing = playerAction === "fish";

              if (playerPlate && playerSprite) {
                playerPlate.setPosition(Math.round(playerSprite.x), Math.round(playerSprite.y - h - 8));
              }
              if (playerShadow && playerSprite) {
                playerShadow.setPosition(playerSprite.x, playerSprite.y + 1);
              }
              if (playerGlow && playerSprite) {
                playerGlow.x = playerSprite.x;
              }
              if (playerEmitter && playerSprite) {
                playerEmitter.setPosition(playerSprite.x, playerSprite.y);
              }

              const bobX = px + facing * h * 1.25 + Math.sin(t * 0.9) * 4;
              const bobY = horizon + 132 + Math.sin(t * 1.8) * 4;
              state.bobber.x = bobX;
              state.bobber.y = bobY;

              const handX = px + facing * h * 0.16;
              const handY = foot - h * 0.46;
              const tipX = px + facing * h * 0.5;
              const tipY = foot - h * 0.98;

              rodGfx.clear();
              if (fishing) {
                rodGfx.lineStyle(2, 0x8f6849, 1).lineBetween(handX, handY, tipX, tipY);
                rodGfx.lineStyle(1.5, 0xd8b394, 1).lineBetween(handX + 1, handY - 1, tipX, tipY + 1);
                rodGfx.lineStyle(1, 0xf7f4ff, 0.75).lineBetween(tipX, tipY, bobX, bobY);
                rodGfx.fillStyle(0xff8fbd, 1).fillCircle(bobX, bobY, 3.5);
                rodGfx.fillStyle(0xf7f4ff, 1).fillRect(bobX - 1, bobY - 4, 2, 4);
                rodGfx.lineStyle(1, 0xa5f3fc, 0.3);
                rodGfx.strokeEllipse(bobX, bobY + 6, 24 + Math.sin(t * 2) * 7, 7);
                rodGfx.strokeEllipse(bobX, bobY + 6, 42 + Math.cos(t * 1.4) * 9, 10);
              }
            };

            if (active) {
              scene.time.addEvent({
                delay: 3200,
                loop: true,
                callback: () => {
                  if (!destroyed) splash.explode(6, state.bobber.x, state.bobber.y);
                },
              });
            }
          },
          update(this: any, time: number) {
            this.__fishy?.updateVisuals?.(time);
          },
        };

        game = new Phaser.Game({
          type: Phaser.AUTO,
          width: W,
          height: H,
          parent: containerRef.current,
          backgroundColor: "#05040a",
          pixelArt: false,
          roundPixels: false,
          antialias: true,
          transparent: false,
          scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH,
          },
          scene: [sceneConfig],
        });
      } catch (error) {
        console.error("[phaser]", error);
        setFailed(true);
      }
    })();

    return () => {
      destroyed = true;
      try {
        game?.destroy(true);
      } catch {
        // ignora
      }
      game = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, characterId, skinId, bioma, levelCasa, levelLago, ghostKey, active, nickname, level]);

  if (failed) {
    return (
      <div className={cn("relative overflow-hidden rounded-[14px] border border-white/10", className)}>
        <LakeScene variant={mode === "collective" ? "coletivo" : "lago"} level={levelCasa} ghostCount={ghosts.length} />
        <p className="absolute bottom-2 left-2 rounded-full border border-white/10 bg-black/70 px-2 py-1 text-[10px] text-cream">
          Modo ilustração (canvas indisponível neste navegador)
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Lago em pixel art com ${nickname ?? "seu avatar"} pescando`}
      className={cn(
        "relative aspect-[16/9] w-full overflow-hidden rounded-[14px] bg-night sm:aspect-[24/11]",
        className,
      )}
    />
  );
}
