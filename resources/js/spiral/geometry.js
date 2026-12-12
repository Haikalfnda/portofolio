/*
| Camera, responsive layout, and projection math shared by both renderers and hit-testing.
|
| A "view" holds the canvas size in CSS pixels plus BOTH the 3D Spiral Helix and
| Reel Flux horizontal ribbon dimensions so cards morph continuously between modes.
*/
import {
    CARD_ARC,
    CARD_ASPECT,
    CARD_STEP,
    CARD_TILT,
    FOV,
    MIN_CAMERA_DISTANCE,
    MOBILE_LAYOUT,
    PITCH,
    RADIUS,
} from './config.js';

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
}

// Computes responsive spiral + Reel Flux dimensions and camera distance for the current viewport.
export function viewLayoutFor(width, height) {
    const aspect = Math.max(0.35, width / Math.max(1, height));

    // Blend smoothly from desktop (aspect >= 0.95) to portrait mobile (aspect <= 0.6).
    const rawT = clamp((0.95 - aspect) / 0.35, 0, 1);
    const mobileT = rawT * rawT * (3 - 2 * rawT);

    const radius = lerp(RADIUS, MOBILE_LAYOUT.radius, mobileT);
    const cardArc = lerp(CARD_ARC, MOBILE_LAYOUT.cardArc, mobileT);
    const cardStep = lerp(CARD_STEP, MOBILE_LAYOUT.cardStep, mobileT);
    const pitch = lerp(PITCH, MOBILE_LAYOUT.pitch, mobileT);
    const tilt = lerp(CARD_TILT, MOBILE_LAYOUT.tilt, mobileT);
    const fov = lerp(FOV, MOBILE_LAYOUT.fov, mobileT);
    const cardHeight = (radius * cardArc) / CARD_ASPECT;

    const tanHalfFov = Math.tan(fov * 0.5);
    // Keep the full cylinder diameter cleanly inside the viewport width with side breathing room.
    const widthMargin = lerp(1.24, 1.12, mobileT);
    const fitWidth = (radius * widthMargin) / (tanHalfFov * aspect) + radius * 0.48;
    const cameraZ = Math.max(MIN_CAMERA_DISTANCE, fitWidth);

    // Reel Flux horizontal ribbon proportions at z = 0:
    // Desktop: 42% width, 5:3 ratio, dramatic 26% edge flare (HorizonX defaults).
    // Portrait mobile: 68% width, taller 1.48 ratio, smoother concave curve & wider flank visibility.
    const worldHalfH = cameraZ * tanHalfFov;
    const worldHalfW = worldHalfH * aspect;
    const worldW = worldHalfW * 2;
    const reelCardWidth = worldW * lerp(0.42, 0.68, mobileT);
    const reelAspect = lerp(1.66, 1.48, mobileT);
    const reelCardHeight = Math.min(reelCardWidth / reelAspect, worldHalfH * lerp(1.06, 0.94, mobileT));
    const reelGap = worldW * Math.max(9 / Math.max(width, 320), 0.007);
    const reelStepX = reelCardWidth + reelGap;
    const reelEdgeStart = lerp(0.48, 0.65, mobileT);
    const reelFlareAmp = lerp(1.12, 0.62, mobileT);
    const reelWaveScale = lerp(0.46, 0.32, mobileT);

    return {
        width,
        height,
        mobileT,
        cameraZ,
        fov,
        radius,
        cardArc,
        cardHeight,
        cardStep,
        pitch,
        tilt,
        worldHalfW,
        reelCardWidth,
        reelCardHeight,
        reelStepX,
        reelEdgeStart,
        reelFlareAmp,
        reelWaveScale,
    };
}

// Standard column-major perspective matrix for WebGL.
export function perspectiveMatrix(fov, aspect, near, far) {
    const f = 1.0 / Math.tan(fov * 0.5);
    const nf = 1.0 / (near - far);
    // prettier-ignore
    return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0,
    ]);
}

/*
| Screen position of one point on a card, supporting smooth morphing between
| 3D Spiral Helix (morph = 0) and Reel Flux Horizontal Ribbon (morph = 1).
|   cardAngle  where the card center sits on the helix
|   uNorm      offset across card width (-0.5 left .. +0.5 right)
|   v          offset across card height (+0.5 top .. -0.5 bottom)
| Returns null when the point is behind the camera.
*/
export function projectCardPoint(cardAngle, uNorm, v, view, motion = null) {
    const morph = motion?.morph ?? 0;
    const wavePhase = motion?.wavePhase ?? 0;
    const reelWaveAmp = motion?.reelWaveAmp ?? 0;

    // 1. Spiral Helix coordinates
    const localAngle = uNorm * view.cardArc;
    const theta = cardAngle + localAngle;
    const edgeCurl = Math.pow(Math.abs(Math.sin(theta)), 3.6);
    const spiralRadius = view.radius * (1.0 + edgeCurl * 0.038);
    const sx = Math.sin(theta) * spiralRadius;
    const sz = Math.cos(theta) * spiralRadius;
    const sy = -(cardAngle + localAngle * view.tilt) * view.pitch + v * view.cardHeight * (1.0 + edgeCurl * 0.34);

    // 2. Reel Flux horizontal ribbon coordinates
    const slotOffset = cardAngle / Math.max(view.cardStep, 0.001);
    const rx = slotOffset * view.reelStepX + uNorm * view.reelCardWidth;
    const uScreen = rx / Math.max(view.worldHalfW, 0.001);
    const edgeT = clamp((Math.abs(uScreen) - view.reelEdgeStart) / Math.max(1.0 - view.reelEdgeStart, 0.05), 0, 1);
    const flareExp = lerp(2.15, 1.85, view.mobileT);
    const reelFlare = Math.pow(edgeT, flareExp) * view.reelFlareAmp;
    const waveFreq = lerp(3.45, 2.75, view.mobileT);
    const waveY = Math.sin(uScreen * waveFreq - wavePhase) * reelWaveAmp * view.reelCardHeight * view.reelWaveScale;
    const ry = waveY + v * view.reelCardHeight * (1.0 + reelFlare);
    const rz = -Math.abs(slotOffset) * 0.002;

    // 3. Smooth morph interpolation (matches vertex shader)
    const midArc = Math.sin(morph * Math.PI) * 0.55 * (1.0 - smoothstep(0.0, 3.0, Math.abs(slotOffset)));
    const x = lerp(sx, rx, morph);
    const y = lerp(sy, ry, morph);
    const z = lerp(sz, rz, morph) + midArc;

    const depth = view.cameraZ - z;
    if (depth <= 0.1) return null;

    const f = 1.0 / Math.tan(view.fov * 0.5);
    const aspect = view.width / Math.max(1, view.height);
    const ndcX = (x * (f / aspect)) / depth;
    const ndcY = (y * f) / depth;

    return {
        x: (ndcX * 0.5 + 0.5) * view.width,
        y: (0.5 - ndcY * 0.5) * view.height,
    };
}

// True when the screen point (px, py) lands on the card centered at cardAngle.
export function isPointOnCard(px, py, cardAngle, view, motion = null) {
    const slices = 8;
    for (let s = 0; s < slices; s++) {
        const u0 = s / slices - 0.5;
        const u1 = (s + 1) / slices - 0.5;
        const topLeft = projectCardPoint(cardAngle, u0, 0.5, view, motion);
        const topRight = projectCardPoint(cardAngle, u1, 0.5, view, motion);
        const bottomRight = projectCardPoint(cardAngle, u1, -0.5, view, motion);
        const bottomLeft = projectCardPoint(cardAngle, u0, -0.5, view, motion);
        if (!topLeft || !topRight || !bottomRight || !bottomLeft) continue;

        if (
            isPointInTriangle(px, py, topLeft, topRight, bottomRight) ||
            isPointInTriangle(px, py, topLeft, bottomRight, bottomLeft)
        ) {
            return true;
        }
    }
    return false;
}

function isPointInTriangle(px, py, a, b, c) {
    const d1 = (px - b.x) * (a.y - b.y) - (a.x - b.x) * (py - b.y);
    const d2 = (px - c.x) * (b.y - c.y) - (b.x - c.x) * (py - c.y);
    const d3 = (px - a.x) * (c.y - a.y) - (c.x - a.x) * (py - a.y);
    const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNegative && hasPositive);
}
