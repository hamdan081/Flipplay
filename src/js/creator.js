const API = window.FlipPlayAPI;
const notice = document.getElementById('notice');
const studioContent = document.getElementById('studio-content');
const form = document.getElementById('media-form');
const save = document.getElementById('save');
const refreshBtn = document.getElementById('refresh');
const list = document.getElementById('media-list');
const statusEl = document.getElementById('list-status');

function msg(text, type = 'error') {
  notice.className = `alert show ${type}`;
  notice.textContent = text;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function esc(v = '') {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function clearFieldErrors() {
  form.querySelectorAll('[data-field-error]').forEach((el) => el.remove());
  form.querySelectorAll('input, select, textarea').forEach((el) => (el.style.borderColor = ''));
}

function showFieldErrors(errors = {}) {
  Object.entries(errors).forEach(([field, messages]) => {
    const input = form.querySelector(`#${field}, [name="${field}"]`);
    const wrap = input?.closest('.field');
    if (input) input.style.borderColor = '#ef4444';
    if (wrap) {
      const div = document.createElement('div');
      div.className = 'errors';
      div.dataset.fieldError = field;
      div.textContent = Array.isArray(messages) ? messages.join(' ') : String(messages);
      wrap.appendChild(div);
    }
  });
}

function resetForm() {
  clearFieldErrors();
  HTMLFormElement.prototype.reset.call(form);
  document.getElementById('media-id').value = '';
  document.getElementById('file_path').value = '';
  document.getElementById('preview-wrap').style.display = 'none';
  document.getElementById('preview').removeAttribute('src');
  save.textContent = 'Simpan Konten';
}

async function guard() {
  if (!API.getToken()) {
    const hadSession = Boolean(API.getUser() || localStorage.getItem('flipplay_role'));
    API.clearSession();
    if (studioContent) studioContent.style.display = 'none';
    sessionStorage.setItem(
      'flipplay_flash',
      hadSession
        ? 'Sesi berakhir atau token tidak valid. Silakan login kembali.'
        : 'Silakan login sebagai creator untuk membuka Creator Studio.'
    );
    location.href = './login.html';
    return false;
  }
  try {
    const r = await API.apiFetch('/auth/me');
    if (r && r.user) {
      API.saveSession(API.getToken(), r.user);
    }
    if (!r.user || r.user.role !== 'creator') {
      msg('Akses ditolak (403). Halaman Creator Studio hanya untuk akun dengan role creator.');
      setTimeout(() => {
        location.href = './index.html';
      }, 1600);
      return false;
    }
    if (studioContent) studioContent.style.display = 'block';
    return true;
  } catch (e) {
    return false;
  }
}

async function load() {
  statusEl.textContent = 'Memuat konten dari database...';
  if (refreshBtn) {
    refreshBtn.disabled = true;
    refreshBtn.textContent = 'Memuat...';
  }
  list.innerHTML = '';
  try {
    const r = await API.apiFetch('/creator/media?per_page=50');
    const items = r.data || [];
    statusEl.textContent = `${items.length} konten ditemukan.`;
    list.innerHTML =
      items
        .map(
          (m) =>
            `<tr><td>${
              m.file_url || m.image_url ? `<img class="thumb" src="${esc(m.file_url || m.image_url)}" alt="cover">` : '—'
            }</td><td><strong>${esc(m.title)}</strong>${
              m.file_url
                ? `<div style="font-size:11px;margin-top:3px"><a href="${esc(m.file_url)}" target="_blank" rel="noopener" style="color:#60a5fa">Lihat file upload ↗</a></div>`
                : ''
            }</td><td>${esc(m.type)}</td><td>${esc(m.release_year || '—')}</td><td><button class="secondary" data-edit="${
              m.id
            }">Edit</button> <button class="secondary" data-delete="${m.id}" style="color:#fca5a5">Hapus</button></td></tr>`
        )
        .join('') || '<tr><td colspan="5">Belum ada konten.</td></tr>';
  } catch (e) {
    statusEl.textContent = e.status === 403 ? `Akses ditolak (403): ${e.message}` : e.message;
  } finally {
    if (refreshBtn) {
      refreshBtn.disabled = false;
      refreshBtn.textContent = 'Muat ulang';
    }
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors();
  save.disabled = true;
  save.textContent = 'Menyimpan...';
  notice.className = 'alert';

  const id = document.getElementById('media-id').value;
  const fd = new FormData();
  fd.append('title', document.getElementById('title').value.trim());
  fd.append('type', document.getElementById('type').value);

  ['genre', 'release_year', 'rating', 'synopsis', 'image_url'].forEach((k) => {
    const v = document.getElementById(k).value.trim();
    if (id || v !== '') {
      fd.append(k, v);
    }
  });

  const file = document.getElementById('file_path').files[0];
  if (file) fd.append('file_path', file);
  if (id) fd.append('_method', 'PATCH');

  try {
    await API.apiFetch(id ? `/creator/media/${id}` : '/creator/media', { method: 'POST', body: fd });
    msg(id ? 'Konten berhasil diperbarui.' : 'Konten berhasil ditambahkan.', 'success');
    resetForm();
    await load();
  } catch (err) {
    if (err.errors && Object.keys(err.errors).length) {
      showFieldErrors(err.errors);
    }
    const details = Object.entries(err.errors || {})
      .map(([k, v]) => `${k}: ${v.join(', ')}`)
      .join(' | ');
    const prefix = err.status === 422 ? 'Validasi gagal (422) — ' : err.status === 403 ? 'Akses ditolak (403) — ' : '';
    msg(prefix + (details || err.message));
  } finally {
    save.disabled = false;
    save.textContent = document.getElementById('media-id').value ? 'Simpan Perubahan' : 'Simpan Konten';
  }
});

list.addEventListener('click', async (e) => {
  const edit = e.target.closest('[data-edit]');
  const del = e.target.closest('[data-delete]');
  if (edit) {
    const origText = edit.textContent;
    edit.disabled = true;
    edit.textContent = 'Memuat...';
    try {
      clearFieldErrors();
      const r = await API.apiFetch(`/creator/media/${edit.dataset.edit}`);
      const m = r.data || r;
      document.getElementById('media-id').value = m.id;
      ['title', 'type', 'genre', 'release_year', 'rating', 'synopsis', 'image_url'].forEach((k) => {
        document.getElementById(k).value = m[k] ?? '';
      });
      document.getElementById('file_path').value = '';
      const cover = m.file_url || m.image_url;
      if (cover) {
        document.getElementById('preview').src = cover;
        document.getElementById('preview-wrap').style.display = 'block';
      } else {
        document.getElementById('preview-wrap').style.display = 'none';
      }
      save.textContent = 'Simpan Perubahan';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      msg(err.message);
    } finally {
      edit.disabled = false;
      edit.textContent = origText;
    }
  }
  if (del && confirm('Yakin ingin menghapus konten ini?')) {
    del.disabled = true;
    del.textContent = 'Menghapus...';
    try {
      await API.apiFetch(`/creator/media/${del.dataset.delete}`, { method: 'DELETE' });
      if (String(document.getElementById('media-id').value) === String(del.dataset.delete)) {
        resetForm();
      }
      msg('Konten berhasil dihapus.', 'success');
      await load();
    } catch (err) {
      del.disabled = false;
      del.textContent = 'Hapus';
      msg(err.message);
    }
  }
});

refreshBtn?.addEventListener('click', load);
document.getElementById('reset-btn')?.addEventListener('click', resetForm);
document.getElementById('file_path').addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (!f) return;
  document.getElementById('preview').src = URL.createObjectURL(f);
  document.getElementById('preview-wrap').style.display = 'block';
});

document.getElementById('logout').addEventListener('click', async () => {
  const btn = document.getElementById('logout');
  btn.disabled = true;
  btn.textContent = 'Keluar...';
  try {
    await API.apiFetch('/auth/logout', { method: 'POST' });
  } catch {}
  API.clearSession();
  location.href = './index.html';
});

window.addEventListener('pageshow', (e) => {
  if (e.persisted || !API.getToken()) {
    guard();
  }
});

(async () => {
  if (await guard()) await load();
})();
