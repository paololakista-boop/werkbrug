const auth = {
  user: null,

  isLoggedIn() { return !!localStorage.getItem('wb_token'); },
  getRole() { return localStorage.getItem('wb_role'); },
  getUserId() { return localStorage.getItem('wb_uid'); },

  async load() {
    if (!this.isLoggedIn()) return null;
    try {
      this.user = await api.me();
      return this.user;
    } catch {
      this.logout();
      return null;
    }
  },

  save(token, uid, role) {
    localStorage.setItem('wb_token', token);
    localStorage.setItem('wb_uid', uid);
    localStorage.setItem('wb_role', role);
  },

  logout() {
    localStorage.removeItem('wb_token');
    localStorage.removeItem('wb_uid');
    localStorage.removeItem('wb_role');
    this.user = null;
    navigate('home');
    renderNav();
  }
};

function showLoginModal() {
  openModal(`
    <button class="modal-close" onclick="closeModal()">×</button>
    <div class="modal-title">Inloggen</div>
    <p class="modal-sub">Welkom terug bij WerkBrug</p>
    <div id="login-error" style="display:none;background:#fff0f0;color:#c0392b;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:16px;"></div>
    <div class="form-group">
      <label>E-mailadres</label>
      <input class="form-control" id="login-email" type="email" placeholder="jouw@email.nl" />
    </div>
    <div class="form-group">
      <label>Wachtwoord</label>
      <input class="form-control" id="login-pw" type="password" placeholder="••••••••" onkeydown="if(event.key==='Enter')doLogin()" />
    </div>
    <button class="btn btn-primary btn-block btn-lg mt-16" onclick="doLogin()">Inloggen</button>
    <div class="divider"></div>
    <p style="text-align:center;font-size:14px;color:var(--muted)">Nog geen account? <a href="#" onclick="showRegisterModal()">Registreer gratis</a></p>
    <div style="margin-top:20px;background:var(--cream);border-radius:10px;padding:14px;font-size:13px;color:var(--muted);">
      <strong style="color:var(--text);">Demo accounts:</strong><br>
      🏢 jan@techbouw.nl / Demo1234! (bedrijf)<br>
      💼 luka@gmail.com / Demo1234! (freelancer)
    </div>
  `);
}

async function doLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pw = document.getElementById('login-pw').value;
  const errEl = document.getElementById('login-error');
  errEl.style.display = 'none';
  if (!email || !pw) { errEl.textContent = 'Vul alle velden in.'; errEl.style.display = 'block'; return; }
  try {
    const res = await api.login(email, pw);
    auth.save(res.token, res.user_id, res.role);
    auth.user = await api.me();
    closeModal();
    renderNav();
    toast('Welkom terug! 👋', 'success');
    navigate('dashboard');
  } catch(e) {
    errEl.textContent = e.message;
    errEl.style.display = 'block';
  }
}

function showRegisterModal() {
  openModal(`
    <button class="modal-close" onclick="closeModal()">×</button>
    <div class="modal-title">Account aanmaken</div>
    <p class="modal-sub">Gratis starten als bedrijf of freelancer</p>
    <div id="reg-error" style="display:none;background:#fff0f0;color:#c0392b;padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:16px;"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:20px;">
      <div class="role-opt selected" id="role-bedrijf" onclick="selectRegRole('bedrijf')" style="border:1.5px solid var(--orange);border-radius:10px;padding:14px;cursor:pointer;background:var(--orange-light);">
        <div style="font-size:20px;margin-bottom:6px;">🏢</div>
        <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:13px;color:var(--navy);">Bedrijf</div>
        <div style="font-size:11px;color:var(--muted);">Ik wil uitbesteden</div>
      </div>
      <div class="role-opt" id="role-freelancer" onclick="selectRegRole('freelancer')" style="border:1.5px solid var(--border);border-radius:10px;padding:14px;cursor:pointer;">
        <div style="font-size:20px;margin-bottom:6px;">💼</div>
        <div style="font-family:'Syne',sans-serif;font-weight:600;font-size:13px;color:var(--navy);">Freelancer</div>
        <div style="font-size:11px;color:var(--muted);">Ik zoek opdrachten</div>
      </div>
    </div>
    <input type="hidden" id="reg-role" value="bedrijf" />
    <div class="form-row">
      <div class="form-group"><label>Voornaam</label><input class="form-control" id="reg-fname" placeholder="Jan" /></div>
      <div class="form-group"><label>Achternaam</label><input class="form-control" id="reg-lname" placeholder="Jansen" /></div>
    </div>
    <div class="form-group" id="reg-company-wrap">
      <label>Bedrijfsnaam</label>
      <input class="form-control" id="reg-company" placeholder="Jansen BV" />
    </div>
    <div class="form-group">
      <label>E-mailadres</label>
      <input class="form-control" id="reg-email" type="email" placeholder="jan@bedrijf.nl" />
    </div>
    <div class="form-group">
      <label>Wachtwoord</label>
      <input class="form-control" id="reg-pw" type="password" placeholder="Minimaal 8 tekens" />
    </div>
    <div class="form-group">
      <label>Land</label>
      <select class="form-control" id="reg-land">
        <option value="">Selecteer land</option>
        <option>Nederland</option><option>België</option><option>Georgië</option>
        <option>Polen</option><option>Marokko</option><option>Colombia</option>
        <option>Oekraïne</option><option>Roemenië</option><option>Indonesië</option><option>Anders</option>
      </select>
    </div>
    <button class="btn btn-primary btn-block btn-lg mt-8" onclick="doRegister()">Account aanmaken →</button>
    <p style="text-align:center;font-size:12px;color:var(--muted);margin-top:12px;">
      Al een account? <a href="#" onclick="showLoginModal()">Inloggen</a>
    </p>
  `);
}

function selectRegRole(role) {
  document.getElementById('reg-role').value = role;
  ['bedrijf','freelancer'].forEach(r => {
    const el = document.getElementById(`role-${r}`);
    if (r === role) {
      el.style.border = '1.5px solid var(--orange)';
      el.style.background = 'var(--orange-light)';
    } else {
      el.style.border = '1.5px solid var(--border)';
      el.style.background = '';
    }
  });
  const wrap = document.getElementById('reg-company-wrap');
  if (wrap) wrap.style.display = role === 'bedrijf' ? '' : 'none';
}

async function doRegister() {
  const errEl = document.getElementById('reg-error');
  errEl.style.display = 'none';
  const data = {
    role: document.getElementById('reg-role').value,
    voornaam: document.getElementById('reg-fname').value.trim(),
    achternaam: document.getElementById('reg-lname').value.trim(),
    email: document.getElementById('reg-email').value.trim(),
    password: document.getElementById('reg-pw').value,
    land: document.getElementById('reg-land').value,
    bedrijfsnaam: document.getElementById('reg-company')?.value.trim() || '',
  };
  if (!data.voornaam || !data.email || !data.password || !data.land) {
    errEl.textContent = 'Vul alle verplichte velden in.';
    errEl.style.display = 'block'; return;
  }
  if (data.password.length < 8) {
    errEl.textContent = 'Wachtwoord moet minimaal 8 tekens bevatten.';
    errEl.style.display = 'block'; return;
  }
  try {
    const res = await api.register(data);
    auth.save(res.token, res.user_id, res.role);
    auth.user = await api.me();
    closeModal();
    renderNav();
    toast('Account aangemaakt! Welkom bij WerkBrug 🎉', 'success');
    navigate('dashboard');
  } catch(e) {
    errEl.textContent = e.message;
    errEl.style.display = 'block';
  }
}
