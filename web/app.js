import { categories, categoryGroups, cardThemeForCategory } from '../shared/categories.js';
import { setupSkillOrbit } from './skill-orbit.js';
import { browseSkills, initStellarShowcase, reveal, revealWhenVisible } from './animations.js';

const byId = id => document.getElementById(id);
const dialog = byId('dialog');
const allSkills = { name: 'All skills', icon: '▦', tone: 'green' };
const categoryByName = new Map(categories.map(category => [category.name, category]));
const state = {
  page: null,
  category: allSkills.name,
  authMethod: 'otp',
  loginMode: 'login',
  themePref: 'system',
  otp: {
    email: '',
    step: 'email',
    existingAccount: true,
    delivery: 'email',
    previewCode: '',
    cooldownUntil: 0,
  },
  data: null,
  dashboard: null,
};
const THEME_STORAGE_KEY = 'skillswap-theme';
const themeMq = matchMedia('(prefers-color-scheme: dark)');
const reducedMotionMq = matchMedia('(prefers-reduced-motion: reduce)');
let otpCooldownTimer = 0;
let themeAnimTimer = 0;
let themeTransitionSeq = 0;

function readStoredTheme() {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'light' || val === 'dark' || val === 'system' ? val : 'system';
  } catch {
    return 'system';
  }
}

function commitTheme(pref, resolved) {
  state.themePref = pref;
  const rootEl = document.documentElement;
  rootEl.dataset.theme = resolved;
  rootEl.dataset.themePref = pref;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', resolved === 'dark' ? '#08090f' : '#f3f4f6');
  document.querySelectorAll('#theme-switch [data-theme-choice]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeChoice === pref));
  });
}

function applyTheme(pref, { animate = false, originEl = null } = {}) {
  const normalized = pref === 'light' || pref === 'dark' ? pref : 'system';
  const resolved = normalized === 'system' ? (themeMq.matches ? 'dark' : 'light') : normalized;
  const rootEl = document.documentElement;
  const seq = ++themeTransitionSeq;
  if (animate && !reducedMotionMq.matches) {
    clearTimeout(themeAnimTimer);
    const r = originEl?.getBoundingClientRect();
    const tx = r ? r.left + r.width / 2 : (window.innerWidth || 1280) * 0.5;
    const ty = r ? r.top + r.height / 2 : 34;
    rootEl.style.setProperty('--theme-tx', `${tx.toFixed(1)}px`);
    rootEl.style.setProperty('--theme-ty', `${ty.toFixed(1)}px`);
    rootEl.classList.remove('theme-rippling');
    void rootEl.offsetWidth;
    rootEl.classList.add('theme-animating', 'theme-rippling');
    commitTheme(normalized, resolved);
    themeAnimTimer = setTimeout(() => {
      if (seq === themeTransitionSeq) rootEl.classList.remove('theme-animating', 'theme-rippling');
    }, 520);
    return;
  }
  commitTheme(normalized, resolved);
}
const CARD_THEMES = ['chrome-rose', 'mint-glow', 'cobalt-ice', 'bone-sand', 'peach-linen', 'velvet-fade'];
const updateOrbit = setupSkillOrbit(document.querySelector('.skill-stage'));
let showcaseController = null;
let stopOfferReveal;
let clockTimer;
let dashboardRequest = 0;
let discoveryError = '';
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

async function api(path, body) {
  const response = await fetch('/api/' + path, body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || 'The service is unavailable. Please try again.');
  return result;
}
let toastTimer;
function toast(message, error = false) {
  const element = byId('toast');
  element.textContent = message;
  element.classList.toggle('error', error);
  element.hidden = false;
  reveal([element], { distance: 6, duration: 0.22 });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { element.hidden = true; }, 4800);
}
function navigate(page) {
  if (location.hash === '#' + page) renderPage();
  else location.hash = page;
}
function renderPage() {
  const requested = location.hash.slice(1);
  const page = ['landing', 'discover', 'matches', 'exchanges', 'login'].includes(requested) ? requested : 'landing';
  const changed = state.page !== page;
  state.page = page;

  if (page !== 'landing') showcaseController?.deactivateLanding();

  const header = byId('app-header');
  const footer = byId('app-footer');
  if (header) header.classList.toggle('is-landing', page === 'landing');
  if (footer) footer.hidden = page === 'landing';

  document.querySelectorAll('.view').forEach(section => { section.hidden = section.id !== page; });
  document.querySelectorAll('#app-header nav a').forEach(link => {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  clearTimeout(clockTimer);
  if (page === 'landing') showcaseController?.activateLanding();
  if (page === 'exchanges') void loadDashboard();
  if (page === 'matches') renderMatches();
  if (page === 'login') renderLoginPanel();
  if (changed && page === 'discover') {
    reveal(document.querySelectorAll('.hero-copy > *'), { distance: 14, duration: 0.44 });
  } else if (changed && page !== 'landing') {
    const head = byId(page)?.querySelector('.page-head');
    if (head) reveal([head]);
  }
}
function renderAuthFlow(host, { inDialog = false, after = null } = {}) {
  if (!host) return;
  clearInterval(otpCooldownTimer);
  const method = state.authMethod;
  const joining = state.loginMode === 'register';
  const otp = state.otp;
  const verifyStep = method === 'otp' && otp.step === 'verify';

  host.innerHTML = `<div class="auth-tabs" role="tablist" aria-label="Sign-in method">
      <button type="button" role="tab" aria-selected="${String(method === 'otp')}" data-auth-choice="otp">Email OTP</button>
      <button type="button" role="tab" aria-selected="${String(method === 'password' && !joining)}" data-auth-choice="login">Password</button>
      <button type="button" role="tab" aria-selected="${String(method === 'password' && joining)}" data-auth-choice="register">Create account</button>
    </div>
    ${method === 'otp' ? (
      verifyStep
        ? `<div class="otp-step-card">
            <div class="otp-sent-head">
              <span class="otp-sent-badge">6-DIGIT VERIFICATION CODE</span>
              <p class="dialog-intro">Sent to <strong>${esc(otp.email)}</strong></p>
            </div>
            ${otp.delivery === 'preview' && otp.previewCode
              ? `<div class="otp-preview-box" role="status">
                  <span>Instant verification preview (set <code>RESEND_API_KEY</code> for live inbox):</span>
                  <button type="button" class="otp-code-chip" id="otp-fill-preview" title="Click to fill code">${esc(otp.previewCode)}</button>
                </div>`
              : '<p class="otp-inbox-note">Check your email inbox (or spam folder) and enter the 6-digit code within 10 minutes.</p>'}
            <form id="otp-verify-form">
              <label>Verification code
                <input id="otp-code-input" class="otp-code-input" name="code" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="one-time-code" placeholder="000000" required>
              </label>
              ${!otp.existingAccount
                ? `<div class="otp-new-user-fields">
                    <p class="otp-new-hint">First time here — add your name &amp; programme to claim <strong>100 starter SkillCoins</strong>:</p>
                    <div class="form-row">
                      <label>Name<input name="name" autocomplete="name" required minlength="2" maxlength="60" placeholder="Your full name"></label>
                      <label>Programme<input name="programme" required minlength="2" maxlength="70" placeholder="e.g. BSc Computer Science"></label>
                    </div>
                  </div>`
                : ''}
              ${formError}
              <div class="user-action">
                <button type="submit" class="primary">${otp.existingAccount ? 'Verify & Sign in' : 'Verify & Join'}</button>
                <button type="button" class="secondary" id="otp-resend-btn">Resend OTP</button>
                <button type="button" class="quiet" id="otp-change-email">Change email</button>
              </div>
            </form>
          </div>`
        : `<p class="dialog-intro">Enter your email address to receive a one-time 6-digit login code.</p>
          <form id="otp-request-form">
            <label>Email address
              <input name="email" type="email" autocomplete="email" required maxlength="120" value="${esc(otp.email)}" placeholder="you@university.edu">
            </label>
            ${formError}
            <div class="user-action">
              <button type="submit" class="primary">Send OTP code</button>
            </div>
          </form>`
    ) : `
      ${joining ? '<p class="dialog-intro">Create a campus account to receive 100 starter SkillCoins.</p>' : '<p class="dialog-intro">Sign in with your SkillSwap username and password.</p>'}
      <form id="${inDialog ? 'dialog-auth-form' : 'page-auth-form'}">
        ${joining ? '<label>Name<input name="name" autocomplete="name" required minlength="2" maxlength="60"></label><label>Programme<input name="programme" required minlength="2" maxlength="70" placeholder="e.g. BSc Computer Science"></label>' : ''}
        <label>Username<input name="username" autocomplete="username" required minlength="3" maxlength="30" pattern="[A-Za-z0-9_]+" autocapitalize="none" spellcheck="false"></label>
        <label>Password<input name="password" type="password" autocomplete="${joining ? 'new-password' : 'current-password'}" required minlength="8" maxlength="128"></label>
        ${formError}
        <div class="user-action"><button type="submit" class="primary">${joining ? 'Create account' : 'Sign in'}</button></div>
      </form>`}`;

  host.querySelectorAll('[data-auth-choice]').forEach(tab => {
    tab.onclick = () => {
      const choice = tab.dataset.authChoice;
      if (choice === 'otp') {
        state.authMethod = 'otp';
      } else {
        state.authMethod = 'password';
        state.loginMode = choice === 'register' ? 'register' : 'login';
      }
      renderAuthFlow(host, { inDialog, after });
    };
  });

  if (method === 'otp' && !verifyStep) {
    const reqForm = host.querySelector('#otp-request-form');
    reqForm?.addEventListener('submit', async event => {
      event.preventDefault();
      const button = reqForm.querySelector('[type="submit"]');
      if (button.disabled) return;
      const alert = reqForm.querySelector('.form-error');
      alert.hidden = true;
      button.disabled = true;
      try {
        const body = Object.fromEntries(new FormData(reqForm));
        const res = await api('auth/otp/request', body);
        state.otp = {
          email: res.email || body.email,
          step: 'verify',
          existingAccount: Boolean(res.existingAccount),
          delivery: res.delivery || 'email',
          previewCode: res.previewCode || '',
          cooldownUntil: Date.now() + 25000,
        };
        toast(res.delivery === 'email' ? 'OTP sent to your email.' : 'OTP code generated.');
        renderAuthFlow(host, { inDialog, after });
        reveal(Array.from(host.querySelectorAll('.otp-step-card > *')), { distance: 10, duration: 0.28 });
      } catch (error) {
        alert.textContent = error.message;
        alert.hidden = false;
      } finally {
        button.disabled = false;
      }
    });
    return;
  }

  if (method === 'otp' && verifyStep) {
    host.querySelector('#otp-fill-preview')?.addEventListener('click', () => {
      const input = host.querySelector('#otp-code-input');
      if (input) {
        input.value = state.otp.previewCode;
        input.focus();
      }
    });
    host.querySelector('#otp-change-email')?.addEventListener('click', () => {
      state.otp.step = 'email';
      state.otp.previewCode = '';
      renderAuthFlow(host, { inDialog, after });
    });
    const resendBtn = host.querySelector('#otp-resend-btn');
    if (resendBtn) {
      const syncCooldown = () => {
        const rem = Math.ceil((state.otp.cooldownUntil - Date.now()) / 1000);
        if (rem > 0) {
          resendBtn.disabled = true;
          resendBtn.textContent = `Resend in ${rem}s`;
        } else {
          resendBtn.disabled = false;
          resendBtn.textContent = 'Resend OTP';
          clearInterval(otpCooldownTimer);
        }
      };
      syncCooldown();
      otpCooldownTimer = setInterval(syncCooldown, 1000);
      resendBtn.onclick = async () => {
        if (resendBtn.disabled) return;
        resendBtn.disabled = true;
        try {
          const res = await api('auth/otp/request', { email: state.otp.email });
          state.otp.delivery = res.delivery || 'email';
          state.otp.previewCode = res.previewCode || '';
          state.otp.cooldownUntil = Date.now() + 25000;
          toast(res.delivery === 'email' ? 'New OTP sent to your email.' : 'New OTP generated.');
          renderAuthFlow(host, { inDialog, after });
        } catch (error) {
          toast(error.message, true);
          resendBtn.disabled = false;
        }
      };
    }
    const verForm = host.querySelector('#otp-verify-form');
    verForm?.addEventListener('submit', async event => {
      event.preventDefault();
      const button = verForm.querySelector('[type="submit"]');
      if (button.disabled) return;
      const alert = verForm.querySelector('.form-error');
      alert.hidden = true;
      button.disabled = true;
      try {
        const body = Object.fromEntries(new FormData(verForm));
        const res = await api('auth/otp/verify', { ...body, email: state.otp.email });
        state.otp = { email: '', step: 'email', existingAccount: true, delivery: 'email', previewCode: '', cooldownUntil: 0 };
        if (inDialog && dialog.open) dialog.close();
        toast(res.created ? 'Welcome to SkillSwap!' : 'Signed in with email.');
        await refresh();
        if (state.page === 'exchanges') await loadDashboard();
        if (!inDialog) navigate('discover');
        after?.();
      } catch (error) {
        alert.textContent = error.message;
        alert.hidden = false;
      } finally {
        button.disabled = false;
      }
    });
    return;
  }

  const form = host.querySelector('form');
  form?.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    const alert = form.querySelector('.form-error');
    alert.hidden = true;
    button.disabled = true;
    try {
      const body = Object.fromEntries(new FormData(form));
      await api(state.loginMode, body);
      if (inDialog && dialog.open) dialog.close();
      toast(joining ? 'Welcome to SkillSwap.' : 'Signed in.');
      await refresh();
      if (state.page === 'exchanges') await loadDashboard();
      if (!inDialog) navigate('discover');
      after?.();
    } catch (error) {
      alert.textContent = error.message;
      alert.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
}

function renderLoginPanel() {
  const panel = byId('login-panel');
  if (!panel) return;
  const account = state.data?.account;
  if (account) {
    panel.innerHTML = `<div class="meta">Signed in as</div>
      <h2>${esc(account.name)}</h2>
      <p>${account.email ? `Email: <strong>${esc(account.email)}</strong> · ` : ''}Your wallet has <strong>${esc(account.balance ?? 0)} SkillCoins</strong> ready to book or teach sessions.</p>
      <div class="user-action"><button type="button" class="primary" data-action="goto" data-target="discover">Open Marketplace</button>
      <button type="button" class="secondary" data-action="goto" data-target="exchanges">My exchanges</button>
      <button type="button" class="quiet" data-action="logout">Sign out</button></div>`;
    return;
  }
  renderAuthFlow(panel, { inDialog: false });
}
function renderAccount() {
  const account = state.data?.account;
  byId('account').innerHTML = account
    ? `<span class="account-name" title="${esc(account.name)}">${esc(account.name)}</span><button class="secondary pill-action-btn" data-action="logout">Sign out</button>`
    : '<button class="secondary pill-action-btn" data-action="login">Sign in</button><button class="pill-cta-btn" data-action="register">Get Started</button>';
}
function categoryOptions() {
  return categoryGroups.map(group => `<optgroup label="${esc(group.label)}">
    ${group.items.map(({ name }) => `<option>${esc(name)}</option>`).join('')}
  </optgroup>`).join('');
}

function initializeFilters() {
  const filter = ({ name, icon, tone }) => `<button class="filter" data-action="filter" data-category="${esc(name)}" aria-pressed="false">
    <span class="filter-icon tone-${tone}" aria-hidden="true">${esc(icon)}</span><span>${esc(name)}</span>
    <span class="filter-count" aria-hidden="true"></span>
  </button>`;
  byId('filters').innerHTML = filter(allSkills) + categories.map(filter).join('');
  byId('category-select').innerHTML = '<option>All skills</option>' + categoryOptions();
  syncFilters();
}

function syncFilters() {
  const offers = state.data?.offers ?? [];
  const counts = new Map([[allSkills.name, offers.length]]);
  for (const offer of offers) counts.set(offer.category, (counts.get(offer.category) ?? 0) + 1);
  for (const button of byId('filters').querySelectorAll('.filter')) {
    button.setAttribute('aria-pressed', String(button.dataset.category === state.category));
    button.querySelector('.filter-count').textContent = state.data ? counts.get(button.dataset.category) ?? 0 : '';
  }
  byId('category-select').value = state.category;
}

function selectCategory(category) {
  state.category = category;
  syncFilters();
  renderOffers({ animate: true });
}

function renderOffers({ animate = false } = {}) {
  if (!state.data) return;
  stopOfferReveal?.();
  const query = byId('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const offers = state.data.offers.filter(offer => {
    const searchable = [offer.title, offer.category, offer.wants, offer.program, offer.name, offer.description].join(' ').toLowerCase();
    return (state.category === allSkills.name || state.category === offer.category) && query.every(term => searchable.includes(term));
  });
  byId('results-title').textContent = state.category;
  byId('count').textContent = `${offers.length} ${offers.length === 1 ? 'skill' : 'skills'}`;
  byId('offers').innerHTML = offers.map(offer => {
    const initials = offer.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase();
    const label = offer.sample ? 'View example' : offer.person_id === state.data.account?.id ? 'View offer' : 'Request';
    const rating = offer.rating ? ` · ★ ${esc(offer.rating)}` : '';
    const { tone } = categoryByName.get(offer.category) ?? allSkills;
    const cost = Math.round(offer.minutes * 50 / 60);
    const cardTheme = cardThemeForCategory(offer.category);
    return `<article class="card offer-card cc-pass cc-theme-${esc(cardTheme)}">
      <span class="cc-glint" aria-hidden="true"></span>
      <div class="card-top">
        <div class="cc-brand-left"><span class="cc-star-badge" aria-hidden="true">✦</span><span class="category-tag tone-${tone}">${esc(offer.category)}</span></div>
        <div class="cc-brand-right"><span class="cc-sc">${esc(offer.minutes)}M · ${esc(cost)} SC</span></div>
      </div>
      <div class="cc-main">
        <h3>${esc(offer.title)}</h3>
        <p>${esc(offer.description)}</p>
      </div>
      <div class="wants"><span aria-hidden="true">⇄</span><div><span>Wants to learn</span> ${esc(offer.wants)}</div></div>
      <div class="card-bottom">
        <div class="person"><span class="avatar" aria-hidden="true">${esc(initials)}</span><div><strong class="cc-holder">${esc(offer.name.toUpperCase())}</strong><small>${offer.sample ? 'Example pass' : esc(offer.program)}${rating}</small></div></div>
        <div class="cc-actions"><button class="secondary" data-action="view-offer" data-id="${esc(offer.id)}" aria-label="${label} for ${esc(offer.title)}">${label}</button></div>
      </div>
    </article>`;
  }).join('') || '<div class="empty"><p>No skills match your search.</p><button class="secondary" data-action="clear-filters">Clear search and filters</button></div>';
  stopOfferReveal = animate ? revealWhenVisible(byId('offers'), '.offer-card') : undefined;
}
function renderImpact() {
  const impactEl = byId('impact-stats');
  if (!impactEl || !state.data?.impact) return;
  const impact = state.data.impact;
  impactEl.innerHTML = [
    ['Students joined', impact.members],
    ['Sessions completed', impact.completed],
    ['Minutes shared', impact.minutes],
  ].map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('');
}
function renderMatches() {
  if (!state.data) {
    byId('match-list').innerHTML = discoveryPlaceholder('Loading matches…');
    return;
  }
  byId('match-list').innerHTML = state.data.matches.map(cycle => {
    const sample = cycle.some(offer => offer.sample);
    const own = cycle.some(offer => offer.person_id === state.data.account?.id);
    return `<article class="card match-card">
      <div class="meta">${sample ? 'Example match' : own ? 'Includes your offer' : 'Campus match'}</div>
      <h3>${cycle.length}-student exchange</h3>
      <ol>${cycle.map(offer => `<li><strong>${esc(offer.name)}</strong> teaches ${esc(offer.title)} and learns ${esc(offer.wants)}.</li>`).join('')}</ol>
      <p>${sample ? 'This example shows how a chain of skills fits together.' : 'Open an offer in this circle to request a session.'}</p>
      ${sample ? '' : cycle.filter(offer => offer.person_id !== state.data.account?.id).map(offer =>
        `<button class="quiet" data-action="view-offer" data-id="${esc(offer.id)}">View ${esc(offer.title)}</button>`).join('')}
    </article>`;
  }).join('') || '<p class="empty">No matching circles yet. Add a skill you can teach and one you want to learn.</p>';
  reveal(Array.from(byId('match-list').querySelectorAll('.match-card')).slice(0, 6));
}
function discoveryPlaceholder(loading) {
  return discoveryError
    ? `<div class="empty"><p>${esc(discoveryError)}</p><button class="secondary" data-action="retry-discovery">Try again</button></div>`
    : `<p class="empty">${loading}</p>`;
}
async function loadInitialData() {
  discoveryError = '';
  byId('offers').innerHTML = discoveryPlaceholder('Loading skills…');
  if (state.page === 'matches') renderMatches();
  if (state.page === 'exchanges') void loadDashboard();
  try {
    await refresh();
    if (state.page === 'exchanges') await loadDashboard();
  } catch (error) {
    discoveryError = error.message;
    for (const id of ['offers', 'match-list', 'dashboard']) byId(id).innerHTML = discoveryPlaceholder('');
  }
}
async function refresh() {
  state.data = await api('discover');
  updateOrbit(state.data.offers, state.data.mostWanted);
  renderAccount();
  syncFilters();
  renderOffers({ animate: true });
  renderImpact();
  if (state.page === 'matches') renderMatches();
  if (state.page === 'login') renderLoginPanel();
}
async function loadDashboard() {
  const container = byId('dashboard');
  const request = ++dashboardRequest;
  clearTimeout(clockTimer);
  if (!state.data) {
    container.innerHTML = discoveryPlaceholder('Loading exchanges…');
    return;
  }
  const account = state.data.account;
  if (!account) {
    container.innerHTML = '<div class="empty"><p>Sign in to see your swaps and SkillCoin balance.</p><button class="primary" data-action="login">Sign in</button></div>';
    return;
  }
  try {
    const dashboard = await api('dashboard');
    if (request !== dashboardRequest || state.data?.account?.id !== account.id) return;
    state.dashboard = dashboard;
    const swaps = dashboard.swaps.map(swap => swapCard(swap, account)).join('');
    const ledger = dashboard.ledger.map(line => `<div class="ledger-line"><span>${esc(line.label)}</span><strong>${line.amount >= 0 ? '+' : ''}${esc(line.amount)} SC</strong></div>`).join('');
    container.innerHTML = `<div class="dashboard-grid"><div><h2>Session requests</h2><div class="swap-list">${swaps || '<p class="empty">Your session requests will appear here.</p>'}</div></div>
      <aside class="card wallet"><h2>SkillCoin wallet</h2><strong class="balance">${esc(dashboard.balance)} SC</strong><p>Available balance</p>
      <p>A 60-minute session costs 50 SkillCoins. Shorter and longer sessions are priced by duration.</p><br>${ledger}</aside></div>`;
    updateSessionTimes();
  } catch (error) {
    if (request === dashboardRequest && state.data?.account?.id === account.id) {
      container.innerHTML = `<div class="empty"><p>${esc(error.message)}</p><button class="secondary" data-action="retry-dashboard">Try again</button></div>`;
    }
  }
}
function updateSessionTimes() {
  clearTimeout(clockTimer);
  if (state.page !== 'exchanges' || document.hidden) return;
  const now = Date.now();
  let next = Infinity;
  for (const card of byId('dashboard').querySelectorAll('[data-start]')) {
    const start = Number(card.dataset.start);
    const started = start <= now;
    for (const el of card.querySelectorAll('[data-show]')) {
      el.hidden = el.dataset.show === 'after' ? !started : started;
    }
    if (!started) next = Math.min(next, start - now);
  }
  if (Number.isFinite(next)) clockTimer = setTimeout(updateSessionTimes, Math.min(next, 2147483647));
}
document.addEventListener('visibilitychange', updateSessionTimes);
function swapCard(swap, account) {
  const owner = swap.owner_id === account.id;
  const myDone = owner ? swap.owner_done : swap.learner_done;
  const otherDone = owner ? swap.learner_done : swap.owner_done;
  const other = owner ? swap.learner_name : swap.owner_name;
  const swapButton = (verb, label, primary = false, timing = '') => `<button ${timing ? `data-show="${timing}"` : ''} class="${primary ? 'primary' : 'secondary'}" data-action="swap" data-verb="${verb}" data-id="${esc(swap.id)}">${label}</button>`;
  let actions = '';
  let message = '';
  if (swap.state === 'pending') {
    actions = owner ? swapButton('accept', 'Accept', true, 'before') + swapButton('decline', 'Decline') : swapButton('cancel', 'Withdraw request');
    if (owner) message = '<p data-show="after">The proposed time has passed. Decline so the learner can request a new time.</p>';
  }
  if (swap.state === 'accepted') {
    if (!myDone) actions += swapButton('complete', 'Confirm completion', true, 'after');
    if (!myDone && !otherDone) actions += swapButton('cancel', 'Cancel session');
    if (myDone) message = '<p>Waiting for your peer to confirm completion.</p>';
    else if (otherDone) message = '<p>Your peer has confirmed completion.</p>';
    else message = '<p data-show="before">You can confirm completion once the session starts.</p>';
  }
  if (swap.state === 'completed') {
    if (swap.my_rating) message = `<p>Your feedback rating is ${esc(swap.my_rating)}/5.</p>`;
    else actions = `<button class="secondary" data-action="feedback" data-id="${esc(swap.id)}">Leave feedback</button>`;
  }
  const timed = swap.state === 'pending' || swap.state === 'accepted';
  return `<article class="card swap-card" ${timed ? `data-start="${Date.parse(swap.scheduled)}"` : ''}>
    <div class="swap-head"><h3>${esc(swap.title)}</h3><span class="pill pill-${esc(swap.state)}">${esc(swap.state)}</span></div>
    <p>${owner ? 'Request from' : 'Session with'} ${esc(other)} · ${esc(dateTime.format(new Date(swap.scheduled)))}</p>
    <p>${swap.cost ? esc(swap.cost) + ' SC' : 'Skill offered in return · ' + esc(swap.give_skill)} · ${esc(swap.minutes)} min</p>
    ${swap.note ? `<p>${esc(swap.note)}</p>` : ''}${message}
    ${swap.peer_feedback ? `<p><strong>Peer feedback</strong> · ${esc(swap.peer_feedback)}</p>` : ''}
    ${actions ? `<div class="actions">${actions}</div>` : ''}
  </article>`;
}
let dialogAnimation;
function radioPills(name, items, selectedValue, ariaLabel) {
  return `<div class="pick-group" role="radiogroup" aria-label="${esc(ariaLabel)}">${items.map(item => `
    <label class="pick-pill">
      <input type="radio" name="${esc(name)}" value="${esc(item.value)}"${String(item.value) === String(selectedValue) ? ' checked' : ''}>
      <span class="pick-pill-face">${item.icon ? `<span class="pick-icon" aria-hidden="true">${esc(item.icon)}</span>` : ''}<span>${esc(item.label)}</span></span>
    </label>`).join('')}</div>`;
}
function openDialog(title, content, eyebrow = '✦ SKILLSWAP STUDIO') {
  dialogAnimation?.cancel();
  dialog.innerHTML = `<div class="dialog-head"><div><span class="dialog-kicker">${esc(eyebrow)}</span><h2 id="dialog-title">${esc(title)}</h2></div><button class="close" type="button" data-action="close" aria-label="Close">×</button></div>${content}`;
  if (!dialog.open) dialog.showModal();
  dialogAnimation = reveal([dialog], { distance: 8, duration: 0.24 });
  const focusTarget = dialog.querySelector('form input:not([type="radio"]), form select, form textarea, form input') ?? dialog.querySelector('.close');
  focusTarget.focus({ preventScroll: true });
}
function bindForm(path, transform, done) {
  const form = dialog.querySelector('form');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    const alert = form.querySelector('.form-error');
    alert.hidden = true;
    button.disabled = true;
    try {
      const body = Object.fromEntries(new FormData(form));
      await api(path, transform(body));
      if (dialog.open && dialog.contains(form)) dialog.close();
      await done();
    } catch (error) {
      if (dialog.open && dialog.contains(form)) {
        alert.textContent = error.message;
        alert.hidden = false;
      } else toast(error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}
const formError = '<p class="form-error" role="alert" hidden></p>';
function auth(mode, after) {
  state.authMethod = mode === 'register' ? 'otp' : state.authMethod;
  state.loginMode = mode === 'register' ? 'register' : 'login';
  openDialog(mode === 'register' ? 'Join SkillSwap' : 'Sign in', '<div id="dialog-auth-host"></div>', '✦ SKILLSWAP ACCESS');
  renderAuthFlow(byId('dialog-auth-host'), { inDialog: true, after });
}
function openOffer() {
  if (!state.data?.account) return auth('register', openOffer);
  const categoryItems = categories.map(({ name, icon }) => ({ value: name, label: name, icon }));
  const durationItems = [
    { value: '30', label: '30m · 25 SC' },
    { value: '45', label: '45m · 38 SC' },
    { value: '60', label: '60m · 50 SC' },
    { value: '90', label: '90m · 75 SC' },
  ];
  openDialog('Post a skill', `<form>
    <div class="form-row">
      <label>Skill you can teach<input name="title" required minlength="2" maxlength="70" placeholder="e.g. Python Basics"></label>
      <label>Skill you want to learn<input name="skill_to_learn" required minlength="2" maxlength="70" placeholder="e.g. Video Editing"></label>
    </div>
    <fieldset class="pick-fieldset">
      <legend>Category</legend>
      ${radioPills('category', categoryItems, categories[0].name, 'Skill category')}
    </fieldset>
    <fieldset class="pick-fieldset">
      <legend>Session length</legend>
      ${radioPills('minutes', durationItems, '60', 'Session length')}
    </fieldset>
    <label>What will you cover?<textarea name="description" required minlength="10" maxlength="300" placeholder="Share the topics, experience level, and what peers will learn."></textarea></label>
    ${formError}<button type="submit" class="primary">Publish skill</button></form>`, '✦ CREATE SKILL PASS');
  bindForm('offers', body => body, async () => {
    state.category = allSkills.name;
    byId('search').value = '';
    navigate('discover');
    toast('Your skill is listed.');
    await refresh();
  });
}
function viewOffer(offer) {
  const own = state.data.account?.id === offer.person_id;
  const introduction = `<div class="dialog-summary"><small>${esc(offer.name)} · ${esc(offer.minutes)} minutes · ${esc(offer.category)}</small><p>${esc(offer.description)}</p></div>`;
  if (offer.sample || own) {
    openDialog(offer.title, introduction +
      `<p class="dialog-intro">${offer.sample ? 'This is an example pass. Sign in or create an account to post your own skills and trade with campus peers.' : 'This skill pass is live in Explore skills. Incoming requests appear under My exchanges.'}</p>`, '✦ SKILL PASS');
    return;
  }
  if (!state.data.account) return auth('login', () => viewOffer(offer));
  const cost = Math.round(offer.minutes * 50 / 60);
  const modeItems = [
    { value: 'credits', label: `Book with ${cost} SkillCoins` },
    { value: 'trade', label: 'Offer a skill in return' },
  ];
  openDialog('Request ' + offer.title, introduction + `<form>
    <fieldset class="pick-fieldset">
      <legend>Exchange method</legend>
      ${radioPills('mode', modeItems, 'credits', 'Exchange method')}
    </fieldset>
    <label id="give-field" hidden>Skill you can offer<input name="skill_you_offer" minlength="2" maxlength="70" placeholder="${esc(offer.wants)}" disabled></label>
    <label>Proposed time (your local time)<input type="datetime-local" name="scheduled" required></label>
    <label>Note to your peer (optional)<textarea name="note" maxlength="250" placeholder="Suggest a meeting place or share what you want to learn."></textarea></label>
    ${formError}<button class="primary" type="submit">Send request</button></form>`, '✦ REQUEST SESSION');
  const form = dialog.querySelector('form');
  form?.addEventListener('change', event => {
    if (event.target.name !== 'mode') return;
    const trade = event.target.value === 'trade';
    const field = byId('give-field');
    field.hidden = !trade;
    field.firstElementChild.disabled = !trade;
    field.firstElementChild.required = trade;
  });
  bindForm('swaps', body => {
    const ms = Date.parse(body.scheduled);
    if (!Number.isFinite(ms)) throw new Error('Choose a valid date and time.');
    return { ...body, offer_id: offer.id, scheduled: new Date(ms).toISOString() };
  }, async () => {
    toast('Session request sent.');
    navigate('exchanges');
    if (state.page === 'exchanges') await loadDashboard();
  });
}
function feedback(id) {
  const ratingItems = [
    { value: '5', label: '5 ★ Excellent' },
    { value: '4', label: '4 ★ Good' },
    { value: '3', label: '3 ★ Okay' },
    { value: '2', label: '2 ★ Fair' },
    { value: '1', label: '1 ★ Poor' },
  ];
  openDialog('Leave session feedback', `<form>
    <fieldset class="pick-fieldset">
      <legend>Rating</legend>
      ${radioPills('rating', ratingItems, '5', 'Session rating')}
    </fieldset>
    <label>Comment (optional)<textarea name="note" maxlength="250" placeholder="Share what went well during your skill swap."></textarea></label>
    <p class="meta">Learner ratings contribute to the teacher’s public average. Your peer can read your comment.</p>
    ${formError}<button type="submit" class="primary">Save feedback</button></form>`, '✦ SESSION REVIEW');
  bindForm('swaps/' + id + '/feedback', body => body, async () => {
    toast('Feedback saved.');
    await refresh();
    await loadDashboard();
  });
}

document.addEventListener('click', async event => {
  const themeBtn = event.target.closest('button[data-theme-choice]');
  if (themeBtn) {
    const choice = themeBtn.dataset.themeChoice;
    try { localStorage.setItem(THEME_STORAGE_KEY, choice); } catch {}
    applyTheme(choice, { animate: true, originEl: themeBtn });
    return;
  }
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, id, verb, category } = button.dataset;
  try {
    if (action === 'close') dialog.close();
    if (action === 'retry-discovery' || action === 'retry-dashboard') {
      button.disabled = true;
      if (action === 'retry-discovery') await loadInitialData();
      else await loadDashboard();
    }
    if (action === 'browse') browseSkills(byId('market-title'));
    if (action === 'get-started') {
      state.loginMode = 'login';
      navigate('login');
      window.scrollTo(0, 0);
    }
    if (action === 'goto' && button.dataset.target) {
      navigate(button.dataset.target);
      window.scrollTo(0, 0);
    }
    if (action === 'auth-tab') {
      state.loginMode = button.dataset.mode === 'register' ? 'register' : 'login';
      renderLoginPanel();
    }
    if (action === 'login' || action === 'register') {
      state.loginMode = action;
      navigate('login');
      window.scrollTo(0, 0);
    }
    if (action === 'offer') openOffer();
    if (action === 'filter') selectCategory(category);
    if (action === 'clear-filters') {
      byId('search').value = '';
      selectCategory(allSkills.name);
      byId('search').focus();
    }
    if (action === 'view-offer') {
      const offer = state.data?.offers.find(item => item.id === id);
      if (offer) viewOffer(offer);
    }
    if (action === 'feedback') feedback(id);
    if (action === 'logout') {
      button.disabled = true;
      await api('logout', {});
      state.dashboard = null;
      await refresh();
      if (state.page === 'exchanges') await loadDashboard();
      toast('Signed out.');
    }
    if (action === 'swap') {
      button.disabled = true;
      await api('swaps/' + id + '/action', { action: verb });
      toast('Exchange updated.');
      await refresh();
      await loadDashboard();
    }
  } catch (error) {
    toast(error.message, true);
  } finally {
    button.disabled = false;
  }
});
initializeFilters();
byId('search').addEventListener('input', () => renderOffers());
byId('category-select').addEventListener('change', event => selectCategory(event.target.value));
window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
  renderPage();
  window.scrollTo(0, 0);
});
showcaseController = initStellarShowcase({
  onNavigate: navigate,
  onGetStarted: () => navigate('login'),
});
applyTheme(readStoredTheme(), { animate: false });
themeMq.addEventListener('change', () => {
  if (state.themePref === 'system') applyTheme('system', { animate: true });
});
renderAccount();
renderPage();
void loadInitialData();
