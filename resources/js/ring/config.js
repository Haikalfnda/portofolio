/*
| HorizonX-matched geometry, choreography timing, and poster styles for the
| 3D cylindrical focal ring carousel on the project detail page.
*/
export const DARK_STAGE_HEX = '#090b10';
export const LIGHT_STAGE_HEX = '#f4f6fa';

export const RING_CONFIG = {
    focusWidthRatio: 0.48, // bounded floating focal frame width (~50% viewport, never full screen)
    mobileFocusWidthRatio: 0.78, // centered floating focal card width on portrait mobile screens
    dockedScale: 0.5, // ring cards are 50% of focal card size on desktop (26% / 52%)
    mobileDockedScale: 0.46, // compact docked panels so all 6 fit cleanly inside mobile width
    panelAspect: 1.54, // sharp-edged editorial gallery panel proportion
    openRadiusFactor: 0.8, // tight true circular 3D cylinder radius on desktop (relative to focusW)
    mobileOpenRadiusFactor: 0.58, // compact circular 3D drum radius fitting mobile viewport without edge clipping
    focusSpreadFactor: 1.5, // horizontal ring spread multiplier in focused view to frame focal card
    mobileFocusSpreadFactor: 1.22, // balanced flanking peek beside focal card on narrow mobile viewports
    perspectiveFactor: 2.72, // true perspective proportional to focal card scale
    openDrumZFactor: -0.49, // drum center Z when pulled forward (open / spinning)
    focusDrumZFactor: -0.97, // drum center Z when receded behind focal card
    focusZFactor: 0.062, // floating focal plane forward lift
    cylinderTiltDeg: 10, // gentle 3D orbital pitch so rear cards peek cleanly without steep tilt
    mobileCylinderTiltDeg: 17, // slightly deeper portrait pitch so rear cards clear front cards on tall phones
    cardPitchAmpDeg: 3.2, // subtle per-card pitch (-cosT * 3.2deg) keeping panels upright
    openRollZDeg: 1.5, // restrained diagonal roll while drum is open / spinning
    idleSpinMs: 3000, // automatic orbital spin runs for 3 seconds then stops
    idleRestMs: 10000, // waits 10 seconds completely still before spinning again
};

// Editorial typographic poster palettes for projects without screenshots yet (Liquid Glass tones).
export const PANEL_POSTERS = [
    { bg: '#2049f6', fg: '#ffffff', accent: '#c9d7ff', label: 'Aa' },
    { bg: '#eceef4', fg: '#111622', accent: '#2049f6', label: 'No' },
    { bg: '#141822', fg: '#f1f5f9', accent: '#7dd3fc', label: 'No' },
    { bg: '#c92a2a', fg: '#ffffff', accent: '#ffd5d5', label: 'No' },
    { bg: '#141822', fg: '#f1f5f9', accent: '#7dd3fc', label: 'No' },
    { bg: '#e8eef6', fg: '#0f172a', accent: '#1d4ed8', label: 'No' },
];
