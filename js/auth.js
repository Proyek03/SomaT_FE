document.addEventListener('DOMContentLoaded', () => {
    // Register Form Handler
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        Auth.redirectIfLoggedIn();
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const alertBox = document.getElementById('alertBox');
            alertBox.style.display = 'none';

            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;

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
                    throw new Error(`Server tidak merespon format JSON yang valid. Pastikan server backend (:3000) aktif.`);
                }

                if (!res.ok) {
                    throw new Error(data.message || 'Gagal mendaftar');
                }

                alertBox.className = 'alert alert-success';
                alertBox.innerText = 'Registrasi berhasil! Mengalihkan ke halaman login...';
                alertBox.style.display = 'block';

                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1500);
            } catch (err) {
                alertBox.className = 'alert alert-danger';
                if (err.message.includes('Failed to fetch') || err.name === 'TypeError') {
                    alertBox.innerText = 'Gagal terhubung ke backend (port 3000). Pastikan somat_be.exe sedang berjalan.';
                } else {
                    alertBox.innerText = err.message;
                }
                alertBox.style.display = 'block';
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
            alertBox.style.display = 'none';

            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;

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
                    throw new Error(`Koneksi ke backend gagal (${res.status || 'Koneksi Terputus'}). Pastikan backend somat_be (:3000) sedang berjalan.`);
                }

                if (!res.ok) {
                    throw new Error(data.message || 'Email atau password salah');
                }

                Auth.setToken(data.data.token);
                Auth.setUser(data.data.user);
                try { sessionStorage.removeItem('somat_active_result'); } catch (_) {}

                window.location.href = 'index.html';
            } catch (err) {
                alertBox.className = 'alert alert-danger';
                if (err.message.includes('Failed to fetch') || err.name === 'TypeError') {
                    alertBox.innerText = 'Gagal terhubung ke backend (port 3000). Pastikan somat_be.exe sedang berjalan.';
                } else {
                    alertBox.innerText = err.message;
                }
                alertBox.style.display = 'block';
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
