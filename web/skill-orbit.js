import { categories, cardThemeForCategory } from '../shared/categories.js';

function renderSideCard(tile, rankLabel, card) {
  tile.className = `top-rank-card top-rank-side cc-theme-${cardThemeForCategory(card.badge)}`;
  tile.textContent = '';

  const rings = document.createElement('div');
  rings.className = 'orbit-cc-rings';
  rings.setAttribute('aria-hidden', 'true');

  const glint = document.createElement('span');
  glint.className = 'cc-glint';
  glint.setAttribute('aria-hidden', 'true');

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
  sc.textContent = card.scLabel;
  head.append(brand, sc);

  const body = document.createElement('div');
  body.className = 'orbit-cc-body';
  const kicker = document.createElement('span');
  kicker.className = 'orbit-cc-kicker';
  kicker.textContent = rankLabel;
  const titleEl = document.createElement('strong');
  titleEl.className = 'orbit-cc-title';
  titleEl.textContent = card.title;
  const wantsEl = document.createElement('span');
  wantsEl.className = 'orbit-cc-wants';
  wantsEl.textContent = `⇄ Wants ${card.wants}`;
  body.append(kicker, titleEl, wantsEl);

  const foot = document.createElement('div');
  foot.className = 'orbit-cc-foot';
  const avatar = document.createElement('span');
  avatar.className = 'orbit-cc-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = card.initials;
  const mentor = document.createElement('span');
  mentor.className = 'orbit-cc-mentor';
  mentor.textContent = card.mentor;
  const catBadge = document.createElement('span');
  catBadge.className = 'orbit-cc-cat';
  catBadge.textContent = card.badge;
  foot.append(avatar, mentor, catBadge);

  tile.append(rings, glint, head, body, foot);
}

/**
 * Populates static top-ranking skill cards inside `#discover`'s hero stage (no orbital animation).
 */
export function setupSkillOrbit(container) {
  const primary = container.querySelector('[data-rank-slot="0"]');
  const sideOne = container.querySelector('[data-rank-slot="1"]');
  const sideTwo = container.querySelector('[data-rank-slot="2"]');
  const description = container.querySelector('#featured-description');

  function update(offers = [], mostWanted = null) {
    const topName = mostWanted?.skill || 'Python Basics';
    const seen = new Set([topName.trim().toLowerCase()]);

    const rankedOffers = [...offers].sort((a, b) => {
      const realDiff = Number(Boolean(a.sample)) - Number(Boolean(b.sample));
      if (realDiff !== 0) return realDiff;
      const ratingDiff = (Number(b.rating) || 0) - (Number(a.rating) || 0);
      if (ratingDiff !== 0) return ratingDiff;
      return (Number(b.created) || 0) - (Number(a.created) || 0);
    });

    const picks = [];
    for (const offer of rankedOffers) {
      const key = offer.title?.trim().toLowerCase();
      if (!key || seen.has(key) || picks.length >= 2) continue;
      seen.add(key);
      const mins = Number(offer.minutes) || 60;
      const name = (offer.name || 'Campus Peer').trim();
      const initials = name.split(/\s+/).slice(0, 2).map(part => Array.from(part)[0] || '').join('').toUpperCase() || 'SS';
      picks.push({
        title: offer.title,
        wants: offer.wants || 'Skill exchange',
        mentor: name.toUpperCase(),
        initials,
        scLabel: offer.rating ? `★ ${offer.rating} · ${mins}M` : `${mins}M · ${Math.round(mins * 50 / 60)} SC`,
        badge: offer.category || 'Campus',
      });
    }

    for (const category of categories) {
      if (picks.length >= 2) break;
      const key = category.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      picks.push({
        title: category.name,
        wants: 'Direct swap or 50 SC',
        mentor: 'CAMPUS MENTOR',
        initials: 'SS',
        scLabel: '60M · 50 SC',
        badge: category.name,
      });
    }

    const learnersCount = Number(mostWanted?.learners);
    const label = learnersCount > 0
      ? `TOP #1 · MOST WANTED · ${learnersCount} ${learnersCount === 1 ? 'STUDENT' : 'STUDENTS'}`
      : 'TOP #1 · MOST WANTED';

    if (primary) {
      primary.querySelectorAll('.pass-label').forEach(el => { el.textContent = label; });
      primary.querySelectorAll('.pass-title').forEach(el => {
        el.textContent = topName;
        el.classList.toggle('long-title', topName.length > 18);
      });
    }
    if (sideOne && picks[0]) renderSideCard(sideOne, 'TOP #2 · HIGHEST RATED', picks[0]);
    if (sideTwo && picks[1]) renderSideCard(sideTwo, 'TOP #3 · TRENDING PASS', picks[1]);
    if (description) description.textContent = `${label}, ${topName}`;
  }

  update();
  return update;
}
