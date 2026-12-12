/*
| Shared light/dark theme manager across all pages.
| Persists the user's explicit choice in localStorage so navigating between
| the spiral home page and the 3D ring detail page preserves their preference.
*/
const STORAGE_KEY = 'portfolio-theme';

export function getSavedTheme() {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        return saved === 'dark' || saved === 'light' ? saved : null;
    } catch {
        return null;
    }
}

export function getActiveTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme, { persist = true } = {}) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = normalized;

    if (persist) {
        try {
            window.localStorage.setItem(STORAGE_KEY, normalized);
        } catch {
            // Storage may be unavailable in restricted privacy contexts.
        }
    }

    syncToggleButtons(normalized);
    window.dispatchEvent(new CustomEvent('portfolio-theme-change', { detail: { theme: normalized } }));
    return normalized;
}

export function initTheme(defaultTheme = 'light') {
    const initial = getSavedTheme() || defaultTheme;
    applyTheme(initial, { persist: false });

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const next = getActiveTheme() === 'dark' ? 'light' : 'dark';
            applyTheme(next, { persist: true });
        });
    });
}

function syncToggleButtons(theme) {
    const isDark = theme === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(isDark));
        btn.setAttribute('aria-label', isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap');
        btn.querySelector('[data-theme-icon="sun"]')?.classList.toggle('hidden', !isDark);
        btn.querySelector('[data-theme-icon="moon"]')?.classList.toggle('hidden', isDark);
        const label = btn.querySelector('[data-theme-label]');
        if (label) label.textContent = isDark ? 'Terang' : 'Gelap';
    });
}
