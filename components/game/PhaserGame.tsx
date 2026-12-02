"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LakeScene } from "@/components/marketing/LakeScene";
import { getCharacter, getSkin } from "@/lib/characters";
import { cn } from "@/lib/utils";

export interface GhostPlayer {
  nick: string;
  characterId: string;
  skinId: string;
  pescando?: boolean;
}

export interface PhaserGameProps {
  mode?: "lake" | "collective" | "visit";
  characterId: string;
  skinId: string;
  bioma: string;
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

/** Paleta do bonequinho a partir do personagem + skin (estética). */
function characterColors(characterId: string, skinId: string) {
  const character = getCharacter(characterId);
  const skin = getSkin(skinId);
  return {
    hat: character.visual.chapeu,
    hair: character.visual.cabelo,
    body: character.visual.corpo,
    detail: character.visual.detalhe,
    skinTone: "#f8eccd",
    boots: "#4d2f1c",
    aura: skin.corAura,
    particle: skin.particulas,
    particleColor: skin.corParticula,
  };
}

export default function PhaserGame({
  mode = "lake",
  characterId,
  skinId,
  bioma,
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
    () => ghosts.map((g) => `${g.nick}:${g.characterId}:${g.skinId}`).join("|"),
    [ghosts],
  );

  useEffect(() => {
    let destroyed = false;
    let game: { destroy: (removeCanvas: boolean) => void } | null = null;
    const colors = characterColors(characterId, skinId);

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

            /* ---------------- texturas procedurais ---------------- */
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
            const bands = 14;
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

            // sol
            sky.fillStyle(palette.glow, 0.18).fillCircle(W - 110, 62, 40);
            sky.fillStyle(palette.glow, 0.9).fillCircle(W - 110, 62, 24);
            sky.fillStyle(0xffffff, 0.5).fillRect(W - 134, 56, 18, 5);

            // nuvens
            const cloudLayer = scene.add.graphics();
            const drawCloud = (x: number, y: number, scale = 1) => {
              cloudLayer.fillStyle(0xffffff, 0.55);
              cloudLayer.fillRect(x, y, 58 * scale, 8 * scale);
              cloudLayer.fillRect(x + 12 * scale, y - 8 * scale, 34 * scale, 8 * scale);
              cloudLayer.fillRect(x + 26 * scale, y - 14 * scale, 18 * scale, 8 * scale);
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
            const fishLayer = scene.add.group();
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
              fishLayer.add(fish);
            }

            /* ---------------- casa ---------------- */
            const house = scene.add.graphics();
            const drawHouse = (x: number, baseY: number, level: number) => {
              const wood = 0x8a5a3b;
              const woodDark = 0x6b4429;
              const roof = 0x6b4429;
              house.fillStyle(0x0d1b24, 0.25).fillRect(x - 6, baseY, 128, 8);

              if (level >= 4) {
                // torre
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
              // telhado em degraus
              house.fillStyle(roof).fillRect(x - 12, baseY - 70, 108, 8);
              house.fillStyle(roof).fillRect(x - 4, baseY - 82, 92, 14);
              house.fillStyle(0xa8724c).fillRect(x + 4, baseY - 96, 76, 16);
              house.fillStyle(roof).fillRect(x + 16, baseY - 104, 52, 10);
              // porta
              house.fillStyle(woodDark).fillRect(x + 16, baseY - 38, 20, 38);
              house.fillStyle(0xf7cf62).fillRect(x + 31, baseY - 22, 3, 3);
              // janela
              house.fillStyle(palette.glow, 0.9).fillRect(x + 52, baseY - 46, 20, 16);
              house.fillStyle(0x0d1b24, 0.6).fillRect(x + 61, baseY - 46, 2, 16);
              house.fillStyle(0x0d1b24, 0.6).fillRect(x + 52, baseY - 39, 20, 2);

              if (level >= 2) {
                house.fillStyle(0xfdf6e3, 0.5).fillRect(x + 60, baseY - 78, 22, 3);
                house.fillStyle(woodDark).fillRect(x - 18, baseY - 18, 12, 18);
              }
              if (level >= 3) {
                house.fillStyle(palette.glow, 0.85).fillRect(x + 88, baseY - 50, 10, 12);
                house.fillStyle(0x0d1b24, 0.5).fillRect(x + 88, baseY - 50, 10, 3);
                house.fillStyle(0x8a5a3b).fillRect(x - 26, baseY - 30, 24, 4);
              }
              if (level >= 5) {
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

            /* ---------------- personagem principal ---------------- */
            const playerX = deckX + 66;
            const playerY = deckY + 2;

            const drawCharacter = (
              g: any,
              x: number,
              y: number,
              c: ReturnType<typeof characterColors>,
              fishing = true,
            ) => {
              g.fillStyle(0x0d1b24, 0.28).fillEllipse(x, y + 1, 26, 7);
              g.fillStyle(c.boots, 1).fillRect(x - 6, y - 6, 5, 6).fillRect(x + 2, y - 6, 5, 6);
              g.fillStyle(c.body, 1).fillRect(x - 7, y - 21, 15, 16);
              g.fillStyle(c.detail, 1).fillRect(x - 7, y - 14, 15, 3);
              g.fillStyle(c.skinTone, 1).fillRect(x - 5, y - 32, 11, 11);
              g.fillStyle(c.hair, 1).fillRect(x - 5, y - 34, 11, 4);
              g.fillStyle(c.hat, 1).fillRect(x - 9, y - 38, 19, 4);
              g.fillStyle(c.hat, 1).fillRect(x - 3, y - 44, 8, 6);
              g.fillStyle(0x0d1b24, 1).fillRect(x - 3, y - 29, 2, 2).fillRect(x + 2, y - 29, 2, 2);
              // braço + vara
              g.fillStyle(c.skinTone, 1).fillRect(x + 8, y - 20, 4, 8);
              if (fishing) {
                g.lineStyle(2, 0x6b4429, 1).lineBetween(x + 10, y - 20, x + 18, y - 56);
                g.lineStyle(2, 0xcfa55f, 1).lineBetween(x + 12, y - 30, x + 18, y - 56);
              }
            };

            const player = scene.add.graphics({ x: playerX, y: playerY });
            drawCharacter(player, 0, 0, colors, true);
            scene.tweens.add({
              targets: player,
              y: playerY - 3,
              duration: 1300,
              yoyo: true,
              repeat: -1,
              ease: "Sine.easeInOut",
            });

            const nameLabel = nickname
              ? scene.add
                  .text(playerX, playerY - 58, nickname, {
                    fontFamily: '"Pixelify Sans", monospace',
                    fontSize: "13px",
                    color: "#fdf6e3",
                  })
                  .setOrigin(0.5)
                  .setAlpha(0.9)
              : null;
            if (nameLabel) nameLabel.setShadow(1, 2, "#0d1b24", 0, true, true);

            /* ---------------- linha + boia animadas ---------------- */
            const rodGfx = scene.add.graphics();

            /* ---------------- partículas da skin ---------------- */
            if (colors.particle !== "none") {
              const particleColor = tint(colors.particleColor);
              const config: any = {
                speedY: { min: -22, max: -6 },
                speedX: { min: -8, max: 8 },
                lifespan: 2400,
                frequency: colors.particle === "sparkle" || colors.particle === "stars" ? 160 : 300,
                quantity: 1,
                scale: { start: 0.9, end: 0 },
                alpha: { start: 0.9, end: 0 },
                tint: particleColor,
                blendMode: colors.particle === "stars" || colors.particle === "sparkle" ? "ADD" : "NORMAL",
                emitZone: { type: "random", source: new Phaser.Geom.Rectangle(-14, -46, 28, 46), quantity: 1 },
              };
              if (colors.particle === "leaves") {
                config.speedY = { min: 6, max: 22 };
                config.gravityY = 6;
              }
              if (colors.particle === "fire") {
                config.gravityY = -14;
                config.scale = { start: 1.2, end: 0 };
              }
              scene.add.particles(playerX, playerY, "fishy-spark", config);
            }

            // brilho de santuário
            if (levelCasa >= 5) {
              const glow = scene.add.circle(playerX, playerY - 24, 46, palette.glow, 0.14);
              scene.tweens.add({ targets: glow, alpha: 0.3, scale: 1.14, duration: 1800, yoyo: true, repeat: -1 });
            }

            /* ---------------- splash ---------------- */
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

            /* ---------------- fantasmas ---------------- */
            const ghostSprites: { x: number; y: number; nick: string }[] = [];
            const ghostList = ghostsRef.current.slice(0, 49);
            ghostList.forEach((ghost, index) => {
              const cols = 7;
              const row = Math.floor(index / cols);
              const col = index % cols;
              const gx = 96 + col * 118 + (row % 2) * 28;
              const gy = horizon + 58 + row * 30;
              const ghostColors = characterColors(ghost.characterId, ghost.skinId);
              const ghostGfx = scene.add.graphics({ x: gx, y: gy }).setScale(0.62).setAlpha(0.92);
              drawCharacter(ghostGfx, 0, 0, ghostColors, ghost.pescando !== false);
              if (ghost.pescando !== false) {
                ghostGfx.lineStyle(1, 0xfdf6e3, 0.55).lineBetween(10, -20, 46, 34);
                ghostGfx.fillStyle(0xef7d5b, 1).fillRect(44, 32, 4, 4);
              }
              scene.tweens.add({
                targets: ghostGfx,
                y: gy - 2,
                duration: 1200 + (index % 5) * 180,
                yoyo: true,
                repeat: -1,
                ease: "Sine.easeInOut",
              });

              const label = scene.add
                .text(gx, gy - 34, ghost.nick, {
                  fontFamily: '"Pixelify Sans", monospace',
                  fontSize: "10px",
                  color: "#fdf6e3",
                })
                .setOrigin(0.5)
                .setAlpha(0.72);
              label.setShadow(1, 1, "#0d1b24", 0, true, true);

              ghostSprites.push({ x: gx, y: gy - 44, nick: ghost.nick });
            });

            if (ghostList.length > 0) {
              scene.time.addEvent({
                delay: 7200,
                loop: true,
                callback: () => {
                  const ghost = ghostSprites[Math.floor(Math.random() * ghostSprites.length)];
                  if (!ghost) return;
                  const fish = FISH_NAMES[Math.floor(Math.random() * FISH_NAMES.length)];
                  const balloon = scene.add
                    .text(ghost.x, ghost.y, `${ghost.nick} pescou ${fish}`, {
                      fontFamily: '"Pixelify Sans", monospace',
                      fontSize: "11px",
                      color: "#0d1b24",
                      backgroundColor: "#fdf6e3",
                      padding: { x: 6, y: 3 },
                    })
                    .setOrigin(0.5)
                    .setAlpha(0);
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

            /* ---------------- legendas internas ---------------- */
            const biomeLabel = scene.add
              .text(18, 18, mode === "collective" ? "LAGO COLETIVO" : mode === "visit" ? "LAGO VISITADO" : "MEU LAGO", {
                fontFamily: '"Pixelify Sans", monospace',
                fontSize: "16px",
                color: "#fdf6e3",
              })
              .setAlpha(0.75);
            biomeLabel.setShadow(1, 2, "#0d1b24", 0, true, true);

            const levelText = scene.add
              .text(18, 38, `${bioma.toUpperCase()} · CASA NÍVEL ${levelCasa}`, {
                fontFamily: '"Pixelify Sans", monospace',
                fontSize: "11px",
                color: "#d7f4f9",
              })
              .setAlpha(0.7);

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

              rodGfx.clear();
              rodGfx.lineStyle(2, 0x6b4429, 1).lineBetween(playerX + 10, playerY - 22, playerX + 22, playerY - 62);
              if (active) {
                rodGfx.lineStyle(1, 0xfdf6e3, 0.8).lineBetween(playerX + 22, playerY - 62, bobX, bobY);
                rodGfx.fillStyle(0xef7d5b, 1).fillRect(bobX - 3, bobY - 3, 7, 7);
                rodGfx.fillStyle(0xfdf6e3, 1).fillRect(bobX - 1, bobY - 3, 2, 3);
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

            void levelText;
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
          pixelArt: true,
          roundPixels: true,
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
  }, [mode, characterId, skinId, bioma, levelCasa, levelLago, ghostKey, active, nickname]);

  if (failed) {
    return (
      <div className={cn("relative overflow-hidden rounded-pixel border-[3px] border-ink/80", className)}>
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
      aria-label={`Lago em pixel art com ${nickname ?? "seu personagem"} pescando`}
      className={cn(
        "relative aspect-[24/11] w-full overflow-hidden rounded-pixel border-[3px] border-ink/80 bg-night",
        className,
      )}
    />
  );
}
