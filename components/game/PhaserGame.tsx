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
  className?: string;
}

const BIOME_VISUALS: Record<
  string,
  { skyTop: number; skyBottom: number; water: number; waterDeep: number; land: number; sand: number; glow: number }
> = {
  Floresta: {
    skyTop: 0x1f7188,
    skyBottom: 0x74d3e3,
    water: 0x2b93ab,
    waterDeep: 0x1a5668,
    land: 0x58a04c,
    sand: 0xe3c184,
    glow: 0xf7cf62,
  },
  Gelo: {
    skyTop: 0x74d3e3,
    skyBottom: 0xd7f4f9,
    water: 0x74d3e3,
    waterDeep: 0x2b93ab,
    land: 0xd7f4f9,
    sand: 0xfff8e7,
    glow: 0xffffff,
  },
  Vulcanico: {
    skyTop: 0x6d4fbc,
    skyBottom: 0xef7d5b,
    water: 0x6d4fbc,
    waterDeep: 0x102a36,
    land: 0x5c6773,
    sand: 0x8a5a3b,
    glow: 0xef7d5b,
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
  className,
}: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const ghostsRef = useRef(ghosts);
  ghostsRef.current = ghosts;
  const ghostKey = useMemo(
    () => ghosts.map((g) => `${g.nick}:${g.characterId}:${g.skinId}:${g.level ?? 0}:${g.pescando ? 1 : 0}`).join("|"),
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
        const H = 440;
        const palette = BIOME_VISUALS[bioma] ?? BIOME_VISUALS.Floresta;
        const horizon = mode === "collective" ? 188 : 212;
        const tint = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

        const sceneConfig = {
          key: "FishyLakeScene",
          create(this: any) {
            const scene = this;
            const state: any = { bobber: { x: 0, y: 0 }, time: 0 };

            scene.cameras.main.fadeIn(350, 10, 26, 34);

            /* ---------------- texturas procedurais do cenário ---------------- */
            if (!scene.textures.exists("fishy-water")) {
              const wg = scene.make.graphics({ x: 0, y: 0, add: false });
              wg.fillStyle(palette.water, 1).fillRect(0, 0, 64, 64);
              for (let row = 0; row < 8; row++) {
                wg.fillStyle(palette.waterDeep, 0.55).fillRect(0, row * 8 + 3, 64, 2);
                wg.fillStyle(0xffffff, 0.12).fillRect((row % 2) * 12, row * 8, 26, 1);
              }
              wg.generateTexture("fishy-water", 64, 64);
              wg.destroy();
            }
            if (!scene.textures.exists("fishy-spark")) {
              const sg = scene.make.graphics({ x: 0, y: 0, add: false });
              sg.fillStyle(0xffffff, 1).fillRect(0, 0, 4, 4);
              sg.generateTexture("fishy-spark", 4, 4);
              sg.destroy();
            }
            if (!scene.textures.exists("fishy-fish")) {
              const fg = scene.make.graphics({ x: 0, y: 0, add: false });
              fg.fillStyle(0x0d1b24, 1).fillRect(0, 2, 12, 5);
              fg.fillStyle(0x0d1b24, 1).fillRect(10, 0, 4, 9);
              fg.generateTexture("fishy-fish", 16, 10);
              fg.destroy();
            }

            /* ---------------- céu ---------------- */
            const sky = scene.add.graphics();
            const top = Phaser.Display.Color.ValueToColor(palette.skyTop);
            const bottom = Phaser.Display.Color.ValueToColor(palette.skyBottom);
            const bands = 24;
            for (let i = 0; i < bands; i++) {
              const c = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, bands - 1, i);
              sky.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
              sky.fillRect(0, Math.floor((horizon / bands) * i), W, Math.ceil(horizon / bands) + 1);
            }

            for (let i = 0; i < 34; i++) {
              const sx = (i * 137) % W;
              const sy = 10 + ((i * 53) % (horizon - 60));
              sky.fillStyle(0xffffff, i % 4 === 0 ? 0.5 : 0.22);
              sky.fillRect(sx, sy, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
            }

            sky.fillStyle(palette.glow, 0.18).fillCircle(W - 110, 62, 40);
            sky.fillStyle(palette.glow, 0.9).fillCircle(W - 110, 62, 24);
            sky.fillStyle(0xffffff, 0.5).fillRect(W - 134, 56, 18, 5);

            const cloudLayer = scene.add.graphics();
            const drawCloud = (x: number, y: number, scale = 1) => {
              cloudLayer.fillStyle(0xffffff, 0.55);
              cloudLayer.fillEllipse(x, y, 58 * scale, 16 * scale);
              cloudLayer.fillEllipse(x + 14 * scale, y - 8 * scale, 42 * scale, 22 * scale);
              cloudLayer.fillEllipse(x + 30 * scale, y - 3 * scale, 30 * scale, 16 * scale);
            };
            drawCloud(90, 58);
            drawCloud(320, 38, 0.8);
            drawCloud(600, 74, 1.1);
            scene.tweens.add({ targets: cloudLayer, x: 60, duration: 42000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

            /* ---------------- morros ---------------- */
            const hills = scene.add.graphics();
            const drawHill = (cx: number, baseY: number, width: number, height: number, color: number) => {
              const steps = 7;
              for (let i = 0; i < steps; i++) {
                const stepW = width * (1 - i / steps) * 0.9 + 12;
                hills.fillStyle(color, 1);
                hills.fillRect(cx - stepW / 2, baseY - ((i + 1) / steps) * height, stepW, height / steps + 1);
              }
            };
            drawHill(180, horizon + 4, 360, 92, 0x1a5668);
            drawHill(520, horizon + 4, 300, 70, 0x1f7188);
            drawHill(820, horizon + 4, 340, 86, 0x1a5668);

            /* ---------------- terra + água ---------------- */
            const land = scene.add.graphics();
            land.fillStyle(palette.land, 1).fillRect(0, horizon - 8, W, 22);
            land.fillStyle(palette.sand, 1).fillRect(0, horizon + 10, W, 8);
            land.fillStyle(0x0d1b24, 0.18).fillRect(0, horizon + 18, W, 6);

            const water = scene.add.tileSprite(0, horizon + 22, W, H - horizon - 22, "fishy-water").setOrigin(0, 0);
            water.setAlpha(0.98);

            const waterShine = scene.add.graphics();
            waterShine.fillStyle(0xffffff, 0.1).fillRect(0, horizon + 22, W, 6);

            /* ---------------- peixinhos de fundo ---------------- */
            for (let i = 0; i < 5; i++) {
              const fx = 80 + i * 170;
              const fy = horizon + 60 + ((i * 47) % 90);
              const fish = scene.add.image(fx, fy, "fishy-fish").setAlpha(0.28).setScale(1.2);
              scene.tweens.add({
                targets: fish,
                x: fx + 90,
                duration: 5200 + i * 900,
                yoyo: true,
                repeat: -1,
                ease: "Sine.easeInOut",
              });
            }

            /* ---------------- casa ---------------- */
            const house = scene.add.graphics();
            const drawHouse = (x: number, baseY: number, lvl: number) => {
              const wood = 0x8a5a3b;
              const woodDark = 0x6b4429;
              const roof = 0x6b4429;
              house.fillStyle(0x0d1b24, 0.25).fillRect(x - 6, baseY, 128, 8);

              if (lvl >= 4) {
                house.fillStyle(wood).fillRect(x + 78, baseY - 118, 34, 118);
                house.fillStyle(woodDark).fillRect(x + 74, baseY - 128, 42, 14);
                house.fillStyle(0xef7d5b).fillRect(x + 92, baseY - 158, 4, 30);
                house.fillStyle(0xf7cf62).fillRect(x + 96, baseY - 158, 18, 12);
                house.fillStyle(palette.glow, 0.85).fillRect(x + 84, baseY - 100, 14, 14);
              }

              house.fillStyle(wood).fillRect(x, baseY - 66, 84, 66);
              house.fillStyle(woodDark).fillRect(x, baseY - 66, 84, 4);
              for (let plank = 1; plank < 5; plank++) {
                house.fillStyle(woodDark, 0.5).fillRect(x, baseY - 66 + plank * 13, 84, 2);
              }
              house.fillStyle(roof).fillRect(x - 12, baseY - 70, 108, 8);
              house.fillStyle(roof).fillRect(x - 4, baseY - 82, 92, 14);
              house.fillStyle(0xa8724c).fillRect(x + 4, baseY - 96, 76, 16);
              house.fillStyle(roof).fillRect(x + 16, baseY - 104, 52, 10);
              house.fillStyle(woodDark).fillRect(x + 16, baseY - 38, 20, 38);
              house.fillStyle(0xf7cf62).fillRect(x + 31, baseY - 22, 3, 3);
              house.fillStyle(palette.glow, 0.9).fillRect(x + 52, baseY - 46, 20, 16);
              house.fillStyle(0x0d1b24, 0.6).fillRect(x + 61, baseY - 46, 2, 16);
              house.fillStyle(0x0d1b24, 0.6).fillRect(x + 52, baseY - 39, 20, 2);

              if (lvl >= 2) {
                house.fillStyle(0xfdf6e3, 0.5).fillRect(x + 60, baseY - 78, 22, 3);
                house.fillStyle(woodDark).fillRect(x - 18, baseY - 18, 12, 18);
              }
              if (lvl >= 3) {
                house.fillStyle(palette.glow, 0.85).fillRect(x + 88, baseY - 50, 10, 12);
                house.fillStyle(0x0d1b24, 0.5).fillRect(x + 88, baseY - 50, 10, 3);
                house.fillStyle(0x8a5a3b).fillRect(x - 26, baseY - 30, 24, 4);
              }
              if (lvl >= 5) {
                house.fillStyle(0xf7cf62, 0.9).fillRect(x - 12, baseY - 70, 108, 3);
                house.fillStyle(0xffe08a, 0.35).fillCircle(x + 42, baseY - 40, 46);
                house.fillStyle(0x8a6bd9).fillRect(x + 26, baseY - 112, 32, 8);
                house.fillStyle(0xc7b6f5).fillRect(x + 36, baseY - 120, 12, 8);
              }
              if (levelLago >= 4) {
                house.fillStyle(0xffffff, 0.14).fillRect(0, horizon + 22, W, 4);
              }
            };
            drawHouse(120, horizon + 10, levelCasa);

            /* ---------------- deck ---------------- */
            const deck = scene.add.graphics();
            const deckX = 240;
            const deckY = horizon + 14;
            for (let i = 0; i < 7; i++) {
              deck.fillStyle(i % 2 === 0 ? 0xa8724c : 0x8a5a3b, 1);
              deck.fillRect(deckX + i * 20, deckY, 20, 16);
              deck.fillStyle(0x6b4429, 1).fillRect(deckX + i * 20, deckY + 14, 20, 3);
            }
            deck.fillStyle(0x4d2f1c, 1).fillRect(deckX + 6, deckY + 17, 6, 26);
            deck.fillStyle(0x4d2f1c, 1).fillRect(deckX + 120, deckY + 17, 6, 26);
            deck.fillStyle(0xffffff, 0.12).fillRect(deckX, deckY, 140, 3);

            /* ---------------- personagens (arte vetorial) ---------------- */
            const playerX = deckX + 66;
            const playerY = deckY + 6;

            type SpriteSpec = {
              characterId: string;
              skinId: string;
              nick: string;
              level: number;
              x: number;
              y: number;
              height: number;
              fishing: boolean;
              player: boolean;
              alpha?: number;
            };

            const specs: SpriteSpec[] = [];

            const ghostList = ghostsRef.current.slice(0, 49);
            ghostList.forEach((ghost, index) => {
              const cols = 7;
              const row = Math.floor(index / cols);
              const col = index % cols;
              specs.push({
                characterId: ghost.characterId,
                skinId: ghost.skinId,
                nick: ghost.nick,
                level: ghost.level ?? 1,
                x: 96 + col * 118 + (row % 2) * 28,
                y: horizon + 74 + row * 26,
                height: 132 - row * 5,
                fishing: ghost.pescando !== false,
                player: false,
                alpha: 0.97,
              });
            });

            specs.push({
              characterId,
              skinId,
              nick: nickname ?? "você",
              level,
              x: playerX,
              y: playerY,
              height: 182,
              fishing: active,
              player: true,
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
                canvas.width = 480;
                canvas.height = 680;
                const ctx = canvas.getContext("2d");
                if (ctx) {
                  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
                  scene.textures.addCanvas(key, canvas);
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

            const buildPlate = (spec: SpriteSpec, skin: ReturnType<typeof getSkin>) => {
              const color = spec.player ? 0xf7cf62 : tint(skin.corAura);
              const plate = scene.add.container(spec.x, spec.y - spec.height - 12);
              const name = scene.add
                .text(0, 0, spec.nick, {
                  fontFamily: PLATE_FONT,
                  fontSize: "13px",
                  fontStyle: "700",
                  color: "#fdf6e3",
                })
                .setOrigin(0, 0.5);
              name.setShadow(0, 1, "#061117", 3, true, true);

              const levelLabel = scene.add
                .text(0, 0, `Lv ${spec.level}`, {
                  fontFamily: PLATE_FONT,
                  fontSize: "10px",
                  fontStyle: "800",
                  color: "#0d1b24",
                })
                .setOrigin(0.5, 0.5);

              const chipW = Math.max(30, levelLabel.width + 10);
              const width = Math.max(84, chipW + name.width + 20);
              const bg = scene.add.graphics();
              bg.fillStyle(0x061117, 0.82).fillRoundedRect(-width / 2, -13, width, 26, 9);
              bg.lineStyle(2, color, 0.95).strokeRoundedRect(-width / 2, -13, width, 26, 9);
              bg.fillStyle(spec.player ? 0xf7cf62 : color, 1).fillRoundedRect(-width / 2 + 3, -10, chipW, 20, 6);
              bg.fillStyle(0xffffff, 0.12).fillRoundedRect(-width / 2 + 3, -10, chipW, 8, 5);

              levelLabel.setPosition(-width / 2 + 3 + chipW / 2, 0);
              name.setPosition(-width / 2 + chipW + 11, 0);

              // brilho suave da skin atrás do texto
              bg.fillStyle(color, 0.16).fillRoundedRect(-width / 2 + 1, -12, 6, 22, 4);

              plate.add([bg, levelLabel, name]);
              plate.setDepth(30);
              return plate;
            };

            specs.forEach((spec) => {
              const skin = getSkin(spec.skinId);
              const key = `hero-${spec.characterId}-${spec.skinId}`;

              ensureTexture(key, spec.characterId, spec.skinId, () => {
                if (destroyed || !scene.textures.exists(key)) return;

                // aura + sombra
                const aura = scene.add.graphics({ x: spec.x, y: spec.y });
                aura.fillStyle(tint(skin.corAura), spec.player ? 0.2 : 0.13);
                aura.fillEllipse(0, -spec.height * 0.42, spec.height * 0.62, spec.height * 0.95);
                aura.setDepth(9);
                if (spec.player) {
                  scene.tweens.add({
                    targets: aura,
                    alpha: 0.55,
                    scaleX: 1.08,
                    scaleY: 1.04,
                    duration: 2200,
                    yoyo: true,
                    repeat: -1,
                    ease: "Sine.easeInOut",
                  });
                }

                const ground = scene.add.graphics({ x: spec.x, y: spec.y });
                ground.fillStyle(0x061117, spec.player ? 0.35 : 0.22);
                ground.fillEllipse(0, 0, spec.height * 0.42, spec.height * 0.11);
                ground.setDepth(10);

                const sprite = scene.add.image(spec.x, spec.y, key).setOrigin(0.5, 1);
                sprite.setDisplaySize(spec.height * (240 / 340), spec.height);
                sprite.setAlpha(spec.alpha ?? 1);
                sprite.setDepth(spec.player ? 19 : 12);

                scene.tweens.add({
                  targets: sprite,
                  y: spec.y - 3,
                  duration: 1300 + (spec.player ? 0 : specs.indexOf(spec) * 70),
                  yoyo: true,
                  repeat: -1,
                  ease: "Sine.easeInOut",
                });

                const plate = buildPlate(spec, skin);
                scene.tweens.add({
                  targets: plate,
                  y: plate.y - 3,
                  duration: 1300 + (spec.player ? 0 : specs.indexOf(spec) * 70),
                  yoyo: true,
                  repeat: -1,
                  ease: "Sine.easeInOut",
                });

                if (!spec.player && spec.fishing) {
                  const rod = scene.add.graphics({ x: spec.x, y: spec.y }).setDepth(13);
                  const handX = 18;
                  const handY = -spec.height * 0.4;
                  const tipX = 44;
                  const tipY = -spec.height * 0.82;
                  rod.lineStyle(2, 0x4d2f1c, 1).lineBetween(handX, handY, tipX, tipY);
                  rod.lineStyle(1, 0xfdf6e3, 0.5).lineBetween(tipX, tipY, tipX + 26, 16);
                  rod.fillStyle(0xef7d5b, 1).fillCircle(tipX + 26, 16, 3);
                }

                if (skin.particulas !== "none") {
                  const config: any = {
                    speedY: { min: -26, max: -8 },
                    speedX: { min: -10, max: 10 },
                    lifespan: 2400,
                    frequency: skin.particulas === "sparkle" || skin.particulas === "stars" ? 190 : 340,
                    quantity: 1,
                    scale: { start: 0.9, end: 0 },
                    alpha: { start: 0.9, end: 0 },
                    tint: tint(skin.corParticula),
                    blendMode: skin.particulas === "stars" || skin.particulas === "sparkle" ? "ADD" : "NORMAL",
                    emitZone: {
                      type: "random",
                      source: new Phaser.Geom.Rectangle(
                        -spec.height * 0.16,
                        -spec.height * 0.95,
                        spec.height * 0.32,
                        spec.height * 0.9,
                      ),
                      quantity: 1,
                    },
                  };
                  if (skin.particulas === "leaves") {
                    config.speedY = { min: 6, max: 22 };
                    config.gravityY = 6;
                  }
                  if (skin.particulas === "fire") {
                    config.gravityY = -14;
                    config.scale = { start: 1.2, end: 0 };
                  }
                  scene.add.particles(spec.x, spec.y, "fishy-spark", config).setDepth(18);
                }
              });
            });

            /* ---------------- linha + boia do jogador ---------------- */
            const rodGfx = scene.add.graphics().setDepth(21);

            const splash = scene.add.particles(0, 0, "fishy-spark", {
              speed: { min: 30, max: 90 },
              angle: { min: 220, max: 320 },
              gravityY: 190,
              lifespan: 620,
              scale: { start: 1, end: 0 },
              tint: [0xd7f4f9, 0xa5e6f0, 0xffffff],
              emitting: false,
              quantity: 1,
            });

            if (levelCasa >= 5) {
              const glow = scene.add.circle(playerX, playerY - 70, 56, palette.glow, 0.12).setDepth(11);
              scene.tweens.add({ targets: glow, alpha: 0.28, scale: 1.14, duration: 1800, yoyo: true, repeat: -1 });
            }

            /* ---------------- balões de captura ---------------- */
            if (ghostList.length > 0) {
              const ghostPlates = ghostList.map((ghost, index) => ({
                nick: ghost.nick,
                x: 96 + (index % 7) * 118 + (Math.floor(index / 7) % 2) * 28,
                y: horizon + 74 + Math.floor(index / 7) * 26 - 132,
              }));
              scene.time.addEvent({
                delay: 7200,
                loop: true,
                callback: () => {
                  const ghost = ghostPlates[Math.floor(Math.random() * ghostPlates.length)];
                  if (!ghost) return;
                  const fish = FISH_NAMES[Math.floor(Math.random() * FISH_NAMES.length)];
                  const balloon = scene.add
                    .text(ghost.x, ghost.y, `${ghost.nick} pescou ${fish}`, {
                      fontFamily: PLATE_FONT,
                      fontSize: "12px",
                      fontStyle: "700",
                      color: "#0d1b24",
                      backgroundColor: "#fdf6e3",
                      padding: { x: 8, y: 4 },
                    })
                    .setOrigin(0.5)
                    .setAlpha(0)
                    .setDepth(40);
                  scene.tweens.add({
                    targets: balloon,
                    alpha: 1,
                    y: ghost.y - 16,
                    duration: 400,
                    yoyo: true,
                    hold: 2600,
                    onComplete: () => balloon.destroy(),
                  });
                },
              });
            }

            /* ---------------- loop ---------------- */
            scene.__fishy = state;
            scene.__fishy.updateVisuals = (time: number) => {
              const t = time / 1000;
              water.tilePositionX += 0.22;
              water.tilePositionY = Math.sin(t * 0.6) * 2;

              const bobX = playerX + 132;
              const bobY = horizon + 78 + Math.sin(t * 1.7) * 3;
              state.bobber.x = bobX;
              state.bobber.y = bobY;

              const handX = playerX + 24;
              const handY = playerY - 68;
              const tipX = playerX + 34;
              const tipY = playerY - 152;

              rodGfx.clear();
              rodGfx.lineStyle(3, 0x4d2f1c, 1).lineBetween(handX, handY, tipX - 4, tipY + 14);
              rodGfx.lineStyle(2, 0xcfa55f, 1).lineBetween(handX + 2, handY - 2, tipX - 4, tipY + 12);
              if (active) {
                rodGfx.lineStyle(1, 0xfdf6e3, 0.8).lineBetween(tipX, tipY, bobX, bobY);
                rodGfx.fillStyle(0xef7d5b, 1).fillCircle(bobX, bobY, 4);
                rodGfx.fillStyle(0xfdf6e3, 1).fillRect(bobX - 1, bobY - 4, 2, 4);
                rodGfx.lineStyle(1, 0xa5e6f0, 0.35);
                rodGfx.strokeEllipse(bobX, bobY + 6, 30 + Math.sin(t * 2) * 8, 8);
                rodGfx.strokeEllipse(bobX, bobY + 6, 50 + Math.cos(t * 1.4) * 10, 12);
              }
            };

            if (active) {
              scene.time.addEvent({
                delay: 3400,
                loop: true,
                callback: () => {
                  splash.explode(7, state.bobber.x, state.bobber.y);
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
          backgroundColor: "#0a1a22",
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
      <div className={cn("relative overflow-hidden rounded-[5px] border-2 border-black/60", className)}>
        <LakeScene variant={mode === "collective" ? "coletivo" : "lago"} level={levelCasa} ghostCount={ghosts.length} />
        <p className="absolute bottom-2 left-2 rounded bg-night/80 px-2 py-1 text-[10px] text-cream">
          Modo ilustração (canvas indisponível neste navegador)
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Lago em arte 2D com ${nickname ?? "seu personagem"} pescando`}
      className={cn(
        "relative aspect-[16/9] w-full overflow-hidden rounded-[5px] border-2 border-black/60 bg-night sm:aspect-[24/11]",
        className,
      )}
    />
  );
}
