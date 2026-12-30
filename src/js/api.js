/* Seluruh komunikasi frontend ke Laravel dipusatkan melalui apiFetch. */
(function () {
  const API = window.FLIPPLAY_CONFIG.API_BASE_URL.replace(/\/$/, '');
  const TOKEN_KEY = 'flipplay_token';
  const USER_KEY = 'flipplay_user';
  const ROLE_KEY = 'flipplay_role';
  const getToken = () => localStorage.getItem(TOKEN_KEY);
  const getUser = () => { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; } };
  const saveSession = (token, user) => { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(USER_KEY, JSON.stringify(user)); if (user?.role) localStorage.setItem(ROLE_KEY, user.role); };
  const clearSession = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); localStorage.removeItem(ROLE_KEY); };
  async function apiFetch(endpoint, options = {}) {
    const headers = new Headers(options.headers || {});
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const isForm = options.body instanceof FormData;
    if (options.body && !isForm && typeof options.body !== 'string') {
      headers.set('Content-Type', 'application/json'); options.body = JSON.stringify(options.body);
    }
    if (options.json && !isForm) { headers.set('Content-Type', 'application/json'); options.body = JSON.stringify(options.json); }
    const response = await fetch(`${API}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, { ...options, headers });
    const raw = await response.text(); let payload = {};
    try { payload = raw ? JSON.parse(raw) : {}; } catch { payload = { message: raw || 'Respons server tidak dapat dibaca.' }; }
    if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/register')) {
      clearSession();
      if (!location.pathname.endsWith('/login.html')) {
        sessionStorage.setItem('flipplay_flash', 'Sesi berakhir atau token tidak valid. Silakan login kembali.');
        location.href = './login.html';
      }
    }
    if (!response.ok) { const error = new Error(payload.message || `Request gagal (${response.status})`); error.status = response.status; error.errors = payload.errors || {}; error.payload = payload; throw error; }
    return payload;
  }
  window.FlipPlayAPI = { API, apiFetch, getToken, getUser, saveSession, clearSession, TOKEN_KEY, USER_KEY };
})();
