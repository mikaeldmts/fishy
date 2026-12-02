import { characterArt } from "@/lib/characterArt";
import { getCharacter, getSkin } from "@/lib/characters";
import { cn } from "@/lib/utils";

/**
 * Retrato do pescador em pixel art. Usa a mesma arte do Phaser (recorte do
 * busto), então avatar, loja e cena sempre mostram a skin equipada.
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
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden [&>svg]:h-full [&>svg]:w-full",
        className,
      )}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(8, size * 0.26),
        border: "1px solid rgba(255,255,255,0.18)",
        background: `radial-gradient(circle at 50% 16%, ${skin.corAura}55, transparent 70%), linear-gradient(180deg, ${character.corSecundaria}33, ${character.cor}22), #0b0912`,
        boxShadow: ring
          ? `inset 0 1px 0 rgba(255,255,255,.22), inset 0 0 0 1px rgba(255,255,255,.08), 0 0 0 2px ${skin.corAura}33, 0 8px 18px -10px ${skin.corAura}88`
          : "inset 0 1px 0 rgba(255,255,255,.18)",
        imageRendering: "pixelated",
      }}
      dangerouslySetInnerHTML={{ __html: art }}
    />
  );
}
