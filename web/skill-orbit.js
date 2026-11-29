import { animate } from 'motion';
import { categories } from '../shared/categories.js';

const period = 24000;
const panelCount = 10;
const samples = 72;
const preferenceKey = 'skillswap.orbit.paused';
const fullTurn = Math.PI * 2;
const ORBIT_THEMES = ['chrome-rose', 'mint-glow', 'cobalt-ice', 'bone-sand', 'peach-linen', 'velvet-fade'];
const wrap = value => (value % period + period) % period;

function orbitFrames(index, width, height) {
  const phase = index * fullTurn / panelCount;
  const radius = width * (width < 540 ? 0.56 : 0.48);
  const cameraDistance = width * 1.05;
  return Array.from({ length: samples + 1 }, (_, step) => {
    const angle = phase + step % samples / samples * fullTurn;
    const cosine = Math.cos(angle);
    const z = radius * (1 - cosine);
    const scale = cameraDistance / (cameraDistance + radius * 0.28 - z * 0.44);
    const x = radius * Math.sin(angle) * scale;
    const y = -height * 0.21 - Math.max(0, cosine) * 16 + (1 - Math.max(0, cosine)) * 8;
    const yaw = Math.atan2(Math.sin(angle), Math.max(0.36, cosine)) * 0.88;
    const tilt = (1 - cosine) * -0.05;
    const opacity = Math.max(0, Math.min(1, (cosine + 0.24) * 2.5));
    return {
      transform: `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${Math.min(115, z * 0.16)}px) rotateY(${-yaw}rad) rotateX(${tilt}rad) scale(${scale})`,
      opacity,
    };
  });
}

export function setupSkillOrbit(container) {
  const surface = container.querySelector('.orbit-surface');
  const posters = container.querySelector('.orbit-posters');
  const pass = container.querySelector('.skill-pass');
  const play = container.querySelector('#orbit-play');
  const previous = container.querySelector('#orbit-previous');
  const next = container.querySelector('#orbit-next');
  const dialog = document.querySelector('#dialog');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const byCategory = new Map(categories.map(category => [category.name, category]));
  function prefersPause() {
    if (reducedMotion.matches) return true;
    try { return sessionStorage.getItem(preferenceKey) === 'true'; }
    catch { return false; }
  }
  let paused = prefersPause();

  let tracks = [];
  let width = 0;
  let height = 0;
  let visible = false;
  let pointer = null;
  let glide;
  function syncPlayback() {
    const active = visible && !document.hidden && !dialog.open && !paused;
    const rotate = active && !pointer?.dragging && !glide;
    for (const track of tracks) {
      if (rotate) track.play();
      else track.pause();
    }
    container.classList.toggle('orbit-running', active);
  }

  function updateControl() {
    const label = paused ? 'Play animation' : 'Pause animation';
    play.setAttribute('aria-label', label);
    play.title = label;
    play.classList.toggle('is-paused', paused);
  }

  function stopGlide() {
    glide?.stop();
    glide = undefined;
  }

  function setPaused(value) {
    stopGlide();
    paused = value;
    updateControl();
    syncPlayback();
  }

  // Native transform timelines run independently of JavaScript during autoplay.
  // Gestures seek the same timelines, so release and resize preserve their phase.
  const currentTime = () => Number(tracks[0]?.currentTime ?? 0);
  function seek(time) {
    const phase = wrap(time);
    for (const track of tracks) track.currentTime = phase;
  }

  function glideTo(from, to, duration) {
    stopGlide();
    if (reducedMotion.matches || Math.abs(to - from) < 1) {
      seek(to);
      syncPlayback();
      return;
    }
    for (const track of tracks) track.pause();
    glide = animate(from, to, {
      duration, ease: [0.16, 1, 0.3, 1], onUpdate: seek,
      onComplete() { glide = undefined; syncPlayback(); },
    });
  }

  function layout() {
    const nextWidth = surface.clientWidth;
    const nextHeight = surface.clientHeight;
    if (!nextWidth || !nextHeight || (width === nextWidth && height === nextHeight && tracks.length === posters.childElementCount)) return;
    width = nextWidth;
    height = nextHeight;
    const time = currentTime();
    for (const track of tracks) track.cancel();
    tracks = Array.from(posters.children, (tile, index) => {
      const track = tile.animate(orbitFrames(index, width, height), { duration: period, iterations: Infinity });
      track.pause();
      track.currentTime = wrap(time);
      return track;
    });
    syncPlayback();
  }

  function buildCardNodes(tile) {
    tile.textContent = '';

    // decorative concentric-circle rings (top-right, like reference card)
    const rings = document.createElement('div');
    rings.className = 'orbit-cc-rings';
    rings.setAttribute('aria-hidden', 'true');

    const head = document.createElement('div');
    head.className = 'orbit-cc-head';
    const brand = document.createElement('div');
    brand.className = 'orbit-cc-brand';
    const star = document.createElement('span');
    star.className = 'orbit-cc-star';
    star.setAttribute('aria-hidden', 'true');
    star.textContent = '✦';
    const brandName = document.createElement('span');
    brandName.textContent = 'SkillSwap';
    brand.append(star, brandName);
    const sc = document.createElement('span');
    sc.className = 'orbit-cc-sc';
    head.append(brand, sc);

    const body = document.createElement('div');
    body.className = 'orbit-cc-body';
    const kicker = document.createElement('span');
    kicker.className = 'orbit-cc-kicker';
    const titleEl = document.createElement('strong');
    titleEl.className = 'orbit-cc-title';
    const wantsEl = document.createElement('span');
    wantsEl.className = 'orbit-cc-wants';
    body.append(kicker, titleEl, wantsEl);

    const foot = document.createElement('div');
    foot.className = 'orbit-cc-foot';
    const avatar = document.createElement('span');
    avatar.className = 'orbit-cc-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    const mentor = document.createElement('span');
    mentor.className = 'orbit-cc-mentor';
    const catBadge = document.createElement('span');
    catBadge.className = 'orbit-cc-cat';
    foot.append(avatar, mentor, catBadge);

    tile.append(rings, head, body, foot);
    return { cat: catBadge, sc, kicker, titleEl, wantsEl, avatar, mentor };
  }

  function update(offers = [], mostWanted = null) {
    const name = mostWanted?.skill || 'Python Basics';
    const seen = new Set([name.trim().toLowerCase()]);
    const cards = [];
    function add(item) {
      const key = item.title.trim().toLowerCase();
      if (cards.length >= panelCount || !item.category || seen.has(key)) return;
      seen.add(key);
      cards.push(item);
    }
    for (const offer of offers) {
      if (!byCategory.has(offer.category)) continue;
      const mins = Number(offer.minutes) || 60;
      add({
        title: offer.title,
        category: offer.category,
        wants: offer.wants || 'Skill exchange',
        name: (offer.name || 'Campus Peer').trim(),
        scLabel: `${mins}M · ${Math.round(mins * 50 / 60)} SC`,
      });
    }
    for (const category of categories) {
      add({
        title: category.name,
        category: category.name,
        wants: 'Direct swap or 50 SC',
        name: 'Campus Mentor',
        scLabel: '60M · 50 SC',
      });
    }
    cards.forEach((card, index) => {
      let tile = posters.children[index];
      if (!tile || !tile._ccRefs) {
        tile = document.createElement('div');
        tile._ccRefs = buildCardNodes(tile);
        posters.append(tile);
      }
      const theme = ORBIT_THEMES[index % ORBIT_THEMES.length];
      tile.className = `orbit-poster cc-theme-${theme}`;
      const initials = card.name.split(/\s+/).slice(0, 2).map(part => Array.from(part)[0] || '').join('').toUpperCase() || 'SS';
      tile._ccRefs.kicker.textContent = 'Most Wanted · Campus';
      tile._ccRefs.sc.textContent = card.scLabel;
      tile._ccRefs.titleEl.textContent = card.title;
      tile._ccRefs.wantsEl.textContent = `⇄ Wants ${card.wants}`;
      tile._ccRefs.avatar.textContent = initials;
      tile._ccRefs.mentor.textContent = card.name.toUpperCase();
      tile._ccRefs.cat.textContent = card.category;
    });
    while (posters.childElementCount > cards.length) posters.lastElementChild.remove();
    const label = mostWanted?.sample ? 'Most wanted · Demo' : mostWanted ? 'Most wanted skill' : 'Featured skill';
    pass.querySelectorAll('.pass-label').forEach(el => { el.textContent = label; });
    pass.querySelectorAll('.pass-title').forEach(el => {
      el.textContent = name;
      el.classList.toggle('long-title', name.length > 18);
    });
    container.querySelector('#featured-description').textContent = label + ', ' + name;
    layout();
  }

  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stopGlide();
    syncPlayback();
    pointer = { id: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastTime: event.timeStamp, velocity: 0, dragging: false };
    surface.setPointerCapture(event.pointerId);
  });
  surface.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.startX;
    if (!pointer.dragging) {
      if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(event.clientY - pointer.startY)) return;
      pointer.dragging = true;
      pointer.origin = currentTime();
      surface.classList.add('is-dragging');
      syncPlayback();
    }
    const timePerPixel = period / (Math.max(width, 260) * 3.2);
    const dt = Math.max(1, event.timeStamp - pointer.lastTime);
    const speed = (event.clientX - pointer.lastX) * timePerPixel / dt;
    pointer.velocity = Math.max(-18, Math.min(18, speed));
    pointer.lastX = event.clientX;
    pointer.lastTime = event.timeStamp;
    seek(pointer.origin + dx * timePerPixel);
  });
  function release(event) {
    if (pointer?.id !== event.pointerId) return;
    const { dragging, velocity, lastTime } = pointer;
    pointer = null;
    surface.classList.remove('is-dragging');
    if (dragging && event.type === 'pointerup' && !paused && event.timeStamp - lastTime < 110) {
      const from = currentTime();
      glideTo(from, from + velocity * 112, .56);
    } else syncPlayback();
  }
  surface.addEventListener('pointerup', release);
  surface.addEventListener('pointercancel', release);
  surface.addEventListener('lostpointercapture', release);
  function turn(direction) {
    const from = currentTime();
    glideTo(from, from + direction * period / panelCount, .56);
  }
  surface.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn(event.key === 'ArrowRight' ? -1 : 1);
  });
  previous.addEventListener('click', () => turn(1));
  next.addEventListener('click', () => turn(-1));
  play.addEventListener('click', () => {
    setPaused(!paused);
    try { sessionStorage.setItem(preferenceKey, String(paused)); } catch { /* Keep the in-page choice. */ }
  });
  reducedMotion.addEventListener('change', () => setPaused(prefersPause()));
  function visibilityChanged() {
    if (!visible || document.hidden || dialog.open) {
      stopGlide();
      pointer = null;
      surface.classList.remove('is-dragging');
    }
    syncPlayback();
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  new MutationObserver(visibilityChanged).observe(dialog, { attributes: true, attributeFilter: ['open'] });
  new ResizeObserver(layout).observe(surface);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visibilityChanged(); }).observe(surface);
  update();
  updateControl();
  return update;
}
