async function renderOpdrachten(params = {}) {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="page"><div class="loading-center"><div class="spinner"></div></div></div>`;

  let opdrachten = [];
  try { opdrachten = await api.getOpdrachten({ status: 'open', ...params }); } catch(e) { toast(e.message, 'error'); }

  const cats = ['','Software Development','Data & Analytics','Design & UX','Marketing & Content','Klantenservice'];

  app.innerHTML = `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="section-title">Opdrachten</h1>
          <p class="section-sub">${opdrachten.length} open opdrachten beschikbaar</p>
        </div>
        ${auth.getRole() === 'bedrijf' ? `<button class="btn btn-primary" onclick="navigate('opdrachten-nieuw')">+ Opdracht plaatsen</button>` : ''}
      </div>

      <div class="filters-bar">
        <div class="search-box" style="flex:1;">
          <span>🔍</span>
          <input type="text" placeholder="Zoek opdrachten..." id="opd-search" value="${params.q || ''}" oninput="debounceOpdrachten()" />
        </div>
        <select class="filter-select" id="opd-cat" onchange="filterOpdrachten()">
          ${cats.map(c=>`<option value="${c}" ${params.categorie===c?'selected':''}>${c||'Alle categorieën'}</option>`).join('')}
        </select>
        <select class="filter-select" id="opd-sort" onchange="filterOpdrachten()">
          <option value="">Nieuwste eerst</option>
          <option value="budget_desc">Hoogste budget</option>
        </select>
      </div>

      <div id="opdrachten-list">
        ${opdrachten.length === 0
          ? `<div class="empty-state"><div class="icon">📋</div><h3>Geen opdrachten gevonden</h3><p>Pas je filters aan of kom later terug.</p></div>`
          : `<div style="display:flex;flex-direction:column;gap:14px;">${opdrachten.map(renderOpdrachtenCard).join('')}</div>`}
      </div>
    </div>
  `;
}

let _opdTimer;
function debounceOpdrachten() {
  clearTimeout(_opdTimer);
  _opdTimer = setTimeout(filterOpdrachten, 350);
}

function filterOpdrachten() {
  const q = document.getElementById('opd-search')?.value || '';
  const cat = document.getElementById('opd-cat')?.value || '';
  renderOpdrachten({ q, categorie: cat });
}

function renderOpdrachtenCard(o) {
  const skills = Array.isArray(o.skills) ? o.skills : [];
  const bedrijf = o.bedrijfsnaam || o.bedrijf_voornaam || 'Bedrijf';
  return `
    <div class="opdracht-card" onclick="navigate('opdracht-detail','${o.id}')">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;">
        <div style="flex:1;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <span style="font-size:20px;">${catIcon(o.categorie)}</span>
            <span class="badge badge-navy">${o.categorie}</span>
            <span class="badge badge-green">Open</span>
          </div>
          <div class="opdracht-title">${o.titel}</div>
          <div class="opdracht-meta">
            <span>🏢 ${bedrijf}</span>
            <span>📍 ${o.locatie || 'Remote'}</span>
            <span>⏱ ${o.duur || 'Niet opgegeven'}</span>
            <span>👥 ${o.aantal_sollicitaties || 0} sollicitaties</span>
            <span>📅 ${timeAgo(o.aangemaakt_op)}</span>
          </div>
          <div class="opdracht-desc">${o.beschrijving}</div>
          <div class="skill-tags">${skills.slice(0,4).map(s=>`<span class="badge badge-navy">${s}</span>`).join('')}</div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div class="opdracht-rate">€${o.budget_min || '?'}${o.budget_max ? ` – €${o.budget_max}` : ''}/u</div>
          <div style="font-size:12px;color:var(--muted);margin-top:4px;">${o.land || 'Remote'}</div>
        </div>
      </div>
    </div>`;
}

async function renderOpdrachtenNieuw() {
  if (!auth.isLoggedIn()) { showLoginModal(); return; }
  if (auth.getRole() !== 'bedrijf') { toast('Alleen bedrijven kunnen opdrachten plaatsen', 'error'); return; }

  document.getElementById('app').innerHTML = `
    <div class="page-narrow">
      <button class="btn btn-outline btn-sm mb-24" onclick="navigate('opdrachten')">← Terug</button>
      <h1 class="section-title">Nieuwe opdracht plaatsen</h1>
      <p class="section-sub">Vul de details in en ontvang binnen 48 uur matches van onze freelancers.</p>
      <div class="card mt-16">
        <div id="opd-form-error" style="display:none;background:#fff0f0;color:#c0392b;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:16px;"></div>
        <div class="form-group"><label>Titel *</label><input class="form-control" id="nopd-titel" placeholder="bv. React Developer gezocht voor e-commerce project" /></div>
        <div class="form-group">
          <label>Categorie *</label>
          <select class="form-control" id="nopd-cat">
            <option value="">Selecteer categorie</option>
            <option>Software Development</option><option>Data & Analytics</option>
            <option>Design & UX</option><option>Marketing & Content</option>
            <option>Klantenservice</option><option>Finance & Boekhouding</option>
            <option>Administratie</option><option>Overig</option>
          </select>
        </div>
        <div class="form-group"><label>Beschrijving *</label><textarea class="form-control" id="nopd-desc" rows="5" placeholder="Beschrijf het project, de gewenste werkwijze en verwachtingen..."></textarea></div>
        <div class="form-row">
          <div class="form-group"><label>Budget min (€/u)</label><input class="form-control" id="nopd-bmin" type="number" placeholder="15" /></div>
          <div class="form-group"><label>Budget max (€/u)</label><input class="form-control" id="nopd-bmax" type="number" placeholder="40" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Duur</label><input class="form-control" id="nopd-duur" placeholder="bv. 3 maanden, Doorlopend" /></div>
          <div class="form-group"><label>Deadline</label><input class="form-control" id="nopd-deadline" type="date" /></div>
        </div>
        <div class="form-group">
          <label>Vereiste skills (komma-gescheiden)</label>
          <input class="form-control" id="nopd-skills" placeholder="React, TypeScript, Node.js" />
        </div>
        <div style="display:flex;gap:12px;margin-top:8px;">
          <button class="btn btn-primary btn-lg" onclick="submitNieuweOpdracht()">Opdracht publiceren →</button>
          <button class="btn btn-outline btn-lg" onclick="navigate('opdrachten')">Annuleren</button>
        </div>
      </div>
    </div>`;
}

async function submitNieuweOpdracht() {
  const errEl = document.getElementById('opd-form-error');
  errEl.style.display = 'none';
  const data = {
    titel: document.getElementById('nopd-titel').value.trim(),
    categorie: document.getElementById('nopd-cat').value,
    beschrijving: document.getElementById('nopd-desc').value.trim(),
    budget_min: parseFloat(document.getElementById('nopd-bmin').value) || null,
    budget_max: parseFloat(document.getElementById('nopd-bmax').value) || null,
    duur: document.getElementById('nopd-duur').value.trim(),
    deadline: document.getElementById('nopd-deadline').value || null,
    skills: document.getElementById('nopd-skills').value.split(',').map(s=>s.trim()).filter(Boolean),
  };
  if (!data.titel || !data.categorie || !data.beschrijving) {
    errEl.textContent = 'Vul alle verplichte velden in.';
    errEl.style.display = 'block'; return;
  }
  try {
    const res = await api.createOpdracht(data);
    toast('Opdracht gepubliceerd! 🎉', 'success');
    navigate('opdracht-detail', res.id);
  } catch(e) {
    errEl.textContent = e.message;
    errEl.style.display = 'block';
  }
}

async function renderOpdrachtenDetail(id) {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="loading-center"><div class="spinner"></div></div>`;
  let o, sols = [], myApp = null;
  try {
    o = await api.getOpdracht(id);
    if (auth.isLoggedIn() && auth.getRole() === 'bedrijf' && o.bedrijf_id === auth.getUserId()) {
      sols = await api.getSollicitaties(id);
    }
    if (auth.isLoggedIn() && auth.getRole() === 'freelancer') {
      try {
        const mijn = await api.mijnOpdrachten();
        myApp = mijn.find(m => m.id === id);
      } catch {}
    }
  } catch(e) {
    app.innerHTML = `<div class="page"><div class="empty-state"><div class="icon">❌</div><h3>Opdracht niet gevonden</h3><p>${e.message}</p><button class="btn btn-primary" onclick="navigate('opdrachten')">Terug naar opdrachten</button></div></div>`;
    return;
  }

  const skills = Array.isArray(o.skills) ? o.skills : [];
  const isBedrijf = auth.getRole() === 'bedrijf';
  const isOwner = isBedrijf && o.bedrijf_id === auth.getUserId();

  app.innerHTML = `
    <div class="detail-header">
      <div class="detail-header-inner">
        <div class="detail-back" onclick="navigate('opdrachten')">← Terug naar opdrachten</div>
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:20px;flex-wrap:wrap;">
          <div>
            <div style="display:flex;gap:8px;margin-bottom:12px;">
              <span class="badge badge-navy">${o.categorie}</span>
              <span class="badge ${statusBadge(o.status)}">${statusLabel(o.status)}</span>
            </div>
            <h1 class="detail-title">${o.titel}</h1>
            <div class="detail-meta">
              <span>🏢 ${o.bedrijfsnaam || o.bedrijf_voornaam}</span>
              <span>📍 ${o.locatie || 'Remote'}</span>
              <span>⏱ ${o.duur || 'Niet opgegeven'}</span>
              <span>📅 Geplaatst ${timeAgo(o.aangemaakt_op)}</span>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-family:'Syne',sans-serif;font-weight:800;font-size:32px;color:var(--orange);">€${o.budget_min || '?'}${o.budget_max ? ` – €${o.budget_max}` : ''}/u</div>
          </div>
        </div>
      </div>
    </div>

    <div class="detail-body">
      <div class="detail-main">
        <div class="card">
          <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px;color:var(--navy);margin-bottom:14px;">Omschrijving</h3>
          <p style="font-size:15px;line-height:1.75;color:var(--text);">${o.beschrijving}</p>
        </div>
        ${skills.length ? `
        <div class="card">
          <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px;color:var(--navy);margin-bottom:14px;">Vereiste skills</h3>
          <div class="skill-tags">${skills.map(s=>`<span class="badge badge-navy" style="font-size:13px;padding:5px 12px;">${s}</span>`).join('')}</div>
        </div>` : ''}

        ${isOwner && sols.length > 0 ? `
        <div class="card">
          <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:18px;color:var(--navy);margin-bottom:16px;">Sollicitaties (${sols.length})</h3>
          <div style="display:flex;flex-direction:column;gap:14px;">
            ${sols.map(s => renderSollicitatieCard(s)).join('')}
          </div>
        </div>` : ''}

        ${isOwner && sols.length === 0 ? `
        <div class="card">
          <div class="empty-state" style="padding:30px 0;">
            <div class="icon">📨</div>
            <h3>Nog geen sollicitaties</h3>
            <p>Zodra freelancers solliciteren, zie je ze hier.</p>
          </div>
        </div>` : ''}
      </div>

      <div class="detail-sidebar">
        <div class="card">
          ${!auth.isLoggedIn() ? `
            <p style="font-size:14px;color:var(--muted);margin-bottom:14px;">Log in om te solliciteren op deze opdracht.</p>
            <button class="btn btn-primary btn-block" onclick="showLoginModal()">Inloggen & solliciteren</button>
          ` : isOwner ? `
            <div style="font-size:13px;color:var(--muted);margin-bottom:12px;">Dit is jouw opdracht</div>
            <button class="btn btn-outline btn-block mb-8" onclick="navigate('dashboard')">Naar dashboard</button>
            <button class="btn btn-danger btn-block btn-sm" onclick="sluitOpdracht('${o.id}')">Opdracht sluiten</button>
          ` : auth.getRole() === 'freelancer' ? (
            myApp ? `<div class="badge badge-yellow" style="display:block;text-align:center;padding:10px;font-size:14px;">✓ Al gesolliciteerd</div>` :
            o.status !== 'open' ? `<div style="font-size:14px;color:var(--muted);text-align:center;">Opdracht niet meer beschikbaar</div>` :
            `<button class="btn btn-primary btn-block btn-lg" onclick="showSollicitatieModal('${o.id}')">Solliciteer nu →</button>`
          ) : `<div style="font-size:14px;color:var(--muted);text-align:center;">U bent ingelogd als bedrijf</div>`}
        </div>

        <div class="card">
          <h4 style="font-family:'Syne',sans-serif;font-weight:700;font-size:15px;margin-bottom:12px;">Details</h4>
          ${[
            ['📍 Locatie', o.locatie || 'Remote'],
            ['⏱ Duur', o.duur || 'Niet opgegeven'],
            ['💰 Budget', `€${o.budget_min||'?'} – €${o.budget_max||'?'}/u`],
            ['👥 Sollicitaties', o.aantal_sollicitaties || 0],
            ['📅 Geplaatst', timeAgo(o.aangemaakt_op)],
            ...(o.deadline ? [['⏰ Deadline', formatDate(o.deadline)]] : []),
          ].map(([l,v])=>`
            <div style="display:flex;justify-content:space-between;font-size:14px;padding:7px 0;border-bottom:1px solid var(--border);">
              <span style="color:var(--muted);">${l}</span>
              <span style="font-weight:500;">${v}</span>
            </div>`).join('')}
        </div>

        <div class="card">
          <h4 style="font-family:'Syne',sans-serif;font-weight:700;font-size:15px;margin-bottom:12px;">Opdrachtgever</h4>
          <div style="display:flex;gap:12px;align-items:center;">
            <div class="avatar avatar-md" style="background:${o.bedrijf_color||'var(--navy)'};">${o.bedrijf_initials||'B'}</div>
            <div>
              <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:14px;">${o.bedrijfsnaam||o.bedrijf_voornaam}</div>
              <div style="font-size:12px;color:var(--muted);">${o.bedrijf_land||'Nederland'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}

function renderSollicitatieCard(s) {
  const skills = Array.isArray(s.vaardigheden) ? s.vaardigheden : [];
  return `
    <div style="border:1px solid var(--border);border-radius:12px;padding:18px;">
      <div style="display:flex;gap:12px;align-items:flex-start;margin-bottom:10px;">
        <div class="avatar avatar-md" style="background:${s.avatar_color||'var(--navy)'};">${s.avatar_initials||'?'}</div>
        <div style="flex:1;">
          <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:15px;">${s.voornaam} ${s.achternaam}</div>
          <div style="font-size:12px;color:var(--muted);">${s.land} · Voorgesteld: €${s.voorgesteld_tarief||'?'}/u</div>
        </div>
        <span class="badge ${s.status==='wachtend'?'badge-yellow':s.status==='geaccepteerd'?'badge-green':'badge-red'}">${s.status}</span>
      </div>
      ${s.motivatie ? `<p style="font-size:13px;color:var(--text);line-height:1.6;margin-bottom:10px;">${s.motivatie}</p>` : ''}
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">${skills.slice(0,3).map(sk=>`<span class="badge badge-navy">${sk}</span>`).join('')}</div>
      ${s.status === 'wachtend' ? `
        <div style="display:flex;gap:8px;">
          <button class="btn btn-success btn-sm" onclick="behandelSollicitatie('${s.id}','geaccepteerd',this)">✓ Accepteren</button>
          <button class="btn btn-danger btn-sm" onclick="behandelSollicitatie('${s.id}','afgewezen',this)">✗ Afwijzen</button>
          <button class="btn btn-outline btn-sm" onclick="navigate('profiel','${s.freelancer_id}')">Profiel bekijken</button>
        </div>` : ''}
    </div>`;
}

async function behandelSollicitatie(sid, status, btn) {
  btn.disabled = true;
  try {
    await api.updateSollicitatie(sid, status);
    toast(status === 'geaccepteerd' ? 'Freelancer geaccepteerd! Contract aangemaakt. ✓' : 'Sollicitatie afgewezen.', status === 'geaccepteerd' ? 'success' : '');
    // refresh
    const matches = window.location.hash.match(/#opdracht-detail\/(.+)/);
    if (matches) renderOpdrachtenDetail(matches[1]);
  } catch(e) { toast(e.message, 'error'); btn.disabled = false; }
}

async function sluitOpdracht(id) {
  if (!confirm('Weet je zeker dat je deze opdracht wilt sluiten?')) return;
  try {
    await api.updateOpdracht(id, { status: 'afgesloten' });
    toast('Opdracht gesloten.', 'success');
    navigate('dashboard');
  } catch(e) { toast(e.message, 'error'); }
}

function showSollicitatieModal(opdracht_id) {
  if (!auth.isLoggedIn()) { showLoginModal(); return; }
  openModal(`
    <button class="modal-close" onclick="closeModal()">×</button>
    <div class="modal-title">Solliciteren</div>
    <p class="modal-sub">Schrijf een korte motivatie en geef je gewenste tarief op.</p>
    <div id="sol-error" style="display:none;background:#fff0f0;color:#c0392b;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:16px;"></div>
    <div class="form-group">
      <label>Motivatie</label>
      <textarea class="form-control" id="sol-motivatie" rows="4" placeholder="Waarom ben jij de juiste kandidaat voor deze opdracht?"></textarea>
    </div>
    <div class="form-group">
      <label>Gewenst uurtarief (€)</label>
      <input class="form-control" id="sol-tarief" type="number" placeholder="${auth.user?.uurtarief || 25}" />
    </div>
    <button class="btn btn-primary btn-block btn-lg mt-8" onclick="submitSollicitatie('${opdracht_id}')">Sollicitatie indienen →</button>
  `);
}

async function submitSollicitatie(opdracht_id) {
  const errEl = document.getElementById('sol-error');
  errEl.style.display = 'none';
  const data = {
    motivatie: document.getElementById('sol-motivatie').value.trim(),
    voorgesteld_tarief: parseFloat(document.getElementById('sol-tarief').value) || null,
  };
  try {
    await api.solliciteer(opdracht_id, data);
    closeModal();
    toast('Sollicitatie ingediend! 📨', 'success');
    renderOpdrachtenDetail(opdracht_id);
  } catch(e) {
    errEl.textContent = e.message;
    errEl.style.display = 'block';
  }
}
