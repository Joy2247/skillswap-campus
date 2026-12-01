import { categories, cardThemeForCategory } from '../shared/categories.js';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  STAR_LOGO_SVG_URI,
  SHOWREEL_WAYPOINTS,
  clamp01,
  computeEllipticalOrbitPosition,
  computeShowreelScrollTarget,
  findShowreelTimeForScroll,
  createRingParticles,
  evaluateParticlePosition,
} from '../web/stellar-math.js';

describe('stellar landing math, particles, orbit, and CSP security invariants', () => {
  it('allots a deterministic card color theme to each skill category', () => {
    assert.equal(cardThemeForCategory('Tech'), cardThemeForCategory('Science & Research'));
    assert.equal(cardThemeForCategory('Design'), 'bone-sand');
    assert.equal(cardThemeForCategory('Career'), 'peach-linen');
    assert.equal(cardThemeForCategory('Lifestyle'), 'velvet-fade');
    assert.equal(cardThemeForCategory('Data & AI'), 'cobalt-ice');
    assert.equal(cardThemeForCategory('Media'), 'chrome-rose');
    assert.equal(cardThemeForCategory('Crafts & DIY'), 'warm-blush');
    assert.equal(cardThemeForCategory('Writing & Literature'), 'butter-cream');
    assert.equal(cardThemeForCategory('Languages'), 'sky-mist');
    assert.equal(cardThemeForCategory('Environment'), 'forest-slate');
    assert.equal(cardThemeForCategory('Music & Performance'), 'mauve-dusk');
    assert.equal(cardThemeForCategory('Math & Statistics'), 'slate-indigo');
    for (const cat of categories) {
      assert.ok(cardThemeForCategory(cat.name));
    }
  });

  it('defines a CSP-safe SVG data URI with explicit dimensions', () => {
    assert.ok(STAR_LOGO_SVG_URI.startsWith('data:image/svg+xml'));
    const decoded = decodeURIComponent(STAR_LOGO_SVG_URI);
    assert.match(decoded, /width="256"/);
    assert.match(decoded, /height="256"/);
    assert.match(decoded, /viewBox="0 0 100 100"/);
    assert.doesNotMatch(decoded, /<script/i);
    assert.doesNotMatch(decoded, /href\s*=\s*["']https?:/i);
  });

  it('produces monotonic showreel scroll targets and clean inverse lookup', () => {
    assert.equal(SHOWREEL_WAYPOINTS[0].t, 0);
    assert.equal(SHOWREEL_WAYPOINTS[SHOWREEL_WAYPOINTS.length - 1].t, 1);

    const maxScroll = 6000;
    assert.equal(computeShowreelScrollTarget(0, maxScroll), 0);
    assert.equal(computeShowreelScrollTarget(1, maxScroll), maxScroll);
    assert.equal(computeShowreelScrollTarget(0.5, 0), 0);

    let prev = -1;
    for (let i = 0; i <= 25; i += 1) {
      const t = i / 25;
      const y = computeShowreelScrollTarget(t, maxScroll);
      assert.ok(y >= prev);
      assert.ok(y <= maxScroll);
      prev = y;
    }

    const sampleY = computeShowreelScrollTarget(0.54, maxScroll);
    assert.ok(Math.abs(findShowreelTimeForScroll(sampleY, maxScroll) - 0.54) < 0.08);
  });

  it('starts ring particles dormant inside center at progress=0 and erupts them by progress=0.7', () => {
    const particles = createRingParticles(180);
    assert.equal(particles.length, 180);
    assert.deepEqual(particles, createRingParticles(180));

    for (const p of particles) {
      const zero = evaluateParticlePosition(p, 500, 400, 320, 0, 0);
      assert.equal(zero.alpha, 0);
      assert.equal(zero.x, 500);
      assert.equal(zero.y, 400);
    }

    let active = 0;
    let maxDist = 0;
    for (const p of particles) {
      const pos = evaluateParticlePosition(p, 500, 400, 320, 0.72, 2.4);
      if (pos.alpha > 0.05) {
        active += 1;
        const d = Math.hypot(pos.x - 500, pos.y - 400);
        maxDist = Math.max(maxDist, d);
      }
    }
    assert.ok(active >= 140);
    assert.ok(maxDist > 120);

    // Trails vanish cleanly when scrolling stops (trailIntensity = 0), flip opposite when scrolling up
    const sample = particles[0];
    const stopped = evaluateParticlePosition(sample, 500, 400, 320, 0.55, 1.0, {
      trailIntensity: 0,
      scrollDirection: 1,
    });
    assert.equal(stopped.tailLength, 0);

    const downPos = evaluateParticlePosition(sample, 500, 400, 320, 0.55, 1.0, {
      trailIntensity: 1,
      scrollDirection: 1,
    });
    const upPos = evaluateParticlePosition(sample, 500, 400, 320, 0.55, 1.0, {
      trailIntensity: 1,
      scrollDirection: -1,
    });
    const downDist = Math.hypot(downPos.x - 500, downPos.y - 400);
    const downPrevDist = Math.hypot(downPos.prevX - 500, downPos.prevY - 400);
    const upDist = Math.hypot(upPos.x - 500, upPos.y - 400);
    const upPrevDist = Math.hypot(upPos.prevX - 500, upPos.prevY - 400);
    assert.ok(downPos.tailLength > 0);
    assert.ok(downPrevDist < downDist);
    assert.ok(upPrevDist > upDist);
  });

  it('computes 3D elliptical orbit scale and zIndex coherently', () => {
    const front = computeEllipticalOrbitPosition(Math.PI / 2, 320, 120);
    const back = computeEllipticalOrbitPosition(-Math.PI / 2, 320, 120);
    assert.ok(front.scale > back.scale);
    assert.ok(front.zIndex > back.zIndex);
    assert.ok(front.opacity > back.opacity);
  });

  it('keeps strict CSP, native scrolling, #landing entry, and #login CTA route intact', () => {
    const workerSrc = readFileSync(new URL('../worker/index.js', import.meta.url), 'utf8');
    assert.match(workerSrc, /default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:/);
    assert.doesNotMatch(workerSrc, /unsafe-inline|unsafe-eval/);

    const htmlSrc = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
    assert.doesNotMatch(htmlSrc, /\sstyle\s*=/i);
    assert.doesNotMatch(htmlSrc, /<style[\s>]/i);
    assert.match(htmlSrc, /id="landing"/);
    assert.match(htmlSrc, /id="login"/);
    assert.match(htmlSrc, /id="discover"/);
    assert.match(htmlSrc, /data-action="get-started"/);
    assert.match(htmlSrc, /class="hero-bottom-fade"/);
    assert.match(htmlSrc, /TOP SKILL OF THE MONTH/);
    assert.match(htmlSrc, /TOP SKILL · WEEK/);
    assert.match(htmlSrc, /TOP SKILL · MONTH/);
    assert.match(htmlSrc, /TOP SKILL · YEAR/);
    assert.doesNotMatch(htmlSrc, /id="card-customizer"/);
    assert.doesNotMatch(htmlSrc, /<section\s+class="impact"/);

    const appSrc = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
    assert.doesNotMatch(appSrc, /cc-rings|cycle-card-theme|cc-color-cycle/);
    assert.match(appSrc, /chrome-rose.*mint-glow.*velvet-fade/);
    assert.match(appSrc, /function radioPills\(/);
    assert.doesNotMatch(appSrc, /<select name="category">/);

    const files = [
      '../web/app.js',
      '../web/animations.js',
      '../web/paper-logo.js',
      '../web/chrome-star.js',
      '../web/stellar-art.js',
      '../web/stellar-landing.js',
      '../web/stellar-math.js',
    ];
    for (const rel of files) {
      const src = readFileSync(new URL(rel, import.meta.url), 'utf8');
      assert.doesNotMatch(src, /\bShaderMount\b/, `${rel} must not use ShaderMount`);
      assert.doesNotMatch(src, /from\s+['"]lenis['"]/, `${rel} must not import Lenis`);
      assert.doesNotMatch(src, /createObjectURL/, `${rel} must not use blob: URLs`);
      assert.doesNotMatch(src, /createElement\s*\(\s*['"]style['"]/, `${rel} must not inject <style> tags`);
    }
  });
});
