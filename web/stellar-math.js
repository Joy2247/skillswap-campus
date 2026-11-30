/**
 * Pure choreography math, 3D orbital equations, radial vortex particle physics,
 * and CSP-safe SVG data URI for the Stellar SkillSwap landing showcase.
 */

const STAR_LOGO_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">',
  '<path fill="#ffffff" d="M50 6C54 31 69 46 94 50C69 54 54 69 50 94C46 69 31 54 6 50C31 46 46 31 50 6Z"/>',
  '</svg>',
].join('');

export const STAR_LOGO_SVG_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(STAR_LOGO_SVG)}`;

export const SHOWREEL_WAYPOINTS = [
  { t: 0, scrollFrac: 0 },
  { t: 0.14, scrollFrac: 0.12 },
  { t: 0.3, scrollFrac: 0.32 },
  { t: 0.46, scrollFrac: 0.5 },
  { t: 0.62, scrollFrac: 0.66 },
  { t: 0.78, scrollFrac: 0.82 },
  { t: 0.9, scrollFrac: 0.93 },
  { t: 1, scrollFrac: 1 },
];

export function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function lerp(start, end, t) {
  return start + (end - start) * t;
}

function easeInOutQuad(t) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

export function computeShowreelScrollTarget(t, maxScroll) {
  if (!Number.isFinite(maxScroll) || maxScroll <= 0) return 0;
  const c = clamp01(t);
  if (c === 0) return 0;
  if (c === 1) return maxScroll;

  for (let i = 0; i < SHOWREEL_WAYPOINTS.length - 1; i += 1) {
    const a = SHOWREEL_WAYPOINTS[i];
    const b = SHOWREEL_WAYPOINTS[i + 1];
    if (c >= a.t && c <= b.t) {
      const local = easeInOutQuad((c - a.t) / Math.max(0.0001, b.t - a.t));
      return lerp(a.scrollFrac, b.scrollFrac, local) * maxScroll;
    }
  }
  return maxScroll;
}

export function findShowreelTimeForScroll(scrollY, maxScroll) {
  if (!Number.isFinite(maxScroll) || maxScroll <= 0) return 0;
  const frac = clamp01((Number(scrollY) || 0) / maxScroll);
  if (frac === 0) return 0;
  if (frac === 1) return 1;

  for (let i = 0; i < SHOWREEL_WAYPOINTS.length - 1; i += 1) {
    const a = SHOWREEL_WAYPOINTS[i];
    const b = SHOWREEL_WAYPOINTS[i + 1];
    if (frac >= a.scrollFrac && frac <= b.scrollFrac) {
      const local = clamp01((frac - a.scrollFrac) / Math.max(0.0001, b.scrollFrac - a.scrollFrac));
      return lerp(a.t, b.t, local);
    }
  }
  return 0;
}

/**
 * Resolves vertical document offset cleanly even when GSAP wraps pinned elements inside `.pin-spacer`.
 */
export function getPinnedElementScrollTop(element) {
  if (!element) return 0;
  const spacer = element.parentElement?.classList.contains('pin-spacer')
    ? element.parentElement
    : element;
  return spacer.getBoundingClientRect().top + window.scrollY;
}

export function computeEllipticalOrbitPosition(angle, rx, ry) {
  const sinA = Math.sin(angle);
  const cosA = Math.cos(angle);
  const depth = (sinA + 1) * 0.5;
  return {
    x: cosA * rx,
    y: sinA * ry,
    scale: lerp(0.76, 1.08, depth),
    opacity: lerp(0.45, 1, depth),
    zIndex: Math.round(lerp(5, 35, depth)),
  };
}

function createSeededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRingParticles(count, seed = 4209) {
  const rand = createSeededRng(seed);
  const particles = [];

  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const gaussianLike = (rand() + rand() + rand()) / 3;
    const ringFactor = 0.28 + gaussianLike * 1.02;
    const angularSpeed = (0.16 + rand() * 0.42) * (rand() > 0.16 ? 1 : -0.65);
    const isSparkleStar = rand() < 0.048;
    const size = isSparkleStar
      ? 0.85 + rand() * 0.95
      : 0.65 + Math.pow(rand(), 2.2) * 1.9;

    const roll = rand();
    const colorIndex = roll < 0.34 ? 0 : roll < 0.68 ? 1 : roll < 0.9 ? 2 : 3;
    const emitDelay = 0.02 + Math.pow(rand(), 1.3) * 0.25;
    const twinkleSpeed = 2.4 + rand() * 4.8;

    particles.push({
      angle,
      ringFactor,
      angularSpeed,
      size,
      colorIndex,
      phase: rand() * Math.PI * 2,
      emitDelay,
      twinkleSpeed,
      isSparkleStar,
    });
  }
  return particles;
}

export function evaluateParticlePosition(
  particle,
  cx,
  cy,
  maxRadius,
  scrollProgress,
  timeSec,
  options = {}
) {
  const { trailIntensity = 1, scrollDirection = 1 } = options;
  const p = clamp01(scrollProgress);
  if (p <= particle.emitDelay) {
    return {
      x: cx,
      y: cy,
      prevX: cx,
      prevY: cy,
      radius: 0,
      alpha: 0,
      tailLength: 0,
      twinkleScale: 0,
    };
  }

  const burstSpan = 0.56;
  const burstT = clamp01((p - particle.emitDelay) / burstSpan);
  const easedBurst = 1 - Math.pow(1 - burstT, 2.75);
  const wobble = Math.sin(timeSec * 1.45 + particle.phase) * (4 + easedBurst * 14);
  const targetDist = maxRadius * particle.ringFactor;
  const radialDist = targetDist * easedBurst + wobble * easedBurst;

  const launchSpiral = (1 - easedBurst) * -1.05;
  const swirlAngle =
    particle.angle +
    launchSpiral +
    timeSec * particle.angularSpeed +
    p * (1.25 + (1 - particle.ringFactor) * 0.6);

  const x = cx + Math.cos(swirlAngle) * radialDist;
  const y = cy + Math.sin(swirlAngle) * radialDist;

  const activeTrail = clamp01(trailIntensity);
  const dir = scrollDirection < 0 ? -1 : 1;
  const fadeIn = clamp01(burstT / 0.14);
  const burstVelocity = Math.max(0.32 * fadeIn, Math.sin(Math.min(1, burstT) * Math.PI) * (1 - burstT * 0.45));
  const tailLength = Math.max(
    0,
    burstVelocity * activeTrail * (particle.isSparkleStar ? 24 : 32) * particle.ringFactor
  );
  const tailDist = dir > 0 ? Math.max(0, radialDist - tailLength) : radialDist + tailLength;
  const tailAngle = swirlAngle - dir * 0.042 * (tailLength / 28);
  const prevX = cx + Math.cos(tailAngle) * tailDist;
  const prevY = cy + Math.sin(tailAngle) * tailDist;

  const wave = 0.5 + 0.5 * Math.sin(timeSec * particle.twinkleSpeed + particle.phase);
  const twinkle = 0.35 + 0.65 * Math.pow(wave, 2);
  const edgeFade = Math.max(0.22, 1 - Math.abs(particle.ringFactor - 0.72) * 0.65);

  return {
    x,
    y,
    prevX,
    prevY,
    radius: particle.size * (0.6 + easedBurst * 0.5),
    alpha: clamp01(fadeIn * edgeFade * twinkle),
    tailLength,
    twinkleScale: 0.65 + 0.75 * Math.pow(wave, 2.2),
  };
}
