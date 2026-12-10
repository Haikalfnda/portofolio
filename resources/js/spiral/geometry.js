/*
| Camera and projection math shared by both renderers and by click hit-testing.
|
| A "view" is { width, height, cameraZ }: the canvas size in CSS pixels and the
| camera distance from the cylinder axis.
*/
import { CARD_ARC, CARD_HEIGHT, CARD_TILT, FOV, MIN_CAMERA_DISTANCE, PITCH, RADIUS } from './config.js';

// Pull the camera back on narrow screens so the whole cylinder stays in frame.
export function cameraDistanceFor(width, height) {
    const aspect = Math.max(0.35, width / Math.max(1, height));
    const tanHalfFov = Math.tan(FOV * 0.5);
    const fitWidth = (RADIUS * 1.24) / (tanHalfFov * aspect) + RADIUS * 0.55;
    return Math.max(MIN_CAMERA_DISTANCE, fitWidth);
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
|   localAngle offset across the card width (-CARD_ARC/2 .. +CARD_ARC/2)
|   v          offset across the card height (+0.5 top edge, -0.5 bottom edge)
| Returns null when the point is behind the camera.
|
| This mirrors the vertex shader without the spin bend, which is close enough
| for hit-testing and the Canvas2D fallback.
*/
export function projectCardPoint(cardAngle, localAngle, v, view) {
    const theta = cardAngle + localAngle;
    const edgeCurl = Math.pow(Math.abs(Math.sin(theta)), 3.6);
    const radius = RADIUS * (1.0 + edgeCurl * 0.038);

    const x = Math.sin(theta) * radius;
    const z = Math.cos(theta) * radius;
    const y = -(cardAngle + localAngle * CARD_TILT) * PITCH + v * CARD_HEIGHT * (1.0 + edgeCurl * 0.34);

    const depth = view.cameraZ - z;
    if (depth <= 0.1) return null;

    const f = 1.0 / Math.tan(FOV * 0.5);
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
        const a0 = (s / slices - 0.5) * CARD_ARC;
        const a1 = ((s + 1) / slices - 0.5) * CARD_ARC;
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
