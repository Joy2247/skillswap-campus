/**
 * Strict-CSP illustrated SVG scene generator tailored to SkillSwap's campus skills
 * using the Stellar Indigo-Glacier palette (#111114 Carbon Black, #4F39F6 Indigo, #D1E3DD Glacier).
 */

const SVG_OPEN = '<svg viewBox="0 0 400 500" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';

export function renderArtMarkup(variant, uid = 'art') {
  switch (variant) {
    case 'cobalt-sculpture':
      return `<div class="art-panel art-cobalt-sculpture">${SVG_OPEN}
        <defs>
          <radialGradient id="sc-glow-${uid}" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stop-color="#d1e3dd" stop-opacity="0.34"/>
            <stop offset="55%" stop-color="#4f39f6" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="500" fill="url(#sc-glow-${uid})"/>
        <rect x="46" y="76" width="236" height="170" rx="16" fill="#141212" stroke="#6e7dab" stroke-opacity="0.65" stroke-width="2"/>
        <circle cx="70" cy="98" r="5" fill="#d1e3dd" opacity="0.85"/>
        <circle cx="88" cy="98" r="5" fill="#6e7dab" opacity="0.75"/>
        <circle cx="106" cy="98" r="5" fill="#4f39f6" opacity="0.95"/>
        <rect x="68" y="122" width="128" height="10" rx="5" fill="#d1e3dd" opacity="0.88"/>
        <rect x="68" y="144" width="176" height="8" rx="4" fill="#6e7dab" opacity="0.68"/>
        <rect x="86" y="164" width="142" height="8" rx="4" fill="#4f39f6" opacity="0.95"/>
        <rect x="86" y="184" width="108" height="8" rx="4" fill="#d1e3dd" opacity="0.55"/>
        <rect x="68" y="206" width="90" height="8" rx="4" fill="#6e7dab" opacity="0.45"/>
        <rect x="148" y="196" width="206" height="148" rx="16" fill="#1f171a" stroke="#d1e3dd" stroke-opacity="0.68" stroke-width="2"/>
        <rect x="168" y="218" width="76" height="52" rx="10" fill="#4f39f6" opacity="0.9"/>
        <circle cx="294" cy="244" r="24" fill="#d1e3dd" opacity="0.88"/>
        <rect x="168" y="286" width="166" height="10" rx="5" fill="#d1e3dd" opacity="0.75"/>
        <rect x="168" y="306" width="112" height="8" rx="4" fill="#6e7dab" opacity="0.68"/>
        <circle cx="316" cy="116" r="28" fill="#4f39f6" stroke="#d1e3dd" stroke-width="2"/>
        <path d="M304 111 H326 M321 105 L328 111 L321 117 M328 122 H306 M311 116 L304 122 L311 128" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg></div>`;

    case 'glacier-templates':
      return `<div class="art-panel art-glacier-templates">${SVG_OPEN}
        <defs>
          <radialGradient id="gl-aura-${uid}" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stop-color="#d1e3dd" stop-opacity="0.32"/>
            <stop offset="60%" stop-color="#4f39f6" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="500" fill="url(#gl-aura-${uid})"/>
        <path d="M40 160 H360 M40 240 H360 M40 320 H360 M120 80 V400 M200 80 V400 M280 80 V400" stroke="#6e7dab" stroke-opacity="0.24" stroke-width="1"/>
        <polygon points="200,104 316,170 316,304 200,370 84,304 84,170" fill="#4f39f6" fill-opacity="0.22" stroke="#d1e3dd" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M200 104 V236 M84 170 L200 236 L316 170 M200 236 V370" stroke="#d1e3dd" stroke-width="2.4" stroke-linecap="round"/>
        <polygon points="200,148 274,190 200,232 126,190" fill="#d1e3dd" fill-opacity="0.2" stroke="#6e7dab" stroke-width="1.6"/>
        <circle cx="200" cy="236" r="8" fill="#ffffff"/>
        <circle cx="200" cy="104" r="5" fill="#d1e3dd"/>
        <circle cx="316" cy="170" r="5" fill="#d1e3dd"/>
        <circle cx="84" cy="170" r="5" fill="#d1e3dd"/>
      </svg></div>`;

    case 'periwinkle-deck':
      return `<div class="art-panel art-periwinkle-deck"><svg viewBox="0 0 400 500" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="200" cy="240" r="146" fill="none" stroke="#d1e3dd" stroke-opacity="0.34" stroke-width="2" stroke-dasharray="10 8"/>
        <circle cx="200" cy="240" r="102" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2.5"/>
        <circle cx="200" cy="94" r="22" fill="#111114" stroke="#d1e3dd" stroke-width="3"/>
        <circle cx="326" cy="312" r="22" fill="#111114" stroke="#d1e3dd" stroke-width="3"/>
        <circle cx="74" cy="312" r="22" fill="#111114" stroke="#d1e3dd" stroke-width="3"/>
        <path d="M180 112 L94 286 M220 112 L306 286 M102 312 H298" stroke="#ffffff" stroke-opacity="0.55" stroke-width="2.2" stroke-linecap="round"/>
      </svg><div class="art-glaze"></div></div>`;

    case 'neural-mesh':
      return `<div class="art-panel art-neural-mesh"><svg viewBox="0 0 600 520" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="nm-grad-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#d1e3dd"/>
            <stop offset="55%" stop-color="#6e7dab"/>
            <stop offset="100%" stop-color="#4f39f6"/>
          </linearGradient>
        </defs>
        ${Array.from({ length: 14 }, (_, i) => {
          const x = 68 + i * 34;
          const h = 64 + Math.sin(i * 0.65) * 90 + (i % 3) * 28;
          const y = 260 - h / 2;
          return `<rect x="${x}" y="${y.toFixed(1)}" width="14" height="${h.toFixed(1)}" rx="7" fill="url(#nm-grad-${uid})" opacity="${(0.32 + Math.sin((i / 13) * Math.PI) * 0.62).toFixed(2)}"/>`;
        }).join('')}
        <circle cx="300" cy="260" r="78" fill="#111114" fill-opacity="0.72" stroke="#d1e3dd" stroke-width="3"/>
        <circle cx="300" cy="260" r="60" fill="none" stroke="#4f39f6" stroke-width="4" stroke-dasharray="14 8"/>
        <path d="M120 244 H480 M120 254 H480 M120 264 H480 M120 274 H480" stroke="#d1e3dd" stroke-opacity="0.45" stroke-width="1.6"/>
      </svg></div>`;

    case 'cobalt-portal':
      return `<div class="art-panel art-cobalt-portal"><svg viewBox="0 0 600 520" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="cp-core-${uid}" cx="50%" cy="46%" r="40%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
            <stop offset="42%" stop-color="#d1e3dd" stop-opacity="0.82"/>
            <stop offset="80%" stop-color="#4f39f6" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
        </defs>
        ${[210, 162, 114]
          .map(
            (r, idx) =>
              `<circle cx="300" cy="240" r="${r}" fill="none" stroke="#d1e3dd" stroke-opacity="${(0.24 + idx * 0.16).toFixed(2)}" stroke-width="${3 + idx}"/>`
          )
          .join('')}
        <circle cx="300" cy="240" r="145" fill="url(#cp-core-${uid})"/>
        <polygon points="300,112 428,322 172,322" fill="none" stroke="#ffffff" stroke-opacity="0.82" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="300" cy="112" r="22" fill="#111114" stroke="#d1e3dd" stroke-width="3.5"/>
        <circle cx="428" cy="322" r="22" fill="#111114" stroke="#d1e3dd" stroke-width="3.5"/>
        <circle cx="172" cy="322" r="22" fill="#111114" stroke="#d1e3dd" stroke-width="3.5"/>
        <path d="M300 220 L304 236 L320 240 L304 244 L300 260 L296 244 L280 240 L296 236 Z" fill="#ffffff"/>
      </svg></div>`;

    case 'horizon-dunes':
      return `<div class="art-panel art-horizon-dunes"><svg viewBox="0 0 600 520" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="hd-mist-${uid}" cx="50%" cy="46%" r="55%">
            <stop offset="0%" stop-color="#d1e3dd" stop-opacity="0.45"/>
            <stop offset="55%" stop-color="#4f39f6" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="600" height="520" fill="url(#hd-mist-${uid})"/>
        <path d="M80 290 H520 M300 80 V440" stroke="#6e7dab" stroke-opacity="0.4" stroke-width="1.8" stroke-dasharray="6 6"/>
        <path d="M90 360 Q220 110 310 250 T510 140" fill="none" stroke="#d1e3dd" stroke-width="4" stroke-linecap="round"/>
        <path d="M90 390 Q240 240 340 295 T510 210" fill="none" stroke="#4f39f6" stroke-width="3" stroke-linecap="round"/>
        <path d="M160 150 H142 V246 H160 M250 150 H268 V246 H250" fill="none" stroke="#d1e3dd" stroke-width="3" stroke-linecap="round"/>
        <circle cx="182" cy="180" r="8" fill="#d1e3dd"/>
        <circle cx="228" cy="180" r="8" fill="#4f39f6"/>
        <circle cx="182" cy="218" r="8" fill="#6e7dab"/>
        <circle cx="228" cy="218" r="8" fill="#ffffff"/>
      </svg></div>`;

    case 'bento-portrait':
      return `<div class="art-panel art-bento-portrait"><svg viewBox="0 0 240 240" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect x="44" y="54" width="152" height="112" rx="14" fill="#141212" stroke="#d1e3dd" stroke-opacity="0.55" stroke-width="2"/>
        <path d="M82 96 L64 110 L82 124 M158 96 L176 110 L158 124 M130 88 L110 132" stroke="#d1e3dd" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg></div>`;

    case 'bento-cyan':
      return `<div class="art-panel art-bento-glacier"><svg viewBox="0 0 240 220" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="120" cy="96" r="54" fill="#111114" fill-opacity="0.4" stroke="#ffffff" stroke-width="3"/>
        <path d="M98 112 V80 L146 72 V104" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <circle cx="90" cy="114" r="9" fill="#d1e3dd"/>
        <circle cx="138" cy="106" r="9" fill="#d1e3dd"/>
      </svg></div>`;

    case 'bento-minimal':
      return `<div class="art-panel art-bento-minimal"><svg viewBox="0 0 240 200" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="120" cy="84" r="46" fill="#4f39f6" opacity="0.22"/>
        <path d="M82 86 L108 110 L158 60" stroke="#111114" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg></div>`;

    case 'bento-sculpture':
    default:
      return `<div class="art-panel art-bento-sculpture"><svg viewBox="0 0 180 180" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="90" cy="78" r="40" fill="none" stroke="#d1e3dd" stroke-width="4"/>
        <path d="M90 54 V102 M74 78 H106" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
      </svg></div>`;
  }
}
