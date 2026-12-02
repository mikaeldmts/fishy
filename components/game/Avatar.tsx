import { getCharacter, getSkin } from "@/lib/characters";
import { cn } from "@/lib/utils";

/**
 * Retrato pixel art do pescador. Desenhado em SVG para não depender de assets
 * externos e usar as cores reais do personagem + skin equipada.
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
  const { chapeu, cabelo, corpo, detalhe } = character.visual;

  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center overflow-hidden", className)}
      style={{
        width: size,
        height: size,
        borderRadius: 8,
        border: "3px solid #20150e",
        background: `linear-gradient(180deg, ${character.corSecundaria}55, ${character.cor}66), radial-gradient(circle at 50% 20%, #1c4757, #0a1c24)`,
        boxShadow: ring
          ? `inset 0 0 0 2px rgba(255,255,255,.35), 0 0 0 2px ${skin.corAura}55, 0 3px 0 rgba(0,0,0,.4)`
          : "inset 0 0 0 2px rgba(255,255,255,.3)",
      }}
    >
      <svg
        viewBox="0 0 16 16"
        width={size - 8}
        height={size - 8}
        shapeRendering="crispEdges"
        aria-hidden
      >
        {/* chapéu */}
        <rect x="4" y="2" width="8" height="2" fill={chapeu} />
        <rect x="3" y="4" width="10" height="1" fill={chapeu} />
        <rect x="3" y="4" width="10" height="1" fill="#000" opacity="0.18" />
        {/* cabelo */}
        <rect x="3" y="5" width="2" height="4" fill={cabelo} />
        <rect x="11" y="5" width="2" height="4" fill={cabelo} />
        {/* rosto */}
        <rect x="5" y="5" width="6" height="6" fill="#f8eccd" />
        <rect x="5" y="10" width="6" height="1" fill="#e6d3ab" />
        {/* olhos + boca */}
        <rect x="6" y="7" width="1" height="2" fill="#20150e" />
        <rect x="9" y="7" width="1" height="2" fill="#20150e" />
        <rect x="7" y="9" width="2" height="1" fill="#c98d72" />
        {/* tronco */}
        <rect x="4" y="11" width="8" height="4" fill={corpo} />
        <rect x="4" y="11" width="8" height="1" fill="#000" opacity="0.16" />
        <rect x="7" y="11" width="2" height="3" fill={detalhe} />
        <rect x="5" y="12" width="1" height="1" fill={detalhe} opacity="0.8" />
        <rect x="10" y="12" width="1" height="1" fill={detalhe} opacity="0.8" />
      </svg>
      {skin.particulas !== "none" && (
        <span
          className="pointer-events-none absolute inset-0 animate-sparkle"
          style={{
            backgroundImage: `radial-gradient(circle at 22% 26%, ${skin.corParticula} 0 1px, transparent 1px), radial-gradient(circle at 74% 62%, ${skin.corParticula} 0 1px, transparent 1px), radial-gradient(circle at 60% 18%, ${skin.corParticula} 0 1px, transparent 1px)`,
            opacity: 0.9,
          }}
          aria-hidden
        />
      )}
    </span>
  );
}
