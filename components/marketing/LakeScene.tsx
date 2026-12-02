import { cn } from "@/lib/utils";

/**
 * Cena do lago em SVG puro (pixel art).
 * Serve como "print" do jogo na landing e como fallback visual quando o
 * canvas do Phaser ainda não carregou.
 */
export function LakeScene({
  className,
  variant = "lago",
  ghostCount = 0,
  level = 3,
}: {
  className?: string;
  variant?: "lago" | "coletivo" | "noite";
  ghostCount?: number;
  level?: number;
}) {
  const noite = variant === "noite";
  const coletivo = variant === "coletivo";
  const skyTop = noite ? "#120d24" : "#1a1330";
  const skyBottom = noite ? "#4a3a6b" : "#6d4a7c";
  const water = noite ? "#2b2a5e" : "#1d5f6b";

  return (
    <svg
      viewBox="0 0 640 320"
      role="img"
      aria-label="Ilustração do lago do jogo Fishy em pixel art"
      className={cn("h-auto w-full image-pixel", className)}
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id="fishy-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
        <linearGradient id="fishy-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={water} />
          <stop offset="100%" stopColor="#0a0812" />
        </linearGradient>
      </defs>

      <rect width="640" height="320" fill="url(#fishy-sky)" />

      {/* estrelas / nuvens */}
      {noite &&
        Array.from({ length: 26 }).map((_, i) => (
          <rect
            key={i}
            x={(i * 97) % 624}
            y={12 + ((i * 53) % 96)}
            width={i % 5 === 0 ? 3 : 2}
            height={i % 5 === 0 ? 3 : 2}
            fill={i % 3 === 0 ? "#f7cf62" : "#d7f4f9"}
            opacity={0.8}
          />
        ))}
      {!noite && (
        <>
          <rect x="60" y="34" width="88" height="10" fill="#d7f4f9" opacity="0.55" />
          <rect x="78" y="24" width="52" height="10" fill="#d7f4f9" opacity="0.45" />
          <rect x="430" y="46" width="96" height="10" fill="#d7f4f9" opacity="0.4" />
          <circle cx="556" cy="52" r="26" fill="#fdf6e3" opacity="0.9" />
          <circle cx="556" cy="52" r="20" fill="#ffe08a" />
        </>
      )}
      {noite && <circle cx="540" cy="54" r="22" fill="#ffe08a" opacity="0.95" />}

      {/* morros */}
      <path d="M0 132 L64 100 L128 128 L192 92 L256 130 L320 104 L384 132 L448 98 L512 128 L576 106 L640 132 L640 168 L0 168 Z" fill={noite ? "#2a2144" : "#1a5668"} />
      <path d="M0 150 L72 124 L144 152 L216 126 L288 154 L360 128 L432 156 L504 130 L576 156 L640 136 L640 180 L0 180 Z" fill={noite ? "#3a2f5c" : "#1f7188"} opacity="0.85" />
      {noite && (
        <g opacity="0.22">
          <rect x="40" y="26" width="560" height="22" fill="#8b5cf6" />
          <rect x="120" y="18" width="420" height="18" fill="#f0abfc" />
          <rect x="220" y="34" width="300" height="14" fill="#38bdf8" />
        </g>
      )}

      {/* casa / deck */}
      <g>
        <rect x="92" y="196" width="132" height="10" fill="#4d2f1c" />
        <rect x="104" y="146" width="96" height="52" fill="#8a5a3b" />
        <rect x="96" y="132" width="112" height="18" fill="#6b4429" />
        <rect x="112" y="136" width="80" height="6" fill="#a8724c" />
        <rect x="118" y="160" width="20" height="18" fill="#f7cf62" />
        <rect x="124" y="164" width="8" height="10" fill="#ffe08a" />
        <rect x="164" y="158" width="24" height="22" fill="#4d2f1c" />
        <rect x="168" y="162" width="16" height="14" fill="#cfa55f" />
        {level >= 4 && (
          <>
            <rect x="188" y="120" width="26" height="78" fill="#8a5a3b" />
            <rect x="184" y="112" width="34" height="12" fill="#6b4429" />
            <rect x="194" y="128" width="14" height="12" fill="#f7cf62" />
            <rect x="238" y="128" width="4" height="70" fill="#4d2f1c" />
            <rect x="238" y="128" width="22" height="12" fill="#ef7d5b" />
          </>
        )}
        {level >= 5 && <rect x="104" y="146" width="96" height="6" fill="#f7cf62" opacity="0.65" />}
        <rect x="206" y="188" width="18" height="8" fill="#6b4429" />
        <rect x="216" y="196" width="70" height="10" fill="#a8724c" />
        <rect x="222" y="206" width="6" height="22" fill="#6b4429" />
        <rect x="272" y="206" width="6" height="22" fill="#6b4429" />
      </g>

      {/* água */}
      <rect x="0" y="228" width="640" height="92" fill="url(#fishy-water)" />
      <g opacity="0.55">
        {Array.from({ length: 16 }).map((_, row) =>
          Array.from({ length: 10 }).map((_, col) => {
            const x = ((col * 68 + (row % 2) * 26) % 640) + 6;
            const y = 236 + row * 5;
            return <rect key={`${row}-${col}`} x={x} y={y} width={row % 3 === 0 ? 22 : 12} height="2" fill="#a5e6f0" opacity={0.5} />;
          }),
        )}
      </g>

      {/* peixinhos */}
      <g fill="#a5e6f0" opacity="0.8">
        <rect x="498" y="276" width="10" height="4" />
        <rect x="508" y="274" width="4" height="8" />
        <rect x="150" y="296" width="8" height="3" />
        <rect x="158" y="294" width="3" height="7" />
        <rect x="392" y="258" width="7" height="3" />
        <rect x="399" y="256" width="3" height="7" />
      </g>

      {/* personagem principal pescando */}
      <g>
        <rect x="296" y="196" width="4" height="26" fill="#4d2f1c" />
        <rect x="290" y="188" width="30" height="6" fill="#6b4429" />
        <rect x="292" y="170" width="16" height="14" fill="#f7cf62" />
        <rect x="296" y="174" width="8" height="3" fill="#fdf6e3" />
        <rect x="293" y="182" width="14" height="10" fill="#1f7188" />
        <rect x="296" y="184" width="4" height="4" fill="#fdf6e3" />
        <rect x="301" y="169" width="12" height="3" fill="#cfa55f" />
        <rect x="310" y="154" width="2" height="18" fill="#cfa55f" />
        <rect x="311" y="154" width="2" height="16" fill="#ffe08a" opacity="0.6" />
        <path d="M312 152 C344 158 366 184 372 214" stroke="#fdf6e3" strokeWidth="1.5" fill="none" />
        <rect x="370" y="212" width="7" height="7" fill="#ef7d5b" />
        <rect x="371" y="213" width="3" height="3" fill="#fdf6e3" />
        <ellipse cx="374" cy="222" rx="14" ry="3" fill="#a5e6f0" opacity="0.35" />
        <ellipse cx="374" cy="226" rx="22" ry="4" fill="#a5e6f0" opacity="0.18" />
      </g>

      {/* fantasmas do lago coletivo */}
      {coletivo &&
        Array.from({ length: Math.min(ghostCount || 12, 12) }).map((_, i) => {
          const x = 60 + i * 46;
          const y = 178 + (i % 2) * 12;
          return (
            <g key={i} opacity="0.9">
              <rect x={x} y={y} width="12" height="10" fill="#c7b6f5" />
              <rect x={x + 2} y={y + 10} width="8" height="14" fill="#a58ae8" />
              <rect x={x + 3} y={y + 2} width="2" height="2" fill="#0d1b24" />
              <rect x={x + 7} y={y + 2} width="2" height="2" fill="#0d1b24" />
              <rect x={x + 10} y={y + 8} width="16" height="1.5" fill="#fdf6e3" opacity="0.8" />
            </g>
          );
        })}

      {/* barco/baú à deriva */}
      <g>
        <rect x="432" y="238" width="42" height="8" fill="#8a5a3b" />
        <rect x="440" y="228" width="26" height="10" fill="#6b4429" />
        <rect x="446" y="222" width="14" height="6" fill="#a8724c" />
        <rect x="451" y="224" width="4" height="2" fill="#f7cf62" />
      </g>
    </svg>
  );
}
