export default function LakeHero() {
  return (
    <svg
      className="lake-hero"
      viewBox="0 0 640 400"
      role="img"
      aria-label="Cena pixel art de um lago ao pôr do sol, com cabana, píer e um pescador"
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id="heroLake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2f7494" />
          <stop offset="100%" stopColor="#20536f" />
        </linearGradient>
        <radialGradient id="heroSunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd58a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffd58a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* céu */}
      <rect x="0" y="0" width="640" height="46" fill="#1b2550" />
      <rect x="0" y="46" width="640" height="46" fill="#2b3068" />
      <rect x="0" y="92" width="640" height="44" fill="#4b3d78" />
      <rect x="0" y="136" width="640" height="40" fill="#7a4a7c" />
      <rect x="0" y="176" width="640" height="36" fill="#b25f72" />
      <rect x="0" y="212" width="640" height="26" fill="#e8855f" />
      <rect x="0" y="238" width="640" height="14" fill="#ffbd7d" />

      {/* estrelas */}
      <rect x="84" y="18" width="3" height="3" fill="#ffffff" opacity="0.55" />
      <rect x="212" y="34" width="3" height="3" fill="#ffffff" opacity="0.4" />
      <rect x="336" y="14" width="3" height="3" fill="#ffffff" opacity="0.5" />
      <rect x="556" y="30" width="3" height="3" fill="#ffffff" opacity="0.35" />
      <rect x="448" y="58" width="3" height="3" fill="#ffffff" opacity="0.3" />

      {/* sol */}
      <circle cx="452" cy="224" r="64" fill="url(#heroSunGlow)" />
      <circle cx="452" cy="224" r="36" fill="#ffe1a0" />
      <circle cx="452" cy="224" r="27" fill="#fff3cf" />

      {/* nuvens */}
      <g opacity="0.35" fill="#f4c9c1">
        <rect x="60" y="76" width="56" height="8" />
        <rect x="70" y="68" width="34" height="8" />
        <rect x="46" y="84" width="82" height="8" />
      </g>
      <g opacity="0.18" fill="#ffffff">
        <rect x="250" y="48" width="62" height="7" />
        <rect x="262" y="40" width="36" height="8" />
        <rect x="238" y="55" width="86" height="7" />
      </g>
      <g opacity="0.28" fill="#ffd9c9">
        <rect x="428" y="102" width="50" height="7" />
        <rect x="440" y="94" width="28" height="8" />
      </g>

      {/* pássaros */}
      <g stroke="#141c33" strokeWidth="2" fill="none" opacity="0.75">
        <path d="M120 96 l7 -5 l7 5" />
        <path d="M148 88 l6 -4 l6 4" />
        <path d="M186 104 l5 -3 l5 3" />
      </g>

      {/* montanhas */}
      <polygon points="0,250 70,168 118,198 190,120 262,250" fill="#2a3155" />
      <polygon points="190,120 176,142 204,142" fill="#d9e2ee" opacity="0.45" />
      <polygon points="210,250 300,164 356,196 424,150 500,250" fill="#232a49" />
      <polygon points="424,150 411,171 437,171" fill="#cfd9e6" opacity="0.35" />
      <polygon points="470,250 540,190 600,214 640,196 640,250" fill="#1d2438" />

      {/* linha de pinheiros */}
      <g fill="#16203a">
        <polygon points="0,250 14,210 28,250" />
        <polygon points="22,250 38,204 54,250" />
        <polygon points="48,250 62,216 76,250" />
        <polygon points="70,250 86,206 102,250" />
        <polygon points="96,250 110,218 124,250" />
        <polygon points="120,250 136,208 152,250" />
        <polygon points="146,250 160,220 174,250" />
        <polygon points="170,250 186,212 202,250" />
        <polygon points="196,250 210,222 224,250" />
        <polygon points="330,250 344,216 358,250" />
        <polygon points="352,250 368,208 384,250" />
        <polygon points="378,250 392,218 406,250" />
      </g>

      {/* lago */}
      <rect x="0" y="250" width="640" height="150" fill="url(#heroLake)" />
      <rect x="0" y="250" width="640" height="6" fill="#3d87a6" />
      <rect x="0" y="256" width="640" height="10" fill="#33789a" />

      {/* reflexo do sol */}
      <g fill="#ffd88c">
        <rect x="418" y="258" width="68" height="4" opacity="0.7" />
        <rect x="430" y="266" width="44" height="3" opacity="0.6" />
        <rect x="410" y="274" width="82" height="4" opacity="0.5" />
        <rect x="434" y="284" width="36" height="3" opacity="0.45" />
        <rect x="424" y="292" width="54" height="3" opacity="0.35" />
        <rect x="442" y="302" width="24" height="3" opacity="0.3" />
        <rect x="428" y="314" width="46" height="2" opacity="0.22" />
        <rect x="446" y="330" width="26" height="2" opacity="0.16" />
      </g>

      {/* ondulações */}
      <g fill="#ffffff" opacity="0.12">
        <rect x="60" y="272" width="46" height="2" />
        <rect x="146" y="288" width="30" height="2" />
        <rect x="248" y="266" width="38" height="2" />
        <rect x="96" y="312" width="54" height="2" />
        <rect x="330" y="300" width="30" height="2" />
        <rect x="520" y="282" width="44" height="2" />
        <rect x="212" y="342" width="60" height="2" />
        <rect x="500" y="330" width="36" height="2" />
        <rect x="380" y="366" width="64" height="2" />
      </g>

      {/* cabana */}
      <g>
        <rect x="500" y="212" width="124" height="56" fill="#7a5136" />
        <g fill="#684329">
          <rect x="500" y="222" width="124" height="2" />
          <rect x="500" y="234" width="124" height="2" />
          <rect x="500" y="246" width="124" height="2" />
          <rect x="500" y="258" width="124" height="2" />
        </g>
        <rect x="512" y="226" width="20" height="20" fill="#ffcf6a" />
        <rect x="512" y="226" width="20" height="3" fill="#3a2a22" />
        <rect x="512" y="243" width="20" height="3" fill="#3a2a22" />
        <rect x="521" y="226" width="2" height="20" fill="#3a2a22" />
        <rect x="540" y="232" width="24" height="36" fill="#4a3222" />
        <rect x="540" y="232" width="24" height="4" fill="#33231a" />
        <polygon points="490,214 562,174 634,214" fill="#3a2a22" />
        <polygon points="490,214 562,174 634,214 634,220 490,220" fill="#2c201a" />
        <rect x="596" y="162" width="18" height="34" fill="#4a3a32" />
        <g fill="#cfd9e4" opacity="0.22">
          <circle cx="605" cy="154" r="7" />
          <circle cx="613" cy="142" r="9" />
          <circle cx="624" cy="127" r="11" />
        </g>
        <ellipse cx="522" cy="268" rx="34" ry="6" fill="#ffcf6a" opacity="0.18" />
      </g>

      {/* píer */}
      <g>
        <rect x="0" y="318" width="252" height="22" fill="#8a5f39" />
        <rect x="0" y="318" width="252" height="4" fill="#a8764a" />
        <g fill="#6d472a">
          <rect x="24" y="322" width="3" height="18" />
          <rect x="60" y="322" width="3" height="18" />
          <rect x="96" y="322" width="3" height="18" />
          <rect x="132" y="322" width="3" height="18" />
          <rect x="168" y="322" width="3" height="18" />
          <rect x="204" y="322" width="3" height="18" />
          <rect x="240" y="322" width="3" height="18" />
        </g>
        <g fill="#553618">
          <rect x="28" y="340" width="10" height="42" />
          <rect x="108" y="340" width="10" height="46" />
          <rect x="188" y="340" width="10" height="42" />
        </g>
        <rect x="0" y="340" width="252" height="6" fill="#4a2f16" />
      </g>

      {/* pescador */}
      <g>
        <rect x="196" y="278" width="14" height="12" fill="#eab68f" />
        <rect x="194" y="274" width="18" height="6" fill="#2a1b12" />
        <rect x="196" y="290" width="14" height="19" fill="#e2484c" />
        <rect x="196" y="290" width="4" height="13" fill="#c93a3e" />
        <rect x="197" y="309" width="5" height="11" fill="#2f3b52" />
        <rect x="204" y="309" width="5" height="11" fill="#2f3b52" />
        <rect x="196" y="320" width="6" height="4" fill="#2b2b2b" />
        <rect x="204" y="320" width="6" height="4" fill="#2b2b2b" />
        <path d="M210 294 L252 268" stroke="#d9b98a" strokeWidth="3" fill="none" />
        <path d="M252 268 L270 332" stroke="#eef4f9" strokeWidth="1" fill="none" opacity="0.85" />
        <rect x="267" y="330" width="6" height="5" fill="#ff5b4a" />
        <ellipse cx="270" cy="338" rx="9" ry="3" fill="#ffffff" opacity="0.25" />
      </g>

      {/* barco */}
      <g>
        <polygon points="292,330 344,330 336,346 300,346" fill="#8a5a34" />
        <polygon points="292,330 344,330 342,334 294,334" fill="#a8764a" />
        <rect x="306" y="330" width="24" height="4" fill="#5d3c22" />
        <rect x="318" y="318" width="3" height="14" fill="#5d3c22" />
        <ellipse cx="318" cy="349" rx="26" ry="4" fill="#123145" opacity="0.45" />
      </g>

      {/* juncos */}
      <g>
        <rect x="18" y="352" width="3" height="48" fill="#2f5a3a" />
        <rect x="30" y="340" width="3" height="60" fill="#356b45" />
        <rect x="44" y="356" width="3" height="44" fill="#2f5a3a" />
        <rect x="56" y="346" width="3" height="54" fill="#356b45" />
        <rect x="30" y="334" width="5" height="12" fill="#4a3320" />
        <rect x="56" y="340" width="5" height="12" fill="#4a3320" />
        <rect x="72" y="360" width="3" height="40" fill="#2f5a3a" />
        <rect x="86" y="350" width="3" height="50" fill="#356b45" />
        <rect x="86" y="344" width="5" height="11" fill="#4a3320" />
      </g>

      {/* vaga-lumes */}
      <g fill="#ffe9a0">
        <circle cx="148" cy="296" r="2">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="3.4s" repeatCount="indefinite" />
        </circle>
        <circle cx="262" cy="360" r="2">
          <animate attributeName="opacity" values="1;0.2;1" dur="4.1s" repeatCount="indefinite" />
        </circle>
        <circle cx="404" cy="326" r="2">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="2.8s" repeatCount="indefinite" />
        </circle>
        <circle cx="528" cy="362" r="2">
          <animate attributeName="opacity" values="0.7;0.15;0.7" dur="3.9s" repeatCount="indefinite" />
        </circle>
      </g>
    </svg>
  );
}
