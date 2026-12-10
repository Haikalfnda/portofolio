/*
| Spiral gallery controller: loads project cards, tracks scroll/drag/keyboard
| input, advances the animation loop, and hands drawing off to WebGL (or Canvas2D).
|
| Module map (resources/js/spiral/):
|   config.js           helix dimensions, camera, and input constants
|   themes.js           per-project color palettes and fallback motifs
|   geometry.js         camera distance, perspective matrix, and hit-testing
|   shaders.js          WebGL vertex + liquid-glass fragment shaders
|   webgl-renderer.js   WebGL2 / WebGL1 curved card renderer
|   canvas-renderer.js  Canvas2D fallback when WebGL is unavailable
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

    const counterEl = document.getElementById('spiral-counter');
    const inspectBtn = document.getElementById('btn-inspect');
    const statusEl = document.getElementById('spiral-status');
    const motionBtn = document.getElementById('btn-toggle-motion');

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = {
        autoRotate: !prefersReducedMotion,
        targetAngle: 0,
        currentAngle: 0,
        prevAngle: 0,
        signedSpin: 0,
        spinDirection: 1,
        activeIndex: -1,
        isDragging: false,
        dragDistance: 0,
        lastX: 0,
        lastY: 0,
        hoveredSlot: null,
        visibleSlots: [],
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
        const number = String(index + 1).padStart(2, '0');
        counterEl.textContent = `${number} / ${total}`;
        inspectBtn.setAttribute('aria-label', `Buka detail proyek ${number} dari ${total}: ${projects[index].title}`);
    }

    function stepCard(direction) {
        const cardStep = state.view.cardStep;
        const nextSlot = Math.round(state.targetAngle / cardStep) + direction;
        state.targetAngle = nextSlot * cardStep;
        window.setTimeout(() => {
            const project = projects[state.activeIndex];
            if (!project) return;
            const number = String(state.activeIndex + 1).padStart(2, '0');
            statusEl.textContent = `Proyek ${number} dari ${total}: ${project.title}`;
        }, 450);
    }

    function setAutoRotate(enabled) {
        state.autoRotate = enabled;
        motionBtn.setAttribute('aria-label', enabled ? 'Jeda putaran galeri' : 'Putar galeri otomatis');
        motionBtn.querySelector('[data-icon="pause"]').classList.toggle('hidden', !enabled);
        motionBtn.querySelector('[data-icon="play"]').classList.toggle('hidden', enabled);
    }

    function hitTest(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const py = clientY - rect.top;
        // Visible slots are sorted back-to-front, so iterate in reverse to pick the top card.
        for (let i = state.visibleSlots.length - 1; i >= 0; i--) {
            const slot = state.visibleSlots[i];
            if (isPointOnCard(px, py, slot.angle, state.view)) return slot;
        }
        return null;
    }

    function drawFrame(now) {
        if (!state.isDragging) {
            if (state.autoRotate) state.targetAngle += AUTO_SPEED;
            state.currentAngle += (state.targetAngle - state.currentAngle) * EASING;
        }

        const motion = updateSpinMotion(state, now);
        const slots = buildVisibleSlots(state.currentAngle, state.view.cardStep, projects.length);
        state.visibleSlots = slots;

        const frontSlot = pickFrontSlot(slots);
        if (frontSlot) updateActiveProject(frontSlot.projectIndex);

        renderer.render(slots, cards, state.view, motion);
        requestAnimationFrame(drawFrame);
    }

    // Footer buttons
    setAutoRotate(state.autoRotate);
    motionBtn.addEventListener('click', () => setAutoRotate(!state.autoRotate));
    document.getElementById('btn-prev').addEventListener('click', () => stepCard(-1));
    document.getElementById('btn-next').addEventListener('click', () => stepCard(1));
    inspectBtn.addEventListener('click', () => openProject(projects[state.activeIndex], state.activeIndex, total));

    // Pointer drag + click-to-open
    canvas.addEventListener('pointerdown', (e) => {
        state.isDragging = true;
        state.dragDistance = 0;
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
        state.currentAngle -= dx * DRAG_SPEED_X + dy * DRAG_SPEED_Y;
        state.targetAngle = state.currentAngle;
    });

    canvas.addEventListener('pointerup', (e) => {
        if (!state.isDragging) return;
        state.isDragging = false;
        const hit = hitTest(e.clientX, e.clientY);
        canvas.style.cursor = hit ? 'pointer' : 'grab';
        if (state.dragDistance < CLICK_MAX_DISTANCE) {
            const index = hit ? hit.projectIndex : state.activeIndex;
            if (index >= 0) openProject(projects[index], index, total);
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

    // Mouse wheel + keyboard arrows
    canvas.addEventListener(
        'wheel',
        (e) => {
            e.preventDefault();
            const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            state.targetAngle += delta * WHEEL_SPEED;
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

// Computes smoothed signed velocity so upward/downward rotation bends the liquid glass directionally.
function updateSpinMotion(state, now) {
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

    return {
        time: (now || 0) * 0.001,
        spinEnergy: Math.abs(state.signedSpin),
        signedSpin: state.signedSpin,
        spinDirection: state.spinDirection,
    };
}

// Builds the window of visible slots around the current angle, sorted back-to-front.
function buildVisibleSlots(currentAngle, cardStep, projectCount) {
    const center = Math.round(currentAngle / cardStep);
    const slots = [];
    for (let offset = -CARDS_EACH_SIDE; offset <= CARDS_EACH_SIDE; offset++) {
        const slotIndex = center + offset;
        const angle = slotIndex * cardStep - currentAngle;
        const projectIndex = ((slotIndex % projectCount) + projectCount) % projectCount;
        slots.push({
            projectIndex,
            angle,
            depth: Math.cos(angle),
        });
    }
    slots.sort((a, b) => a.depth - b.depth);
    return slots;
}

// Picks the card closest to front-center so the footer counter stays synced with the spiral.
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
