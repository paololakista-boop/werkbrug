const API_BASE = '/api';

const api = {
  _token: () => localStorage.getItem('wb_token'),

  _headers() {
    const h = { 'Content-Type': 'application/json' };
    const t = this._token();
    if (t) h['Authorization'] = `Bearer ${t}`;
    return h;
  },

  async _fetch(method, path, body) {
    const opts = { method, headers: this._headers() };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(API_BASE + path, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },

  get: (path) => api._fetch('GET', path),
  post: (path, body) => api._fetch('POST', path, body),
  patch: (path, body) => api._fetch('PATCH', path, body),
  delete: (path) => api._fetch('DELETE', path),

  // Auth
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),

  // Users
  getUser: (id) => api.get(`/users/${id}`),
  updateUser: (id, data) => api.patch(`/users/${id}`, data),
  getFreelancers: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(`/freelancers${q ? '?' + q : ''}`);
  },

  // Opdrachten
  getOpdrachten: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(`/opdrachten${q ? '?' + q : ''}`);
  },
  getOpdracht: (id) => api.get(`/opdrachten/${id}`),
  createOpdracht: (data) => api.post('/opdrachten', data),
  updateOpdracht: (id, data) => api.patch(`/opdrachten/${id}`, data),
  mijnOpdrachten: () => api.get('/mijn/opdrachten'),

  // Sollicitaties
  getSollicitaties: (opdracht_id) => api.get(`/opdrachten/${opdracht_id}/sollicitaties`),
  solliciteer: (opdracht_id, data) => api.post(`/opdrachten/${opdracht_id}/solliciteer`, data),
  updateSollicitatie: (id, status) => api.patch(`/sollicitaties/${id}`, { status }),

  // Contracten
  mijnContracten: () => api.get('/mijn/contracten'),

  // Tijdschriften
  getTijdschriften: () => api.get('/tijdschriften'),
  createTijdschrift: (data) => api.post('/tijdschriften', data),
  updateTijdschrift: (id, status) => api.patch(`/tijdschriften/${id}`, { status }),

  // Berichten
  getBerichten: () => api.get('/berichten'),
  stuurBericht: (data) => api.post('/berichten', data),
  getOngelezen: () => api.get('/berichten/ongelezen'),

  // Dashboard
  getDashboardStats: () => api.get('/dashboard/stats'),

  // Beoordelingen
  createBeoordeling: (data) => api.post('/beoordelingen', data),
};
