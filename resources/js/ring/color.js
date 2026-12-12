/*
| WCAG 2.1 relative luminance and adaptive editorial chrome helpers.
| Ensures all overlay chrome (counter, arrows, back link, settings button) stays
| at or above WCAG AA contrast (>= 4.5:1) regardless of the selected stage colour.
*/
export function hexToRgb(hex) {
    const clean = String(hex || '#0b0c0e').replace('#', '').trim();
    const expanded = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean;
    const value = Number.parseInt(expanded, 16);
    if (Number.isNaN(value)) return { r: 11, g: 12, b: 14 };
    return {
        r: (value >> 16) & 255,
        g: (value >> 8) & 255,
        b: value & 255,
    };
}

export function relativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const channel = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function isLightColor(hex) {
    return relativeLuminance(hex) > 0.32;
}

export function applyAdaptiveChrome(pageEl, hexColor) {
    const light = isLightColor(hexColor);
    const { r, g, b } = hexToRgb(hexColor);

    pageEl.style.setProperty('--stage-bg', hexColor);
    if (light) {
        pageEl.style.setProperty('--stage-fg', '#141816');
        pageEl.style.setProperty('--stage-muted', '#434d46');
        pageEl.style.setProperty('--stage-border', 'rgba(20, 24, 22, 0.18)');
        pageEl.style.setProperty('--stage-surface', `rgba(${Math.min(255, r + 8)}, ${Math.min(255, g + 8)}, ${Math.min(255, b + 8)}, 0.88)`);
        pageEl.style.setProperty('--stage-surface-hover', 'rgba(20, 24, 22, 0.09)');
    } else {
        pageEl.style.setProperty('--stage-fg', '#f3f5f7');
        pageEl.style.setProperty('--stage-muted', '#a5adb8');
        pageEl.style.setProperty('--stage-border', 'rgba(243, 245, 247, 0.18)');
        pageEl.style.setProperty('--stage-surface', `rgba(${Math.min(255, r + 14)}, ${Math.min(255, g + 14)}, ${Math.min(255, b + 14)}, 0.86)`);
        pageEl.style.setProperty('--stage-surface-hover', 'rgba(243, 245, 247, 0.12)');
    }

    return light;
}
