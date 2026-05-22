async function renderFreelancers(params = {}) {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="page"><div class="loading-center"><div class="spinner"></div></div></div>`;
  let freelancers = [];
  try { freelancers = await api.getFreelancers(params); } catch(e) { toast(e.message, 'error'); }

  const landen = ['','Nederland','België','Georgië','Polen','Marokko','Colombia','Oekraïne','Roemenië'];

  app.innerHTML = `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="section-title">Freelancers</h1>
          <p class="section-sub">${freelancers.length} beschikbare freelancers</p>
        </div>
      </div>
      <div class="filters-bar">
        <div class="search-box" style="flex:1;">
          <span>🔍</span>
          <input type="text" placeholder="Zoek op naam of skill..." id="fl-search" value="${params.q||''}" oninput="debounceFreelancers()" />
        </div>
        <select class="filter-select" id="fl-land" onchange="filterFreelancers()">
          ${landen.map(l=>`<option value="${l}" ${params.land===l?'selected':''}>${l||'Alle landen'}</option>`).join('')}
        </select>
        <select class="filter-select" id="fl-skill" onchange="filterFreelancers()">
          <option value="">Alle skills</option>
          <option>React</option><option>Python</option><option>Figma</option>
          <option>Node.js</option><option>SQL</option><option>Vue.js</option>
        </select>
      </div>
      <div id="freelancers-list">
        ${freelancers.length === 0
          ? `<div class="empty-state"><div class="icon">👥</div><h3>Geen freelancers gevonden</h3><p>Pas je filters aan.</p></div>`
          : `<div class="grid-3">${freelancers.map(renderFreelancerCard).join('')}</div>`}
      </div>
    </div>`;
}

let _flTimer;
function debounceFreelancers() {
  clearTimeout(_flTimer);
  _flTimer = setTimeout(filterFreelancers, 350);
}
function filterFreelancers() {
  renderFreelancers({
    q: document.getElementById('fl-search')?.value || '',
    land: document.getElementById('fl-land')?.value || '',
    skill: document.getElementById('fl-skill')?.value || '',
  });
}

function renderFreelancerCard(u) {
  const skills = Array.isArray(u.vaardigheden) ? u.vaardigheden : [];
  const stars = u.gem_beoordeling ? '★'.repeat(Math.round(u.gem_beoordeling)) + '☆'.repeat(5 - Math.round(u.gem_beoordeling)) : '☆☆☆☆☆';
  return `
    <div class="freelancer-card" onclick="navigate('profiel','${u.id}')">
      <div class="fc-header">
        <div class="avatar avatar-md" style="background:${u.avatar_color||'var(--navy)'};">${u.avatar_initials||'?'}</div>
        <div class="fc-info">
          <div class="fc-name">${u.voornaam} ${u.achternaam}</div>
          <div class="fc-role">${u.land} ${flagEmoji(u.land)}</div>
          ${u.gem_beoordeling ? `<div class="stars" title="${u.gem_beoordeling}/5">${stars} <span style="font-size:11px;color:var(--muted);">(${u.aantal_beoordelingen})</span></div>` : ''}
        </div>
        <div class="fc-rate">${u.uurtarief ? `€${u.uurtarief}/u` : ''}</div>
      </div>
      ${u.bio ? `<p class="fc-bio">${u.bio}</p>` : ''}
      <div class="skill-tags">${skills.slice(0,4).map(s=>`<span class="badge badge-navy">${s}</span>`).join('')}</div>
    </div>`;
}

async function renderProfiel(uid) {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="loading-center"><div class="spinner"></div></div>`;
  let user;
  try { user = await api.getUser(uid); }
  catch(e) {
    app.innerHTML = `<div class="page"><div class="empty-state"><div class="icon">❌</div><h3>Profiel niet gevonden</h3><button class="btn btn-primary" onclick="navigate('freelancers')">Terug</button></div></div>`;
    return;
  }
  const skills = Array.isArray(user.vaardigheden) ? user.vaardigheden : [];
  const isMe = auth.getUserId() === uid;
  const stars = user.gem_beoordeling ? '★'.repeat(Math.round(user.gem_beoordeling)) + '☆'.repeat(5-Math.round(user.gem_beoordeling)) : null;

  app.innerHTML = `
    <div class="profile-hero">
      <div class="profile-hero-inner">
        <div class="avatar avatar-xl" style="background:${user.avatar_color||'var(--navy)'};">${user.avatar_initials||'?'}</div>
        <div class="profile-info">
          <h2>${user.voornaam} ${user.achternaam}</h2>
          <p>${user.bedrijfsnaam||''} ${user.land ? `· ${user.land} ${flagEmoji(user.land)}` : ''}</p>
          ${stars ? `<div class="stars mt-8" style="font-size:16px;">${stars} <span style="font-size:13px;color:rgba(255,255,255,.5);">${user.gem_beoordeling}/5 (${user.aantal_beoordelingen} beoordelingen)</span></div>` : ''}
        </div>
        <div style="margin-left:auto;display:flex;gap:10px;align-items:center;">
          ${isMe ? `<button class="btn btn-ghost" onclick="showEditProfielModal('${uid}')">✏️ Profiel bewerken</button>` : ''}
          ${!isMe && auth.getRole() === 'bedrijf' ? `<button class="btn btn-primary" onclick="showBerichtModal('${uid}','${user.voornaam}')">💬 Stuur bericht</button>` : ''}
        </div>
      </div>
    </div>

    <div class="page-narrow" style="padding-top:28px;">
      <div class="grid-2" style="gap:20px;align-items:start;">
        <div>
          ${user.bio ? `
          <div class="card mb-16">
            <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:16px;margin-bottom:10px;">Over mij</h3>
            <p style="font-size:14px;line-height:1.7;color:var(--text);">${user.bio}</p>
          </div>` : ''}
          ${skills.length ? `
          <div class="card mb-16">
            <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:16px;margin-bottom:12px;">Skills</h3>
            <div class="skill-tags">${skills.map(s=>`<span class="badge badge-navy" style="font-size:13px;padding:5px 12px;">${s}</span>`).join('')}</div>
          </div>` : ''}
        </div>
        <div>
          <div class="card mb-16">
            <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:16px;margin-bottom:12px;">Informatie</h3>
            ${[
              ['🌍 Land', `${user.land||'–'} ${flagEmoji(user.land)}`],
              ['💰 Uurtarief', user.uurtarief ? `€${user.uurtarief}/u` : 'Op aanvraag'],
              ['📅 Lid sinds', formatDate(user.aangemeld_op)],
              ['✅ Status', user.actief ? 'Beschikbaar' : 'Niet beschikbaar'],
            ].map(([l,v])=>`
              <div style="display:flex;justify-content:space-between;font-size:14px;padding:8px 0;border-bottom:1px solid var(--border);">
                <span style="color:var(--muted);">${l}</span><span style="font-weight:500;">${v}</span>
              </div>`).join('')}
          </div>
          ${!isMe && auth.getRole() === 'bedrijf' ? `
          <div class="card">
            <button class="btn btn-primary btn-block" onclick="showBerichtModal('${uid}','${user.voornaam}')">💬 Stuur bericht</button>
            <button class="btn btn-outline btn-block mt-8" onclick="navigate('opdrachten')">📋 Bekijk open opdrachten</button>
          </div>` : ''}
          ${isMe ? `
          <div class="card">
            <button class="btn btn-primary btn-block" onclick="showEditProfielModal('${uid}')">✏️ Profiel bewerken</button>
            <button class="btn btn-outline btn-block mt-8" onclick="navigate('dashboard')">📊 Naar dashboard</button>
          </div>` : ''}
        </div>
      </div>
    </div>`;
}

function showEditProfielModal(uid) {
  const u = auth.user;
  const skills = Array.isArray(u?.vaardigheden) ? u.vaardigheden.join(', ') : (u?.vaardigheden||'');
  openModal(`
    <button class="modal-close" onclick="closeModal()">×</button>
    <div class="modal-title">Profiel bewerken</div>
    <div class="form-row">
      <div class="form-group"><label>Voornaam</label><input class="form-control" id="ep-fname" value="${u?.voornaam||''}" /></div>
      <div class="form-group"><label>Achternaam</label><input class="form-control" id="ep-lname" value="${u?.achternaam||''}" /></div>
    </div>
    ${u?.role === 'bedrijf' ? `<div class="form-group"><label>Bedrijfsnaam</label><input class="form-control" id="ep-company" value="${u?.bedrijfsnaam||''}" /></div>` : ''}
    <div class="form-group"><label>Bio</label><textarea class="form-control" id="ep-bio" rows="3">${u?.bio||''}</textarea></div>
    ${u?.role === 'freelancer' ? `
    <div class="form-row">
      <div class="form-group"><label>Uurtarief (€)</label><input class="form-control" id="ep-tarief" type="number" value="${u?.uurtarief||''}" /></div>
      <div class="form-group"><label>Land</label><input class="form-control" id="ep-land" value="${u?.land||''}" /></div>
    </div>
    <div class="form-group"><label>Skills (komma-gescheiden)</label><input class="form-control" id="ep-skills" value="${skills}" /></div>
    ` : ''}
    <button class="btn btn-primary btn-block mt-8" onclick="submitEditProfiel('${uid}')">Opslaan</button>
  `);
}

async function submitEditProfiel(uid) {
  const u = auth.user;
  const data = {
    voornaam: document.getElementById('ep-fname').value.trim(),
    achternaam: document.getElementById('ep-lname').value.trim(),
    bio: document.getElementById('ep-bio').value.trim(),
  };
  if (u?.role === 'bedrijf') data.bedrijfsnaam = document.getElementById('ep-company').value.trim();
  if (u?.role === 'freelancer') {
    data.uurtarief = parseFloat(document.getElementById('ep-tarief').value) || null;
    data.land = document.getElementById('ep-land').value.trim();
    data.vaardigheden = document.getElementById('ep-skills').value.split(',').map(s=>s.trim()).filter(Boolean);
  }
  try {
    const updated = await api.updateUser(uid, data);
    auth.user = { ...auth.user, ...updated };
    closeModal();
    toast('Profiel opgeslagen ✓', 'success');
    renderProfiel(uid);
  } catch(e) { toast(e.message, 'error'); }
}

function showBerichtModal(aan_id, naam) {
  if (!auth.isLoggedIn()) { showLoginModal(); return; }
  openModal(`
    <button class="modal-close" onclick="closeModal()">×</button>
    <div class="modal-title">Bericht sturen</div>
    <p class="modal-sub">Aan: ${naam}</p>
    <div class="form-group">
      <label>Bericht</label>
      <textarea class="form-control" id="msg-inhoud" rows="4" placeholder="Schrijf je bericht..."></textarea>
    </div>
    <button class="btn btn-primary btn-block mt-8" onclick="submitBericht('${aan_id}')">Versturen →</button>
  `);
}

async function submitBericht(aan_id) {
  const inhoud = document.getElementById('msg-inhoud').value.trim();
  if (!inhoud) return;
  try {
    await api.stuurBericht({ aan_id, inhoud });
    closeModal();
    toast('Bericht verstuurd ✓', 'success');
  } catch(e) { toast(e.message, 'error'); }
}
