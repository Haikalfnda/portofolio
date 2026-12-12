/*
| Home gallery controller: loads project cards, tracks scroll/drag/keyboard
| input, smoothly morphs between 3D Liquid-Glass Spiral Helix and Reel Flux
| horizontal wave ribbon, and hands drawing off to WebGL (or Canvas2D).
|
| Module map (resources/js/spiral/):
|   config.js           helix dimensions, camera, and input constants
|   themes.js           per-project color palettes and fallback motifs
|   geometry.js         camera distance, perspective matrix, morph & hit-testing
|   shaders.js          WebGL morphable vertex + liquid-glass / edge-flare fragment shaders
|   webgl-renderer.js   WebGL2 / WebGL1 curved card renderer
|   canvas-renderer.js  Canvas2D image-strip fallback when WebGL is unavailable
|   card-texture.js     offscreen HD editorial card + framed thumbnail drawer
|   project-modal.js    project detail <dialog> wiring
*/
import { renderCardCanvas } from './spiral/card-texture.js';
import { createCanvasRenderer } from './spiral/canvas-renderer.js';
import {
    AUTO_SPEED,
    CARDS_EACH_SIDE,
    CLICK_MAX_DISTANCE,
    DRAG_SPEED_X,
    DRAG_SPEED_Y,
    EASING,
    WHEEL_SPEED,
} from './spiral/config.js';
import { isPointOnCard, viewLayoutFor } from './spiral/geometry.js';
import { openProject } from './spiral/project-modal.js';
import { createWebGLRenderer } from './spiral/webgl-renderer.js';

export { openProject };

const LAYOUT_STORAGE_KEY = 'portfolio-gallery-mode';
const MORPH_DURATION_MS = 950;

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

    const projects = parseProjects(dataEl.textContent);
    if (projects === null) {
        showError();
        return;
    }
    if (!projects.length) {
        loadingEl?.classList.add('hidden');
        return;
    }

    const renderer = createWebGLRenderer(canvas) || createCanvasRenderer(canvas);
    if (!renderer) {
        showError();
        return;
    }

    const total = String(projects.length).padStart(2, '0');
    const cards = loadProjectCards(projects, total, renderer);

    const statusEl = document.getElementById('spiral-status');
    const motionBtn = document.getElementById('btn-toggle-motion');
    const layoutBtn = document.getElementById('btn-toggle-layout');

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const savedMode = getSavedLayoutMode();

    const state = {
        autoRotate: !prefersReducedMotion,
        layoutMode: savedMode, // 'spiral' | 'reel'
        morph: savedMode === 'reel' ? 1 : 0, // 0 = 3D Spiral Helix, 1 = Reel Flux Ribbon
        morphAnim: null,
        targetAngle: 0,
        currentAngle: 0,
        prevAngle: 0,
        signedSpin: 0,
        spinDirection: 1,
        wavePhase: 0,
        reelWaveAmp: 0,
        activeIndex: -1,
        isDragging: false,
        dragDistance: 0,
        dragAngleVel: 0,
        lastX: 0,
        lastY: 0,
        hoveredSlot: null,
        visibleSlots: [],
        lastMotion: {
            time: 0,
            spinEnergy: 0,
            signedSpin: 0,
            spinDirection: 1,
            morph: savedMode === 'reel' ? 1 : 0,
            wavePhase: 0,
            reelWaveAmp: 0,
        },
        view: viewLayoutFor(1440, 900),
    };

    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));
        // Supersample slightly on 1x displays so curved typography stays crisp.
        const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2.5);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        const prevStep = state.view.cardStep;
        state.view = viewLayoutFor(width, height);
        // Preserve the current card index when crossing between desktop and portrait mobile.
        if (prevStep && prevStep !== state.view.cardStep) {
            const ratio = state.view.cardStep / prevStep;
            state.currentAngle *= ratio;
            state.targetAngle *= ratio;
            state.prevAngle *= ratio;
        }
        renderer.resize(canvas.width, canvas.height, width, height, dpr);
    }

    function updateActiveProject(index) {
        if (index === state.activeIndex || index < 0 || index >= projects.length) return;
        state.activeIndex = index;
    }

    function stepCard(direction) {
        const cardStep = state.view.cardStep;
        const nextSlot = Math.round(state.targetAngle / cardStep) + direction;
        state.targetAngle = nextSlot * cardStep;
        window.setTimeout(() => {
            const project = projects[state.activeIndex];
            if (!project || !statusEl) return;
            const number = String(state.activeIndex + 1).padStart(2, '0');
            statusEl.textContent = `Proyek ${number} dari ${total}: ${project.title}`;
        }, 450);
    }

    function setAutoRotate(enabled) {
        state.autoRotate = enabled;
        if (!motionBtn) return;
        motionBtn.setAttribute('aria-label', enabled ? 'Jeda animasi galeri' : 'Putar animasi galeri');
        motionBtn.querySelector('[data-icon="pause"]')?.classList.toggle('hidden', !enabled);
        motionBtn.querySelector('[data-icon="play"]')?.classList.toggle('hidden', enabled);
    }

    function syncLayoutButton() {
        if (!layoutBtn) return;
        const isReel = state.layoutMode === 'reel';
        layoutBtn.setAttribute('aria-pressed', String(isReel));
        layoutBtn.setAttribute('aria-label', isReel ? 'Ganti ke animasi Spiral 3D' : 'Ganti ke animasi Reel Flux');
        layoutBtn.querySelector('[data-layout-icon="reel"]')?.classList.toggle('hidden', isReel);
        layoutBtn.querySelector('[data-layout-icon="spiral"]')?.classList.toggle('hidden', !isReel);
        const labelEl = layoutBtn.querySelector('[data-layout-label]');
        if (labelEl) {
            labelEl.textContent = isReel ? 'Spiral 3D' : 'Reel Flux';
        }
    }

    function setLayoutMode(nextMode, { animate = true } = {}) {
        const normalized = nextMode === 'reel' ? 'reel' : 'spiral';
        state.layoutMode = normalized;
        saveLayoutMode(normalized);
        syncLayoutButton();

        const targetMorph = normalized === 'reel' ? 1 : 0;
        if (!animate || prefersReducedMotion) {
            state.morph = targetMorph;
            state.morphAnim = null;
        } else {
            state.morphAnim = {
                from: state.morph,
                to: targetMorph,
                startedAt: performance.now(),
                durationMs: MORPH_DURATION_MS,
            };
            // Center the active card smoothly and send a gentle wave pulse as cards uncoil onto Reel Flux.
            const nearestSlot = Math.round(state.currentAngle / state.view.cardStep);
            state.targetAngle = nearestSlot * state.view.cardStep;
            if (normalized === 'reel') {
                state.reelWaveAmp = Math.max(state.reelWaveAmp, 0.34);
            }
        }

        if (statusEl) {
            statusEl.textContent = normalized === 'reel' ? 'Animasi galeri: Reel Flux' : 'Animasi galeri: Spiral 3D';
        }
    }

    function hitTest(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const py = clientY - rect.top;
        // Visible slots are sorted back-to-front, so iterate in reverse to pick the top card.
        for (let i = state.visibleSlots.length - 1; i >= 0; i--) {
            const slot = state.visibleSlots[i];
            if (isPointOnCard(px, py, slot.angle, state.view, state.lastMotion)) return slot;
        }
        return null;
    }

    function drawFrame(now) {
        // Advance smooth Spiral <-> Reel Flux morph transition.
        if (state.morphAnim) {
            const elapsed = now - state.morphAnim.startedAt;
            const t = Math.max(0, Math.min(1, elapsed / state.morphAnim.durationMs));
            state.morph = lerp(state.morphAnim.from, state.morphAnim.to, easeInOutCubic(t));
            if (t >= 1) {
                state.morph = state.morphAnim.to;
                state.morphAnim = null;
            }
        }

        if (!state.isDragging) {
            if (state.autoRotate && !state.morphAnim) {
                const autoStep = lerp(AUTO_SPEED, AUTO_SPEED * 0.56, state.morph);
                state.targetAngle += autoStep;
            }
            const settle = lerp(EASING, 0.095, state.morph);
            state.currentAngle += (state.targetAngle - state.currentAngle) * settle;
        }

        const motion = updateSpinMotion(state, now, prefersReducedMotion);
        state.lastMotion = motion;

        const slots = buildVisibleSlots(state.currentAngle, state.view.cardStep, projects.length, state.morph);
        state.visibleSlots = slots;

        const frontSlot = pickFrontSlot(slots);
        if (frontSlot) updateActiveProject(frontSlot.projectIndex);

        renderer.render(slots, cards, state.view, motion);
        requestAnimationFrame(drawFrame);
    }

    // Footer controls
    setAutoRotate(state.autoRotate);
    syncLayoutButton();
    motionBtn?.addEventListener('click', () => setAutoRotate(!state.autoRotate));
    layoutBtn?.addEventListener('click', () => setLayoutMode(state.layoutMode === 'reel' ? 'spiral' : 'reel'));

    // Pointer drag + click-to-open
    canvas.addEventListener('pointerdown', (e) => {
        state.isDragging = true;
        state.dragDistance = 0;
        state.dragAngleVel = 0;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        canvas.style.cursor = 'grabbing';
        canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!state.isDragging) {
            state.hoveredSlot = hitTest(e.clientX, e.clientY);
            canvas.style.cursor = state.hoveredSlot ? 'pointer' : 'grab';
            return;
        }
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        state.dragDistance += Math.hypot(dx, dy);
        state.lastX = e.clientX;
        state.lastY = e.clientY;

        // Match 1:1 horizontal pixel tracking on Reel Flux while preserving 3D drag feel on Spiral.
        const pxPerReelSlot = (state.view.reelStepX / Math.max(0.001, state.view.worldHalfW * 2)) * state.view.width;
        const reelDragX = state.view.cardStep / Math.max(120, pxPerReelSlot);
        const dragSpeedX = lerp(DRAG_SPEED_X, reelDragX, state.morph);
        const dragSpeedY = lerp(DRAG_SPEED_Y, 0, state.morph);

        const angleDelta = -(dx * dragSpeedX + dy * dragSpeedY);
        state.currentAngle += angleDelta;
        state.targetAngle = state.currentAngle;
        state.dragAngleVel = state.dragAngleVel * 0.55 + angleDelta * 0.45;
    });

    canvas.addEventListener('pointerup', (e) => {
        if (!state.isDragging) return;
        state.isDragging = false;
        const hit = hitTest(e.clientX, e.clientY);
        canvas.style.cursor = hit ? 'pointer' : 'grab';
        const tapTolerance = e.pointerType === 'touch' ? 12 : CLICK_MAX_DISTANCE;
        if (state.dragDistance < tapTolerance) {
            const index = hit ? hit.projectIndex : state.activeIndex;
            if (index >= 0) openProject(projects[index], index, total);
        } else if (state.morph > 0.35) {
            // Inertial coast on Reel Flux flick so the sine wave ripples and gradually settles flat.
            const maxFling = state.view.cardStep * 2.2;
            const coast = Math.max(-maxFling, Math.min(maxFling, state.dragAngleVel * 8.5));
            state.targetAngle = state.currentAngle + coast;
        }
    });

    canvas.addEventListener('pointercancel', () => {
        state.isDragging = false;
        canvas.style.cursor = state.hoveredSlot ? 'pointer' : 'grab';
    });

    canvas.addEventListener('pointerleave', () => {
        if (!state.isDragging) {
            state.hoveredSlot = null;
            canvas.style.cursor = 'grab';
        }
    });

    // Mouse wheel (both vertical and horizontal) + keyboard arrows
    canvas.addEventListener(
        'wheel',
        (e) => {
            e.preventDefault();
            const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            const wheelScale = lerp(WHEEL_SPEED, WHEEL_SPEED * 1.18, state.morph);
            state.targetAngle += delta * wheelScale;
        },
        { passive: false },
    );

    window.addEventListener('keydown', (e) => {
        if (document.querySelector('dialog[open]')) return;
        if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') stepCard(-1);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') stepCard(1);
    });

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    loadingEl?.classList.add('hidden');
    requestAnimationFrame(drawFrame);
}

function getSavedLayoutMode() {
    try {
        return window.localStorage.getItem(LAYOUT_STORAGE_KEY) === 'reel' ? 'reel' : 'spiral';
    } catch {
        return 'spiral';
    }
}

function saveLayoutMode(mode) {
    try {
        window.localStorage.setItem(LAYOUT_STORAGE_KEY, mode);
    } catch {
        // Storage may be unavailable in restricted contexts.
    }
}

function parseProjects(rawJson) {
    try {
        const parsed = JSON.parse(rawJson || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return null;
    }
}

// Creates each card's initial canvas texture, then refreshes it when images or webfonts finish loading.
function loadProjectCards(projects, total, renderer) {
    const size = renderer.textureSize;
    const cards = projects.map((project, index) => {
        const canvas = renderCardCanvas(project, index, total, size, null);
        return {
            canvas,
            image: null,
            texture: renderer.uploadTexture(null, canvas),
        };
    });

    const redrawCard = (index) => {
        const card = cards[index];
        card.canvas = renderCardCanvas(projects[index], index, total, size, card.image);
        card.texture = renderer.uploadTexture(card.texture, card.canvas);
    };

    projects.forEach((project, index) => {
        if (!project.image) return;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
            cards[index].image = img;
            redrawCard(index);
        };
        img.onerror = () => console.warn(`Gambar proyek gagal dimuat: ${project.image}`);
        img.src = project.image;
    });

    if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
            cards.forEach((_, index) => redrawCard(index));
        });
    }

    return cards;
}

// Computes smoothed velocity for both Spiral liquid-glass bending and Reel Flux speed-reactive sine wave.
function updateSpinMotion(state, now, prefersReducedMotion) {
    const delta = state.currentAngle - state.prevAngle;
    state.prevAngle = state.currentAngle;

    if (Math.abs(delta) > 0.0002) {
        state.spinDirection = delta >= 0 ? 1 : -1;
    }

    const instant = Math.max(-1, Math.min(1, delta / 0.022));
    const autoFloor = state.autoRotate && !state.isDragging ? 0.24 : 0;
    const target = Math.abs(instant) >= autoFloor ? instant : state.spinDirection * autoFloor;
    const ease = Math.abs(target) > Math.abs(state.signedSpin) ? 0.2 : 0.075;
    state.signedSpin += (target - state.signedSpin) * ease;

    // Reel Flux shared speed-reactive sine wave: surges during drag/wheel, settles flat when still.
    if (prefersReducedMotion) {
        state.reelWaveAmp = 0;
    } else {
        const slotVel = delta / Math.max(0.001, state.view.cardStep);
        const targetWave = Math.min(1.35, Math.abs(slotVel) * 34);
        const waveEase = targetWave > state.reelWaveAmp ? 0.22 : 0.068;
        state.reelWaveAmp += (targetWave - state.reelWaveAmp) * waveEase;
        if (state.reelWaveAmp < 0.0008 && targetWave < 0.0008) {
            state.reelWaveAmp = 0;
        }
        state.wavePhase += delta * 2.5 + (state.autoRotate && !state.isDragging ? 0.012 : 0);
    }

    return {
        time: (now || 0) * 0.001,
        spinEnergy: Math.abs(state.signedSpin),
        signedSpin: state.signedSpin,
        spinDirection: state.spinDirection,
        morph: state.morph,
        wavePhase: state.wavePhase,
        reelWaveAmp: state.reelWaveAmp,
    };
}

// Builds the window of visible slots around the current angle, sorted back-to-front.
function buildVisibleSlots(currentAngle, cardStep, projectCount, morph) {
    const center = Math.round(currentAngle / cardStep);
    const slots = [];
    for (let offset = -CARDS_EACH_SIDE; offset <= CARDS_EACH_SIDE; offset++) {
        const slotIndex = center + offset;
        const angle = slotIndex * cardStep - currentAngle;
        const projectIndex = ((slotIndex % projectCount) + projectCount) % projectCount;
        const spiralDepth = Math.cos(angle);
        const reelOrder = -Math.abs(offset);
        slots.push({
            projectIndex,
            angle,
            depth: spiralDepth,
            sortKey: lerp(spiralDepth, reelOrder, morph),
        });
    }
    slots.sort((a, b) => a.sortKey - b.sortKey);
    return slots;
}

// Picks the card closest to front-center so the active index stays synced across both modes.
function pickFrontSlot(slots) {
    let best = slots[0];
    let bestScore = -Infinity;
    for (const slot of slots) {
        const score = slot.depth - Math.abs(slot.angle) * 0.65;
        if (score > bestScore) {
            bestScore = score;
            best = slot;
        }
    }
    return best;
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
