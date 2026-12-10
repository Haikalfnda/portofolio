/*
| Canvas2D fallback, used only when WebGL is unavailable.
| Each card is drawn as thin vertical strips, each strip sheared to follow the
| curve of the helix. No glass effect, but the layout matches the WebGL version.
*/
import { CARD_ARC } from './config.js';
import { projectCardPoint } from './geometry.js';

const STRIPS_PER_CARD = 36;

export function createCanvasRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    return {
        textureSize: { w: 1820, h: 1000 },

        resize(_pixelW, _pixelH, _cssW, _cssH, dpr) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
        },

        // Canvas2D draws the card canvas directly, no upload needed.
        uploadTexture(_existing, sourceCanvas) {
            return sourceCanvas;
        },

        render(slots, cards, view) {
            ctx.clearRect(0, 0, view.width, view.height);
            for (const slot of slots) {
                const card = cards[slot.projectIndex];
                if (!card?.canvas) continue;
                ctx.save();
                ctx.globalAlpha = slot.depth >= 0 ? 1 : 0.88;
                drawCurvedCard(ctx, card.canvas, slot.angle, view);
                ctx.restore();
            }
        },
    };
}

function drawCurvedCard(ctx, source, cardAngle, view) {
    for (let s = 0; s < STRIPS_PER_CARD; s++) {
        const t0 = s / STRIPS_PER_CARD;
        const t1 = (s + 1) / STRIPS_PER_CARD;
        const a0 = (t0 - 0.5) * CARD_ARC;
        const a1 = (t1 - 0.5) * CARD_ARC;

        const topLeft = projectCardPoint(cardAngle, a0, 0.5, view);
        const topRight = projectCardPoint(cardAngle, a1, 0.5, view);
        const bottomLeft = projectCardPoint(cardAngle, a0, -0.5, view);
        if (!topLeft || !topRight || !bottomLeft) continue;

        const dx = topRight.x - topLeft.x;
        const dy = topRight.y - topLeft.y;
        const height = bottomLeft.y - topLeft.y;
        if (Math.abs(dx) < 0.25 || height < 1) continue;

        // On the back side the strip runs right to left, so read the source mirrored.
        const isFront = dx > 0;
        const sourceX = (isFront ? t0 : 1 - t1) * source.width;
        const sourceW = (t1 - t0) * source.width;
        const start = isFront ? topLeft : topRight;

        ctx.save();
        // Map the unit square onto the sheared strip. The +0.65 hides seams between strips.
        ctx.transform(Math.abs(dx) + 0.65, isFront ? dy : -dy, 0, height, start.x, start.y);
        ctx.drawImage(source, sourceX, 0, sourceW, source.height, 0, 0, 1, 1);
        ctx.restore();
    }
}
