document.addEventListener('DOMContentLoaded', () => {
    const showAlert = (alertBox, type, message) => {
        if (!alertBox) return;
        alertBox.className = `m3-banner ${type === 'success' ? 'm3-banner--success' : 'm3-banner--error'}`;
        alertBox.replaceChildren();
        if (window.SomatIcons) {
            alertBox.appendChild(window.SomatIcons.create(type === 'success' ? 'check' : 'alert', 'm3-icon--sm'));
        }
        const span = document.createElement('span');
        span.textContent = message;
        alertBox.appendChild(span);
        alertBox.style.display = 'flex';
    };

    const hideAlert = (alertBox) => {
        if (!alertBox) return;
        alertBox.className = 'm3-banner hidden';
        alertBox.style.display = 'none';
    };

    // Accessible Password Visibility Toggle (#togglePassword)
    const togglePasswordBtn = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');
    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener('click', () => {
            const show = passwordInput.type === 'password';
            passwordInput.type = show ? 'text' : 'password';
            togglePasswordBtn.setAttribute('aria-pressed', String(show));
            togglePasswordBtn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
            togglePasswordBtn.title = show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi';
            if (window.SomatIcons) {
                togglePasswordBtn.replaceChildren(window.SomatIcons.create(show ? 'eyeOff' : 'eye', 'm3-icon--sm'));
            }
        });
    }

    // Register Form Handler
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        Auth.redirectIfLoggedIn();
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const alertBox = document.getElementById('alertBox');
            const submitBtn = registerForm.querySelector('button[type="submit"]');
            hideAlert(alertBox);

            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;

            if (submitBtn) submitBtn.disabled = true;
            try {
                const res = await fetch(`${CONFIG.API_BASE_URL}/auth/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });

                const text = await res.text();
                let data = {};
                try {
                    data = JSON.parse(text);
                } catch (_) {
                    throw new Error('Server tidak merespons JSON valid. Pastikan backend (:3000) aktif.');
                }

                if (!res.ok) {
                    throw new Error(data.message || 'Gagal mendaftar. Periksa kembali data Anda.');
                }

                showAlert(alertBox, 'success', 'Registrasi berhasil! Mengalihkan ke halaman masuk...');
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1500);
            } catch (err) {
                const msg = err.message && err.message.includes('Failed to fetch')
                    ? 'Gagal terhubung ke backend (:3000). Pastikan server backend sedang berjalan.'
                    : (err.message || 'Terjadi kesalahan saat mendaftar.');
                showAlert(alertBox, 'error', msg);
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    // Login Form Handler
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        Auth.redirectIfLoggedIn();
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const alertBox = document.getElementById('alertBox');
            const submitBtn = loginForm.querySelector('button[type="submit"]');
            hideAlert(alertBox);

            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;

            if (submitBtn) submitBtn.disabled = true;
            try {
                const res = await fetch(`${CONFIG.API_BASE_URL}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                const text = await res.text();
                let data = {};
                try {
                    data = JSON.parse(text);
                } catch (_) {
                    throw new Error(`Koneksi ke backend gagal (${res.status || 'Terputus'}). Pastikan backend (:3000) berjalan.`);
                }

                if (!res.ok) {
                    throw new Error(data.message || 'Email atau kata sandi salah.');
                }

                if (!data.data || !data.data.token) {
                    throw new Error('Respon login tidak menyertakan token sesi.');
                }

                Auth.setToken(data.data.token);
                Auth.setUser(data.data.user);
                try { sessionStorage.removeItem('somat_active_result'); } catch (_) {}

                window.location.href = 'index.html';
            } catch (err) {
                const msg = err.message && err.message.includes('Failed to fetch')
                    ? 'Gagal terhubung ke backend (:3000). Pastikan server backend sedang berjalan.'
                    : (err.message || 'Gagal masuk ke akun.');
                showAlert(alertBox, 'error', msg);
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    // Global Navbar Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
        });
    }
});
