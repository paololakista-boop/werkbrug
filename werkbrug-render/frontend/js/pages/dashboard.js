async function renderDashboard(subpage = 'overzicht') {
  if (!auth.isLoggedIn()) { showLoginModal(); return; }
  const role = auth.getRole();
  const u = auth.user || {};

  const navItems = role === 'bedrijf' ? [
    { id: 'overzicht', icon: '📊', label: 'Overzicht' },
    { id: 'opdrachten', icon: '📋', label: 'Mijn Opdrachten' },
    { id: 'contracten', icon: '📑', label: 'Contracten' },
    { id: 'tijdschriften', icon: '🕐', label: 'Tijdschriften' },
    { id: 'berichten', icon: '💬', label: 'Berichten' },
    { id: 'profiel', icon: '👤', label: 'Mijn Profiel' },
  ] : [
    { id: 'overzicht', icon: '📊', label: 'Overzicht' },
    { id: 'opdrachten', icon: '🔍', label: 'Mijn Sollicitaties' },
    { id: 'contracten', icon: '📑', label: 'Contracten' },
    { id: 'tijdschriften', icon: '🕐', label: 'Tijdschriften' },
    { id: 'berichten', icon: '💬', label: 'Berichten' },
    { id: 'profiel', icon: '👤', label: 'Mijn Profiel' },
  ];

  document.getElementById('app').innerHTML = `
    <div class="page">
      <div class="sidebar-layout">
        <aside>
          <div class="sidebar">
            <div style="padding:16px 20px 8px;border-bottom:1px solid var(--border);margin-bottom:4px;">
              <div style="display:flex;align-items:center;gap:10px;">
                <div class="avatar avatar-sm" style="background:${u.avatar_color||'var(--navy)'};">${u.avatar_initials||'?'}</div>
                <div>
                  <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:13px;">${u.voornaam||''} ${u.achternaam||''}</div>
                  <div style="font-size:11px;color:var(--muted);">${role === 'bedrijf' ? '🏢 Bedrijf' : '💼 Freelancer'}</div>
                </div>
              </div>
            </div>
            ${navItems.map(item => `
              <button class="sidebar-item ${subpage === item.id ? 'active' : ''}" onclick="renderDashboard('${item.id}')">
                <span>${item.icon}</span> ${item.label}
              </button>`).join('')}
            <div class="divider" style="margin:8px 0;"></div>
            <button class="sidebar-item" onclick="auth.logout()" style="color:var(--muted);">
              <span>🚪</span> Uitloggen
            </button>
          </div>
        </aside>
        <main id="dash-content">
          <div class="loading-center"><div class="spinner"></div></div>
        </main>
      </div>
    </div>`;

  // Load subpage
  const el = document.getElementById('dash-content');
  try {
    if (subpage === 'overzicht') await renderDashOverzicht(el, role);
    else if (subpage === 'opdrachten') await renderDashOpdrachten(el, role);
    else if (subpage === 'contracten') await renderDashContracten(el, role);
    else if (subpage === 'tijdschriften') await renderDashTijdschriften(el, role);
    else if (subpage === 'berichten') await renderDashBerichten(el);
    else if (subpage === 'profiel') { renderProfiel(auth.getUserId()); }
  } catch(e) {
    el.innerHTML = `<div class="empty-state"><div class="icon">❌</div><h3>Fout bij laden</h3><p>${e.message}</p></div>`;
  }
}

async function renderDashOverzicht(el, role) {
  const stats = await api.getDashboardStats();
  const u = auth.user || {};

  const statCards = role === 'bedrijf' ? [
    { num: stats.open_opdrachten, label: 'Open opdrachten', icon: '📋' },
    { num: stats.actieve_contracten, label: 'Actieve contracten', icon: '📑' },
    { num: stats.open_tijdschriften, label: 'Tijdschriften te keuren', icon: '🕐', alert: stats.open_tijdschriften > 0 },
    { num: `${stats.goedgekeurde_uren}u`, label: 'Goedgekeurde uren', icon: '✅' },
  ] : [
    { num: stats.actieve_sollicitaties, label: 'Openstaande sollicitaties', icon: '📨' },
    { num: stats.actieve_contracten, label: 'Actieve contracten', icon: '📑' },
    { num: `${stats.goedgekeurde_uren}u`, label: 'Goedgekeurde uren', icon: '✅' },
    { num: `€${(stats.totaal_verdiensten||0).toFixed(0)}`, label: 'Totaal verdiend', icon: '💰' },
  ];

  el.innerHTML = `
    <div>
      <div style="margin-bottom:24px;">
        <h2 class="section-title">Welkom terug, ${u.voornaam||''}! 👋</h2>
        <p class="section-sub">${role === 'bedrijf' ? 'Beheer je opdrachten en freelancers.' : 'Bekijk je sollicitaties en contracten.'}</p>
      </div>
      <div class="grid-4 mb-24">
        ${statCards.map(s=>`
          <div class="stat-card ${s.alert ? 'border:2px solid var(--orange)!important' : ''}">
            <div style="font-size:24px;margin-bottom:8px;">${s.icon}</div>
            <div class="stat-num">${s.num}</div>
            <div class="stat-label">${s.label}</div>
          </div>`).join('')}
      </div>

      ${role === 'bedrijf' ? `
      <div style="display:flex;gap:12px;margin-bottom:28px;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="navigate('opdrachten-nieuw')">+ Nieuwe opdracht</button>
        <button class="btn btn-outline" onclick="navigate('freelancers')">👥 Freelancers zoeken</button>
        <button class="btn btn-outline" onclick="renderDashboard('tijdschriften')">🕐 Tijdschriften keuren</button>
      </div>` : `
      <div style="display:flex;gap:12px;margin-bottom:28px;flex-wrap:wrap;">
        <button class="btn btn-primary" onclick="navigate('opdrachten')">🔍 Opdrachten zoeken</button>
        <button class="btn btn-outline" onclick="renderDashboard('tijdschriften')">🕐 Uren invoeren</button>
        <button class="btn btn-outline" onclick="renderDashboard('profiel')">👤 Profiel bijwerken</button>
      </div>`}

      <div class="grid-2" style="gap:20px;">
        <div id="dash-recent-opdrachten"></div>
        <div id="dash-recent-ts"></div>
      </div>
    </div>`;

  // Load recent data async
  try {
    const opdrachten = await api.mijnOpdrachten();
    document.getElementById('dash-recent-opdrachten').innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:16px;">${role==='bedrijf'?'Recente opdrachten':'Recente sollicitaties'}</h3>
          <button class="btn btn-outline btn-sm" onclick="renderDashboard('opdrachten')">Alle bekijken</button>
        </div>
        ${opdrachten.length === 0 ? `<div class="empty-state" style="padding:20px 0;"><div class="icon">📋</div><p>${role==='bedrijf'?'Nog geen opdrachten geplaatst.':'Nog niet gesolliciteerd.'}</p></div>` :
          opdrachten.slice(0,4).map(o=>`
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);cursor:pointer;" onclick="navigate('opdracht-detail','${o.id}')">
              <div>
                <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:13px;color:var(--navy);">${o.titel}</div>
                <div style="font-size:12px;color:var(--muted);margin-top:2px;">${timeAgo(o.aangemaakt_op)}</div>
              </div>
              <span class="badge ${statusBadge(o.status)}">${statusLabel(o.status)}</span>
            </div>`).join('')}
      </div>`;
  } catch {}

  try {
    const ts = await api.getTijdschriften();
    document.getElementById('dash-recent-ts').innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:16px;">Tijdschriften</h3>
          <button class="btn btn-outline btn-sm" onclick="renderDashboard('tijdschriften')">Alle bekijken</button>
        </div>
        ${ts.length === 0 ? `<div class="empty-state" style="padding:20px 0;"><div class="icon">🕐</div><p>Geen tijdschriften gevonden.</p></div>` :
          ts.slice(0,4).map(t=>`
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);">
              <div>
                <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:13px;">${t.opdracht_titel||'Opdracht'}</div>
                <div style="font-size:12px;color:var(--muted);">${t.uren}u · week van ${formatDate(t.week_start)}</div>
              </div>
              <span class="badge ${t.status==='goedgekeurd'?'badge-green':t.status==='ingediend'?'badge-yellow':'badge-red'}">${t.status}</span>
            </div>`).join('')}
      </div>`;
  } catch {}
}

async function renderDashOpdrachten(el, role) {
  const opdrachten = await api.mijnOpdrachten();
  el.innerHTML = `
    <div>
      <div class="page-header">
        <div>
          <h2 class="section-title">${role==='bedrijf'?'Mijn Opdrachten':'Mijn Sollicitaties'}</h2>
          <p class="section-sub">${opdrachten.length} ${role==='bedrijf'?'opdrachten':'sollicitaties'}</p>
        </div>
        ${role==='bedrijf' ? `<button class="btn btn-primary" onclick="navigate('opdrachten-nieuw')">+ Nieuwe opdracht</button>` : ''}
      </div>
      ${opdrachten.length === 0
        ? `<div class="empty-state"><div class="icon">📋</div><h3>${role==='bedrijf'?'Nog geen opdrachten':'Nog niet gesolliciteerd'}</h3>
           <p>${role==='bedrijf'?'Plaats je eerste opdracht en vind de ideale freelancer.':'Bekijk openstaande opdrachten en stuur je eerste sollicitatie.'}</p>
           <button class="btn btn-primary" onclick="${role==='bedrijf'?"navigate('opdrachten-nieuw')" : "navigate('opdrachten')"}">${role==='bedrijf'?'Opdracht plaatsen':'Opdrachten zoeken'}</button></div>`
        : `<div style="display:flex;flex-direction:column;gap:12px;">
             ${opdrachten.map(o=>`
               <div class="card card-clickable" onclick="navigate('opdracht-detail','${o.id}')">
                 <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
                   <div>
                     <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:17px;color:var(--navy);margin-bottom:6px;">${o.titel}</div>
                     <div style="font-size:13px;color:var(--muted);display:flex;gap:14px;flex-wrap:wrap;">
                       <span>📅 ${timeAgo(o.aangemaakt_op)}</span>
                       <span>⏱ ${o.duur||'–'}</span>
                       <span>💰 €${o.budget_min||'?'}${o.budget_max?`–€${o.budget_max}`:''}/u</span>
                     </div>
                   </div>
                   <span class="badge ${statusBadge(o.status)}">${statusLabel(o.status)}</span>
                 </div>
               </div>`).join('')}
           </div>`}
    </div>`;
}

async function renderDashContracten(el, role) {
  const contracten = await api.mijnContracten();
  el.innerHTML = `
    <div>
      <div class="page-header">
        <div><h2 class="section-title">Contracten</h2><p class="section-sub">${contracten.length} contracten</p></div>
      </div>
      ${contracten.length === 0
        ? `<div class="empty-state"><div class="icon">📑</div><h3>Geen contracten</h3><p>Contracten worden aangemaakt zodra een sollicitatie wordt geaccepteerd.</p></div>`
        : `<div class="card">
             <div class="table-wrap">
               <table>
                 <thead><tr>
                   <th>Opdracht</th>
                   <th>${role==='bedrijf'?'Freelancer':'Bedrijf'}</th>
                   <th>Tarief</th>
                   <th>Start</th>
                   <th>Status</th>
                 </tr></thead>
                 <tbody>
                   ${contracten.map(c=>`<tr>
                     <td style="font-weight:500;">${c.opdracht_titel||'–'}</td>
                     <td>
                       <div style="display:flex;align-items:center;gap:8px;">
                         <div class="avatar avatar-sm" style="background:${c.avatar_color||c.bedrijf_color||'var(--navy)'};">${c.avatar_initials||c.bedrijf_initials||'?'}</div>
                         ${role==='bedrijf' ? `${c.voornaam} ${c.achternaam}` : `${c.bedrijfsnaam||c.bedrijf_voornaam||'–'}`}
                       </div>
                     </td>
                     <td style="font-family:'Syne',sans-serif;font-weight:700;color:var(--orange);">€${c.uurtarief}/u</td>
                     <td>${formatDate(c.startdatum)}</td>
                     <td><span class="badge ${c.status==='actief'?'badge-green':c.status==='voltooid'?'badge-navy':'badge-red'}">${c.status}</span></td>
                   </tr>`).join('')}
                 </tbody>
               </table>
             </div>
           </div>`}
    </div>`;
}

async function renderDashTijdschriften(el, role) {
  const ts = await api.getTijdschriften();
  const contracten = await api.mijnContracten();

  el.innerHTML = `
    <div>
      <div class="page-header">
        <div><h2 class="section-title">Tijdschriften</h2><p class="section-sub">${ts.length} tijdschriften</p></div>
        ${role==='freelancer' && contracten.length > 0 ? `<button class="btn btn-primary" onclick="showNieuwTijdschriftModal(${JSON.stringify(contracten).replace(/"/g,'&quot;')})">+ Uren invoeren</button>` : ''}
      </div>

      ${role==='bedrijf' && ts.some(t=>t.status==='ingediend') ? `
        <div style="background:var(--orange-light);border:1px solid var(--orange);border-radius:10px;padding:14px 18px;margin-bottom:20px;font-size:14px;color:var(--orange);display:flex;justify-content:space-between;align-items:center;">
          <span>⚠️ Je hebt ${ts.filter(t=>t.status==='ingediend').length} tijdschrift(en) die wachten op goedkeuring.</span>
        </div>` : ''}

      ${ts.length === 0
        ? `<div class="empty-state"><div class="icon">🕐</div><h3>Geen tijdschriften</h3><p>${role==='freelancer'?'Dien een tijdschrift in voor je actieve contracten.':'Tijdschriften van freelancers verschijnen hier.'}</p></div>`
        : `<div style="display:flex;flex-direction:column;gap:12px;">
             ${ts.map(t=>`
               <div class="card">
                 <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
                   <div>
                     <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:15px;margin-bottom:4px;">${t.opdracht_titel||'Opdracht'}</div>
                     <div style="font-size:13px;color:var(--muted);display:flex;gap:14px;flex-wrap:wrap;">
                       <span>📅 Week van ${formatDate(t.week_start)}</span>
                       <span>⏱ ${t.uren} uren</span>
                       ${t.uurtarief ? `<span>💰 €${(t.uren * t.uurtarief).toFixed(2)} totaal</span>` : ''}
                       ${role==='bedrijf' && t.voornaam ? `<span>👤 ${t.voornaam} ${t.achternaam}</span>` : ''}
                     </div>
                     ${t.omschrijving ? `<p style="font-size:13px;color:var(--text);margin-top:8px;">${t.omschrijving}</p>` : ''}
                   </div>
                   <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
                     <span class="badge ${t.status==='goedgekeurd'?'badge-green':t.status==='ingediend'?'badge-yellow':'badge-red'}">${t.status}</span>
                     ${role==='bedrijf' && t.status==='ingediend' ? `
                       <div style="display:flex;gap:6px;">
                         <button class="btn btn-success btn-sm" onclick="behandelTijdschrift('${t.id}','goedgekeurd',this)">✓ Goedkeuren</button>
                         <button class="btn btn-danger btn-sm" onclick="behandelTijdschrift('${t.id}','afgewezen',this)">✗ Afwijzen</button>
                       </div>` : ''}
                   </div>
                 </div>
               </div>`).join('')}
           </div>`}
    </div>`;
}

async function behandelTijdschrift(tid, status, btn) {
  btn.disabled = true;
  try {
    await api.updateTijdschrift(tid, status);
    toast(status === 'goedgekeurd' ? 'Tijdschrift goedgekeurd ✓' : 'Tijdschrift afgewezen', status === 'goedgekeurd' ? 'success' : '');
    renderDashboard('tijdschriften');
  } catch(e) { toast(e.message, 'error'); btn.disabled = false; }
}

function showNieuwTijdschriftModal(contracten) {
  openModal(`
    <button class="modal-close" onclick="closeModal()">×</button>
    <div class="modal-title">Uren invoeren</div>
    <p class="modal-sub">Dien een tijdschrift in voor een actief contract.</p>
    <div class="form-group">
      <label>Contract</label>
      <select class="form-control" id="ts-contract">
        ${contracten.filter(c=>c.status==='actief').map(c=>`<option value="${c.id}">${c.opdracht_titel}</option>`).join('')}
      </select>
    </div>
    <div class="form-row">
      <div class="form-group"><label>Week begint op</label><input class="form-control" id="ts-week" type="date" value="${new Date().toISOString().split('T')[0]}" /></div>
      <div class="form-group"><label>Aantal uren</label><input class="form-control" id="ts-uren" type="number" placeholder="40" min="0.5" step="0.5" /></div>
    </div>
    <div class="form-group"><label>Omschrijving werkzaamheden</label><textarea class="form-control" id="ts-omschr" rows="3" placeholder="Wat heb je gedaan deze week?"></textarea></div>
    <button class="btn btn-primary btn-block mt-8" onclick="submitTijdschrift()">Tijdschrift indienen →</button>
  `);
}

async function submitTijdschrift() {
  const data = {
    contract_id: document.getElementById('ts-contract').value,
    week_start: document.getElementById('ts-week').value,
    uren: parseFloat(document.getElementById('ts-uren').value),
    omschrijving: document.getElementById('ts-omschr').value.trim(),
  };
  if (!data.uren || isNaN(data.uren)) { toast('Vul een geldig aantal uren in', 'error'); return; }
  try {
    await api.createTijdschrift(data);
    closeModal();
    toast('Tijdschrift ingediend ✓', 'success');
    renderDashboard('tijdschriften');
  } catch(e) { toast(e.message, 'error'); }
}

async function renderDashBerichten(el) {
  let berichten = [];
  try { berichten = await api.getBerichten(); } catch {}

  el.innerHTML = `
    <div>
      <div class="page-header">
        <div><h2 class="section-title">Berichten</h2><p class="section-sub">${berichten.length} berichten</p></div>
      </div>
      ${berichten.length === 0
        ? `<div class="empty-state"><div class="icon">💬</div><h3>Geen berichten</h3><p>Nog geen berichten ontvangen.</p></div>`
        : `<div style="display:flex;flex-direction:column;gap:10px;">
             ${berichten.map(b=>`
               <div class="card" style="${!b.gelezen?'border-left:3px solid var(--orange);':''}">
                 <div style="display:flex;gap:12px;align-items:flex-start;">
                   <div class="avatar avatar-sm" style="background:${b.avatar_color||'var(--navy)'};">${b.avatar_initials||'?'}</div>
                   <div style="flex:1;">
                     <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                       <span style="font-family:'Syne',sans-serif;font-weight:600;font-size:13px;">${b.voornaam} ${b.achternaam}</span>
                       <span style="font-size:11px;color:var(--muted);">${timeAgo(b.verzonden_op)}</span>
                     </div>
                     <p style="font-size:14px;color:var(--text);line-height:1.5;">${b.inhoud}</p>
                   </div>
                 </div>
               </div>`).join('')}
           </div>`}
    </div>`;
}
