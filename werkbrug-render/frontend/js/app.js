// ─── ROUTER ────────────────────────────────────────────────────────────────────

function navigate(page, param) {
  const hash = param ? `${page}/${param}` : page;
  window.location.hash = hash;
}

async function handleRoute() {
  const hash = window.location.hash.slice(1) || 'home';
  const [page, param] = hash.split('/');

  // require login guard
  const protectedPages = ['dashboard', 'opdrachten-nieuw'];
  if (protectedPages.includes(page) && !auth.isLoggedIn()) {
    showLoginModal();
    navigate('home');
    return;
  }

  switch (page) {
    case 'home':
    case '':
      await renderHome();
      break;
    case 'opdrachten':
      await renderOpdrachten();
      break;
    case 'opdracht-detail':
      if (param) await renderOpdrachtenDetail(param);
      else navigate('opdrachten');
      break;
    case 'opdrachten-nieuw':
      await renderOpdrachtenNieuw();
      break;
    case 'freelancers':
      await renderFreelancers();
      break;
    case 'profiel':
      if (param) await renderProfiel(param);
      else if (auth.getUserId()) await renderProfiel(auth.getUserId());
      else navigate('freelancers');
      break;
    case 'dashboard':
      await renderDashboard(param || 'overzicht');
      break;
    case 'hoe-het-werkt':
      await renderHome();
      setTimeout(() => {
        const el = document.getElementById('hoe-het-werkt');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      break;
    default:
      navigate('home');
  }

  // Update active nav
  updateNavActive(page);
  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateNavActive(page) {
  document.querySelectorAll('.nav-links a').forEach(a => a.style.color = '');
}


// ─── NAV RENDERER ──────────────────────────────────────────────────────────────

async function renderNav() {
  const actionsEl = document.getElementById('nav-actions');
  const linksEl = document.getElementById('nav-links');

  if (auth.isLoggedIn()) {
    const u = auth.user || {};
    // Check unread messages
    let unread = 0;
    try { const r = await api.getOngelezen(); unread = r.count || 0; } catch {}

    actionsEl.innerHTML = `
      <button class="btn btn-ghost btn-sm" onclick="renderDashboard('berichten')" style="position:relative;">
        💬 Berichten
        ${unread > 0 ? `<span style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;background:var(--orange);border-radius:50%;font-size:9px;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;">${unread}</span>` : ''}
      </button>
      <button class="btn btn-ghost btn-sm" onclick="navigate('dashboard')" style="display:flex;align-items:center;gap:8px;">
        <div class="avatar avatar-sm" style="background:${u.avatar_color||'var(--navy);'};">${u.avatar_initials||'?'}</div>
        ${u.voornaam||'Account'}
      </button>`;

    linksEl.innerHTML = `
      <li><a href="#" onclick="navigate('opdrachten')">Opdrachten</a></li>
      <li><a href="#" onclick="navigate('freelancers')">Freelancers</a></li>
      <li><a href="#" onclick="navigate('dashboard')">Dashboard</a></li>`;
  } else {
    actionsEl.innerHTML = `
      <button class="btn btn-ghost btn-sm" onclick="showLoginModal()">Inloggen</button>
      <button class="btn btn-primary btn-sm" onclick="showRegisterModal()">Gratis starten</button>`;

    linksEl.innerHTML = `
      <li><a href="#" onclick="navigate('opdrachten')">Opdrachten</a></li>
      <li><a href="#" onclick="navigate('freelancers')">Freelancers</a></li>
      <li><a href="#" onclick="navigate('hoe-het-werkt')">Hoe het werkt</a></li>`;
  }
}


// ─── MODAL ─────────────────────────────────────────────────────────────────────

function openModal(html, large = false) {
  const overlay = document.getElementById('modal-overlay');
  const box = document.getElementById('modal-box');
  box.innerHTML = html;
  box.className = 'modal-box' + (large ? ' modal-lg' : '');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  const first = box.querySelector('input, select, textarea');
  if (first) setTimeout(() => first.focus(), 100);
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

// Close on Escape
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });


// ─── TOAST ─────────────────────────────────────────────────────────────────────

function toast(msg, type = '') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', '': 'ℹ️' };
  el.innerHTML = `<span>${icons[type]||'ℹ️'}</span> ${msg}`;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; el.style.transition = 'all .3s'; setTimeout(() => el.remove(), 300); }, 3500);
}


// ─── UTILITIES ─────────────────────────────────────────────────────────────────

function catIcon(cat) {
  const map = {
    'Software Development': '💻',
    'Data & Analytics': '📊',
    'Design & UX': '🎨',
    'Marketing & Content': '📣',
    'Klantenservice': '📞',
    'Finance & Boekhouding': '💰',
    'Administratie': '📁',
  };
  return map[cat] || '📋';
}

function flagEmoji(land) {
  const map = {
    'Nederland': '🇳🇱', 'België': '🇧🇪', 'Georgië': '🇬🇪',
    'Polen': '🇵🇱', 'Marokko': '🇲🇦', 'Colombia': '🇨🇴',
    'Oekraïne': '🇺🇦', 'Roemenië': '🇷🇴', 'Indonesië': '🇮🇩',
  };
  return map[land] || '🌍';
}

function statusLabel(s) {
  const map = { open: 'Open', in_behandeling: 'In behandeling', afgesloten: 'Afgesloten', geannuleerd: 'Geannuleerd' };
  return map[s] || s;
}

function statusBadge(s) {
  const map = { open: 'badge-green', in_behandeling: 'badge-yellow', afgesloten: 'badge-gray', geannuleerd: 'badge-red' };
  return map[s] || 'badge-gray';
}

function timeAgo(dateStr) {
  if (!dateStr) return '–';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Zojuist';
  if (m < 60) return `${m} min geleden`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}u geleden`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} dag${d>1?'en':''} geleden`;
  return formatDate(dateStr);
}

function formatDate(dateStr) {
  if (!dateStr) return '–';
  try {
    return new Date(dateStr).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return dateStr; }
}


// ─── INIT ──────────────────────────────────────────────────────────────────────

window.addEventListener('hashchange', handleRoute);

(async function init() {
  await auth.load();
  await renderNav();
  await handleRoute();
})();
