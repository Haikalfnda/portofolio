/*
| Spiral Flux gallery: HD 3D curved project cards wrapped along a continuous helix.
| Rendered with WebGL (mipmap + anisotropic filtering + sub-pixel AA edges) for
| razor-sharp typography and photography at any curve angle, with an automatic
| Canvas2D fallback when WebGL is unavailable.
*/

const STEP_THETA = 0.85;
const HALF_SLOTS = 7;
const AUTO_SPEED = 0.0036;
const RADIUS = 2.55;
const CARD_ARC = 0.77;
const CARD_ASPECT = 1.82;
const CARD_HEIGHT = (RADIUS * CARD_ARC) / CARD_ASPECT;
const PITCH = 0.72;
const CARD_TILT_FACTOR = 0.16;
const FOV_RAD = (26 * Math.PI) / 180;
const BASE_CAM_Z = 13.8;
const SEG_U = 56;
const SEG_V = 8;
const PAD_U = 0.022;
const PAD_V = 0.062;

// Page surface color (#f6fbf2) normalized for subtle back-side depth lift.
const BG_RGB = [246 / 255, 251 / 255, 242 / 255];

/*
| Per-project editorial card palettes tuned to each project thumbnail's brand hue,
| paired with high-contrast text and a bright gallery mat so dark thumbnails never
| blend into the card surface.
*/
const CARD_THEMES = [
    {
        // 01 Bioskop Y2K: blush-lavender surface echoing magenta-rose & cosmic violet.
        bg: '#F5ECF3',
        border: '#DEC7D8',
        ink: '#1E1324',
        muted: '#533B5C',
        accent: '#C21F5B',
        stack: '#4B2E83',
        rule: '#E3CFE0',
        thumbMat: '#FFFFFF',
        motif: 'grid',
    },
    {
        // 02 RuteX: deep midnight navy matching the dark-mode traffic UI + bright mat.
        bg: '#1B254B',
        border: '#313F75',
        ink: '#FFFFFF',
        muted: '#C3D0F5',
        accent: '#7DD3FC',
        stack: '#C7D2FE',
        rule: 'rgba(199, 210, 254, 0.24)',
        thumbMat: '#F4F7FF',
        motif: 'bars',
    },
    {
        // 03 CinemaVerse: cinema crimson red echoing its dark-red brand + bright mat.
        bg: '#B41B22',
        border: '#D1383F',
        ink: '#FFFFFF',
        muted: '#FFE1E3',
        accent: '#FFE4E6',
        stack: '#FFD8DB',
        rule: 'rgba(255, 228, 230, 0.28)',
        thumbMat: '#FFF8F8',
        motif: 'frame',
    },
    {
        // 04 FitTrack: crisp glacier cyan echoing the glowing aqua/blue mobile UI.
        bg: '#E3F4F8',
        border: '#A7D3DF',
        ink: '#0E2233',
        muted: '#335366',
        accent: '#0A6C82',
        stack: '#0E5A8A',
        rule: '#C1E2EB',
        thumbMat: '#FFFFFF',
        motif: 'crosshair',
    },
    {
        // 05 Placeholder card: portfolio deep ink charcoal.
        bg: '#181D17',
        border: '#2E382E',
        ink: '#F6FBF2',
        muted: '#B8C7B7',
        accent: '#86EFAC',
        badgeInk: '#181D17',
        stack: '#B9E2FF',
        rule: '#2D372D',
        thumbMat: '#F6FBF2',
        motif: 'badge',
    },
    {
        // 06 Placeholder card: portfolio forest green.
        bg: '#00652C',
        border: '#197D44',
        ink: '#FFFFFF',
        muted: '#D3FFD5',
        accent: '#D3FFD5',
        stack: '#E2FBE4',
        rule: 'rgba(211, 255, 213, 0.28)',
        thumbMat: '#F6FBF2',
        motif: 'wave',
    },
];

export function initSpiral() {
    const canvas = document.getElementById('spiral-canvas');
    const dataEl = document.getElementById('projects-data');
    const loadingEl = document.getElementById('spiral-loading');
    const errorEl = document.getElementById('spiral-error');
    if (!canvas || !dataEl) return;

    const showError = () => {
        loadingEl?.classList.add('hidden');
        canvas.classList.add('hidden');
        errorEl?.classList.remove('hidden');
    };

    let projects = [];
    try {
        projects = JSON.parse(dataEl.textContent || '[]');
    } catch {
        showError();
        return;
    }

    if (!projects.length) {
        loadingEl?.classList.add('hidden');
        return;
    }

    const total = String(projects.length).padStart(2, '0');
    const renderer = createWebGLRenderer(canvas) || createCanvas2DRenderer(canvas);
    if (!renderer) {
        showError();
        return;
    }

    const counterEl = document.getElementById('spiral-counter');
    const inspectBtn = document.getElementById('btn-inspect');
    const statusEl = document.getElementById('spiral-status');
    const motionBtn = document.getElementById('btn-toggle-motion');

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let autoRotate = !reducedMotion.matches;

    const texSize = renderer.textureSize;
    const sources = projects.map((p, i) => {
        const cardCanvas = renderEditorialCard(p, i, total, texSize.w, texSize.h, null);
        return {
            el: cardCanvas,
            imageEl: null,
            texture: renderer.uploadTexture(null, cardCanvas),
        };
    });

    projects.forEach((p, i) => {
        if (!p.image) return;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
            sources[i].imageEl = img;
            const cardCanvas = renderEditorialCard(p, i, total, texSize.w, texSize.h, img);
            sources[i].el = cardCanvas;
            sources[i].texture = renderer.uploadTexture(sources[i].texture, cardCanvas);
        };
        img.onerror = () => {
            console.warn(`Gambar proyek gagal dimuat: ${p.image}`);
        };
        img.src = p.image;
    });

    // Re-render editorial cards once self-hosted webfonts finish loading so typography is sharp.
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            sources.forEach((s, i) => {
                const cardCanvas = renderEditorialCard(projects[i], i, total, texSize.w, texSize.h, s.imageEl);
                s.el = cardCanvas;
                s.texture = renderer.uploadTexture(s.texture, cardCanvas);
            });
        });
    }

    let targetAngle = 0;
    let currentAngle = 0;
    let prevAngle = 0;
    let spinEnergy = 0;
    let signedSpin = 0;
    let spinDirection = 1;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragDistance = 0;
    let activeIdx = -1;
    let hoveredSlot = null;
    let lastRenderSlots = [];
    let viewState = { width: 1, height: 1, camZ: BASE_CAM_Z };

    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));
        // Supersample slightly on 1x monitors for crisp HD text & smooth curves.
        const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2.5);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        viewState = {
            width,
            height,
            camZ: computeCamZ(width, height),
        };
        renderer.resize(canvas.width, canvas.height, width, height, dpr);
    }

    function updateCaption(idx) {
        if (idx === activeIdx || idx < 0 || idx >= projects.length) return;
        activeIdx = idx;
        const p = projects[idx];
        const num = String(idx + 1).padStart(2, '0');
        counterEl.textContent = `${num} / ${total}`;
        inspectBtn.setAttribute('aria-label', `Buka detail proyek ${num} dari ${total}: ${p.title}`);
    }

    function buildVisibleSlots(angle) {
        const centerK = Math.round(angle / STEP_THETA);
        const slots = [];
        for (let offset = -HALF_SLOTS; offset <= HALF_SLOTS; offset++) {
            const k = centerK + offset;
            const helixTheta = k * STEP_THETA - angle;
            const projIdx = ((k % projects.length) + projects.length) % projects.length;
            const depth = Math.cos(helixTheta);
            const yCenter = -helixTheta * PITCH;
            slots.push({ k, projIdx, helixTheta, depth, yCenter });
        }
        // Back-to-front draw order ensures clean anti-aliased edges over background cards.
        slots.sort((a, b) => a.depth - b.depth);
        return slots;
    }

    function pickFrontSlot(slots) {
        let best = slots[0];
        let bestScore = -Infinity;
        for (const s of slots) {
            const verticalPenalty = Math.abs(s.helixTheta) * 0.65;
            const score = s.depth - verticalPenalty;
            if (score > bestScore) {
                bestScore = score;
                best = s;
            }
        }
        return best;
    }

    function drawFrame(now) {
        if (!isDragging) {
            if (autoRotate) targetAngle += AUTO_SPEED;
            currentAngle += (targetAngle - currentAngle) * 0.085;
        }

        // Track signed angular velocity so upward vs downward rotation bends the ribbon directionally.
        const deltaAngle = currentAngle - prevAngle;
        prevAngle = currentAngle;
        if (Math.abs(deltaAngle) > 0.0002) {
            spinDirection = deltaAngle >= 0 ? 1 : -1;
        }
        const instantSigned = Math.max(-1, Math.min(1, deltaAngle / 0.022));
        const autoFloor = autoRotate && !isDragging ? 0.24 : 0;
        const targetSigned =
            Math.abs(instantSigned) >= autoFloor ? instantSigned : spinDirection * autoFloor;
        const easeSigned = Math.abs(targetSigned) > Math.abs(signedSpin) ? 0.2 : 0.075;
        signedSpin += (targetSigned - signedSpin) * easeSigned;
        spinEnergy = Math.abs(signedSpin);

        const slots = buildVisibleSlots(currentAngle);
        lastRenderSlots = slots;

        const front = pickFrontSlot(slots);
        if (front) updateCaption(front.projIdx);

        renderer.render(slots, sources, viewState, {
            time: (now || 0) * 0.001,
            spinEnergy,
            signedSpin,
            spinDir: spinDirection,
        });
        requestAnimationFrame(drawFrame);
    }

    function step(direction) {
        // Snap smoothly to the adjacent slot index so every press centers a card cleanly.
        const nextK = Math.round(targetAngle / STEP_THETA) + direction;
        targetAngle = nextK * STEP_THETA;
        window.setTimeout(() => {
            const p = projects[activeIdx];
            if (p) statusEl.textContent = `Proyek ${String(activeIdx + 1).padStart(2, '0')} dari ${total}: ${p.title}`;
        }, 450);
    }

    function setAutoRotate(on) {
        autoRotate = on;
        motionBtn.setAttribute('aria-label', on ? 'Jeda putaran galeri' : 'Putar galeri otomatis');
        motionBtn.querySelector('[data-icon="pause"]').classList.toggle('hidden', !on);
        motionBtn.querySelector('[data-icon="play"]').classList.toggle('hidden', on);
    }

    setAutoRotate(autoRotate);
    motionBtn.addEventListener('click', () => setAutoRotate(!autoRotate));
    document.getElementById('btn-prev').addEventListener('click', () => step(-1));
    document.getElementById('btn-next').addEventListener('click', () => step(1));
    inspectBtn.addEventListener('click', () => openProject(projects[activeIdx], activeIdx, total));

    function hitTestPointer(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const py = clientY - rect.top;
        // Iterate front-to-back so front cards win over occluded back cards.
        for (let i = lastRenderSlots.length - 1; i >= 0; i--) {
            const slot = lastRenderSlots[i];
            if (isPointInsideProjectedCard(px, py, slot.helixTheta, viewState)) {
                return slot;
            }
        }
        return null;
    }

    canvas.addEventListener('pointerdown', (e) => {
        isDragging = true;
        dragDistance = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        canvas.style.cursor = 'grabbing';
        canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!isDragging) {
            const hit = hitTestPointer(e.clientX, e.clientY);
            hoveredSlot = hit;
            canvas.style.cursor = hit ? 'pointer' : 'grab';
            return;
        }
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        dragDistance += Math.hypot(dx, dy);
        lastX = e.clientX;
        lastY = e.clientY;
        // Both horizontal and vertical drag rotate the helix smoothly upward or downward.
        currentAngle -= dx * 0.0055 + dy * 0.0052;
        targetAngle = currentAngle;
    });

    const endDrag = (e) => {
        if (!isDragging) return;
        isDragging = false;
        const hit = hitTestPointer(e.clientX, e.clientY);
        canvas.style.cursor = hit ? 'pointer' : 'grab';
        if (dragDistance < 6) {
            const targetIdx = hit ? hit.projIdx : activeIdx;
            if (targetIdx >= 0) openProject(projects[targetIdx], targetIdx, total);
        }
    };

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', () => {
        isDragging = false;
        canvas.style.cursor = hoveredSlot ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerleave', () => {
        if (!isDragging) {
            hoveredSlot = null;
            canvas.style.cursor = 'grab';
        }
    });

    canvas.addEventListener(
        'wheel',
        (e) => {
            e.preventDefault();
            const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            targetAngle += delta * 0.0026;
        },
        { passive: false },
    );

    window.addEventListener('keydown', (e) => {
        if (document.querySelector('dialog[open]')) return;
        if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1);
    });

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    loadingEl?.classList.add('hidden');
    requestAnimationFrame(drawFrame);
}

function computeCamZ(width, height) {
    const aspect = Math.max(0.35, width / Math.max(1, height));
    const tanHalfFov = Math.tan(FOV_RAD * 0.5);
    // Keep the full cylinder diameter comfortably inside narrow mobile viewports.
    const minZForWidth = (RADIUS * 1.24) / (tanHalfFov * aspect) + RADIUS * 0.55;
    return Math.max(BASE_CAM_Z, minZForWidth);
}

/*
| 3D projection helpers shared by WebGL uniforms, hit-testing, and Canvas2D fallback.
*/
function makePerspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad * 0.5);
    const nf = 1.0 / (near - far);
    return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0,
    ]);
}

function projectHelixPoint(helixTheta, localAngle, vOffset, viewState) {
    const theta = helixTheta + localAngle;
    const turn = Math.abs(Math.sin(theta));
    const edgeCurl = Math.pow(turn, 3.6);
    const radialR = RADIUS * (1.0 + edgeCurl * 0.038);
    const x = Math.sin(theta) * radialR;
    const z = Math.cos(theta) * radialR;
    const y = -(helixTheta + localAngle * CARD_TILT_FACTOR) * PITCH + vOffset * CARD_HEIGHT * (1.0 + edgeCurl * 0.34);

    const vz = viewState.camZ - z;
    if (vz <= 0.1) return null;

    const f = 1.0 / Math.tan(FOV_RAD * 0.5);
    const aspect = viewState.width / Math.max(1, viewState.height);
    const ndcX = (x * (f / aspect)) / vz;
    const ndcY = (y * f) / vz;

    return {
        x: (ndcX * 0.5 + 0.5) * viewState.width,
        y: (0.5 - ndcY * 0.5) * viewState.height,
        z,
        vz,
    };
}

function isPointInsideProjectedCard(px, py, helixTheta, viewState) {
    const slices = 8;
    for (let s = 0; s < slices; s++) {
        const a0 = (s / slices - 0.5) * CARD_ARC;
        const a1 = ((s + 1) / slices - 0.5) * CARD_ARC;
        const tl = projectHelixPoint(helixTheta, a0, 0.5, viewState);
        const tr = projectHelixPoint(helixTheta, a1, 0.5, viewState);
        const br = projectHelixPoint(helixTheta, a1, -0.5, viewState);
        const bl = projectHelixPoint(helixTheta, a0, -0.5, viewState);
        if (!tl || !tr || !br || !bl) continue;
        if (pointInTriangle(px, py, tl, tr, br) || pointInTriangle(px, py, tl, br, bl)) {
            return true;
        }
    }
    return false;
}

function pointInTriangle(px, py, a, b, c) {
    const d1 = (px - b.x) * (a.y - b.y) - (a.x - b.x) * (py - b.y);
    const d2 = (px - c.x) * (b.y - c.y) - (b.x - c.x) * (py - c.y);
    const d3 = (px - a.x) * (c.y - a.y) - (c.x - a.x) * (py - a.y);
    const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNeg && hasPos);
}

/*
| Pure WebGL2 (with WebGL1 fallback) curved card renderer.
| Renders a 48x4 curved cylindrical mesh per card with trilinear mipmapping,
| anisotropic filtering (up to 16x), readable double-sided UVs, and fwidth AA.
*/
function createWebGLRenderer(canvas) {
    const attrs = { alpha: true, antialias: true, depth: true, premultipliedAlpha: true, powerPreference: 'high-performance' };
    let isWebGL2 = true;
    let gl = canvas.getContext('webgl2', attrs);
    if (!gl) {
        isWebGL2 = false;
        gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
    }
    if (!gl) return null;

    const derivExt = isWebGL2 ? null : gl.getExtension('OES_standard_derivatives');
    const anisoExt =
        gl.getExtension('EXT_texture_filter_anisotropic') ||
        gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
        gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    const maxAniso = anisoExt ? Math.min(gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4, 16) : 1;

    const vsSource = isWebGL2
        ? `#version 300 es
           precision highp float;
           in vec2 aUv;
           uniform mat4 uProj;
           uniform float uCardTheta;
           uniform float uRadius;
           uniform float uCardArc;
           uniform float uCardHeight;
           uniform float uPitch;
           uniform float uTiltFactor;
           uniform float uCamZ;
           uniform vec2 uPad;
           uniform float uSpinEnergy;
           uniform float uSignedSpin;
           out vec2 vCardUv;
           out vec3 vNormal;
           out vec3 vViewDir;
           out float vWorldZ;
           out float vSideX;
           out float vEdgeCurl;
           void main() {
               vec2 cardUv = vec2(
                   mix(-uPad.x, 1.0 + uPad.x, aUv.x),
                   mix(-uPad.y, 1.0 + uPad.y, aUv.y)
               );
               float localAngle = (cardUv.x - 0.5) * uCardArc;
               float theta = uCardTheta + localAngle;

               // Liquid-lens J-flare at the outer left/right silhouette turns:
               // top edge sweeps smoothly upward and bottom edge sweeps downward.
               float turn = abs(sin(theta));
               float edgeCurl = pow(turn, 3.6);
               float vNorm = 0.5 - cardUv.y;
               float isTop = smoothstep(-0.5, 0.5, vNorm);
               float dirBias = mix(1.0 - 0.36 * uSignedSpin, 1.0 + 0.36 * uSignedSpin, isTop);
               float flare = edgeCurl * (0.34 + 0.24 * uSpinEnergy) * dirBias;

               // Directional vertical bow & helical sweep so up vs down rotation feels physical.
               float xSpan = (cardUv.x - 0.5) * 2.0;
               float spinBow = (1.0 - xSpan * xSpan) * (-0.11 * uSignedSpin)
                             + edgeCurl * (0.17 * uSignedSpin);

               float radialR = uRadius * (1.0 + edgeCurl * 0.038 * (1.0 + 0.4 * uSpinEnergy));
               float x = sin(theta) * radialR;
               float z = cos(theta) * radialR;
               float y = -(uCardTheta + localAngle * uTiltFactor) * uPitch
                       + vNorm * uCardHeight * (1.0 + flare)
                       + spinBow;

               vec3 worldPos = vec3(x, y, z);
               vec3 viewPos = vec3(x, y, z - uCamZ);
               gl_Position = uProj * vec4(viewPos, 1.0);
               vCardUv = cardUv;
               vNormal = normalize(vec3(sin(theta), 0.0, cos(theta)));
               vViewDir = normalize(vec3(0.0, 0.0, uCamZ) - worldPos);
               vWorldZ = z;
               vSideX = x;
               vEdgeCurl = edgeCurl;
           }`
        : `precision highp float;
           attribute vec2 aUv;
           uniform mat4 uProj;
           uniform float uCardTheta;
           uniform float uRadius;
           uniform float uCardArc;
           uniform float uCardHeight;
           uniform float uPitch;
           uniform float uTiltFactor;
           uniform float uCamZ;
           uniform vec2 uPad;
           uniform float uSpinEnergy;
           uniform float uSignedSpin;
           varying vec2 vCardUv;
           varying vec3 vNormal;
           varying vec3 vViewDir;
           varying float vWorldZ;
           varying float vSideX;
           varying float vEdgeCurl;
           void main() {
               vec2 cardUv = vec2(
                   mix(-uPad.x, 1.0 + uPad.x, aUv.x),
                   mix(-uPad.y, 1.0 + uPad.y, aUv.y)
               );
               float localAngle = (cardUv.x - 0.5) * uCardArc;
               float theta = uCardTheta + localAngle;

               float turn = abs(sin(theta));
               float edgeCurl = pow(turn, 3.6);
               float vNorm = 0.5 - cardUv.y;
               float isTop = smoothstep(-0.5, 0.5, vNorm);
               float dirBias = mix(1.0 - 0.36 * uSignedSpin, 1.0 + 0.36 * uSignedSpin, isTop);
               float flare = edgeCurl * (0.34 + 0.24 * uSpinEnergy) * dirBias;

               float xSpan = (cardUv.x - 0.5) * 2.0;
               float spinBow = (1.0 - xSpan * xSpan) * (-0.11 * uSignedSpin)
                             + edgeCurl * (0.17 * uSignedSpin);

               float radialR = uRadius * (1.0 + edgeCurl * 0.038 * (1.0 + 0.4 * uSpinEnergy));
               float x = sin(theta) * radialR;
               float z = cos(theta) * radialR;
               float y = -(uCardTheta + localAngle * uTiltFactor) * uPitch
                       + vNorm * uCardHeight * (1.0 + flare)
                       + spinBow;

               vec3 worldPos = vec3(x, y, z);
               vec3 viewPos = vec3(x, y, z - uCamZ);
               gl_Position = uProj * vec4(viewPos, 1.0);
               vCardUv = cardUv;
               vNormal = normalize(vec3(sin(theta), 0.0, cos(theta)));
               vViewDir = normalize(vec3(0.0, 0.0, uCamZ) - worldPos);
               vWorldZ = z;
               vSideX = x;
               vEdgeCurl = edgeCurl;
           }`;

    const useFwidth = isWebGL2 || Boolean(derivExt);
    const fsSource = isWebGL2
        ? `#version 300 es
           precision highp float;
           in vec2 vCardUv;
           in vec3 vNormal;
           in vec3 vViewDir;
           in float vWorldZ;
           in float vSideX;
           in float vEdgeCurl;
           uniform sampler2D uTex;
           uniform float uRadius;
           uniform vec3 uBgColor;
           uniform float uTime;
           uniform float uSpinEnergy;
           uniform float uSignedSpin;
           uniform float uSpinDir;
           out vec4 outColor;

           float cardRectMask(vec2 uv, vec2 fw, float softness) {
               vec2 edge = max(fw * 1.25, vec2(softness));
               float mx = smoothstep(0.0, edge.x, uv.x) * smoothstep(0.0, edge.x, 1.0 - uv.x);
               float my = smoothstep(0.0, edge.y, uv.y) * smoothstep(0.0, edge.y, 1.0 - uv.y);
               return mx * my;
           }

           void main() {
               vec2 baseUv = gl_FrontFacing ? vCardUv : vec2(1.0 - vCardUv.x, vCardUv.y);
               vec2 fw = max(fwidth(vCardUv), vec2(0.00045));

               // 3D Fresnel grazing angle: 0 when facing camera, 1 at curved side turn.
               float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));
               float fresnel = clamp(1.0 - ndotv, 0.0, 1.0);
               float bend = pow(fresnel, 1.65);

               // Liquid-glass optical strength: razor-sharp at front center, rich liquid prism along flared turns & spin.
               float edgeFocus = max(smoothstep(0.14, 0.85, bend), smoothstep(0.22, 0.92, vEdgeCurl));
               float spinBoost = uSpinEnergy * (0.28 + 0.72 * edgeFocus);
               float prismAmt = edgeFocus * (0.95 + uSpinEnergy * 0.65) + uSpinEnergy * 0.24 * fresnel;

               // Directional cylindrical liquid-lens distortion following upward vs downward travel.
               float distY = baseUv.y - 0.5;
               float dirTrail = -uSignedSpin * 0.014 * (0.35 + 0.65 * edgeFocus);
               float wave = sin(baseUv.y * 12.0 - uTime * 3.4 * uSpinDir + baseUv.x * 5.0) * 0.0032 * spinBoost;
               float lensY = distY * 0.03 * edgeFocus * (1.0 + uSpinEnergy * 0.5);
               float dispY = distY * (0.048 * edgeFocus + 0.028 * spinBoost) + dirTrail;
               float dispX = (0.016 * edgeFocus + 0.012 * spinBoost) * (vSideX >= 0.0 ? 1.0 : -1.0) * (gl_FrontFacing ? 1.0 : -1.0);

               // Prismatic RGB UV offsets: amber/red shifts slightly inward, cyan/blue arcs outward.
               vec2 uvR = baseUv + vec2(dispX * 0.55, dispY * 0.65 + wave);
               vec2 uvG = baseUv + vec2(0.0, lensY * 0.35 + wave * 0.45);
               vec2 uvB = baseUv + vec2(-dispX * 0.85, -dispY * 1.1 - wave);

               // Soft optical blur only on the curved liquid-glass rim, zero blur on flat front text.
               float blurSoft = edgeFocus * 0.009 + spinBoost * 0.005;
               float maskR = cardRectMask(uvR, fw, blurSoft);
               float maskG = cardRectMask(uvG, fw, blurSoft * 0.65);
               float maskB = cardRectMask(uvB, fw, blurSoft * 1.25);

               // Multi-tap vertical optical softening inside the grazing glass bend.
               float tapOff = edgeFocus * 0.0055 + spinBoost * 0.003;
               vec2 cR = clamp(uvR, 0.001, 0.999);
               vec2 cG = clamp(uvG, 0.001, 0.999);
               vec2 cB = clamp(uvB, 0.001, 0.999);

               float rVal = mix(
                   texture(uTex, cR).r,
                   0.5 * (texture(uTex, clamp(cR + vec2(0.0, tapOff), 0.001, 0.999)).r +
                          texture(uTex, clamp(cR - vec2(0.0, tapOff), 0.001, 0.999)).r),
                   clamp(prismAmt * 0.65, 0.0, 0.75)
               );
               float gVal = texture(uTex, cG).g;
               float bVal = mix(
                   texture(uTex, cB).b,
                   0.5 * (texture(uTex, clamp(cB + vec2(0.0, tapOff * 1.2), 0.001, 0.999)).b +
                          texture(uTex, clamp(cB - vec2(0.0, tapOff * 1.2), 0.001, 0.999)).b),
                   clamp(prismAmt * 0.75, 0.0, 0.8)
               );

               vec3 texColor = vec3(rVal, gVal, bVal);

               // Gentle cylindrical curvature shading.
               float shade = mix(0.93, 1.0, smoothstep(0.0, 0.65, ndotv));
               texColor *= shade;

               // Keep back cards solid and readable with a slight atmospheric depth lift.
               float depthNorm = clamp((vWorldZ / uRadius + 1.0) * 0.5, 0.0, 1.0);
               float backLift = (1.0 - smoothstep(0.18, 0.72, depthNorm)) * 0.13;
               texColor = mix(texColor, uBgColor, backLift);

               // Liquid-glass Fresnel specular light sweep gliding vertically with up/down rotation.
               float glossCenter = 0.5 + sin(uTime * 1.15 * uSpinDir) * 0.22 + (vSideX / uRadius) * 0.32 - uSignedSpin * 0.14;
               float glossDiag = (baseUv.x * 0.75 + baseUv.y * 0.45) - glossCenter;
               float specularBand = exp(-glossDiag * glossDiag * 22.0) * (0.08 + 0.18 * uSpinEnergy) * (0.35 + 0.65 * fresnel);
               float fresnelGlass = pow(fresnel, 2.2) * (0.16 + 0.18 * uSpinEnergy);
               // Subtle internal liquid-lens refraction arc right inside the flared silhouette turn.
               float lensArc = exp(-pow((vEdgeCurl - 0.68) / 0.22, 2.0)) * (0.14 + 0.18 * uSpinEnergy);
               vec3 glassSheen = vec3(0.94, 0.99, 1.0) * (specularBand + fresnelGlass) + vec3(0.56, 0.82, 1.0) * lensArc;

               // Refracted dual-band liquid-glass bevel along the curved top/bottom edges:
               // sky-blue outer caustic + warm amber inner caustic (matching curved acrylic refraction).
               float insideX = smoothstep(-0.005, 0.015, baseUv.x) * smoothstep(-0.005, 0.015, 1.0 - baseUv.x);
               float edgeDistTop = baseUv.y;
               float edgeDistBot = 1.0 - baseUv.y;
               float signedEdge = min(edgeDistTop, edgeDistBot); // < 0 outside card, > 0 inside card

               float outerBlueBand = exp(-pow((signedEdge + 0.022) / 0.022, 2.0)) * insideX * prismAmt;
               float innerAmberBand = exp(-pow((signedEdge - 0.014) / 0.019, 2.0)) * insideX * prismAmt;
               float sideGlassEdge = pow(fresnel, 3.0) * cardRectMask(baseUv, fw, 0.004) * (0.3 + 0.45 * uSpinEnergy);

               vec3 cyanCaustic = vec3(0.44, 0.74, 0.99);
               vec3 amberCaustic = vec3(0.96, 0.73, 0.41);

               // Combine card core + subtle chromatic edge fringe + refracted bevel caustics.
               float coreAlpha = clamp(max(maskG, max(maskR, maskB) * 0.88), 0.0, 1.0);
               vec3 bodyColor = texColor + glassSheen * maskG;

               // Add chromatic content fringe where R/B masks separate near edges.
               float blueFringe = clamp(maskB - maskG, 0.0, 1.0) * prismAmt;
               float amberFringe = clamp(maskR - maskB, 0.0, 1.0) * prismAmt;
               bodyColor = mix(bodyColor, cyanCaustic, blueFringe * 0.72);
               bodyColor = mix(bodyColor, amberCaustic, amberFringe * 0.55);

               // Layer the refracted outer blue & inner amber liquid-glass rim arcs.
               float causticAlpha = clamp(outerBlueBand * 0.62 + innerAmberBand * 0.36, 0.0, 0.85);
               vec3 causticColor = cyanCaustic * (outerBlueBand * 0.95) + amberCaustic * (innerAmberBand * 0.78);

               // Blend interior amber refraction gently over the curved border; emit outer cyan arc cleanly.
               vec3 finalColor = mix(bodyColor, amberCaustic, innerAmberBand * 0.42 * coreAlpha);
               finalColor = mix(finalColor, cyanCaustic, sideGlassEdge * 0.26);

               float outerArcAlpha = outerBlueBand * 0.58 * (1.0 - coreAlpha);
               float finalAlpha = clamp(coreAlpha + outerArcAlpha, 0.0, 1.0);
               if (finalAlpha < 0.015) discard;

               vec3 premul = finalColor * coreAlpha + (cyanCaustic * 0.92 + amberCaustic * 0.12) * outerArcAlpha + causticColor * 0.14 * coreAlpha;
               outColor = vec4(premul, finalAlpha);
           }`
        : `${useFwidth ? '#extension GL_OES_standard_derivatives : enable\n' : ''}
           precision highp float;
           varying vec2 vCardUv;
           varying vec3 vNormal;
           varying vec3 vViewDir;
           varying float vWorldZ;
           varying float vSideX;
           varying float vEdgeCurl;
           uniform sampler2D uTex;
           uniform float uRadius;
           uniform vec3 uBgColor;
           uniform float uTime;
           uniform float uSpinEnergy;
           uniform float uSignedSpin;
           uniform float uSpinDir;

           float cardRectMask(vec2 uv, vec2 fw, float softness) {
               vec2 edge = max(fw * 1.25, vec2(softness));
               float mx = smoothstep(0.0, edge.x, uv.x) * smoothstep(0.0, edge.x, 1.0 - uv.x);
               float my = smoothstep(0.0, edge.y, uv.y) * smoothstep(0.0, edge.y, 1.0 - uv.y);
               return mx * my;
           }

           void main() {
               vec2 baseUv = gl_FrontFacing ? vCardUv : vec2(1.0 - vCardUv.x, vCardUv.y);
               vec2 fw = ${useFwidth ? 'max(fwidth(vCardUv), vec2(0.00045))' : 'vec2(0.002)'};

               float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));
               float fresnel = clamp(1.0 - ndotv, 0.0, 1.0);
               float bend = pow(fresnel, 1.65);

               float edgeFocus = max(smoothstep(0.14, 0.85, bend), smoothstep(0.22, 0.92, vEdgeCurl));
               float spinBoost = uSpinEnergy * (0.28 + 0.72 * edgeFocus);
               float prismAmt = edgeFocus * (0.95 + uSpinEnergy * 0.65) + uSpinEnergy * 0.24 * fresnel;

               float distY = baseUv.y - 0.5;
               float dirTrail = -uSignedSpin * 0.014 * (0.35 + 0.65 * edgeFocus);
               float wave = sin(baseUv.y * 12.0 - uTime * 3.4 * uSpinDir + baseUv.x * 5.0) * 0.0032 * spinBoost;
               float lensY = distY * 0.03 * edgeFocus * (1.0 + uSpinEnergy * 0.5);
               float dispY = distY * (0.048 * edgeFocus + 0.028 * spinBoost) + dirTrail;
               float dispX = (0.016 * edgeFocus + 0.012 * spinBoost) * (vSideX >= 0.0 ? 1.0 : -1.0) * (gl_FrontFacing ? 1.0 : -1.0);

               vec2 uvR = baseUv + vec2(dispX * 0.55, dispY * 0.65 + wave);
               vec2 uvG = baseUv + vec2(0.0, lensY * 0.35 + wave * 0.45);
               vec2 uvB = baseUv + vec2(-dispX * 0.85, -dispY * 1.1 - wave);

               float blurSoft = edgeFocus * 0.009 + spinBoost * 0.005;
               float maskR = cardRectMask(uvR, fw, blurSoft);
               float maskG = cardRectMask(uvG, fw, blurSoft * 0.65);
               float maskB = cardRectMask(uvB, fw, blurSoft * 1.25);

               vec3 texColor = vec3(
                   texture2D(uTex, clamp(uvR, 0.001, 0.999)).r,
                   texture2D(uTex, clamp(uvG, 0.001, 0.999)).g,
                   texture2D(uTex, clamp(uvB, 0.001, 0.999)).b
               );

               float shade = mix(0.93, 1.0, smoothstep(0.0, 0.65, ndotv));
               texColor *= shade;

               float depthNorm = clamp((vWorldZ / uRadius + 1.0) * 0.5, 0.0, 1.0);
               float backLift = (1.0 - smoothstep(0.18, 0.72, depthNorm)) * 0.13;
               texColor = mix(texColor, uBgColor, backLift);

               float glossCenter = 0.5 + sin(uTime * 1.15 * uSpinDir) * 0.25 + (vSideX / uRadius) * 0.35;
               float glossDiag = (baseUv.x * 0.85 + baseUv.y * 0.25) - glossCenter;
               float specularBand = exp(-glossDiag * glossDiag * 26.0) * (0.07 + 0.16 * uSpinEnergy) * (0.35 + 0.65 * fresnel);
               float fresnelGlass = pow(fresnel, 2.4) * (0.14 + 0.16 * uSpinEnergy);
               vec3 glassSheen = vec3(0.95, 0.99, 1.0) * (specularBand + fresnelGlass);

               float insideX = smoothstep(-0.005, 0.015, baseUv.x) * smoothstep(-0.005, 0.015, 1.0 - baseUv.x);
               float signedEdge = min(baseUv.y, 1.0 - baseUv.y);
               float outerBlueBand = exp(-pow((signedEdge + 0.022) / 0.022, 2.0)) * insideX * prismAmt;
               float innerAmberBand = exp(-pow((signedEdge - 0.014) / 0.019, 2.0)) * insideX * prismAmt;

               vec3 cyanCaustic = vec3(0.44, 0.74, 0.99);
               vec3 amberCaustic = vec3(0.96, 0.73, 0.41);

               float coreAlpha = clamp(max(maskG, max(maskR, maskB) * 0.88), 0.0, 1.0);
               vec3 finalColor = mix(texColor + glassSheen * maskG, amberCaustic, innerAmberBand * 0.42 * coreAlpha);

               float outerArcAlpha = outerBlueBand * 0.58 * (1.0 - coreAlpha);
               float finalAlpha = clamp(coreAlpha + outerArcAlpha, 0.0, 1.0);
               if (finalAlpha < 0.015) discard;

               vec3 premul = finalColor * coreAlpha + (cyanCaustic * 0.92 + amberCaustic * 0.12) * outerArcAlpha;
               gl_FragColor = vec4(premul, finalAlpha);
           }`;

    const program = buildProgram(gl, vsSource, fsSource);
    if (!program) return null;

    // Build reusable curved-patch UV grid once.
    const uvs = [];
    const indices = [];
    for (let iy = 0; iy <= SEG_V; iy++) {
        const v = iy / SEG_V;
        for (let ix = 0; ix <= SEG_U; ix++) {
            uvs.push(ix / SEG_U, v);
        }
    }
    const stride = SEG_U + 1;
    for (let iy = 0; iy < SEG_V; iy++) {
        for (let ix = 0; ix < SEG_U; ix++) {
            const p00 = iy * stride + ix;
            const p10 = p00 + 1;
            const p01 = p00 + stride;
            const p11 = p01 + 1;
            indices.push(p00, p01, p10, p10, p01, p11);
        }
    }

    const uvBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);

    const idxBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const aUvLoc = gl.getAttribLocation(program, 'aUv');
    const uProjLoc = gl.getUniformLocation(program, 'uProj');
    const uCardThetaLoc = gl.getUniformLocation(program, 'uCardTheta');
    const uRadiusLoc = gl.getUniformLocation(program, 'uRadius');
    const uCardArcLoc = gl.getUniformLocation(program, 'uCardArc');
    const uCardHeightLoc = gl.getUniformLocation(program, 'uCardHeight');
    const uPitchLoc = gl.getUniformLocation(program, 'uPitch');
    const uTiltFactorLoc = gl.getUniformLocation(program, 'uTiltFactor');
    const uCamZLoc = gl.getUniformLocation(program, 'uCamZ');
    const uPadLoc = gl.getUniformLocation(program, 'uPad');
    const uTexLoc = gl.getUniformLocation(program, 'uTex');
    const uBgColorLoc = gl.getUniformLocation(program, 'uBgColor');
    const uTimeLoc = gl.getUniformLocation(program, 'uTime');
    const uSpinEnergyLoc = gl.getUniformLocation(program, 'uSpinEnergy');
    const uSignedSpinLoc = gl.getUniformLocation(program, 'uSignedSpin');
    const uSpinDirLoc = gl.getUniformLocation(program, 'uSpinDir');

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.enableVertexAttribArray(aUvLoc);
    gl.vertexAttribPointer(aUvLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuffer);

    gl.uniform1f(uRadiusLoc, RADIUS);
    gl.uniform1f(uCardArcLoc, CARD_ARC);
    gl.uniform1f(uCardHeightLoc, CARD_HEIGHT);
    gl.uniform1f(uPitchLoc, PITCH);
    gl.uniform1f(uTiltFactorLoc, CARD_TILT_FACTOR);
    gl.uniform2f(uPadLoc, PAD_U, PAD_V);
    gl.uniform1i(uTexLoc, 0);
    gl.uniform3fv(uBgColorLoc, BG_RGB);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    // WebGL2 supports NPOT mipmaps natively at sleek 1.82:1 HD (1920x1056);
    // WebGL1 uses power-of-two (2048x1024) so mipmaps + anisotropy always activate.
    const textureSize = isWebGL2 ? { w: 1920, h: 1056 } : { w: 2048, h: 1024 };

    return {
        textureSize,
        resize(pixelW, pixelH) {
            gl.viewport(0, 0, pixelW, pixelH);
        },
        uploadTexture(existing, sourceCanvas) {
            const tex = existing || gl.createTexture();
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.generateMipmap(gl.TEXTURE_2D);
            if (anisoExt) {
                gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
            }
            return tex;
        },
        render(slots, sources, viewState, motion) {
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            const aspect = viewState.width / Math.max(1, viewState.height);
            const proj = makePerspective(FOV_RAD, aspect, 0.5, 60.0);
            gl.uniformMatrix4fv(uProjLoc, false, proj);
            gl.uniform1f(uCamZLoc, viewState.camZ);
            gl.uniform1f(uTimeLoc, motion?.time || 0);
            gl.uniform1f(uSpinEnergyLoc, motion?.spinEnergy || 0);
            gl.uniform1f(uSignedSpinLoc, motion?.signedSpin || 0);
            gl.uniform1f(uSpinDirLoc, motion?.spinDir || 1);

            for (const slot of slots) {
                const src = sources[slot.projIdx];
                if (!src || !src.texture) continue;
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, src.texture);
                gl.uniform1f(uCardThetaLoc, slot.helixTheta);
                gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
            }
        },
    };
}

function buildProgram(gl, vsSource, fsSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn('WebGL link gagal:', gl.getProgramInfoLog(program));
        return null;
    }
    return program;
}

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn('WebGL shader gagal:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

/*
| High-resolution Canvas2D fallback (used only if WebGL is unavailable).
| Uses affine-sheared vertical strips so lines follow the helix smoothly without stairs.
*/
function createCanvas2DRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    return {
        textureSize: { w: 1820, h: 1000 },
        resize(_pixelW, _pixelH, _cssW, _cssH, dpr) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
        },
        uploadTexture(_existing, sourceCanvas) {
            return sourceCanvas;
        },
        render(slots, sources, viewState) {
            ctx.clearRect(0, 0, viewState.width, viewState.height);
            const strips = 36;
            for (const slot of slots) {
                const src = sources[slot.projIdx];
                if (!src || !src.el) continue;
                const el = src.el;
                const srcW = el.width;
                const srcH = el.height;

                ctx.save();
                ctx.globalAlpha = slot.depth >= 0 ? 1 : 0.88;
                for (let s = 0; s < strips; s++) {
                    const t0 = s / strips;
                    const t1 = (s + 1) / strips;
                    const a0 = (t0 - 0.5) * CARD_ARC;
                    const a1 = (t1 - 0.5) * CARD_ARC;
                    const tl = projectHelixPoint(slot.helixTheta, a0, 0.5, viewState);
                    const tr = projectHelixPoint(slot.helixTheta, a1, 0.5, viewState);
                    const bl = projectHelixPoint(slot.helixTheta, a0, -0.5, viewState);
                    if (!tl || !tr || !bl) continue;

                    const dx = tr.x - tl.x;
                    if (Math.abs(dx) < 0.25) continue;
                    const dy = tr.y - tl.y;
                    const hLeft = bl.y - tl.y;
                    if (hLeft < 1) continue;

                    const frontFacing = dx > 0;
                    const uStart = frontFacing ? t0 : 1 - t1;
                    const sx = uStart * srcW;
                    const sw = (t1 - t0) * srcW;

                    ctx.save();
                    const xStart = frontFacing ? tl.x : tr.x;
                    const yStart = frontFacing ? tl.y : tr.y;
                    const absDx = Math.abs(dx);
                    const slopeY = frontFacing ? dy : -dy;
                    ctx.transform(absDx + 0.65, slopeY, 0, hLeft, xStart, yStart);
                    ctx.drawImage(el, sx, 0, sw, srcH, 0, 0, 1, 1);
                    ctx.restore();
                }
                ctx.restore();
            }
        },
    };
}

/*
| HD editorial project card (rendered at 1920x1056 in WebGL2 / 2048x1024 in WebGL1).
| Keeps the unified card layout (index, year, title, stack) and mounts a crisp framed
| screenshot thumbnail when a project image is available.
*/
function renderEditorialCard(project, index, total, texW, texH, thumbnailImg = null) {
    const W = 1820;
    const H = 1000;
    const c = document.createElement('canvas');
    c.width = texW;
    c.height = texH;
    const g = c.getContext('2d');
    g.scale(texW / W, texH / H);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';

    const theme = CARD_THEMES[index % CARD_THEMES.length];
    const num = String(index + 1).padStart(2, '0');

    // Solid editorial surface + crisp 2px architectural border.
    g.fillStyle = theme.bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = theme.border;
    g.lineWidth = 4;
    g.strokeRect(2, 2, W - 4, H - 4);

    const padX = 88;
    const padTop = 72;
    const padBottom = 74;

    // Top metadata bar: square registration mark + index on left, year on right.
    g.strokeStyle = theme.muted;
    g.lineWidth = 3;
    g.strokeRect(padX, padTop + 8, 16, 16);

    g.textBaseline = 'top';
    g.textAlign = 'left';
    g.font = '500 32px "IBM Plex Mono", ui-monospace, monospace';
    g.fillStyle = theme.accent;
    g.fillText(`${num} / ${total}`, padX + 34, padTop);

    g.textAlign = 'right';
    g.fillStyle = theme.muted;
    g.fillText(String(project.year), W - padX, padTop);
    g.textAlign = 'left';

    // Measure bottom typographic block first so the showcase zone fits cleanly above the rule.
    const maxTextW = W - padX * 2;
    let stackFontSize = 30;
    g.font = `500 ${stackFontSize}px "IBM Plex Mono", ui-monospace, monospace`;
    if (g.measureText(project.stack).width > maxTextW) {
        stackFontSize = 24;
        g.font = `500 ${stackFontSize}px "IBM Plex Mono", ui-monospace, monospace`;
    }
    const stackY = H - padBottom - stackFontSize - 2;

    let titleFontSize = 82;
    let lineH = 90;
    g.font = `600 ${titleFontSize}px "Space Grotesk", ui-sans-serif, system-ui, sans-serif`;
    let titleLines = wrapText(g, project.title, maxTextW);
    if (titleLines.length > 1) {
        titleFontSize = 62;
        lineH = 70;
        g.font = `600 ${titleFontSize}px "Space Grotesk", ui-sans-serif, system-ui, sans-serif`;
        titleLines = wrapText(g, project.title, maxTextW);
    }
    const titleBlockTop = stackY - 30 - titleLines.length * lineH;
    const ruleY = titleBlockTop - 30;

    // Centerpiece: framed screenshot thumbnail when available, else geometric motif.
    if (thumbnailImg && (thumbnailImg.naturalWidth || thumbnailImg.width) > 0) {
        drawCardThumbnail(g, thumbnailImg, theme, num, W, padX, 146, ruleY - 32);
    } else {
        drawCardMotif(g, theme, num, W, H, padX);
    }

    // Hairline rule separating the showcase zone from the title block.
    g.strokeStyle = theme.rule;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(padX, ruleY);
    g.lineTo(W - padX, ruleY);
    g.stroke();

    g.fillStyle = theme.ink;
    g.font = `600 ${titleFontSize}px "Space Grotesk", ui-sans-serif, system-ui, sans-serif`;
    let y = titleBlockTop;
    for (const line of titleLines) {
        g.fillText(line, padX, y);
        y += lineH;
    }

    g.font = `500 ${stackFontSize}px "IBM Plex Mono", ui-monospace, monospace`;
    g.fillStyle = theme.stack;
    g.fillText(project.stack, padX, stackY);

    return c;
}

function drawCardThumbnail(g, img, theme, num, W, padX, zoneTop, zoneBottom) {
    const zoneH = Math.max(250, zoneBottom - zoneTop);
    const matPad = theme.thumbMat ? 10 : 0;
    const outerH = Math.min(Math.round(zoneH * 0.94), 500);
    const outerW = Math.min(Math.round(outerH * 1.85), 980);
    const outerX = W - padX - outerW;
    const outerY = Math.round(zoneTop + (zoneH - outerH) * 0.5);
    const outerRadius = 18;

    const thumbX = outerX + matPad;
    const thumbY = outerY + matPad;
    const thumbW = outerW - matPad * 2;
    const thumbH = outerH - matPad * 2;
    const innerRadius = Math.max(10, outerRadius - Math.round(matPad * 0.6));

    // Left column: sculptural index numeral + subtle accent rule paired with the thumbnail.
    g.save();
    g.textBaseline = 'top';
    g.textAlign = 'left';
    g.font = '600 248px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
    g.fillStyle = theme.accent;
    const numY = Math.round(outerY + Math.max(0, (outerH - 250) * 0.26));
    g.fillText(num, padX - 8, numY);

    g.fillStyle = theme.rule;
    g.fillRect(padX, numY + 258, 92, 5);
    g.fillStyle = theme.accent;
    g.fillRect(padX, numY + 258, 42, 5);
    g.restore();

    // Right column: elevated rounded frame (with optional light gallery mat for high separation).
    g.save();
    drawRoundedRect(g, outerX, outerY, outerW, outerH, outerRadius);
    g.shadowColor = 'rgba(24, 29, 23, 0.2)';
    g.shadowBlur = 28;
    g.shadowOffsetY = 10;
    g.fillStyle = theme.thumbMat || theme.bg;
    g.fill();
    g.restore();

    g.save();
    drawRoundedRect(g, thumbX, thumbY, thumbW, thumbH, innerRadius);
    g.clip();
    drawCoverImage(g, img, thumbX, thumbY, thumbW, thumbH);
    g.restore();

    g.save();
    drawRoundedRect(g, outerX, outerY, outerW, outerH, outerRadius);
    g.strokeStyle = theme.thumbMat ? 'rgba(24, 29, 23, 0.14)' : theme.border;
    g.lineWidth = 3;
    g.stroke();
    g.restore();
}

function drawCardMotif(g, theme, num, W, H, padX) {
    g.save();
    if (theme.motif === 'grid') {
        // Oversized forest-green index numeral + crisp modular grid specimen.
        g.font = '600 260px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
        g.fillStyle = theme.accent;
        g.fillText(num, padX - 8, 175);

        const bx = W - padX - 280;
        const by = 188;
        g.strokeStyle = theme.rule;
        g.lineWidth = 3;
        g.strokeRect(bx, by, 280, 180);
        g.beginPath();
        g.moveTo(bx + 140, by);
        g.lineTo(bx + 140, by + 180);
        g.moveTo(bx, by + 90);
        g.lineTo(bx + 280, by + 90);
        g.stroke();
        g.fillStyle = theme.accent;
        g.fillRect(bx + 140, by, 140, 90);
    } else if (theme.motif === 'bars') {
        // Minimal analytical bar geometry paired with crisp mint index.
        g.font = '600 240px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
        g.fillStyle = 'rgba(246, 251, 242, 0.12)';
        g.fillText(num, padX - 6, 175);

        const heights = [64, 118, 88, 168, 134, 210];
        const barW = 30;
        const gap = 22;
        const baseY = 408;
        const startX = W - padX - (heights.length * barW + (heights.length - 1) * gap);
        heights.forEach((bh, idx) => {
            g.fillStyle = idx === heights.length - 1 ? theme.accent : 'rgba(246, 251, 242, 0.24)';
            g.fillRect(startX + idx * (barW + gap), baseY - bh, barW, bh);
        });
    } else if (theme.motif === 'frame') {
        // Framed architectural index block inspired by clean editorial archive sheets.
        const boxW = 320;
        const boxH = 240;
        const bx = W - padX - boxW;
        const by = 166;
        g.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        g.lineWidth = 3;
        g.strokeRect(bx, by, boxW, boxH);
        g.font = '600 180px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
        g.fillStyle = '#FFFFFF';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(num, bx + boxW / 2, by + boxH / 2 + 8);
    } else if (theme.motif === 'crosshair') {
        // Clean transit coordinate axis + node circles.
        const cx = W - padX - 180;
        const cy = 285;
        g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(cx, cy, 110, 0, Math.PI * 2);
        g.moveTo(cx - 150, cy);
        g.lineTo(cx + 150, cy);
        g.moveTo(cx, cy - 130);
        g.lineTo(cx, cy + 130);
        g.stroke();

        g.fillStyle = '#FFFFFF';
        g.beginPath();
        g.arc(cx + 76, cy - 52, 14, 0, Math.PI * 2);
        g.fill();

        g.font = '600 230px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
        g.fillStyle = 'rgba(255, 255, 255, 0.92)';
        g.fillText(num, padX - 6, 172);
    } else if (theme.motif === 'badge') {
        // Rounded dark ink Swiss index block ("No 05").
        const bw = 290;
        const bh = 250;
        const bx = W - padX - bw;
        const by = 160;
        drawRoundedRect(g, bx, by, bw, bh, 42);
        g.fillStyle = theme.accent;
        g.fill();

        g.fillStyle = theme.badgeInk;
        g.textAlign = 'center';
        g.font = '500 54px "IBM Plex Mono", ui-monospace, monospace';
        g.fillText('No', bx + bw / 2, by + 34);
        g.font = '600 132px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
        g.fillText(num, bx + bw / 2, by + 98);
    } else if (theme.motif === 'wave') {
        // Harmonic vertical spectrum bars for audio synthesis.
        const count = 20;
        const barW = 10;
        const gap = 16;
        const totalW = count * barW + (count - 1) * gap;
        const startX = W - padX - totalW;
        const midY = 290;
        for (let i = 0; i < count; i++) {
            const amp = Math.sin((i / (count - 1)) * Math.PI) * (0.45 + 0.55 * Math.abs(Math.cos(i * 0.72)));
            const barH = Math.max(22, amp * 210);
            g.fillStyle = i % 4 === 0 ? theme.accent : 'rgba(246, 251, 242, 0.34)';
            g.fillRect(startX + i * (barW + gap), midY - barH / 2, barW, barH);
        }

        g.font = '600 230px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
        g.fillStyle = 'rgba(246, 251, 242, 0.14)';
        g.fillText(num, padX - 6, 175);
    }
    g.restore();
}

function drawRoundedRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
}

function drawCoverImage(g, img, dx, dy, dw, dh) {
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

    g.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function wrapText(g, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (g.measureText(test).width > maxWidth && line) {
            lines.push(line);
            line = word;
        } else {
            line = test;
        }
    }
    if (line) lines.push(line);
    return lines;
}

export function openProject(project, index, total) {
    const dialog = document.getElementById('project-modal');
    if (!project || !dialog) return;

    const num = String(index + 1).padStart(2, '0');
    const img = document.getElementById('modal-img');
    const placeholder = document.getElementById('modal-placeholder');
    const placeholderNote = document.getElementById('modal-placeholder-note');

    document.getElementById('modal-index').textContent = `${num} / ${total}`;
    document.getElementById('modal-title').textContent = project.title;
    document.getElementById('modal-year').textContent = project.year;
    document.getElementById('modal-stack').textContent = project.stack;
    document.getElementById('modal-desc').textContent = project.description;
    document.getElementById('modal-placeholder-number').textContent = num;

    const showPlaceholder = (message) => {
        if (placeholderNote) placeholderNote.textContent = message;
        img.classList.add('hidden');
        placeholder.classList.remove('hidden');
    };

    if (project.image) {
        img.onload = () => {
            img.classList.remove('hidden');
            placeholder.classList.add('hidden');
        };
        img.onerror = () => showPlaceholder('Gagal memuat tangkapan layar');
        img.alt = `Tangkapan layar ${project.title}`;
        showPlaceholder('Memuat tangkapan layar...');
        img.src = project.image;
        if (img.complete && img.naturalWidth > 0) img.onload();
    } else {
        img.removeAttribute('src');
        img.alt = '';
        showPlaceholder('Tangkapan layar belum tersedia');
    }

    dialog.showModal();
}
