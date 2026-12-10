/*
| Camera, responsive layout, and projection math shared by both renderers and hit-testing.
|
| A "view" holds the canvas size in CSS pixels plus the active helix parameters
| (desktop defaults on wide viewports, larger readable cards on portrait phones).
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

// Computes responsive spiral dimensions and camera distance for the current viewport.
export function viewLayoutFor(width, height) {
    const aspect = Math.max(0.35, width / Math.max(1, height));

    // Blend smoothly from desktop (aspect >= 0.95) to portrait mobile (aspect <= 0.6).
    const rawT = Math.max(0, Math.min(1, (0.95 - aspect) / 0.35));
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

    return {
        width,
        height,
        cameraZ,
        fov,
        radius,
        cardArc,
        cardHeight,
        cardStep,
        pitch,
        tilt,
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
| Screen position of one point on a card.
|   cardAngle  where the card center sits on the helix
|   localAngle offset across the card width (-cardArc/2 .. +cardArc/2)
|   v          offset across the card height (+0.5 top edge, -0.5 bottom edge)
| Returns null when the point is behind the camera.
*/
export function projectCardPoint(cardAngle, localAngle, v, view) {
    const theta = cardAngle + localAngle;
    const edgeCurl = Math.pow(Math.abs(Math.sin(theta)), 3.6);
    const radius = view.radius * (1.0 + edgeCurl * 0.038);

    const x = Math.sin(theta) * radius;
    const z = Math.cos(theta) * radius;
    const y = -(cardAngle + localAngle * view.tilt) * view.pitch + v * view.cardHeight * (1.0 + edgeCurl * 0.34);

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
export function isPointOnCard(px, py, cardAngle, view) {
    const slices = 8;
    for (let s = 0; s < slices; s++) {
        const a0 = (s / slices - 0.5) * view.cardArc;
        const a1 = ((s + 1) / slices - 0.5) * view.cardArc;
        const topLeft = projectCardPoint(cardAngle, a0, 0.5, view);
        const topRight = projectCardPoint(cardAngle, a1, 0.5, view);
        const bottomRight = projectCardPoint(cardAngle, a1, -0.5, view);
        const bottomLeft = projectCardPoint(cardAngle, a0, -0.5, view);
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
