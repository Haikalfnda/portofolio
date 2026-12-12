/*
| HorizonX-matched geometry, choreography timing, and poster styles for the
| 3D cylindrical focal ring carousel on the project detail page.
*/
export const DARK_STAGE_HEX = '#0b0b0c';
export const LIGHT_STAGE_HEX = '#f6fbf2';

export const RING_CONFIG = {
    focusWidthRatio: 0.48, // bounded floating focal frame width (~50% viewport, never full screen)
    dockedScale: 0.5, // ring cards are 50% of focal card size (26% / 52%)
    panelAspect: 1.54, // sharp-edged editorial gallery panel proportion
    openRadiusFactor: 0.8, // tight true circular 3D cylinder radius (relative to focusW)
    focusSpreadFactor: 1.5, // horizontal ring spread multiplier in focused view to frame focal card
    mobileFocusSpreadFactor: 1.28, // tighter framing spread for narrow portrait viewports
    perspectiveFactor: 2.72, // true perspective proportional to focal card scale
    openDrumZFactor: -0.49, // drum center Z when pulled forward (open / spinning)
    focusDrumZFactor: -0.97, // drum center Z when receded behind focal card
    focusZFactor: 0.062, // floating focal plane forward lift
    cylinderTiltDeg: 18, // 3D orbital cylinder pitch angle
    cardPitchAmpDeg: 6.3, // per-card local pitch (-cosT * 6.3deg)
    openRollZDeg: 5.5, // sculptural diagonal roll while drum is open / spinning
    idleSpinMs: 3000, // automatic orbital spin runs for 3 seconds then stops
    idleRestMs: 10000, // waits 10 seconds completely still before spinning again
};

// Editorial typographic poster palettes for projects without screenshots yet.
export const PANEL_POSTERS = [
    { bg: '#2049f6', fg: '#ffffff', accent: '#c9d7ff', label: 'Aa' },
    { bg: '#ecebe6', fg: '#191b1f', accent: '#2049f6', label: 'No' },
    { bg: '#16181c', fg: '#f4f6f8', accent: '#4ade80', label: 'No' },
    { bg: '#c92a2a', fg: '#ffffff', accent: '#ffd5d5', label: 'No' },
    { bg: '#00652c', fg: '#ffffff', accent: '#d3ffd5', label: 'No' },
    { bg: '#1b254b', fg: '#ffffff', accent: '#7dd3fc', label: 'No' },
];
