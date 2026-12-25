/**
 * SomaT - Profile Controller (Material Design 3)
 * Loads real user profile & stats from /api/profile, handles profile updates,
 * password changes, theme mode sync, and safe logout confirmation.
 */

document.addEventListener('DOMContentLoaded', () => {
    Auth.requireAuth();

    // DOM Elements
    const userNameSpan = document.getElementById('userName');
    const profileInitials = document.getElementById('profileInitials');
    const profileDisplayName = document.getElementById('profileDisplayName');
    const profileDisplayEmail = document.getElementById('profileDisplayEmail');
    const profileJoinedDate = document.getElementById('profileJoinedDate');
    const profileLoadError = document.getElementById('profileLoadError');

    const statTotalChecks = document.getElementById('statTotalChecks');
    const statVerifiedChecks = document.getElementById('statVerifiedChecks');
    const statReviewChecks = document.getElementById('statReviewChecks');
    const statLastCheck = document.getElementById('statLastCheck');

    const profileForm = document.getElementById('profileForm');
    const profileNameInput = document.getElementById('profileName');
    const profileEmailInput = document.getElementById('profileEmail');
    const profileAlert = document.getElementById('profileAlert');
    const saveProfileBtn = document.getElementById('saveProfileBtn');

    const passwordForm = document.getElementById('passwordForm');
    const currentPasswordInput = document.getElementById('currentPassword');
    const newPasswordInput = document.getElementById('newPassword');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const passwordAlert = document.getElementById('passwordAlert');
    const savePasswordBtn = document.getElementById('savePasswordBtn');

    const logoutBtn = document.getElementById('logoutBtn');
    const openLogoutDialogBtn = document.getElementById('openLogoutDialogBtn');
    const logoutModal = document.getElementById('logout-confirm-modal');
    const closeLogoutBtn = document.getElementById('close-logout-btn');
    const cancelLogoutBtn = document.getElementById('cancel-logout-btn');
    const confirmLogoutBtn = document.getElementById('confirm-logout-btn');

    function showBanner(el, type, message) {
        if (!el) return;
        el.className = `m3-banner ${type === 'success' ? 'm3-banner--success' : 'm3-banner--error'}`;
        el.replaceChildren();
        if (window.SomatIcons) {
            el.appendChild(window.SomatIcons.create(type === 'success' ? 'check' : 'alert', 'm3-icon--sm'));
        }
        const span = document.createElement('span');
        span.textContent = message;
        el.appendChild(span);
    }

    function hideBanner(el) {
        if (el) el.className = 'm3-banner hidden';
    }

    function getInitials(name) {
        const parts = String(name || 'P').trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return 'P';
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function formatDate(iso, withTime = false) {
        if (!iso) return '—';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '—';
        const dateStr = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        if (!withTime) return dateStr;
        const timeStr = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
        return `${dateStr}, ${timeStr}`;
    }

    function renderUserIdentity(user) {
        if (!user) return;
        const name = user.name || 'Petani';
        const email = user.email || '—';
        if (userNameSpan) userNameSpan.textContent = name;
        if (profileInitials) profileInitials.textContent = getInitials(name);
        if (profileDisplayName) profileDisplayName.textContent = name;
        if (profileDisplayEmail) profileDisplayEmail.textContent = email;
        if (profileNameInput && !profileNameInput.value) profileNameInput.value = name;
        if (profileEmailInput && !profileEmailInput.value) profileEmailInput.value = user.email || '';
        if (profileJoinedDate && user.created_at) {
            profileJoinedDate.textContent = `Bergabung sejak ${formatDate(user.created_at)}`;
        }
    }

    // Immediate paint from localStorage while /api/profile loads
    const cachedUser = Auth.getUser();
    if (cachedUser) renderUserIdentity(cachedUser);

    // Sync Light/Dark segmented preference buttons
    function syncModeSegmented() {
        const mode = document.documentElement.dataset.mode || 'light';
        document.querySelectorAll('[data-select-mode]').forEach((btn) => {
            const active = btn.dataset.selectMode === mode;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
    }

    syncModeSegmented();
    document.querySelectorAll('[data-select-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (window.SomatTheme) window.SomatTheme.applyMode(btn.dataset.selectMode);
            syncModeSegmented();
        });
    });
    document.querySelectorAll('[data-toggle-mode]').forEach((btn) => {
        btn.addEventListener('click', () => setTimeout(syncModeSegmented, 0));
    });

    // Accessible password visibility toggles
    document.querySelectorAll('[data-toggle-pwd]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = document.getElementById(btn.dataset.togglePwd);
            if (!target) return;
            const show = target.type === 'password';
            target.type = show ? 'text' : 'password';
            btn.setAttribute('aria-pressed', String(show));
            if (window.SomatIcons) {
                btn.replaceChildren(window.SomatIcons.create(show ? 'eyeOff' : 'eye', 'm3-icon--sm'));
            }
        });
    });

    // Logout dialog & rail logout
    if (window.SomatDialog && logoutModal) {
        window.SomatDialog.bind(logoutModal, [openLogoutDialogBtn], [closeLogoutBtn, cancelLogoutBtn]);
    }
    if (confirmLogoutBtn) {
        confirmLogoutBtn.addEventListener('click', () => Auth.logout());
    }
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
        });
    }

    // =================================================================
    // LOAD PROFILE FROM BACKEND (/api/profile)
    // =================================================================

    async function loadProfile() {
        hideBanner(profileLoadError);
        try {
            const token = Auth.getToken();
            if (!token) {
                Auth.logout();
                return;
            }

            const res = await fetch(`${CONFIG.API_BASE_URL}/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.status === 401) {
                Auth.logout();
                return;
            }

            const text = await res.text();
            let data = {};
            try { data = JSON.parse(text); } catch (_) { throw new Error('Respon server bukan format JSON valid.'); }
            if (!res.ok) throw new Error(data.message || 'Gagal memuat data profil.');

            const profile = data.data || {};
            if (profileNameInput) profileNameInput.value = profile.name || '';
            if (profileEmailInput) profileEmailInput.value = profile.email || '';
            renderUserIdentity(profile);

            // Sync localStorage user
            Auth.setUser({ id: profile.id, name: profile.name, email: profile.email });

            const stats = profile.stats || {};
            if (statTotalChecks) statTotalChecks.textContent = String(stats.total_checks ?? 0);
            if (statVerifiedChecks) statVerifiedChecks.textContent = String(stats.verified_count ?? 0);
            if (statReviewChecks) statReviewChecks.textContent = String(stats.review_count ?? 0);
            if (statLastCheck) statLastCheck.textContent = stats.last_check_at ? formatDate(stats.last_check_at, true) : 'Belum ada';
        } catch (err) {
            console.error('Error loading profile:', err);
            showBanner(profileLoadError, 'error', err.message || 'Tidak dapat memuat profil dari server.');
        }
    }

    loadProfile();

    // =================================================================
    // UPDATE PROFILE (PUT /api/profile)
    // =================================================================

    if (profileForm) {
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            hideBanner(profileAlert);

            const name = profileNameInput.value.trim();
            const email = profileEmailInput.value.trim();

            if (!name || !email) {
                showBanner(profileAlert, 'error', 'Nama lengkap dan alamat email wajib diisi.');
                return;
            }

            if (saveProfileBtn) saveProfileBtn.disabled = true;
            try {
                const res = await fetch(`${CONFIG.API_BASE_URL}/profile`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${Auth.getToken()}`
                    },
                    body: JSON.stringify({ name, email })
                });

                if (res.status === 401) {
                    Auth.logout();
                    return;
                }

                const text = await res.text();
                let data = {};
                try { data = JSON.parse(text); } catch (_) { throw new Error('Respon server bukan JSON valid.'); }
                if (!res.ok) throw new Error(data.message || 'Gagal memperbarui profil.');

                const payload = data.data || {};
                if (payload.token) Auth.setToken(payload.token);
                if (payload.user) {
                    Auth.setUser({ id: payload.user.id, name: payload.user.name, email: payload.user.email });
                    renderUserIdentity(payload.user);
                }

                showBanner(profileAlert, 'success', data.message || 'Profil berhasil diperbarui.');
            } catch (err) {
                showBanner(profileAlert, 'error', err.message || 'Gagal menyimpan perubahan profil.');
            } finally {
                if (saveProfileBtn) saveProfileBtn.disabled = false;
            }
        });
    }

    // =================================================================
    // CHANGE PASSWORD (PUT /api/profile/password)
    // =================================================================

    if (passwordForm) {
        passwordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            hideBanner(passwordAlert);

            const current_password = currentPasswordInput.value;
            const new_password = newPasswordInput.value;
            const confirm_password = confirmPasswordInput.value;

            if (new_password.length < 6 || new_password.length > 72) {
                showBanner(passwordAlert, 'error', 'Kata sandi baru harus terdiri dari 6 hingga 72 karakter.');
                return;
            }
            if (new_password !== confirm_password) {
                showBanner(passwordAlert, 'error', 'Konfirmasi kata sandi baru tidak cocok.');
                return;
            }

            if (savePasswordBtn) savePasswordBtn.disabled = true;
            try {
                const res = await fetch(`${CONFIG.API_BASE_URL}/profile/password`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${Auth.getToken()}`
                    },
                    body: JSON.stringify({ current_password, new_password })
                });

                const text = await res.text();
                let data = {};
                try { data = JSON.parse(text); } catch (_) { throw new Error('Respon server bukan JSON valid.'); }
                if (!res.ok) throw new Error(data.message || 'Gagal memperbarui kata sandi.');

                passwordForm.reset();
                showBanner(passwordAlert, 'success', data.message || 'Kata sandi berhasil diperbarui.');
            } catch (err) {
                showBanner(passwordAlert, 'error', err.message || 'Terjadi kesalahan saat mengubah kata sandi.');
            } finally {
                if (savePasswordBtn) savePasswordBtn.disabled = false;
            }
        });
    }
});
