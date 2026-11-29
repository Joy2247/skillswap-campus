import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  clamp01,
  computeEllipticalOrbitPosition,
  computeShowreelScrollTarget,
  createRingParticles,
  evaluateParticlePosition,
  findShowreelTimeForScroll,
  getPinnedElementScrollTop,
} from './stellar-math.js';
import { renderArtMarkup } from './stellar-art.js';
import { mountChromeStar3D } from './chrome-star.js';

gsap.registerPlugin(ScrollTrigger);

const VORTEX_COLORS = ['#ffffff', '#d8b4fe', '#d1e3dd', '#5762d5'];
const SCROLL_INTERRUPT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Space',
  ' ',
  'Home',
  'End',
]);

function drawFourPointSparkle(ctx, x, y, size, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.85);
  ctx.quadraticCurveTo(size * 0.14, -size * 0.14, size * 1.85, 0);
  ctx.quadraticCurveTo(size * 0.14, size * 0.14, 0, size * 1.85);
  ctx.quadraticCurveTo(-size * 0.14, size * 0.14, -size * 1.85, 0);
  ctx.quadraticCurveTo(-size * 0.14, -size * 0.14, 0, -size * 1.85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Hydrates and orchestrates all 9 scenes of the Stellar Motion Landing Page inside `#landing`.
 * Keeps ScrollTrigger pins strictly scoped to the `landing` route so Login, Marketplace,
 * Matches, and Exchanges scroll naturally without leftover pin spacing.
 */
export function setupStellarLanding({ onNavigate, onGetStarted, paperLogos = [] } = {}) {
  const root = document.getElementById('landing');
  if (!root) return null;

  // Hydrate procedural SVG art slots cleanly (no inline style="" attributes)
  let artUid = 0;
  for (const slot of root.querySelectorAll('[data-art-slot]')) {
    artUid += 1;
    slot.innerHTML = renderArtMarkup(slot.dataset.artSlot, `s${artUid}`);
  }

  const reducedMotionMq = matchMedia('(prefers-reduced-motion: reduce)');
  let isReducedMotion = reducedMotionMq.matches;
  let isActiveRoute = false;
  let preloaderDone = isReducedMotion;
  let activeScene = 0;
  let orbTimeline = null;
  let orbDelayRaf = 0;

  // Randomize parallax skill credit cards cleanly across the 3 opposing columns
  const parCols = Array.from(root.querySelectorAll('#scene-parallax .par-col'));
  if (parCols.length === 3) {
    const tiles = Array.from(root.querySelectorAll('#scene-parallax .par-cc-card'));
    for (let i = tiles.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    tiles.forEach((tile, idx) => {
      parCols[idx % parCols.length].appendChild(tile);
    });
  }

  const siteHeader = document.getElementById('app-header');
  const orbOverlay = document.getElementById('scene-orb');
  const skipOrbBtn = document.getElementById('orb-skip');
  const showreelHud = document.getElementById('showreel-hud');
  const showreelToggle = document.getElementById('showreel-toggle');
  const showreelReplay = document.getElementById('showreel-replay');
  const sceneButtons = Array.from(root.querySelectorAll('[data-scene-btn]'));

  let chromeStarHandle = null;
  let ctxGSAP = null;
  let tourActive = false;
  let tourProgress = 0;
  let tourLastTime = 0;
  let tourRaf = null;

  // Canvas animation handles
  let vortexRaf = null;
  let vortexActive = false;
  let vortexProgress = isReducedMotion ? 0.8 : 0;
  let waveRaf = null;
  let waveActive = false;
  let waveProgress = isReducedMotion ? 0.65 : 0;

  const heroSection = document.getElementById('scene-hero');
  const marqueeSection = document.getElementById('scene-marquee-deck');
  const vortexSection = document.getElementById('scene-vortex');
  const waveSection = document.getElementById('scene-wave');
  const triptychSection = document.getElementById('scene-triptych');
  const orbitSection = document.getElementById('scene-orbit');
  const parallaxSection = document.getElementById('scene-parallax');
  const finaleSection = document.getElementById('scene-finale');

  function getSceneTargetY(idx) {
    switch (idx) {
      case 0:
      case 1:
        return getPinnedElementScrollTop(heroSection);
      case 2:
        return getPinnedElementScrollTop(marqueeSection);
      case 3:
        return getPinnedElementScrollTop(vortexSection) + 900;
      case 4:
        return getPinnedElementScrollTop(waveSection) + 650;
      case 5:
        return getPinnedElementScrollTop(triptychSection);
      case 6:
        return getPinnedElementScrollTop(orbitSection) + 700;
      case 7:
        return getPinnedElementScrollTop(parallaxSection) + 500;
      case 8:
        return getPinnedElementScrollTop(finaleSection) + 420;
      case 9:
        return getPinnedElementScrollTop(finaleSection) + 2750;
      default:
        return 0;
    }
  }

  function updateSceneIndicators(idx) {
    activeScene = idx;
    siteHeader?.classList.toggle('is-visible', !isActiveRoute || preloaderDone || idx >= 1);
    sceneButtons.forEach((btn) => {
      const target = Number(btn.dataset.sceneBtn);
      btn.classList.toggle('is-active', target === idx);
    });
  }

  function updateHudVisibility() {
    if (!showreelHud) return;
    showreelHud.hidden = !(isActiveRoute && preloaderDone && !isReducedMotion);
  }

  function stopTour() {
    if (!tourActive && !tourRaf) return;
    tourActive = false;
    if (tourRaf) {
      cancelAnimationFrame(tourRaf);
      tourRaf = null;
    }
    if (showreelToggle) {
      showreelToggle.setAttribute('aria-pressed', 'false');
      showreelToggle.textContent = 'Play Showreel';
    }
    showreelHud?.classList.remove('is-playing');
  }

  function stepTour(now) {
    if (!tourActive || !isActiveRoute || isReducedMotion) {
      stopTour();
      return;
    }
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxScroll <= 20) {
      stopTour();
      return;
    }
    const dt = Math.min(64, Math.max(0, now - tourLastTime));
    tourLastTime = now;
    tourProgress = clamp01(tourProgress + dt / 22000);
    window.scrollTo({ top: computeShowreelScrollTarget(tourProgress, maxScroll), behavior: 'auto' });
    if (tourProgress >= 1) {
      stopTour();
      return;
    }
    tourRaf = requestAnimationFrame(stepTour);
  }

  function startTour() {
    if (isReducedMotion || !isActiveRoute) return;
    dismissPreloader();
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (maxScroll <= 20) return;
    const currentT = findShowreelTimeForScroll(window.scrollY, maxScroll);
    tourProgress = currentT > 0.92 ? 0 : currentT;
    tourActive = true;
    tourLastTime = performance.now();
    if (showreelToggle) {
      showreelToggle.setAttribute('aria-pressed', 'true');
      showreelToggle.textContent = 'Pause Tour';
    }
    showreelHud?.classList.add('is-playing');
    if (tourRaf) cancelAnimationFrame(tourRaf);
    tourRaf = requestAnimationFrame(stepTour);
  }

  function playHeroEntrance() {
    if (isReducedMotion || !heroSection) return;
    const card = heroSection.querySelector('.hero-stage-card');
    const sheen = heroSection.querySelector('.hero-stage-sheen');
    const tl = gsap.timeline();
    tl.fromTo(
      heroSection.querySelectorAll('.hero-line'),
      { y: 20, opacity: 0.28 },
      { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }
    ).fromTo(
      heroSection.querySelectorAll('.hero-stagger'),
      { y: 12, opacity: 0.28 },
      { y: 0, opacity: 1, duration: 0.48, stagger: 0.06, ease: 'power3.out', clearProps: 'transform' },
      '-=0.4'
    );
    if (card) {
      tl.fromTo(
        card,
        { y: 26, scale: 0.94, opacity: 0.35 },
        { y: 0, scale: 1, opacity: 1, duration: 0.65, ease: 'power3.out', clearProps: 'transform' },
        '-=0.48'
      );
    }
    if (sheen) {
      tl.fromTo(
        sheen,
        { xPercent: -120, opacity: 0 },
        { xPercent: 240, opacity: 0.65, duration: 0.9, ease: 'power2.inOut' },
        '-=0.35'
      );
    }
  }

  function clearOrbTimers() {
    if (orbDelayRaf) {
      cancelAnimationFrame(orbDelayRaf);
      orbDelayRaf = 0;
    }
    if (orbTimeline) {
      orbTimeline.kill();
      orbTimeline = null;
    }
  }

  function dismissPreloader() {
    clearOrbTimers();
    if (preloaderDone) {
      if (orbOverlay && !orbOverlay.hidden) orbOverlay.hidden = true;
      return;
    }
    preloaderDone = true;
    if (orbOverlay) {
      gsap.killTweensOf(orbOverlay);
      orbOverlay.hidden = true;
      orbOverlay.style.opacity = '';
    }
    updateSceneIndicators(Math.max(1, activeScene));
    updateHudVisibility();
    playHeroEntrance();
  }

  function replayPreloader() {
    stopTour();
    clearOrbTimers();
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (isReducedMotion || !orbOverlay) {
      dismissPreloader();
      return;
    }
    preloaderDone = false;
    siteHeader?.classList.remove('is-visible');
    orbOverlay.hidden = false;
    orbOverlay.style.opacity = '1';
    updateHudVisibility();

    const core = orbOverlay.querySelector('.orb-core');
    const star = orbOverlay.querySelector('.orb-star');
    const ringMint = orbOverlay.querySelector('.orb-ring-mint');
    const ringInner = orbOverlay.querySelector('.orb-ring-inner');
    const ringOuter = orbOverlay.querySelector('.orb-ring-outer');
    const orbEls = [core, star, ringMint, ringInner, ringOuter].filter(Boolean);

    gsap.set(orbEls, { clearProps: 'transform,opacity', force3D: true });
    if (core) gsap.set(core, { scale: 0.56, opacity: 0 });
    if (star) gsap.set(star, { scale: 0.52, opacity: 0, rotation: -36 });
    if (ringMint) gsap.set(ringMint, { scale: 0.58, opacity: 0 });
    if (ringInner) gsap.set(ringInner, { scale: 0.65, opacity: 0 });
    if (ringOuter) gsap.set(ringOuter, { scale: 0.6, opacity: 0 });

    // Defer animation start across two frames so initial WebGL shader and pin setup settle cleanly
    orbDelayRaf = requestAnimationFrame(() => {
      orbDelayRaf = requestAnimationFrame(() => {
        orbDelayRaf = 0;
        if (!isActiveRoute || preloaderDone || !orbOverlay) return;
        orbTimeline = gsap.timeline({
          defaults: { force3D: true },
          onComplete: dismissPreloader,
        });
        orbTimeline
          .to(core, { scale: 1, opacity: 1, duration: 0.52, ease: 'power3.out' }, 0)
          .to(star, { scale: 1, opacity: 1, rotation: 0, duration: 0.56, ease: 'back.out(1.4)' }, 0.08)
          .fromTo(ringMint, { scale: 0.58, opacity: 0.82 }, { scale: 1.48, opacity: 0, duration: 0.92, ease: 'power2.out' }, 0.1)
          .fromTo(ringInner, { scale: 0.65, opacity: 0.72 }, { scale: 1.65, opacity: 0, duration: 0.96, ease: 'power2.out' }, 0.16)
          .fromTo(ringOuter, { scale: 0.6, opacity: 0.54 }, { scale: 2.05, opacity: 0, duration: 1.08, ease: 'power2.out' }, 0.22)
          .to(star, { scale: 1.45, rotation: 36, opacity: 0, duration: 0.34, ease: 'power2.inOut' }, 0.88)
          .to(core, { scale: 1.85, opacity: 0, duration: 0.42, ease: 'power2.inOut' }, 0.88)
          .to(orbOverlay, { opacity: 0, duration: 0.36, ease: 'power2.out' }, 0.96);
      });
    });
  }

  // Particle Vortex Renderer (Scene 4)
  const vortexCanvas = document.getElementById('vortex-canvas');
  const ringParticles = createRingParticles(1350, 4209);
  const vortexStart = performance.now();

  function drawVortexFrame(now) {
    if (!vortexCanvas || !vortexSection) return;
    const ctx = vortexCanvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(300, vortexSection.clientWidth || window.innerWidth);
    const h = Math.max(300, vortexSection.clientHeight || window.innerHeight);
    if (vortexCanvas.width !== Math.round(w * dpr) || vortexCanvas.height !== Math.round(h * dpr)) {
      vortexCanvas.width = Math.round(w * dpr);
      vortexCanvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const p = vortexProgress;
    if (p <= 0.01) return;

    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxRadius = Math.min(w, h) * 0.38;
    const timeSec = isReducedMotion ? 0 : (now - vortexStart) * 0.001;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (p < 0.58) {
      const waveT = clamp01((p - 0.02) / 0.48);
      const waveAlpha = (1 - waveT) * 0.48;
      if (waveAlpha > 0.01) {
        ctx.strokeStyle = `rgba(167, 139, 250, ${waveAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.6 * (1 - waveT * 0.6);
        ctx.beginPath();
        ctx.arc(cx, cy, maxRadius * (0.06 + waveT * 1.15), 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(209, 227, 221, ${(waveAlpha * 0.68).toFixed(3)})`;
        ctx.lineWidth = 1.5 * (1 - waveT * 0.6);
        ctx.beginPath();
        ctx.arc(cx, cy, maxRadius * (0.1 + waveT * 0.94), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const nebulaAlpha = clamp01((p - 0.08) / 0.4) * 0.28;
    if (nebulaAlpha > 0.01) {
      const grad = ctx.createRadialGradient(cx, cy, maxRadius * 0.12, cx, cy, maxRadius * 1.2);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.45, `rgba(79, 57, 246, ${nebulaAlpha.toFixed(3)})`);
      grad.addColorStop(0.72, `rgba(167, 139, 250, ${(nebulaAlpha * 0.45).toFixed(3)})`);
      grad.addColorStop(0.88, `rgba(110, 125, 171, ${(nebulaAlpha * 0.42).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, maxRadius * 1.25, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < ringParticles.length; i += 1) {
      const pt = ringParticles[i];
      const pos = evaluateParticlePosition(pt, cx, cy, maxRadius, p, timeSec);
      if (pos.alpha <= 0.01 || pos.radius <= 0.05) continue;

      const color = VORTEX_COLORS[pt.colorIndex % VORTEX_COLORS.length];
      if (pos.tailLength > 1.2) {
        ctx.globalAlpha = pos.alpha * 0.55;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(0.7, pos.radius * 0.72);
        ctx.beginPath();
        ctx.moveTo(pos.prevX, pos.prevY);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      }

      if (pt.isSparkleStar) {
        ctx.globalAlpha = pos.alpha * 0.34;
        ctx.fillStyle = '#c4b5fd';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, pos.radius * 2 * pos.twinkleScale, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.min(1, pos.alpha * 1.1);
        ctx.fillStyle = '#ffffff';
        drawFourPointSparkle(ctx, pos.x, pos.y, pos.radius * 1.18 * pos.twinkleScale, pt.angle + timeSec * 0.8);
      } else {
        ctx.globalAlpha = pos.alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, pos.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function tickVortex(now) {
    if (!isActiveRoute || isReducedMotion) {
      vortexRaf = null;
      return;
    }
    if (vortexActive || vortexProgress > 0.01) drawVortexFrame(now);
    vortexRaf = requestAnimationFrame(tickVortex);
  }

  // Kinetic Harmonic Wave Renderer (Scene 4b)
  const waveCanvas = document.getElementById('wave-canvas');
  const waveStart = performance.now();

  function drawWaveFrame(now) {
    if (!waveCanvas || !waveSection) return;
    const ctx = waveCanvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(300, waveSection.clientWidth || window.innerWidth);
    const h = Math.max(240, waveSection.clientHeight || window.innerHeight);
    if (waveCanvas.width !== Math.round(w * dpr) || waveCanvas.height !== Math.round(h * dpr)) {
      waveCanvas.width = Math.round(w * dpr);
      waveCanvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const timeSec = isReducedMotion ? 0 : (now - waveStart) * 0.001;
    const midY = h * 0.52;
    const waves = [
      { amp: 44, freq: 0.0046, spd: 1.15, phase: 0, color: 'rgba(167, 139, 250, 0.76)', lw: 2.4 },
      { amp: 34, freq: 0.0068, spd: -1.35, phase: 1.4, color: 'rgba(79, 57, 246, 0.68)', lw: 2.1 },
      { amp: 24, freq: 0.0094, spd: 1.75, phase: 2.7, color: 'rgba(110, 125, 171, 0.54)', lw: 1.6 },
      { amp: 16, freq: 0.0124, spd: -2.05, phase: 4.1, color: 'rgba(209, 227, 221, 0.58)', lw: 1.2 },
    ];

    for (const band of waves) {
      ctx.beginPath();
      ctx.strokeStyle = band.color;
      ctx.lineWidth = band.lw;
      for (let x = 0; x <= w; x += 8) {
        const amp = band.amp * (0.65 + waveProgress * 0.72);
        const y =
          midY +
          Math.sin(x * band.freq + timeSec * band.spd + waveProgress * 5 + band.phase) * amp +
          Math.cos(x * band.freq * 0.55 - timeSec * 0.8) * (amp * 0.36);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  function tickWave(now) {
    if (!isActiveRoute || isReducedMotion) {
      waveRaf = null;
      return;
    }
    if (waveActive) drawWaveFrame(now);
    waveRaf = requestAnimationFrame(tickWave);
  }

  // Orbit layout for Scene 5b
  const orbitCards = Array.from(orbitSection?.querySelectorAll('[data-orbit-card]') || []);
  let orbitProgress = 0;

  function applyOrbitLayout(progress) {
    const vw = window.innerWidth || 1280;
    const isNarrow = vw < 720;
    if (isNarrow) {
      orbitCards.forEach((el, idx) => {
        const phase = progress * Math.PI * 2 + idx * 1.1;
        const dy = Math.sin(phase) * 7;
        const scale = 0.97 + (Math.cos(phase) + 1) * 0.025;
        el.style.transform = `translate3d(0px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.opacity = '1';
        el.style.zIndex = '20';
      });
      return;
    }
    const rx = Math.min(390, vw * 0.295);
    const ry = 148;
    orbitCards.forEach((el, idx) => {
      const angle = (idx / Math.max(1, orbitCards.length)) * Math.PI * 2 + 0.35 + progress * Math.PI * 1.45;
      const pos = computeEllipticalOrbitPosition(angle, rx, ry);
      el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) scale(${pos.scale.toFixed(3)})`;
      el.style.opacity = pos.opacity.toFixed(3);
      el.style.zIndex = String(pos.zIndex);
    });
  }

  // Build GSAP ScrollTriggers ONLY while Landing is active
  function buildTimelines() {
    ctxGSAP?.revert();
    ctxGSAP = gsap.context(() => {
      if (heroSection) {
        ScrollTrigger.create({
          trigger: heroSection,
          start: 'top 60%',
          end: 'bottom 40%',
          onEnter: () => updateSceneIndicators(1),
          onEnterBack: () => updateSceneIndicators(1),
        });
      }

      if (isReducedMotion) {
        vortexProgress = 0.8;
        waveProgress = 0.65;
        drawVortexFrame(performance.now());
        drawWaveFrame(performance.now());
        applyOrbitLayout(0);
        return;
      }

      // Sleek approach reveal helper so section headings glide smoothly into full legibility before pin locks
      function revealOnApproach(targets, triggerEl, { y = 26, opacity = 0.15, stagger = 0.08 } = {}) {
        const list = Array.from(targets || []).filter(Boolean);
        if (!list.length || !triggerEl) return;
        gsap.fromTo(
          list,
          { y, opacity },
          {
            y: 0,
            opacity: 1,
            stagger,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: triggerEl,
              start: 'top 86%',
              end: 'top 14%',
              scrub: 0.85,
            },
          }
        );
      }

      // Reusable ScrollTrigger gradient motion helper for smooth inter-scene transitions
      function scrubGradientTransition(el, triggerEl, fromVars, toVars, { start = 'top 92%', end = 'top 8%', scrub = 1 } = {}) {
        if (!el || !triggerEl) return;
        gsap.fromTo(el, fromVars, {
          ...toVars,
          ease: 'none',
          scrollTrigger: { trigger: triggerEl, start, end, scrub },
        });
      }

      // Scene 2 Hero ambient drift & exit gradient sweep
      const aura = heroSection?.querySelector('.hero-ambient-aura');
      const heroSweep = heroSection?.querySelector('.hero-gradient-sweep');
      const heroFade = heroSection?.querySelector('.hero-bottom-fade');
      const cardFloat = heroSection?.querySelector('.hero-stage-float');
      if (aura) {
        gsap.to(aura, { x: -32, y: -24, scale: 1.14, duration: 5.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      }
      if (heroSweep) {
        gsap.to(heroSweep, { xPercent: 6, yPercent: -4, duration: 7.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
        scrubGradientTransition(
          heroSweep,
          marqueeSection || heroSection,
          { opacity: 0.68 },
          { opacity: 1 },
          { start: 'top 98%', end: 'top 15%' }
        );
      }
      if (heroFade && marqueeSection) {
        scrubGradientTransition(
          heroFade,
          marqueeSection,
          { opacity: 0.72, y: 18 },
          { opacity: 1, y: 0 },
          { start: 'top 98%', end: 'top 25%' }
        );
      }
      if (cardFloat) {
        gsap.to(cardFloat, { y: -10, duration: 3.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      }

      // Scene 3 Light Marquee & Fanned Card Deck
      if (marqueeSection) {
        const tl3 = gsap.timeline({
          scrollTrigger: {
            trigger: marqueeSection,
            start: 'top top',
            end: '+=2800',
            pin: true,
            scrub: 1.05,
            anticipatePin: 1,
            onEnter: () => updateSceneIndicators(2),
            onEnterBack: () => updateSceneIndicators(2),
          },
        });
        tl3
          .to(marqueeSection.querySelector('.marquee-row-a'), { x: -170, duration: 3.2, ease: 'none' }, 0)
          .to(marqueeSection.querySelector('.marquee-row-b'), { x: 150, duration: 3.2, ease: 'none' }, 0)
          .fromTo(
            marqueeSection.querySelector('.deck-cluster'),
            { y: 170, scale: 0.8, rotation: -32, opacity: 0.78 },
            { y: 0, scale: 1.02, rotation: 0, opacity: 1, duration: 1.15, ease: 'power3.out' },
            0
          )
          .fromTo(marqueeSection.querySelector('.deck-card-tilted'), { x: 0, y: 0, rotation: 0, scale: 0.94, opacity: 1 }, { x: 26, y: -12, rotation: 5.5, scale: 0.96, opacity: 1, duration: 0.9, ease: 'power2.inOut' }, 1.25)
          .fromTo(marqueeSection.querySelector('.deck-card-front'), { scale: 0.96, y: 8, opacity: 1 }, { scale: 1.03, y: 0, opacity: 1, duration: 0.95, ease: 'power3.out' }, 1.25)
          .fromTo(marqueeSection.querySelector('.deck-card-left'), { x: 0, y: 0, rotation: 0, scale: 0.9, opacity: 0 }, { x: -175, y: 18, rotation: -9, scale: 1, opacity: 1, duration: 0.95, ease: 'power3.out' }, 1.36)
          .fromTo(marqueeSection.querySelector('.deck-card-right'), { x: 0, y: 0, rotation: 0, scale: 0.9, opacity: 0 }, { x: 175, y: 20, rotation: 9, scale: 1, opacity: 1, duration: 0.95, ease: 'power3.out' }, 1.4)
          .to({}, { duration: 0.4 }, 2.6);
      }

      // Scene 4 Dark Particle Vortex ("Beyond all limits")
      if (vortexSection) {
        scrubGradientTransition(
          vortexSection.querySelector('.vortex-top-aura'),
          vortexSection,
          { scale: 0.6, y: 45, opacity: 0.16 },
          { scale: 1.16, y: 0, opacity: 0.86 }
        );
        revealOnApproach(
          [
            vortexSection.querySelector('.vortex-beyond'),
            ...vortexSection.querySelectorAll('.vortex-para'),
            vortexSection.querySelector('.vortex-limits'),
          ],
          vortexSection,
          { y: 28, opacity: 0.15, stagger: 0.1 }
        );
        const star = vortexSection.querySelector('.vortex-star-wrap');
        const flare = vortexSection.querySelector('.vortex-flare');
        const tl4 = gsap.timeline({
          scrollTrigger: {
            trigger: vortexSection,
            start: 'top top',
            end: '+=2600',
            pin: true,
            scrub: 1.05,
            anticipatePin: 1,
            onEnter: () => {
              vortexActive = true;
              updateSceneIndicators(3);
            },
            onLeave: () => {
              vortexActive = false;
            },
            onEnterBack: () => {
              vortexActive = true;
              updateSceneIndicators(3);
            },
            onLeaveBack: () => {
              vortexActive = false;
            },
            onUpdate: (self) => {
              vortexProgress = self.progress;
            },
          },
        });
        tl4
          .fromTo(star, { scale: 0.72, opacity: 0.65 }, { scale: 1.25, opacity: 1, duration: 0.12, ease: 'back.out(2)' }, 0)
          .fromTo(flare, { scale: 0.3, opacity: 0 }, { scale: 2.3, opacity: 1, duration: 0.14, ease: 'power2.out' }, 0.03)
          .to(flare, { scale: 0.9, opacity: 0.28, duration: 0.22, ease: 'power2.inOut' }, 0.17)
          .to(star, { scale: 1, rotation: 150, duration: 0.86, ease: 'none' }, 0.14);
      }

      // Scene 4b Kinetic Harmonic Wave
      if (waveSection) {
        const waveGlow = waveSection.querySelector('.wave-bg-glow');
        scrubGradientTransition(
          waveGlow,
          waveSection,
          { scale: 0.45, opacity: 0.15 },
          { scale: 1.08, opacity: 0.88 }
        );
        revealOnApproach(
          [
            waveSection.querySelector('.wave-pill'),
            ...waveSection.querySelectorAll('.wave-kinetic-line'),
          ],
          waveSection,
          { y: 22, opacity: 0.24, stagger: 0.09 }
        );
        const tl4b = gsap.timeline({
          scrollTrigger: {
            trigger: waveSection,
            start: 'top top',
            end: '+=2100',
            pin: true,
            scrub: 1.05,
            anticipatePin: 1,
            onEnter: () => {
              waveActive = true;
              updateSceneIndicators(4);
            },
            onLeave: () => {
              waveActive = false;
            },
            onEnterBack: () => {
              waveActive = true;
              updateSceneIndicators(4);
            },
            onLeaveBack: () => {
              waveActive = false;
            },
            onUpdate: (self) => {
              waveProgress = self.progress;
            },
          },
        });
        tl4b.to(waveSection.querySelector('.wave-content'), { y: -12, duration: 0.8, ease: 'sine.inOut' }, 0);
      }

      // Scene 5 Horizontal Showcase Triptych
      if (triptychSection) {
        const track = triptychSection.querySelector('.triptych-track');
        const bar = triptychSection.querySelector('.triptych-progress-fill');
        const dist = () => Math.max(0, (track?.scrollWidth || 0) - window.innerWidth);
        if (track && dist() > 10) {
          gsap.to(track, {
            x: () => -dist(),
            ease: 'none',
            scrollTrigger: {
              trigger: triptychSection,
              pin: true,
              scrub: 1.05,
              start: 'top top',
              end: () => `+=${Math.max(2400, dist() * 1.85)}`,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onEnter: () => updateSceneIndicators(5),
              onEnterBack: () => updateSceneIndicators(5),
              onUpdate: (self) => {
                if (bar) bar.style.transform = `scaleX(${Math.max(0.08, self.progress)})`;
              },
            },
          });
        }
      }

      // Scene 5b Magnetic Elliptical Orbit
      if (orbitSection) {
        const orbitGlow = orbitSection.querySelector('.orbit-gradient-aura');
        scrubGradientTransition(
          orbitGlow,
          orbitSection,
          { scale: 0.52, opacity: 0.14, rotation: -12 },
          { scale: 1.06, opacity: 0.88, rotation: 0 },
          { start: 'top 92%', end: 'top 1%' }
        );
        revealOnApproach(
          [
            orbitSection.querySelector('.orbit-scene-heading'),
            orbitSection.querySelector('.orbit-info-ribbon'),
          ],
          orbitSection,
          { y: 20, opacity: 0.28, stagger: 0.08 }
        );
        applyOrbitLayout(0);
        const tlOrbit = gsap.timeline({
          scrollTrigger: {
            trigger: orbitSection,
            start: 'top top',
            end: '+=2400',
            pin: true,
            scrub: 1.05,
            anticipatePin: 1,
            onEnter: () => updateSceneIndicators(6),
            onEnterBack: () => updateSceneIndicators(6),
            onUpdate: (self) => {
              orbitProgress = self.progress;
              applyOrbitLayout(self.progress);
            },
          },
        });
        tlOrbit
          .to(orbitSection.querySelector('.orbit-center-star'), { scale: 1.08, rotation: 90, duration: 1, ease: 'none' }, 0)
          .fromTo(orbitGlow, { scale: 1.06, opacity: 0.88, rotation: 0 }, { rotation: 16, scale: 1.14, opacity: 0.92, duration: 1, ease: 'none', immediateRender: false }, 0);
      }

      // Scene 5c Three Opposing Parallax Columns
      if (parallaxSection) {
        const parGlow = parallaxSection.querySelector('.s-parallax-glow');
        scrubGradientTransition(
          parGlow,
          parallaxSection,
          { opacity: 0.2, scale: 0.78 },
          { opacity: 0.82, scale: 1 },
          { start: 'top 92%', end: 'top 1%' }
        );
        revealOnApproach(
          [parallaxSection.querySelector('.parallax-header')],
          parallaxSection,
          { y: 20, opacity: 0.25 }
        );
        const tlPar = gsap.timeline({
          scrollTrigger: {
            trigger: parallaxSection,
            start: 'top top',
            end: '+=2100',
            pin: true,
            scrub: 1.05,
            anticipatePin: 1,
            onEnter: () => updateSceneIndicators(7),
            onEnterBack: () => updateSceneIndicators(7),
          },
        });
        tlPar
          .fromTo(parGlow, { rotation: 0, scale: 1, y: 0, opacity: 0.82 }, { rotation: 16, scale: 1.16, y: 28, opacity: 0.9, duration: 1, ease: 'none', immediateRender: false }, 0)
          .fromTo(parallaxSection.querySelector('.par-col-0'), { y: 100, opacity: 0.85 }, { y: -100, opacity: 1, duration: 1, ease: 'none' }, 0)
          .fromTo(parallaxSection.querySelector('.par-col-1'), { y: -120, scale: 0.96 }, { y: 110, scale: 1.03, duration: 1, ease: 'none' }, 0)
          .fromTo(parallaxSection.querySelector('.par-col-2'), { y: 110, opacity: 0.85 }, { y: -110, opacity: 1, duration: 1, ease: 'none' }, 0);
      }

      // Scene 6 Spatial Bento -> Full-Viewport Finale + Get Started -> Login redirect!
      if (finaleSection) {
        const card = finaleSection.querySelector('.finale-stage-card');
        const bloom = finaleSection.querySelector('.finale-stage-bloom');
        const content = finaleSection.querySelector('.finale-stage-content');
        const glint = finaleSection.querySelector('.finale-stage-glint');
        const cornerDrift = [
          { sel: '.bento-corner-tl', x: -180, y: -140 },
          { sel: '.bento-corner-tr', x: 110, y: -160 },
          { sel: '.bento-corner-bl', x: -200, y: 150 },
          { sel: '.bento-corner-br', x: 200, y: 150 },
        ];
        const tlFin = gsap.timeline({
          scrollTrigger: {
            trigger: finaleSection,
            start: 'top top',
            end: '+=2800',
            pin: true,
            scrub: 1.25,
            anticipatePin: 1,
            onEnter: () => updateSceneIndicators(8),
            onEnterBack: () => updateSceneIndicators(9),
            onUpdate: (self) => updateSceneIndicators(self.progress < 0.56 ? 8 : 9),
          },
        });
        cornerDrift.forEach(({ sel, x, y }, idx) => {
          const el = finaleSection.querySelector(sel);
          if (!el) return;
          tlFin.fromTo(el, { scale: 0.94, opacity: 0.92, x: x * -0.06, y: y * -0.06 }, { scale: 1.02, opacity: 1, x: 0, y: 0, duration: 0.24, ease: 'power2.out' }, idx * 0.025);
          tlFin.to(el, { x, y, scale: 1.12, opacity: 0, duration: 0.44, ease: 'power2.in' }, 0.3);
        });
        const initialScale = (window.innerWidth || 1280) < 640 ? 0.58 : 0.4;
        tlFin
          .fromTo(card, { scale: initialScale, borderRadius: '44px' }, { scale: 1, borderRadius: '0px', duration: 0.48, ease: 'power3.inOut' }, 0.22)
          .fromTo(bloom, { scale: 0.7, opacity: 0.22 }, { scale: 1.35, opacity: 0.85, duration: 0.5, ease: 'sine.inOut' }, 0.36)
          .fromTo(glint, { xPercent: -120, opacity: 0 }, { xPercent: 210, opacity: 0.7, duration: 0.35, ease: 'power2.inOut' }, 0.52)
          .fromTo(content, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out' }, 0.6)
          .to({}, { duration: 0.2 }, 0.94);
      }
    }, root);
  }

  // Event listeners
  skipOrbBtn?.addEventListener('click', dismissPreloader);

  showreelToggle?.addEventListener('click', () => {
    if (tourActive) stopTour();
    else startTour();
  });

  showreelReplay?.addEventListener('click', replayPreloader);

  sceneButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTour();
      dismissPreloader();
      const idx = Number(btn.dataset.sceneBtn);
      window.scrollTo({ top: getSceneTargetY(idx), behavior: isReducedMotion ? 'auto' : 'smooth' });
    });
  });

  // Hero stage tilt & magnetic card spotlight (pure CSSOM, strict CSP)
  const heroCard = heroSection?.querySelector('.hero-stage-card');
  if (heroCard && !isReducedMotion && !matchMedia('(pointer: coarse)').matches) {
    heroCard.addEventListener('pointermove', (e) => {
      const r = heroCard.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * -10;
      const ry = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 14;
      heroCard.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
    heroCard.addEventListener('pointerleave', () => {
      heroCard.style.transform = '';
    });
  }

  for (const card of orbitCards) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
    });
  }

  // User manual scroll interrupt for showreel
  const onWheel = () => stopTour();
  const onTouch = () => stopTour();
  const onKey = (e) => {
    if (SCROLL_INTERRUPT_KEYS.has(e.key)) stopTour();
  };
  const onPointer = (e) => {
    if (showreelHud && e.target instanceof Node && showreelHud.contains(e.target)) return;
    stopTour();
  };
  const onResize = () => {
    if (isActiveRoute) applyOrbitLayout(orbitProgress);
  };

  window.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('touchstart', onTouch, { passive: true });
  window.addEventListener('keydown', onKey);
  window.addEventListener('pointerdown', onPointer, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  // Mount Three.js Chrome Star inside finale right-hand wrap
  const chromeStarHost = document.getElementById('finale-chrome-star');
  if (chromeStarHost) {
    chromeStarHandle = mountChromeStar3D(chromeStarHost, { reducedMotion: isReducedMotion });
  }

  return {
    activate() {
      if (isActiveRoute) return;
      isActiveRoute = true;
      buildTimelines();
      requestAnimationFrame(() => ScrollTrigger.refresh());
      if (!isReducedMotion && !vortexRaf) vortexRaf = requestAnimationFrame(tickVortex);
      if (!isReducedMotion && !waveRaf) waveRaf = requestAnimationFrame(tickWave);
      if (!preloaderDone) {
        replayPreloader();
      } else {
        updateSceneIndicators(Math.max(1, activeScene));
        updateHudVisibility();
      }
      void paperLogos;
      void onNavigate;
      void onGetStarted;
    },
    deactivate() {
      clearOrbTimers();
      if (orbOverlay && !orbOverlay.hidden) orbOverlay.hidden = true;
      if (!isActiveRoute && !ctxGSAP) return;
      isActiveRoute = false;
      stopTour();
      if (vortexRaf) {
        cancelAnimationFrame(vortexRaf);
        vortexRaf = null;
      }
      if (waveRaf) {
        cancelAnimationFrame(waveRaf);
        waveRaf = null;
      }
      siteHeader?.classList.add('is-visible');
      updateHudVisibility();
      ctxGSAP?.revert();
      ctxGSAP = null;
      ScrollTrigger.refresh();
    },
    destroy() {
      this.deactivate();
      chromeStarHandle?.destroy();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('resize', onResize);
    },
  };
}
