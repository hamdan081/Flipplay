const API = window.FlipPlayAPI;
const form = document.getElementById('login-form');
const alertBox = document.getElementById('flash');
const submit = document.getElementById('submit');

function show(message, type = 'error') {
  alertBox.className = `alert show ${type}`;
  alertBox.textContent = message;
}

function clearFieldErrors() {
  form.querySelectorAll('[data-field-error]').forEach((el) => el.remove());
  form.querySelectorAll('input').forEach((el) => (el.style.borderColor = ''));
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

const flash = sessionStorage.getItem('flipplay_flash');
if (flash) {
  show(flash);
  sessionStorage.removeItem('flipplay_flash');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors();
  submit.disabled = true;
  submit.textContent = 'Memproses login...';
  alertBox.className = 'alert';

  try {
    const data = await API.apiFetch('/auth/login', {
      method: 'POST',
      json: { email: form.email.value.trim(), password: form.password.value },
    });
    API.saveSession(data.token, data.user);
    location.href = './index.html';
  } catch (err) {
    if (err.errors && Object.keys(err.errors).length) {
      showFieldErrors(err.errors);
      const details = Object.entries(err.errors)
        .map(([k, v]) => `${k}: ${v.join(', ')}`)
        .join(' | ');
      show(`Validasi gagal (422) — ${details}`);
    } else {
      show(err.status === 401 ? 'Email atau password tidak sesuai.' : err.message);
    }
  } finally {
    submit.disabled = false;
    submit.textContent = 'Masuk ke FlipPlay';
  }
});
