/*
| Draws one project card onto an offscreen canvas so the WebGL or Canvas2D
| renderer can wrap it onto the 3D cylinder.
|
| Every coordinate uses a 1820x1000 design grid scaled to the requested texture
| size, so card proportions stay identical on both WebGL2 and WebGL1.
*/
import { CARD_THEMES } from './themes.js';

const CARD_W = 1820;
const CARD_H = 1000;
const PAD_X = 88;
const PAD_TOP = 72;
const PAD_BOTTOM = 74;

const FONT_HEADLINE = '"Space Grotesk", ui-sans-serif, system-ui, sans-serif';
const FONT_LABEL = '"Space Grotesk", ui-sans-serif, system-ui, sans-serif';

export function renderCardCanvas(project, index, total, size, thumbnail = null) {
    const canvas = document.createElement('canvas');
    canvas.width = size.w;
    canvas.height = size.h;

    const ctx = canvas.getContext('2d');
    ctx.scale(size.w / CARD_W, size.h / CARD_H);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const theme = CARD_THEMES[index % CARD_THEMES.length];
    const number = String(index + 1).padStart(2, '0');

    drawSurface(ctx, theme);
    drawHeader(ctx, theme, number, total, project.year);

    // Measure the bottom title and stack first so the middle showcase never overlaps them.
    const footer = measureFooter(ctx, project);

    if (thumbnail && (thumbnail.naturalWidth || thumbnail.width) > 0) {
        drawThumbnailZone(ctx, thumbnail, theme, number, 146, footer.ruleY - 32);
    } else {
        drawMotif(ctx, theme, number);
    }

    drawFooter(ctx, theme, project, footer);
    return canvas;
}

function drawSurface(ctx, theme) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, CARD_W - 4, CARD_H - 4);
}

function drawHeader(ctx, theme, number, total, year) {
    ctx.strokeStyle = theme.muted;
    ctx.lineWidth = 3;
    ctx.strokeRect(PAD_X, PAD_TOP + 8, 16, 16);

    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `500 32px ${FONT_LABEL}`;
    ctx.fillStyle = theme.accent;
    ctx.fillText(`${number} / ${total}`, PAD_X + 34, PAD_TOP);

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.muted;
    ctx.fillText(String(year), CARD_W - PAD_X, PAD_TOP);
    ctx.textAlign = 'left';
}

function measureFooter(ctx, project) {
    const maxWidth = CARD_W - PAD_X * 2;
    const stackMaxWidth = maxWidth - 270;

    let stackSize = 30;
    ctx.font = `500 ${stackSize}px ${FONT_LABEL}`;
    if (ctx.measureText(project.stack).width > stackMaxWidth) {
        stackSize = 25;
        ctx.font = `500 ${stackSize}px ${FONT_LABEL}`;
    }
    if (ctx.measureText(project.stack).width > stackMaxWidth) {
        stackSize = 22;
    }
    const stackY = CARD_H - PAD_BOTTOM - Math.max(stackSize, 26) - 2;

    let titleSize = 82;
    let lineHeight = 90;
    ctx.font = `600 ${titleSize}px ${FONT_HEADLINE}`;
    let titleLines = wrapText(ctx, project.title, maxWidth);

    if (titleLines.length > 1) {
        titleSize = 62;
        lineHeight = 70;
        ctx.font = `600 ${titleSize}px ${FONT_HEADLINE}`;
        titleLines = wrapText(ctx, project.title, maxWidth);
    }

    const titleTop = stackY - 30 - titleLines.length * lineHeight;
    return {
        stackSize,
        stackY,
        titleSize,
        lineHeight,
        titleLines,
        titleTop,
        ruleY: titleTop - 30,
    };
}

function drawFooter(ctx, theme, project, footer) {
    ctx.strokeStyle = theme.rule;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD_X, footer.ruleY);
    ctx.lineTo(CARD_W - PAD_X, footer.ruleY);
    ctx.stroke();

    ctx.fillStyle = theme.ink;
    ctx.font = `600 ${footer.titleSize}px ${FONT_HEADLINE}`;
    let y = footer.titleTop;
    for (const line of footer.titleLines) {
        ctx.fillText(line, PAD_X, y);
        y += footer.lineHeight;
    }

    ctx.font = `500 ${footer.stackSize}px ${FONT_LABEL}`;
    ctx.fillStyle = theme.stack;
    ctx.fillText(project.stack, PAD_X, footer.stackY);

    // Subtle right-aligned "View Detail" action pill on the card footer row.
    const pillLabel = 'View Detail';
    ctx.save();
    ctx.font = `600 23px ${FONT_LABEL}`;
    const pillTextW = ctx.measureText(pillLabel).width;
    const pillPadX = 22;
    const pillW = pillTextW + pillPadX * 2;
    const pillH = 44;
    const pillX = CARD_W - PAD_X - pillW;
    const pillY = footer.stackY + footer.stackSize / 2 - pillH / 2;

    traceRoundedRect(ctx, pillX, pillY, pillW, pillH, 8);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = theme.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillLabel, pillX + pillW / 2, pillY + pillH / 2 + 1);
    ctx.restore();
}

// Left: oversized index number. Right: framed HD thumbnail with optional light mat.
function drawThumbnailZone(ctx, img, theme, number, zoneTop, zoneBottom) {
    const zoneH = Math.max(250, zoneBottom - zoneTop);
    const matPad = theme.thumbMat ? 10 : 0;
    const outerH = Math.min(Math.round(zoneH * 0.94), 500);
    const outerW = Math.min(Math.round(outerH * 1.85), 980);
    const outerX = CARD_W - PAD_X - outerW;
    const outerY = Math.round(zoneTop + (zoneH - outerH) * 0.5);
    const outerRadius = 18;

    const thumbX = outerX + matPad;
    const thumbY = outerY + matPad;
    const thumbW = outerW - matPad * 2;
    const thumbH = outerH - matPad * 2;
    const innerRadius = Math.max(10, outerRadius - Math.round(matPad * 0.6));

    // Left column: large index number + small accent bar
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `600 248px ${FONT_HEADLINE}`;
    ctx.fillStyle = theme.accent;
    const numY = Math.round(outerY + Math.max(0, (outerH - 250) * 0.26));
    ctx.fillText(number, PAD_X - 8, numY);

    ctx.fillStyle = theme.rule;
    ctx.fillRect(PAD_X, numY + 258, 92, 5);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(PAD_X, numY + 258, 42, 5);
    ctx.restore();

    // Soft drop shadow and optional light mat behind the screenshot
    ctx.save();
    traceRoundedRect(ctx, outerX, outerY, outerW, outerH, outerRadius);
    ctx.shadowColor = 'rgba(24, 29, 23, 0.2)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = theme.thumbMat || theme.bg;
    ctx.fill();
    ctx.restore();

    // Cropped screenshot inside rounded inner frame
    ctx.save();
    traceRoundedRect(ctx, thumbX, thumbY, thumbW, thumbH, innerRadius);
    ctx.clip();
    drawCoverImage(ctx, img, thumbX, thumbY, thumbW, thumbH);
    ctx.restore();

    // Subtle hairline border around the outer frame
    ctx.save();
    traceRoundedRect(ctx, outerX, outerY, outerW, outerH, outerRadius);
    ctx.strokeStyle = theme.thumbMat ? 'rgba(24, 29, 23, 0.14)' : theme.border;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
}

// Geometric motifs used when a project has no screenshot yet.
const MOTIFS = {
    grid(ctx, theme, number) {
        ctx.font = `600 260px ${FONT_HEADLINE}`;
        ctx.fillStyle = theme.accent;
        ctx.fillText(number, PAD_X - 8, 175);

        const bx = CARD_W - PAD_X - 280;
        const by = 188;
        ctx.strokeStyle = theme.rule;
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, 280, 180);
        ctx.beginPath();
        ctx.moveTo(bx + 140, by);
        ctx.lineTo(bx + 140, by + 180);
        ctx.moveTo(bx, by + 90);
        ctx.lineTo(bx + 280, by + 90);
        ctx.stroke();
        ctx.fillStyle = theme.accent;
        ctx.fillRect(bx + 140, by, 140, 90);
    },

    bars(ctx, theme, number) {
        ctx.font = `600 240px ${FONT_HEADLINE}`;
        ctx.fillStyle = 'rgba(241, 245, 249, 0.14)';
        ctx.fillText(number, PAD_X - 6, 175);

        const heights = [64, 118, 88, 168, 134, 210];
        const barW = 30;
        const gap = 22;
        const baseY = 408;
        const startX = CARD_W - PAD_X - (heights.length * barW + (heights.length - 1) * gap);
        heights.forEach((h, i) => {
            ctx.fillStyle = i === heights.length - 1 ? theme.accent : 'rgba(241, 245, 249, 0.24)';
            ctx.fillRect(startX + i * (barW + gap), baseY - h, barW, h);
        });
    },

    frame(ctx, _theme, number) {
        const boxW = 320;
        const boxH = 240;
        const bx = CARD_W - PAD_X - boxW;
        const by = 166;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, boxW, boxH);
        ctx.font = `600 180px ${FONT_HEADLINE}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(number, bx + boxW / 2, by + boxH / 2 + 8);
    },

    crosshair(ctx, _theme, number) {
        const cx = CARD_W - PAD_X - 180;
        const cy = 285;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 110, 0, Math.PI * 2);
        ctx.moveTo(cx - 150, cy);
        ctx.lineTo(cx + 150, cy);
        ctx.moveTo(cx, cy - 130);
        ctx.lineTo(cx, cy + 130);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx + 76, cy - 52, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `600 230px ${FONT_HEADLINE}`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.fillText(number, PAD_X - 6, 172);
    },

    badge(ctx, theme, number) {
        const bw = 290;
        const bh = 250;
        const bx = CARD_W - PAD_X - bw;
        const by = 160;
        traceRoundedRect(ctx, bx, by, bw, bh, 42);
        ctx.fillStyle = theme.accent;
        ctx.fill();

        ctx.fillStyle = theme.badgeInk;
        ctx.textAlign = 'center';
        ctx.font = `500 54px ${FONT_LABEL}`;
        ctx.fillText('No', bx + bw / 2, by + 34);
        ctx.font = `600 132px ${FONT_HEADLINE}`;
        ctx.fillText(number, bx + bw / 2, by + 98);
    },

    wave(ctx, theme, number) {
        const count = 20;
        const barW = 10;
        const gap = 16;
        const totalW = count * barW + (count - 1) * gap;
        const startX = CARD_W - PAD_X - totalW;
        const midY = 290;
        for (let i = 0; i < count; i++) {
            const amp = Math.sin((i / (count - 1)) * Math.PI) * (0.45 + 0.55 * Math.abs(Math.cos(i * 0.72)));
            const barH = Math.max(22, amp * 210);
            ctx.fillStyle = i % 4 === 0 ? theme.accent : theme.rule;
            ctx.fillRect(startX + i * (barW + gap), midY - barH / 2, barW, barH);
        }

        ctx.font = `600 230px ${FONT_HEADLINE}`;
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 0.22;
        ctx.fillText(number, PAD_X - 6, 175);
        ctx.globalAlpha = 1;
    },
};

function drawMotif(ctx, theme, number) {
    const draw = MOTIFS[theme.motif];
    if (!draw) return;
    ctx.save();
    draw(ctx, theme, number);
    ctx.restore();
}

function traceRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawCoverImage(ctx, img, dx, dy, dw, dh) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const targetRatio = dw / Math.max(1, dh);
    const srcRatio = iw / Math.max(1, ih);

    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;
    if (srcRatio > targetRatio) {
        sw = ih * targetRatio;
        sx = (iw - sw) * 0.5;
    } else {
        sh = iw / targetRatio;
        sy = (ih - sh) * 0.5;
    }

    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (ctx.measureText(candidate).width > maxWidth && line) {
            lines.push(line);
            line = word;
        } else {
            line = candidate;
        }
    }
    if (line) lines.push(line);
    return lines;
}
