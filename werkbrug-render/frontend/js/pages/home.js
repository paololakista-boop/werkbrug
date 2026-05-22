async function renderHome() {
  // Fetch some live opdrachten for the hero preview
  let recentOpdrachten = [];
  try { recentOpdrachten = await api.getOpdrachten({ status: 'open' }); } catch {}

  const heroCards = recentOpdrachten.slice(0, 3).map(o => {
    const skills = Array.isArray(o.skills) ? o.skills.slice(0,2) : [];
    return `
      <div class="mission-card" onclick="navigate('opdracht-detail','${o.id}')" style="background:#fff;border-radius:12px;padding:16px 18px;margin-bottom:10px;display:flex;align-items:center;gap:14px;cursor:pointer;transition:transform .2s;" onmouseenter="this.style.transform='translateY(-2px)'" onmouseleave="this.style.transform=''">
        <div style="width:40px;height:40px;border-radius:10px;background:var(--orange-light);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">${catIcon(o.categorie)}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:13px;color:var(--navy);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${o.titel}</div>
          <div style="font-size:11px;color:var(--muted);margin-top:2px;">${o.bedrijfsnaam || o.bedrijf_voornaam} · ${o.duur || 'Flex'} · Remote</div>
          <div style="display:flex;gap:4px;margin-top:5px;">${skills.map(s=>`<span style="background:#E8EDF5;color:var(--navy-mid);font-size:10px;padding:2px 7px;border-radius:100px;">${s}</span>`).join('')}</div>
        </div>
        <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:14px;color:var(--orange);white-space:nowrap;">€${o.budget_min || '?'}/u</div>
      </div>`;
  }).join('') || `<div style="color:rgba(255,255,255,.5);text-align:center;padding:20px 0;font-size:14px;">Opdrachten laden...</div>`;

  document.getElementById('app').innerHTML = `
    <!-- HERO -->
    <section class="hero">
      <div class="hero-inner">
        <div>
          <div class="hero-badge"><div class="hero-dot"></div>Dé Nederlandstalige outsourcing marktplaats</div>
          <h1>Slim uitbesteden,<br><span>wereldwijd</span><br>freelancen.</h1>
          <p>WerkBrug verbindt Nederlandse en Belgische bedrijven met toptalent buiten de Benelux. Bespaar kosten, behoud kwaliteit, werk transparant samen — volledig in het Nederlands.</p>
          <div class="hero-cta">
            <button class="btn btn-primary btn-lg" onclick="${auth.isLoggedIn() ? "navigate('opdrachten')" : 'showRegisterModal()'}">
              ${auth.isLoggedIn() ? 'Bekijk opdrachten →' : 'Gratis starten →'}
            </button>
            <button class="btn btn-lg" style="background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2);" onclick="navigate('hoe-het-werkt')">Hoe het werkt</button>
          </div>
          <div class="hero-stats">
            <div><div class="hero-stat-num">2.400+</div><div class="hero-stat-label">Freelancers actief</div></div>
            <div><div class="hero-stat-num">340+</div><div class="hero-stat-label">Bedrijven aangesloten</div></div>
            <div><div class="hero-stat-num">48u</div><div class="hero-stat-label">Gem. eerste match</div></div>
          </div>
        </div>
        <div class="hero-panel-right">
          <div style="background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:24px;backdrop-filter:blur(8px);">
            <div style="font-size:11px;font-weight:500;text-transform:uppercase;letter-spacing:1px;color:rgba(255,255,255,.4);margin-bottom:14px;">🔴 Live opdrachten</div>
            ${heroCards}
          </div>
          <div style="position:relative;margin-top:-10px;margin-right:-16px;">
            <div style="background:#fff;border-radius:14px;padding:14px 18px;box-shadow:0 20px 50px rgba(13,31,60,.25);display:flex;align-items:center;gap:12px;float:right;">
              <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#E8500A,#F28040);display:flex;align-items:center;justify-content:center;font-family:'Syne',sans-serif;font-weight:700;font-size:13px;color:#fff;">LK</div>
              <div>
                <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:12px;color:var(--navy);">Luka K. heeft gematcht</div>
                <div style="font-size:11px;color:var(--muted);">React Developer · Georgië 🇬🇪</div>
              </div>
              <div style="width:20px;height:20px;background:#e8f5ec;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;color:#2A9E4F;font-weight:700;margin-left:4px;">✓</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TRUST BAR -->
    <div style="background:var(--sand);padding:16px 40px;border-bottom:1px solid var(--border);">
      <div style="max-width:1200px;margin:0 auto;display:flex;align-items:center;gap:32px;flex-wrap:wrap;justify-content:space-between;">
        <span style="font-size:13px;color:var(--muted);">Vertrouwd door:</span>
        <div style="display:flex;gap:32px;flex-wrap:wrap;">
          ${['NEXWELL','BUILDCO','DATAFORM','VELOCITA','ORBICA'].map(n=>`<span style="font-family:'Syne',sans-serif;font-weight:700;font-size:14px;color:rgba(13,31,60,.25);">${n}</span>`).join('')}
        </div>
      </div>
    </div>

    <!-- HOW IT WORKS -->
    <section id="hoe-het-werkt" style="padding:80px 40px;background:#fff;">
      <div style="max-width:1200px;margin:0 auto;">
        <div style="font-size:12px;font-weight:500;text-transform:uppercase;letter-spacing:2px;color:var(--orange);margin-bottom:12px;">Werkwijze</div>
        <h2 style="font-size:40px;font-weight:800;letter-spacing:-1px;color:var(--navy);margin-bottom:14px;">Van opdracht tot betaling<br>in 4 stappen</h2>
        <p style="font-size:16px;color:var(--muted);max-width:520px;margin-bottom:48px;line-height:1.65;">Geen gedoe, geen taalbarrières. WerkBrug regelt alles centraal — veilig, transparant, Nederlandstalig.</p>
        <div class="grid-4">
          ${[
            {n:'01',icon:'📋',t:'Publiceer je opdracht',d:'Omschrijf project, budget en profiel. In minuten online, direct zichtbaar voor ons wereldwijde talentnetwerk.'},
            {n:'02',icon:'🎯',t:'Ontvang matches',d:'Ons algoritme koppelt je aan gescreende freelancers passend bij sector, taal en werkwijze. Gem. binnen 48 uur.'},
            {n:'03',icon:'🤝',t:'Samen aan de slag',d:'Contracteer via het platform, werk samen via geïntegreerde tools, keur tijdschriften goed en volg voortgang live.'},
            {n:'04',icon:'💸',t:'Automatische betaling',d:'Goedgekeurde uren = automatische factuur en uitbetaling. Correct, snel, altijd GDPR-compliant.'},
          ].map(s=>`
            <div class="card card-clickable" style="padding:28px 24px;">
              <div style="background:var(--orange-light);color:var(--orange);font-family:'Syne',sans-serif;font-weight:800;font-size:12px;width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;margin-bottom:16px;">${s.n}</div>
              <div style="font-size:26px;margin-bottom:12px;">${s.icon}</div>
              <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:16px;color:var(--navy);margin-bottom:8px;">${s.t}</div>
              <p style="font-size:13px;color:var(--muted);line-height:1.6;">${s.d}</p>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- FOR WHO -->
    <section style="padding:80px 40px;background:var(--navy);">
      <div style="max-width:1200px;margin:0 auto;">
        <div style="font-size:12px;font-weight:500;text-transform:uppercase;letter-spacing:2px;color:var(--orange-mid);margin-bottom:12px;">Voor wie</div>
        <h2 style="font-size:40px;font-weight:800;letter-spacing:-1px;color:#fff;margin-bottom:48px;">WerkBrug werkt voor iedereen</h2>
        <div class="grid-2" style="gap:32px;">
          <div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:32px;">
            <div style="font-size:28px;margin-bottom:14px;">🏢</div>
            <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:22px;color:#fff;margin-bottom:12px;">Bedrijven</h3>
            <p style="color:rgba(255,255,255,.6);font-size:14px;line-height:1.65;margin-bottom:20px;">Bespaar tot 60% op operationele kosten door slim uit te besteden aan toptalent in opkomende markten — met volledige transparantie en GDPR-compliance.</p>
            <ul style="list-style:none;display:flex;flex-direction:column;gap:10px;margin-bottom:24px;">
              ${['Getalenteerde professionals in Georgië, Polen, Marokko & meer','Volledig compliant: contracten, GDPR en betalingen via het platform','Nederlandstalige communicatie en ondersteuning','Schaal op of af zonder vaste loonkosten'].map(b=>`
                <li style="display:flex;gap:10px;font-size:14px;color:rgba(255,255,255,.75);">
                  <span style="width:20px;height:20px;background:rgba(232,80,10,.2);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--orange-mid);flex-shrink:0;margin-top:1px;">✓</span>${b}
                </li>`).join('')}
            </ul>
            <button class="btn btn-primary" onclick="${auth.isLoggedIn() ? "navigate('opdrachten-nieuw')" : 'showRegisterModal()'}">Opdracht plaatsen →</button>
          </div>
          <div style="background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:32px;">
            <div style="font-size:28px;margin-bottom:14px;">💼</div>
            <h3 style="font-family:'Syne',sans-serif;font-weight:700;font-size:22px;color:#fff;margin-bottom:12px;">Freelancers</h3>
            <p style="color:rgba(255,255,255,.6);font-size:14px;line-height:1.65;margin-bottom:20px;">Werk voor Nederlandse en Belgische bedrijven vanuit elk land ter wereld. Geen bemiddelaar, geen taalbarrière — jij behoudt een eerlijk tarief.</p>
            <ul style="list-style:none;display:flex;flex-direction:column;gap:10px;margin-bottom:24px;">
              ${['Geen vestigingsplicht in Nederland of België','Direct contact met opdrachtgevers, zonder tussenpersoon','Gratis registratie, wij verdienen pas als jij verdient','Snelle uitbetaling via geïntegreerde internationale facturatie'].map(b=>`
                <li style="display:flex;gap:10px;font-size:14px;color:rgba(255,255,255,.75);">
                  <span style="width:20px;height:20px;background:rgba(232,80,10,.2);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--orange-mid);flex-shrink:0;margin-top:1px;">✓</span>${b}
                </li>`).join('')}
            </ul>
            <button class="btn btn-primary" onclick="${auth.isLoggedIn() ? "navigate('opdrachten')" : 'showRegisterModal()'}">Profiel aanmaken →</button>
          </div>
        </div>
      </div>
    </section>

    <!-- FEATURES -->
    <section style="padding:80px 40px;background:#fff;">
      <div style="max-width:1200px;margin:0 auto;">
        <div style="font-size:12px;font-weight:500;text-transform:uppercase;letter-spacing:2px;color:var(--orange);margin-bottom:12px;">Platform functies</div>
        <h2 style="font-size:40px;font-weight:800;letter-spacing:-1px;color:var(--navy);margin-bottom:48px;">Alles op één plek</h2>
        <div class="grid-3">
          ${[
            {i:'🤖',t:'AI-gebaseerde matching',d:'Ons algoritme koppelt projectvereisten aan profielen op basis van vaardigheden, ervaring, tijdzone en beschikbaarheid.'},
            {i:'📄',t:'Slimme contracten',d:'Nederlandstalige standaardcontracten geconfigureerd voor grensoverschrijdend werk. Juridisch correct, direct inzetbaar.'},
            {i:'🕐',t:'Tijdschriften & Goedkeuring',d:'Freelancers registreren uren via app of web. Jij keurt ze goed met één klik. Automatische verwerking naar factuur.'},
            {i:'💳',t:'Geïntegreerde betalingen',d:'Internationale betalingen. Snelle uitbetaling voor freelancers, gecentraliseerde factuurstroom voor bedrijven.'},
            {i:'📈',t:'Real-time dashboard',d:'Overzicht van lopende opdrachten, budgetverbruik, teamperformance en openstaande betalingen op één scherm.'},
            {i:'🛡️',t:'GDPR-compliant',d:'Alle data opgeslagen in de EU. Volledige GDPR-naleving inclusief verwerkersovereenkomsten voor alle partijen.'},
          ].map(f=>`
            <div class="card" style="padding:28px;">
              <div style="font-size:28px;margin-bottom:14px;">${f.i}</div>
              <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:16px;color:var(--navy);margin-bottom:8px;">${f.t}</div>
              <p style="font-size:13px;color:var(--muted);line-height:1.65;">${f.d}</p>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section style="background:var(--orange);padding:80px 40px;">
      <div style="max-width:700px;margin:0 auto;text-align:center;">
        <h2 style="font-size:44px;font-weight:800;color:#fff;letter-spacing:-1.5px;line-height:1.1;margin-bottom:16px;">Klaar om de brug te slaan?</h2>
        <p style="font-size:17px;color:rgba(255,255,255,.8);font-weight:300;margin-bottom:36px;line-height:1.65;">Registreer gratis en ontdek hoe WerkBrug uw bedrijf helpt met slimmer uitbesteden — of hoe u als freelancer toegang krijgt tot de Nederlandse markt, overal ter wereld.</p>
        <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;">
          <button class="btn btn-lg" style="background:#fff;color:var(--orange);font-weight:600;" onclick="${auth.isLoggedIn() ? "navigate('dashboard')" : 'showRegisterModal()'}">${auth.isLoggedIn() ? 'Naar dashboard' : 'Gratis registreren'}</button>
          <button class="btn btn-lg" style="background:transparent;color:#fff;border:2px solid rgba(255,255,255,.45);" onclick="document.getElementById('hoe-het-werkt').scrollIntoView({behavior:'smooth'})">Meer informatie</button>
        </div>
      </div>
    </section>

    <!-- FOOTER -->
    <footer style="background:var(--navy);padding:50px 40px 28px;">
      <div style="max-width:1200px;margin:0 auto;">
        <div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:48px;padding-bottom:40px;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:28px;">
          <div>
            <div class="logo" style="margin-bottom:12px;">
              <div class="logo-icon">W</div>WerkBrug
            </div>
            <p style="font-size:13px;color:rgba(255,255,255,.4);line-height:1.7;max-width:260px;">Dé Nederlandstalige marktplaats voor bedrijven die slim willen uitbesteden en freelancers die grenzeloos willen werken.</p>
          </div>
          ${[
            {t:'Platform',links:['Opdrachten','Freelancers','Hoe het werkt','Prijzen']},
            {t:'Bedrijf',links:['Over WerkBrug','Blog','Vacatures','Contact']},
            {t:'Support',links:['FAQ','Helpcentrum','GDPR & Privacy','Status']},
          ].map(col=>`
            <div>
              <div style="font-family:'Syne',sans-serif;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:rgba(255,255,255,.6);margin-bottom:16px;">${col.t}</div>
              <ul style="list-style:none;display:flex;flex-direction:column;gap:9px;">
                ${col.links.map(l=>`<li><a href="#" style="color:rgba(255,255,255,.4);font-size:13px;text-decoration:none;" onmouseover="this.style.color='rgba(255,255,255,.8)'" onmouseout="this.style.color='rgba(255,255,255,.4)'">${l}</a></li>`).join('')}
              </ul>
            </div>`).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,.25);flex-wrap:wrap;gap:10px;">
          <span>© 2025 WerkBrug B.V. · KvK 12345678 · Amsterdam</span>
          <div style="display:flex;gap:18px;">
            <a href="#" style="color:rgba(255,255,255,.25);text-decoration:none;">Privacybeleid</a>
            <a href="#" style="color:rgba(255,255,255,.25);text-decoration:none;">Gebruiksvoorwaarden</a>
          </div>
        </div>
      </div>
    </footer>
  `;
}
