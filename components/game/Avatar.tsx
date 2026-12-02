import { characterArt } from "@/lib/characterArt";
import { getCharacter, getSkin } from "@/lib/characters";
import { cn } from "@/lib/utils";

/**
 * Retrato do pescador no estilo RPG 2D. Reaproveita a mesma arte vetorial do
 * Phaser (recortada no busto), então o avatar e a cena sempre mostram a mesma
 * skin equipada.
 */
export function Avatar({
  characterId,
  skinId,
  size = 40,
  className,
  ring = true,
}: {
  characterId?: string | null;
  skinId?: string | null;
  size?: number;
  className?: string;
  ring?: boolean;
}) {
  const character = getCharacter(characterId);
  const skin = getSkin(skinId);
  const art = characterArt(character.id, skin.id, { frame: "bust" });

  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center overflow-hidden [&>svg]:h-full [&>svg]:w-full", className)}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(8, size * 0.22),
        border: "3px solid #20150e",
        background: `linear-gradient(180deg, ${character.corSecundaria}44, ${character.cor}55), radial-gradient(circle at 50% 24%, #245868, #0a1c24)`,
        boxShadow: ring
          ? `inset 0 0 0 2px rgba(255,255,255,.32), 0 0 0 2px ${skin.corAura}66, 0 3px 0 rgba(0,0,0,.4)`
          : "inset 0 0 0 2px rgba(255,255,255,.28)",
      }}
      dangerouslySetInnerHTML={{ __html: art }}
    />
  );
}
