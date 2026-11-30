/**
 * Strict-CSP illustrated SVG scene generator tailored to SkillSwap's campus skills
 * using the Stellar Indigo-Glacier palette (#111114 Carbon Black, #4F39F6 Indigo, #D1E3DD Glacier).
 */

const SVG_OPEN = '<svg viewBox="0 0 400 500" class="art-svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';

export function renderArtMarkup(variant, uid = 'art') {
  switch (variant) {
    case 'hero-spectrum':
      return `<div class="art-panel art-hero-spectrum">${SVG_OPEN}
        <defs>
          <radialGradient id="hs-a-${uid}" cx="22%" cy="28%" r="58%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.78"/>
            <stop offset="50%" stop-color="#4f39f6" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="hs-b-${uid}" cx="80%" cy="34%" r="54%">
            <stop offset="0%" stop-color="#f472b6" stop-opacity="0.68"/>
            <stop offset="48%" stop-color="#a78bfa" stop-opacity="0.52"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="hs-c-${uid}" cx="52%" cy="84%" r="56%">
            <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.62"/>
            <stop offset="55%" stop-color="#4f39f6" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="400" height="500" fill="url(#hs-a-${uid})"/>
        <rect width="400" height="500" fill="url(#hs-b-${uid})"/>
        <rect width="400" height="500" fill="url(#hs-c-${uid})"/>
        <path d="M-20 330 C90 220 220 390 420 180" fill="none" stroke="#d1e3dd" stroke-opacity="0.34" stroke-width="2.2"/>
        <path d="M-20 375 C115 265 245 425 420 235" fill="none" stroke="#f5d0fe" stroke-opacity="0.28" stroke-width="1.6"/>
        <circle cx="96" cy="142" r="56" fill="#38bdf8" fill-opacity="0.16" stroke="#d1e3dd" stroke-opacity="0.24" stroke-width="1.4"/>
        <circle cx="308" cy="194" r="68" fill="#c084fc" fill-opacity="0.18" stroke="#f5d0fe" stroke-opacity="0.24" stroke-width="1.4"/>
      </svg></div>`;

    case 'cobalt-sculpture':
      return `<div class="art-panel art-cobalt-sculpture">${SVG_OPEN}
        <defs>
          <radialGradient id="sc-glow-${uid}" cx="32%" cy="32%" r="60%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.72"/>
            <stop offset="48%" stop-color="#4f39f6" stop-opacity="0.58"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="sc-rose-${uid}" cx="78%" cy="62%" r="54%">
            <stop offset="0%" stop-color="#f472b6" stop-opacity="0.65"/>
            <stop offset="52%" stop-color="#a78bfa" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="sc-arc-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#2dd4bf"/>
            <stop offset="50%" stop-color="#a78bfa"/>
            <stop offset="100%" stop-color="#f472b6"/>
          </linearGradient>
        </defs>
        <rect width="400" height="500" fill="url(#sc-glow-${uid})"/>
        <rect width="400" height="500" fill="url(#sc-rose-${uid})"/>
        <circle cx="152" cy="210" r="88" fill="#38bdf8" fill-opacity="0.22" stroke="#d1e3dd" stroke-opacity="0.68" stroke-width="2.4"/>
        <circle cx="256" cy="246" r="88" fill="#a78bfa" fill-opacity="0.24" stroke="#f5d0fe" stroke-opacity="0.72" stroke-width="2.4"/>
        <path d="M74 290 C145 170 255 310 338 178" fill="none" stroke="url(#sc-arc-${uid})" stroke-width="5" stroke-linecap="round"/>
        <circle cx="152" cy="210" r="22" fill="#2dd4bf" fill-opacity="0.88"/>
        <circle cx="256" cy="246" r="22" fill="#f472b6" fill-opacity="0.88"/>
        <path d="M188 214 H222 M214 205 L224 214 L214 223 M222 238 H188 M196 229 L186 238 L196 247" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </svg></div>`;

    case 'glacier-templates':
      return `<div class="art-panel art-glacier-templates">${SVG_OPEN}
        <defs>
          <radialGradient id="gl-aura-${uid}" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.74"/>
            <stop offset="48%" stop-color="#38bdf8" stop-opacity="0.48"/>
            <stop offset="82%" stop-color="#4f39f6" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="gl-prism-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#d1e3dd" stop-opacity="0.75"/>
            <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.58"/>
            <stop offset="100%" stop-color="#a78bfa" stop-opacity="0.75"/>
          </linearGradient>
        </defs>
        <rect width="400" height="500" fill="url(#gl-aura-${uid})"/>
        <polygon points="200,96 318,166 318,306 200,376 82,306 82,166" fill="url(#gl-prism-${uid})" fill-opacity="0.34" stroke="#ffffff" stroke-opacity="0.82" stroke-width="2.6" stroke-linejoin="round"/>
        <polygon points="200,138 282,186 200,234 118,186" fill="#2dd4bf" fill-opacity="0.42" stroke="#d1e3dd" stroke-width="2"/>
        <path d="M200 96 V236 M82 166 L200 236 L318 166 M200 236 V376" fill="none" stroke="#ffffff" stroke-opacity="0.86" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="200" cy="236" r="11" fill="#ffffff"/>
        <circle cx="200" cy="96" r="6" fill="#2dd4bf"/>
        <circle cx="318" cy="166" r="6" fill="#f5d0fe"/>
        <circle cx="82" cy="166" r="6" fill="#38bdf8"/>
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
          <radialGradient id="cp-core-${uid}" cx="50%" cy="46%" r="48%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/>
            <stop offset="32%" stop-color="#f5d0fe" stop-opacity="0.88"/>
            <stop offset="62%" stop-color="#4f39f6" stop-opacity="0.65"/>
            <stop offset="100%" stop-color="#111114" stop-opacity="0"/>
          </radialGradient>
        </defs>
        ${[210, 162, 114]
          .map(
            (r, idx) =>
              `<circle cx="300" cy="240" r="${r}" fill="none" stroke="${idx === 1 ? '#f5d0fe' : '#38bdf8'}" stroke-opacity="${(0.32 + idx * 0.18).toFixed(2)}" stroke-width="${3 + idx}"/>`
          )
          .join('')}
        <circle cx="300" cy="240" r="158" fill="url(#cp-core-${uid})"/>
        <polygon points="300,112 428,322 172,322" fill="#4f39f6" fill-opacity="0.18" stroke="#ffffff" stroke-opacity="0.9" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="300" cy="112" r="22" fill="#38bdf8" stroke="#ffffff" stroke-width="3.5"/>
        <circle cx="428" cy="322" r="22" fill="#f472b6" stroke="#ffffff" stroke-width="3.5"/>
        <circle cx="172" cy="322" r="22" fill="#2dd4bf" stroke="#ffffff" stroke-width="3.5"/>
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
