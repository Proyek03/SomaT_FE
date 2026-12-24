/**
 * SomaT Material Design 3 — Theme Mode (Light/Dark), Inline SVG Icons & Native Dialog Helper
 * Zero-build, 100% offline/LAN compatible.
 */
(() => {
  const MODE_KEY = 'somat_m3_mode';

  const ICONS = {
    eco: '<path d="M5 19C3 8 13 6 20 4c2 11-4 17-15 15Z"/><path d="M5 19c3-4 7-7 11-9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3m0 8v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2-2.3 3.2"/><path d="M12 17h.01"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    upload: '<path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
    biotech: '<path d="M6 18h8M3 22h18M14 22a7 7 0 1 0 0-14h-1"/><path d="M9 14h2M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2Z"/><path d="M12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    alert: '<path d="M12 9v4m0 4h.01"/><path d="M10.3 3.9 2.4 17.5A1.8 1.8 0 0 0 4 20h16a1.8 1.8 0 0 0 1.6-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4m0-4h.01"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="m3 3 18 18"/><path d="M10.6 10.6A3 3 0 0 0 14.4 14.4"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3.3 4.3M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 4.4-1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    refresh: '<path d="M20 11a8 8 0 1 0 2 5.3"/><path d="M20 4v7h-7"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    arrowLeft: '<path d="M19 12H5m6 6-6-6 6-6"/>',
    expand: '<path d="M15 4h5v5m0-5-6 6M9 20H4v-5m0 5 6-6"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    sparkles: '<path d="m12 3 1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8-4.7-1.7 4.7-1.7L12 3Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    verified: '<path d="M12 3 4 7v5c0 5 3.4 8.5 8 9 4.6-.5 8-4 8-9V7l-8-4Z"/><path d="m9 12 2 2 4-4"/>'
  };

  function createIconEl(name, sizeClass = '') {
    const span = document.createElement('span');
    span.className = `m3-icon ${sizeClass}`.trim();
    span.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.innerHTML = ICONS[name] || ICONS.info;
    span.appendChild(svg);
    return span;
  }

  function svgHtml(name, sizeClass = '') {
    const cls = `m3-icon ${sizeClass}`.trim();
    return `<span class="${cls}" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[name] || ICONS.info}</svg></span>`;
  }

  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.dataset.icon;
      const size = el.dataset.iconSize ? `m3-icon--${el.dataset.iconSize}` : '';
      const extra = el.className ? ` ${el.className}` : '';
      const iconEl = createIconEl(name, `${size}${extra}`.trim());
      el.replaceWith(iconEl);
    });
  }

  // Apply persisted Light/Dark mode immediately (no FOUC)
  function getSavedMode() {
    try {
      const saved = localStorage.getItem(MODE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (_) {}
    return 'light';
  }

  function applyMode(mode) {
    const next = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.mode = next;
    try { localStorage.setItem(MODE_KEY, next); } catch (_) {}

    document.querySelectorAll('[data-toggle-mode]').forEach((btn) => {
      const isDark = next === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode');
      btn.title = isDark ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode';
      const iconSlot = btn.querySelector('[data-mode-icon]');
      if (iconSlot) {
        iconSlot.innerHTML = svgHtml(isDark ? 'sun' : 'moon', 'm3-icon--sm');
      }
      const textSlot = btn.querySelector('[data-mode-label]');
      if (textSlot) {
        textSlot.textContent = isDark ? 'Terang' : 'Gelap';
      }
    });
  }

  // Apply mode right away
  document.documentElement.dataset.mode = getSavedMode();

  // Accessible Native <dialog> helper with focus return
  function bindDialog(dialogEl, openTriggers = [], closeTriggers = []) {
    if (!dialogEl || typeof dialogEl.showModal !== 'function') return;
    let lastTrigger = null;

    openTriggers.filter(Boolean).forEach((btn) => {
      btn.addEventListener('click', () => {
        lastTrigger = btn;
        if (!dialogEl.open) dialogEl.showModal();
      });
    });

    closeTriggers.filter(Boolean).forEach((btn) => {
      btn.addEventListener('click', () => {
        if (dialogEl.open) dialogEl.close();
      });
    });

    dialogEl.addEventListener('click', (e) => {
      if (e.target === dialogEl && dialogEl.open) dialogEl.close();
    });

    dialogEl.addEventListener('close', () => {
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });
  }

  window.SomatIcons = { create: createIconEl, svg: svgHtml, hydrate: hydrateIcons };
  window.SomatTheme = { applyMode, getMode: getSavedMode };
  window.SomatDialog = { bind: bindDialog };

  document.addEventListener('DOMContentLoaded', () => {
    hydrateIcons();
    applyMode(getSavedMode());

    document.querySelectorAll('[data-toggle-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark';
        applyMode(next);
      });
    });

    // Global logout fallback for mobile bottom nav & rail buttons
    document.querySelectorAll('[data-logout-trigger]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof Auth !== 'undefined' && Auth.logout) Auth.logout();
      });
    });
  });
})();
