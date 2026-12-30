(function () {
  const A = window.FlipPlayAPI;
  if (!A) return;

  const login = document.getElementById('login-link');
  const register = document.getElementById('register-link');
  const name = document.getElementById('account-name');
  const creator = document.getElementById('creator-link');
  const logout = document.getElementById('logout-button');

  const mLogin = document.getElementById('mobile-login-link');
  const mRegister = document.getElementById('mobile-register-link');
  const mName = document.getElementById('mobile-account-name');
  const mCreator = document.getElementById('mobile-creator-link');
  const mLogout = document.getElementById('mobile-logout-button');

  function applyAuthUI(user) {
    if (user && A.getToken()) {
      login?.classList.add('hidden');
      register?.classList.add('hidden');
      mLogin?.classList.add('hidden');
      mRegister?.classList.add('hidden');

      name?.classList.remove('hidden');
      logout?.classList.remove('hidden');
      mName?.classList.remove('hidden');
      mLogout?.classList.remove('hidden');

      const greeting = `Halo, ${user.name || user.email}`;
      if (name) name.textContent = greeting;
      if (mName) mName.textContent = `${greeting} (${user.role || 'user'})`;

      if (user.role === 'creator') {
        creator?.classList.remove('hidden');
        mCreator?.classList.remove('hidden');
      } else {
        creator?.classList.add('hidden');
        mCreator?.classList.add('hidden');
      }
    } else {
      login?.classList.remove('hidden');
      register?.classList.remove('hidden');
      mLogin?.classList.remove('hidden');
      mRegister?.classList.remove('hidden');

      name?.classList.add('hidden');
      logout?.classList.add('hidden');
      creator?.classList.add('hidden');
      mName?.classList.add('hidden');
      mLogout?.classList.add('hidden');
      mCreator?.classList.add('hidden');
    }
  }

  // Bersihkan sisa data user bila token sudah dihapus dari Local Storage
  if (!A.getToken() && A.getUser()) {
    A.clearSession();
  }

  applyAuthUI(A.getUser());

  // Sinkronkan profil & role dari backend apabila memiliki token aktif
  if (A.getToken()) {
    A.apiFetch('/auth/me')
      .then((res) => {
        if (res && res.user) {
          A.saveSession(A.getToken(), res.user);
          applyAuthUI(res.user);
        }
      })
      .catch(() => {
        applyAuthUI(null);
      });
  }

  async function handleLogout(btn) {
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Keluar...';
    }
    try {
      await A.apiFetch('/auth/logout', { method: 'POST' });
    } catch (e) {
      console.warn('Logout server:', e.message);
    }
    A.clearSession();
    location.reload();
  }

  logout?.addEventListener('click', () => handleLogout(logout));
  mLogout?.addEventListener('click', () => handleLogout(mLogout));

  const grid = document.getElementById('api-catalog-grid');
  const status = document.getElementById('api-catalog-status');
  const refreshBtn = document.getElementById('refresh-api-catalog');
  if (!grid || !status) return;

  function esc(v = '') {
    return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  let catalogItems = [];

  function openApiMediaModal(item) {
    const modal = document.getElementById('anime-modal');
    const modalContainer = document.getElementById('modal-container');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    if (!modal || !modalBody) return;

    const image = item.file_url || item.image_url || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500';
    modalTitle.textContent = item.title || 'Detail Konten';
    modalBody.innerHTML = `
      <div class="flex flex-col sm:flex-row gap-5 items-start">
        <img src="${esc(image)}" alt="${esc(item.title)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500';" class="w-32 sm:w-40 rounded-xl shadow-lg border border-gray-700 object-cover shrink-0">
        <div class="space-y-2.5 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/20 text-red-300 border border-red-500/30 uppercase">${esc(item.type)}</span>
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-black">★ ${esc(item.rating || '-')}/10</span>
            <span class="text-xs text-gray-400">${esc(item.release_year || 'Tahun tidak tersedia')}</span>
          </div>
          <h4 class="text-lg font-bold text-white">${esc(item.title)}</h4>
          <p class="text-xs text-blue-400 font-semibold">${esc(item.genre || 'Genre belum diisi')}</p>
          <p class="text-xs sm:text-sm text-gray-300 leading-relaxed pt-2">${esc(item.synopsis || 'Sinopsis belum tersedia.')}</p>
          <div class="pt-2 text-[11px] text-gray-400 border-t border-gray-700/60 space-y-1">
            <div>Sumber Data: <strong>Laravel REST API (flipplay_db)</strong></div>
            ${item.file_url ? `<div class="break-all">Cover Upload URL: <a href="${esc(item.file_url)}" target="_blank" rel="noopener" class="text-blue-400 underline">${esc(item.file_url)}</a></div>` : ''}
          </div>
        </div>
      </div>
    `;
    modal.classList.remove('hidden');
    setTimeout(() => {
      if (modalContainer) {
        modalContainer.classList.remove('scale-95', 'opacity-0');
        modalContainer.classList.add('scale-100', 'opacity-100');
      }
    }, 10);
  }

  async function loadCatalog() {
    status.textContent = 'Memuat katalog dari database...';
    if (refreshBtn) refreshBtn.disabled = true;
    grid.innerHTML = '';
    try {
      const result = await A.apiFetch('/media?per_page=50');
      catalogItems = result.data || [];
      status.textContent = catalogItems.length
        ? `${catalogItems.length} konten ditampilkan dari Laravel API.`
        : 'Belum ada konten di database. Creator dapat menambahkan konten melalui Creator Studio.';

      grid.innerHTML = catalogItems
        .map((m) => {
          const image = m.file_url || m.image_url || 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500';
          return `<article data-api-id="${m.id}" class="bg-[#111827] border border-gray-800 rounded-2xl overflow-hidden hover:border-red-500/50 transition cursor-pointer flex flex-col"><img src="${esc(image)}" alt="${esc(m.title)}" class="w-full aspect-[3/4] object-cover" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1578632767115-351597cf2477?w=500'"><div class="p-3 flex-1 flex flex-col"><span class="text-[10px] uppercase tracking-wider text-red-400 font-bold">${esc(m.type)}</span><h3 class="font-bold text-white text-sm mt-1 line-clamp-2">${esc(m.title)}</h3><p class="text-xs text-gray-400 mt-1">${esc(m.release_year || 'Tahun -')} · ★ ${esc(m.rating || '-')}</p><p class="text-xs text-gray-400 mt-2 line-clamp-2">${esc(m.synopsis || '')}</p></div></article>`;
        })
        .join('');
    } catch (e) {
      status.textContent = `Katalog API belum dapat dimuat: ${e.message}. Pastikan backend Laravel aktif.`;
    } finally {
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-api-id]');
    if (!card) return;
    const item = catalogItems.find((x) => String(x.id) === String(card.dataset.apiId));
    if (item) openApiMediaModal(item);
  });

  refreshBtn?.addEventListener('click', loadCatalog);
  loadCatalog();
})();
