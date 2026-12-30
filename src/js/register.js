const API = window.FlipPlayAPI;
const form = document.getElementById('register-form');
const alertBox = document.getElementById('alert');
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

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFieldErrors();

  if (form.password.value !== form.password_confirmation.value) {
    showFieldErrors({ password_confirmation: ['Konfirmasi password tidak sama.'] });
    show('Konfirmasi password tidak sama.');
    return;
  }

  submit.disabled = true;
  submit.textContent = 'Mendaftarkan...';
  alertBox.className = 'alert';

  try {
    await API.apiFetch('/auth/register', {
      method: 'POST',
      json: {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        password: form.password.value,
        password_confirmation: form.password_confirmation.value,
      },
    });
    show('Registrasi berhasil. Silakan login menggunakan akun yang baru dibuat.', 'success');
    HTMLFormElement.prototype.reset.call(form);
  } catch (err) {
    if (err.errors && Object.keys(err.errors).length) {
      showFieldErrors(err.errors);
      const details = Object.entries(err.errors)
        .map(([k, v]) => `${k}: ${v.join(', ')}`)
        .join(' | ');
      show(`Validasi gagal (422) — ${details}`);
    } else {
      show(err.message);
    }
  } finally {
    submit.disabled = false;
    submit.textContent = 'Buat Akun';
  }
});
