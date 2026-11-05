const getBaseUrl = () => {
    // Jika frontend dibuka langsung dari backend Go (port 3000)
    if (typeof window !== 'undefined' && window.location && window.location.port === '3000') {
        return window.location.origin;
    }
    // Jika frontend dibuka dari Live Server (port 5500, dll) atau file://
    return 'http://127.0.0.1:3000';
};

const CONFIG = {
    API_BASE_URL: `${getBaseUrl()}/api`,
    BACKEND_URL: getBaseUrl()
};

const Auth = {
    getToken: () => localStorage.getItem('somat_token'),
    setToken: (token) => localStorage.setItem('somat_token', token),
    getUser: () => {
        const u = localStorage.getItem('somat_user');
        return u ? JSON.parse(u) : null;
    },
    setUser: (user) => localStorage.setItem('somat_user', JSON.stringify(user)),
    logout: () => {
        localStorage.removeItem('somat_token');
        localStorage.removeItem('somat_user');
        try { sessionStorage.removeItem('somat_active_result'); } catch (_) {}
        window.location.href = 'login.html';
    },
    requireAuth: () => {
        if (!localStorage.getItem('somat_token')) {
            window.location.href = 'login.html';
        }
    },
    redirectIfLoggedIn: () => {
        if (localStorage.getItem('somat_token')) {
            window.location.href = 'index.html';
        }
    }
};
