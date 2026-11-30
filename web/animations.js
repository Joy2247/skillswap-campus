import { animate, inView, stagger } from 'motion';
import { mountChromeStar3D } from './chrome-star.js';
import { setupPaperLogos } from './paper-logo.js';
import { setupStellarLanding } from './stellar-landing.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const easeOut = [0.22, 1, 0.36, 1];

export function reveal(elements, { distance = 10, duration = 0.35 } = {}) {
  if (reducedMotion.matches || !elements.length || !Element.prototype.animate) return;
  return animate(
    elements,
    {
      opacity: [0.72, 1],
      transform: [`translateY(${distance}px)`, 'translateY(0)'],
    },
    { duration, ease: easeOut, delay: stagger(0.045) }
  );
}

export function revealWhenVisible(container, selector) {
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
  const items = Array.from(container.querySelectorAll(selector)).slice(0, 6);
  if (!items.length || container.closest('[hidden]')) return;
  return inView(
    container,
    () => {
      reveal(items);
    },
    { amount: 'some' }
  );
}

export function browseSkills(target) {
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
}

export function initStellarShowcase({ onNavigate, onGetStarted } = {}) {
  const paperLogos = setupPaperLogos(document);
  const chromeStar3D = mountChromeStar3D(document.getElementById('finale-chrome-star'), {
    reducedMotion: reducedMotion.matches,
  });
  const landing = setupStellarLanding({
    onNavigate,
    onGetStarted,
    paperLogos: paperLogos.instances,
  });

  const cleanups = [];
  for (const inst of paperLogos.instances) {
    const anchor = inst.host?.closest('.brand, .pill-logo-btn');
    if (!anchor) continue;
    const onEnter = () => inst.setBoost(1.85);
    const onLeave = () => inst.setBoost(1);
    anchor.addEventListener('pointerenter', onEnter);
    anchor.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      anchor.removeEventListener('pointerenter', onEnter);
      anchor.removeEventListener('pointerleave', onLeave);
    });
  }

  return {
    paperLogos,
    chromeStar3D,
    landing,
    activateLanding() {
      landing?.activate();
    },
    deactivateLanding() {
      landing?.deactivate();
    },
    destroy() {
      for (const fn of cleanups) fn();
      landing?.destroy();
      chromeStar3D?.destroy();
      paperLogos.destroy();
    },
  };
}
