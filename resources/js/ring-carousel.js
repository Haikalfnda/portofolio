/*
| Interactive 3D Cylindrical Focal Ring Carousel (Project Detail Page).
|
| HorizonX-matched 3D geometry & choreography:
| - Six sharp-edged gallery panels orbit a tilted 3D cylinder (18deg pitch,
|   -5.5deg diagonal roll when open/spinning) in true perspective.
| - In focused view, the ring spreads horizontally (1.5x radius) and recedes
|   behind the bounded floating focal frame (never full screen), leaving the
|   flanking panels framing both sides in depth with subtle cursor sheen.
| - Clicking another panel (or stepping / auto-advancing) docks the active card,
|   pulls the cylinder forward and contracts it into a tight circular 3D drum
|   with diagonal roll, orbits along the shortest path with critically-damped
|   easing, then expands the ring back and lifts the chosen panel into focus.
| - Idle cycle: spins for 3 seconds then stops completely still for 10 seconds
|   before spinning again. Any user interaction cancels idle spin immediately
|   and resets the 10-second rest timer.
*/
import { applyAdaptiveChrome } from './ring/color.js';
import { DARK_STAGE_HEX, LIGHT_STAGE_HEX, PANEL_POSTERS, RING_CONFIG } from './ring/config.js';
import { getActiveTheme, initTheme } from './theme.js';

const WHEEL_COOLDOWN_MS = 260;

initTheme('dark');
initRingCarousel();

function initRingCarousel() {
    const pageEl = document.getElementById('ring-page');
    const stageEl = document.getElementById('ring-stage');
    const worldEl = document.getElementById('ring-world');
    const dataEl = document.getElementById('ring-projects-data');
    if (!pageEl || !stageEl || !worldEl || !dataEl) return;

    let projects = [];
    try {
        projects = JSON.parse(dataEl.textContent || '[]');
    } catch {
        return;
    }
    if (!projects.length) return;

    const initialIndex = Math.max(
        0,
        Math.min(projects.length - 1, Number.parseInt(pageEl.dataset.initialIndex || '0', 10) || 0),
    );

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const totalStr = String(projects.length).padStart(2, '0');
    const stepAngle = (Math.PI * 2) / projects.length;
    const nowInit = performance.now();

    const state = {
        panels: projects.map((p, i) => ({ ...p, displayNumber: String(i + 1).padStart(2, '0') })),
        panelNodes: [],
        activeIndex: initialIndex,
        pendingIndex: null,
        mode: 'focused', // 'focused' | 'open'
        phase: 'idle', // 'idle' | 'docking' | 'spinning' | 'focusing'
        ringAngle: -initialIndex * stepAngle,
        targetRingAngle: -initialIndex * stepAngle,
        ringVelocity: 0,
        focusProgress: 1,
        drumOpenProgress: 0,
        autoSpin: null, // active 3-second timed showcase spin
        idleSince: nowInit, // timestamp when carousel last settled completely still
        lastInteractionAt: nowInit,
        isDragging: false,
        dragStartedInFocus: false,
        dragMoved: false,
        dragStartX: 0,
        lastDragX: 0,
        dragVelocity: 0,
        hoveringActiveCard: false,
        pointerX: 0,
        pointerY: 0,
        smoothPtrX: 0,
        smoothPtrY: 0,
        lastWheelAt: 0,
        lastFrameTime: 0,
        stageW: 1,
        stageH: 1,
    };

    const counterEl = document.getElementById('ring-counter');
    const captionTitleEl = document.getElementById('ring-caption-title');
    const prevBtn = document.getElementById('btn-ring-prev');
    const nextBtn = document.getElementById('btn-ring-next');
    const statusEl = document.getElementById('ring-status');

    function resetIdleTimer() {
        const now = performance.now();
        state.idleSince = now;
        state.lastInteractionAt = now;
    }

    function cancelAutoSpin() {
        if (!state.autoSpin) return;
        state.autoSpin = null;
        state.targetRingAngle = state.ringAngle;
        state.ringVelocity = 0;
    }

    function markInteraction() {
        cancelAutoSpin();
        resetIdleTimer();
    }

    function mountPanels() {
        worldEl.replaceChildren();
        state.panelNodes = state.panels.map((panel, index) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ring-panel';
            btn.dataset.index = String(index);
            btn.setAttribute('aria-label', `${panel.displayNumber} ${panel.title}`);

            const face = createPanelFace(panel, index);
            const sheen = document.createElement('span');
            sheen.className = 'ring-panel-sheen';
            sheen.setAttribute('aria-hidden', 'true');

            btn.append(face, sheen);

            btn.addEventListener('click', (e) => {
                if (state.dragMoved) {
                    e.preventDefault();
                    return;
                }
                markInteraction();
                handlePanelClick(index);
            });

            btn.addEventListener('pointerenter', () => {
                if (index === state.activeIndex && state.mode === 'focused' && !state.autoSpin) {
                    state.hoveringActiveCard = true;
                }
            });

            btn.addEventListener('pointerleave', () => {
                if (state.hoveringActiveCard) {
                    state.hoveringActiveCard = false;
                    resetIdleTimer();
                }
            });

            btn.addEventListener('pointermove', (e) => {
                if (index !== state.activeIndex || state.mode !== 'focused' || prefersReducedMotion.matches) return;
                const rect = btn.getBoundingClientRect();
                const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
                const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
                sheen.style.setProperty('--sheen-x', `${nx.toFixed(1)}%`);
                sheen.style.setProperty('--sheen-y', `${ny.toFixed(1)}%`);
            });

            worldEl.appendChild(btn);
            return btn;
        });

        syncActiveMeta(state.activeIndex, false);
    }

    function createPanelFace(panel, index) {
        const face = document.createElement('span');
        face.className = 'ring-panel-face';

        if (panel.image) {
            const img = document.createElement('img');
            img.src = panel.image;
            img.alt = `Pratinjau ${panel.title}`;
            img.width = 1280;
            img.height = 800;
            img.decoding = 'async';
            img.draggable = false;
            img.className = 'block h-full w-full object-cover select-none';
            if (index === state.activeIndex) {
                img.setAttribute('fetchpriority', 'high');
            }
            face.appendChild(img);
        } else {
            const poster = PANEL_POSTERS[index % PANEL_POSTERS.length];
            face.style.backgroundColor = poster.bg;
            face.style.color = poster.fg;
            face.innerHTML = `
                <span class="flex h-full w-full flex-col justify-between p-4 text-left sm:p-10">
                    <span class="flex items-center justify-between font-headline text-[11px] font-medium opacity-80 sm:text-xs">
                        <span class="tabular-nums">${panel.displayNumber} / ${totalStr}</span>
                        <span class="tabular-nums">${escapeHtml(panel.year)}</span>
                    </span>
                    <span class="flex items-baseline gap-2 sm:gap-3">
                        <span class="font-headline text-4xl leading-none font-semibold tracking-tight sm:text-8xl" style="color: ${poster.accent}">${panel.displayNumber}</span>
                        <span class="font-headline text-[11px] font-medium opacity-65 sm:text-xs">${escapeHtml(poster.label)}</span>
                    </span>
                    <span class="flex flex-col gap-1 border-t pt-2.5 sm:gap-1.5 sm:pt-4" style="border-color: currentColor">
                        <span class="font-headline text-sm leading-snug font-semibold tracking-tight sm:text-2xl">${escapeHtml(panel.title)}</span>
                        <span class="truncate font-headline text-[11px] opacity-80 sm:text-xs">${escapeHtml(panel.stack)}</span>
                    </span>
                </span>
            `;
        }
        return face;
    }

    function syncActiveMeta(index, updateUrl = true) {
        const panel = state.panels[index];
        if (!panel) return;

        if (counterEl) counterEl.textContent = `${panel.displayNumber} / ${totalStr}`;
        if (captionTitleEl) captionTitleEl.textContent = panel.title;
        if (statusEl) statusEl.textContent = `Panel ${panel.displayNumber} dari ${totalStr}: ${panel.title}`;

        if (updateUrl && panel.url) {
            try {
                window.history.replaceState(null, '', panel.url);
                document.title = `${panel.title} · Haikalfnda`;
            } catch {
                // Ignore history restrictions in embedded contexts.
            }
        }
    }

    function shortestTargetAngle(current, targetIndex) {
        const desired = -targetIndex * stepAngle;
        const diff = Math.atan2(Math.sin(desired - current), Math.cos(desired - current));
        return current + diff;
    }

    function nearestIndexForAngle(angle) {
        const count = state.panels.length;
        return ((Math.round(-angle / stepAngle) % count) + count) % count;
    }

    // Start a timed 3-second HorizonX orbital spin, then stop completely for 10 seconds.
    function startTimedSpin(kind, now) {
        const count = state.panels.length;
        state.phase = 'idle';
        state.pendingIndex = null;
        state.ringVelocity = 0;

        if (kind === 'intro') {
            const targetIndex = state.activeIndex;
            const toAngle = -targetIndex * stepAngle;
            const fromAngle = toAngle + stepAngle * 2;
            state.mode = 'focused';
            state.ringAngle = fromAngle;
            state.targetRingAngle = toAngle;
            state.focusProgress = 0;
            state.drumOpenProgress = 1;
            state.autoSpin = {
                kind: 'intro',
                startedAt: now,
                durationMs: RING_CONFIG.idleSpinMs,
                fromAngle,
                toAngle,
                fromIndex: nearestIndexForAngle(fromAngle),
                targetIndex,
                switchedToTarget: false,
            };
            syncActiveMeta(nearestIndexForAngle(fromAngle), false);
            return;
        }

        if (kind === 'focus-advance') {
            const targetIndex = (state.activeIndex + 1) % count;
            const fromAngle = state.ringAngle;
            const toAngle = fromAngle - stepAngle;
            state.autoSpin = {
                kind: 'focus-advance',
                startedAt: now,
                durationMs: RING_CONFIG.idleSpinMs,
                fromAngle,
                toAngle,
                fromIndex: state.activeIndex,
                targetIndex,
                switchedToTarget: false,
            };
            return;
        }

        if (kind === 'open-spin') {
            const fromAngle = state.ringAngle;
            const toAngle = fromAngle - stepAngle * 2;
            const targetIndex = nearestIndexForAngle(toAngle);
            state.autoSpin = {
                kind: 'open-spin',
                startedAt: now,
                durationMs: RING_CONFIG.idleSpinMs,
                fromAngle,
                toAngle,
                fromIndex: state.activeIndex,
                targetIndex,
                switchedToTarget: false,
            };
        }
    }

    function stepAutoSpin(now) {
        const spin = state.autoSpin;
        if (!spin) return false;

        const rawT = clamp((now - spin.startedAt) / spin.durationMs, 0, 1);

        if (spin.kind === 'intro') {
            // 0.00 -> 0.72 (0s - 2.16s): tilted circular 3D drum orbits 2 panels into target.
            // 0.68 -> 1.00 (2.04s - 3.00s): ring expands & recedes while target glides into focus.
            const rotT = easeInOutCubic(clamp(rawT / 0.72, 0, 1));
            const liftT = easeOutCubic(clamp((rawT - 0.68) / 0.32, 0, 1));

            state.ringAngle = lerp(spin.fromAngle, spin.toAngle, rotT);
            state.targetRingAngle = spin.toAngle;
            state.drumOpenProgress = 1 - liftT;
            state.focusProgress = liftT;

            const currentIdx = rawT >= 0.65 ? spin.targetIndex : nearestIndexForAngle(state.ringAngle);
            if (currentIdx !== state.activeIndex) {
                state.activeIndex = currentIdx;
                syncActiveMeta(currentIdx, false);
            }
        } else if (spin.kind === 'focus-advance') {
            // 0.00 -> 0.24 (0s - 0.72s): dock outgoing card + pull drum forward & roll -5.5deg.
            // 0.16 -> 0.76 (0.48s - 2.28s): orbit tilted circular 3D drum smoothly to next card.
            // 0.70 -> 1.00 (2.10s - 3.00s): expand ring back & lift next card into floating focus.
            const dockT = easeInOutCubic(clamp(rawT / 0.24, 0, 1));
            const rotT = easeInOutCubic(clamp((rawT - 0.16) / 0.6, 0, 1));
            const liftT = easeOutCubic(clamp((rawT - 0.7) / 0.3, 0, 1));

            state.ringAngle = lerp(spin.fromAngle, spin.toAngle, rotT);
            state.targetRingAngle = spin.toAngle;

            if (rawT < 0.24) {
                state.focusProgress = 1 - dockT;
                state.drumOpenProgress = dockT;
            } else if (rawT < 0.7) {
                state.focusProgress = 0;
                state.drumOpenProgress = 1;
                if (!spin.switchedToTarget && rawT >= 0.45) {
                    spin.switchedToTarget = true;
                    state.activeIndex = spin.targetIndex;
                    syncActiveMeta(spin.targetIndex, true);
                }
            } else {
                if (!spin.switchedToTarget) {
                    spin.switchedToTarget = true;
                    state.activeIndex = spin.targetIndex;
                    syncActiveMeta(spin.targetIndex, true);
                }
                state.focusProgress = liftT;
                state.drumOpenProgress = 1 - liftT;
            }
        } else if (spin.kind === 'open-spin') {
            // Full 3-second eased orbital sweep in open tilted 3D cylinder mode, then stop.
            const rotT = easeInOutCubic(rawT);
            state.ringAngle = lerp(spin.fromAngle, spin.toAngle, rotT);
            state.targetRingAngle = spin.toAngle;
            state.focusProgress = 0;
            state.drumOpenProgress = 1;

            const nearest = nearestIndexForAngle(state.ringAngle);
            if (nearest !== state.activeIndex) {
                state.activeIndex = nearest;
                syncActiveMeta(nearest, false);
            }
        }

        if (rawT >= 1) {
            state.ringAngle = spin.toAngle;
            state.targetRingAngle = spin.toAngle;
            state.ringVelocity = 0;
            state.activeIndex = spin.targetIndex;
            state.focusProgress = state.mode === 'focused' ? 1 : 0;
            state.drumOpenProgress = state.mode === 'open' ? 1 : 0;
            state.autoSpin = null;
            state.phase = 'idle';
            state.idleSince = now;
            syncActiveMeta(spin.targetIndex, spin.kind === 'focus-advance');
        }

        return true;
    }

    function selectPanel(targetIndex) {
        const count = state.panels.length;
        const nextIndex = ((targetIndex % count) + count) % count;

        if (prefersReducedMotion.matches) {
            state.activeIndex = nextIndex;
            state.pendingIndex = null;
            state.phase = 'idle';
            state.targetRingAngle = shortestTargetAngle(state.ringAngle, nextIndex);
            state.ringAngle = state.targetRingAngle;
            state.ringVelocity = 0;
            state.focusProgress = state.mode === 'focused' ? 1 : 0;
            state.drumOpenProgress = state.mode === 'open' ? 1 : 0;
            syncActiveMeta(nextIndex, true);
            resetIdleTimer();
            return;
        }

        if (state.mode === 'focused' && state.focusProgress > 0.14 && nextIndex !== state.activeIndex) {
            // Choreographed HorizonX transition: dock -> contract & tilt drum -> shortest spin -> focus.
            state.pendingIndex = nextIndex;
            state.phase = 'docking';
            return;
        }

        state.activeIndex = nextIndex;
        state.pendingIndex = null;
        state.targetRingAngle = shortestTargetAngle(state.ringAngle, nextIndex);
        state.phase = state.mode === 'focused' ? 'spinning' : 'idle';
        syncActiveMeta(nextIndex, true);
    }

    function toggleOpenCylinder() {
        if (state.mode === 'focused') {
            state.mode = 'open';
            state.pendingIndex = null;
            state.phase = 'idle';
            state.hoveringActiveCard = false;
            state.targetRingAngle = shortestTargetAngle(state.ringAngle, state.activeIndex);
        } else {
            state.mode = 'focused';
            state.pendingIndex = null;
            state.targetRingAngle = shortestTargetAngle(state.ringAngle, state.activeIndex);
            state.phase = 'focusing';
        }

        if (prefersReducedMotion.matches) {
            state.focusProgress = state.mode === 'focused' ? 1 : 0;
            state.drumOpenProgress = state.mode === 'open' ? 1 : 0;
            state.ringAngle = state.targetRingAngle;
            state.phase = 'idle';
        }
        resetIdleTimer();
    }

    function handlePanelClick(index) {
        if (state.mode === 'focused') {
            if (index === state.activeIndex && state.phase === 'idle') {
                toggleOpenCylinder();
            } else {
                selectPanel(index);
            }
            return;
        }

        state.mode = 'focused';
        state.activeIndex = index;
        state.pendingIndex = null;
        state.targetRingAngle = shortestTargetAngle(state.ringAngle, index);
        state.phase = prefersReducedMotion.matches ? 'idle' : 'spinning';
        if (prefersReducedMotion.matches) {
            state.ringAngle = state.targetRingAngle;
            state.focusProgress = 1;
            state.drumOpenProgress = 0;
        }
        syncActiveMeta(index, true);
    }

    function stepBy(delta) {
        const base = state.pendingIndex !== null ? state.pendingIndex : state.activeIndex;
        selectPanel(base + delta);
    }

    function resizeStage() {
        const rect = stageEl.getBoundingClientRect();
        state.stageW = Math.max(320, rect.width);
        state.stageH = Math.max(320, rect.height);
    }

    function tick(now) {
        const dt = state.lastFrameTime ? Math.min(0.05, (now - state.lastFrameTime) / 1000) : 0.016;
        state.lastFrameTime = now;

        const ptrRate = 1 - Math.exp(-8.5 * dt);
        state.smoothPtrX += (state.pointerX - state.smoothPtrX) * ptrRate;
        state.smoothPtrY += (state.pointerY - state.smoothPtrY) * ptrRate;

        if (state.isDragging) {
            const rate = 1 - Math.exp(-11 * dt);
            state.focusProgress += (0 - state.focusProgress) * rate;
            state.drumOpenProgress += (1 - state.drumOpenProgress) * rate;
        } else if (!stepAutoSpin(now)) {
            advanceChoreography(dt, now);
            maybeStartIdleSpin(now);
        }

        renderScene();
        requestAnimationFrame(tick);
    }

    // Trigger a 3-second orbital spin strictly after 10 seconds of untouched stillness.
    function maybeStartIdleSpin(now) {
        if (prefersReducedMotion.matches || document.hidden || state.hoveringActiveCard) return;
        if (state.phase !== 'idle' || state.autoSpin) return;
        if (now - state.idleSince < RING_CONFIG.idleRestMs) return;

        startTimedSpin(state.mode === 'focused' ? 'focus-advance' : 'open-spin', now);
    }

    function advanceChoreography(dt, now) {
        const drumEase = 1 - Math.exp(-5.4 * dt);

        if (state.phase === 'docking') {
            state.focusProgress += (0 - state.focusProgress) * (1 - Math.exp(-7.8 * dt));
            state.drumOpenProgress += (1 - state.drumOpenProgress) * (1 - Math.exp(-6.8 * dt));
            if (state.focusProgress < 0.16) {
                if (state.pendingIndex !== null) {
                    state.activeIndex = state.pendingIndex;
                    state.pendingIndex = null;
                    state.targetRingAngle = shortestTargetAngle(state.ringAngle, state.activeIndex);
                    syncActiveMeta(state.activeIndex, true);
                }
                state.phase = 'spinning';
            }
        } else if (state.phase === 'spinning') {
            state.focusProgress += (0 - state.focusProgress) * (1 - Math.exp(-9 * dt));
            state.drumOpenProgress += (1 - state.drumOpenProgress) * (1 - Math.exp(-6.4 * dt));
            stepRingSpring(dt);
            const remaining = Math.abs(state.targetRingAngle - state.ringAngle);
            if (remaining < 0.12 && Math.abs(state.ringVelocity) < 0.45) {
                state.phase = state.mode === 'focused' ? 'focusing' : 'idle';
                if (state.phase === 'idle') {
                    state.idleSince = now;
                }
            }
        } else if (state.phase === 'focusing') {
            stepRingSpring(dt);
            state.drumOpenProgress += (0 - state.drumOpenProgress) * drumEase;
            state.focusProgress += (1 - state.focusProgress) * (1 - Math.exp(-6.2 * dt));
            const remaining = Math.abs(state.targetRingAngle - state.ringAngle);
            if (state.focusProgress > 0.992 && state.drumOpenProgress < 0.01 && remaining < 0.008) {
                state.focusProgress = 1;
                state.drumOpenProgress = 0;
                state.ringAngle = state.targetRingAngle;
                state.ringVelocity = 0;
                state.phase = 'idle';
                state.idleSince = now;
            }
        } else {
            const angleErr = Math.abs(state.targetRingAngle - state.ringAngle);
            if (angleErr > 0.0005 || Math.abs(state.ringVelocity) > 0.002) {
                stepRingSpring(dt);
                state.idleSince = now;
            }
            const targetFocus = state.mode === 'focused' ? 1 : 0;
            const targetOpen = state.mode === 'open' ? 1 : 0;
            state.focusProgress += (targetFocus - state.focusProgress) * drumEase;
            state.drumOpenProgress += (targetOpen - state.drumOpenProgress) * drumEase;
        }
    }

    // Critically damped spring (zeta ~ 1.0) matching HorizonX's smooth asymptotic settle with zero bounce.
    function stepRingSpring(dt) {
        const stiffness = 42;
        const damping = 13.0;
        const displacement = state.targetRingAngle - state.ringAngle;
        const accel = displacement * stiffness - state.ringVelocity * damping;
        state.ringVelocity += accel * dt;
        state.ringAngle += state.ringVelocity * dt;
    }

    function renderScene() {
        const W = state.stageW;
        const H = state.stageH;
        const count = state.panels.length;
        const isMobile = W < 640;

        // Bounded floating focal frame (never full screen) with native 1:1 HD resolution.
        const maxFocusW = isMobile ? clamp(W * RING_CONFIG.mobileFocusWidthRatio, 260, 360) : Math.min(W * RING_CONFIG.focusWidthRatio, 720);
        const maxFocusH = isMobile ? H * 0.38 : H * 0.56;
        const focusW = Math.round(Math.min(maxFocusW, maxFocusH * RING_CONFIG.panelAspect));
        const focusH = Math.round(focusW / RING_CONFIG.panelAspect);

        // Proportional perspective and circular vs wide-focused cylinder radii.
        const perspective = Math.round(
            isMobile ? Math.max(820, focusW * 2.8) : clamp(focusW * RING_CONFIG.perspectiveFactor, 1050, 1960),
        );
        stageEl.style.perspective = `${perspective}px`;
        const camY = -0.03 * H; // matches perspective-origin: 50% 47%

        const openT = smoothstep(state.drumOpenProgress);
        const focusT = smoothstep(state.focusProgress);

        const dockedScale = isMobile ? RING_CONFIG.mobileDockedScale : RING_CONFIG.dockedScale;
        const openRadius = focusW * (isMobile ? RING_CONFIG.mobileOpenRadiusFactor : RING_CONFIG.openRadiusFactor);
        const spreadMult = isMobile ? RING_CONFIG.mobileFocusSpreadFactor : RING_CONFIG.focusSpreadFactor;
        const focusRadiusX = openRadius * spreadMult;

        // Ring contracts horizontally into a true circle and pulls forward when open/spinning.
        const radiusX = lerp(focusRadiusX, openRadius, openT);
        const radiusZ = openRadius;
        const drumZ = lerp(focusW * RING_CONFIG.focusDrumZFactor, focusW * RING_CONFIG.openDrumZFactor, openT);
        const focusZ = focusW * RING_CONFIG.focusZFactor;

        const tiltDeg = isMobile ? RING_CONFIG.mobileCylinderTiltDeg : RING_CONFIG.cylinderTiltDeg;
        const tiltRad = (tiltDeg * Math.PI) / 180;
        const sinTilt = Math.sin(tiltRad);
        const cosTilt = Math.cos(tiltRad);

        const rollDeg = -RING_CONFIG.openRollZDeg * openT;
        const rollRad = (rollDeg * Math.PI) / 180;
        const cosRoll = Math.cos(rollRad);
        const sinRoll = Math.sin(rollRad);

        const parallaxEnabled = !prefersReducedMotion.matches && focusT > 0.35 && !state.autoSpin;
        const pRotY = parallaxEnabled ? state.smoothPtrX * 2.1 * focusT : 0;
        const pRotX = parallaxEnabled ? -state.smoothPtrY * 1.3 * focusT : 0;

        for (let i = 0; i < count; i++) {
            const node = state.panelNodes[i];
            if (!node) continue;

            const theta = i * stepAngle + state.ringAngle;
            const sinT = Math.sin(theta);
            const cosT = Math.cos(theta);

            // Tilted orbital cylinder coordinates (front drops down, rear rises cleanly above).
            const rawX = sinT * radiusX;
            const rawY = cosT * radiusZ * sinTilt;
            const rawZ = cosT * radiusZ * cosTilt + drumZ;

            // Sculptural diagonal roll when the 3D cylinder is open or mid-spin.
            const dockX = rawX * cosRoll - rawY * sinRoll;
            const dockY = rawX * sinRoll + rawY * cosRoll;
            const dockZ = rawZ;

            // Per-card pitch leans cleanly into the tilted ring (-cosT * 6.3deg).
            const rawRotXDeg = -cosT * RING_CONFIG.cardPitchAmpDeg;
            const rawRotXRad = (rawRotXDeg * Math.PI) / 180;

            // Exact perspective view check for rotateY(theta) rotateX(rawRotX) so no panel ever mirrors.
            const cosRx = Math.cos(rawRotXRad);
            const sinRx = Math.sin(rawRotXRad);
            const nx = cosRx * sinT;
            const ny = -sinRx;
            const nz = cosRx * cosT;
            const viewDot = nx * -dockX + ny * (camY - dockY) + nz * (perspective - dockZ);

            const dockRotYDeg = normalizeDeg((theta * 180) / Math.PI + (viewDot < 0 ? 180 : 0));
            const dockRotXDeg = rawRotXDeg;
            const dockRotZDeg = rollDeg;

            const isActive = i === state.activeIndex;
            const lift = isActive ? focusT : 0;

            let x = dockX;
            let y = dockY;
            let z = dockZ;
            let rotX = dockRotXDeg;
            let rotY = dockRotYDeg;
            let rotZ = dockRotZDeg;
            let scale = dockedScale;

            if (lift > 0.001) {
                x = lerp(dockX, 0, lift);
                y = lerp(dockY, isMobile ? -6 : -4, lift);
                z = lerp(dockZ, focusZ, lift);
                rotX = lerp(dockRotXDeg, pRotX, lift);
                rotY = lerp(dockRotYDeg, pRotY, lift);
                rotZ = lerp(dockRotZDeg, 0, lift);
                scale = lerp(dockedScale, 1, lift);
            }

            // HorizonX matte depth opacity, dark veil (--ring-dim), shadow, and soft-light sheen.
            const depthNorm = (cosT + 1) * 0.5;
            const openOpacity = lerp(0.89, 1.0, depthNorm);
            const focusBgOpacity = lerp(0.82, 0.9, depthNorm);
            const baseOpacity = lerp(focusBgOpacity, openOpacity, openT);
            const opacity = lerp(baseOpacity, 1, lift);

            const openDim = lerp(0.12, 0.0, depthNorm);
            const focusBgDim = lerp(0.18, 0.09, depthNorm);
            const dim = lerp(lerp(focusBgDim, openDim, openT), 0, lift);

            const openShadow = lerp(0.26, 0.54, depthNorm);
            const focusBgShadow = lerp(0.28, 0.43, depthNorm);
            const shadowAlpha = lerp(lerp(focusBgShadow, openShadow, openT), 0.66, lift);

            const sheenOpacity = isActive && !prefersReducedMotion.matches ? 0.24 * lift : 0;

            node.style.width = `${focusW}px`;
            node.style.height = `${focusH}px`;
            node.style.marginLeft = `${-focusW / 2}px`;
            node.style.marginTop = `${-focusH / 2}px`;
            node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
            node.style.opacity = opacity.toFixed(3);
            node.style.setProperty('--ring-dim', dim.toFixed(3));
            node.style.setProperty('--ring-shadow-a', shadowAlpha.toFixed(3));
            node.style.setProperty('--ring-sheen-o', sheenOpacity.toFixed(3));
            node.style.zIndex = String(isActive && lift > 0.28 ? 2000 : Math.round(z + 1400));
            node.classList.toggle('is-focused', isActive && lift > 0.65);
            node.setAttribute('aria-current', isActive ? 'true' : 'false');
        }
    }

    // Horizontal drag with spring snap.
    stageEl.addEventListener('pointerdown', (e) => {
        if (e.target instanceof HTMLElement && e.target.closest('button, a') && !e.target.closest('.ring-panel')) {
            return;
        }
        markInteraction();
        state.isDragging = true;
        state.dragMoved = false;
        state.dragStartedInFocus = state.mode === 'focused';
        state.dragStartX = e.clientX;
        state.lastDragX = e.clientX;
        state.dragVelocity = 0;
        stageEl.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (e) => {
        const rect = stageEl.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            state.pointerX = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
            state.pointerY = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
        }

        if (!state.isDragging) return;
        resetIdleTimer();
        const dx = e.clientX - state.lastDragX;
        state.lastDragX = e.clientX;
        if (!state.dragMoved && Math.abs(e.clientX - state.dragStartX) > 7) {
            state.dragMoved = true;
            state.phase = 'idle';
            state.pendingIndex = null;
        }
        if (state.dragMoved) {
            const sensitivity = state.stageW < 640 ? 0.0082 : 0.0052;
            state.ringAngle += dx * sensitivity;
            state.targetRingAngle = state.ringAngle;
            state.dragVelocity = dx * sensitivity * 42;
            const nearest = nearestIndexForAngle(state.ringAngle);
            if (nearest !== state.activeIndex) {
                state.activeIndex = nearest;
                syncActiveMeta(nearest, false);
            }
        }
    });

    const finishDrag = () => {
        if (!state.isDragging) return;
        state.isDragging = false;
        stageEl.classList.remove('is-dragging');
        resetIdleTimer();

        if (!state.dragMoved) return;

        const projected = state.ringAngle + state.dragVelocity * 0.12;
        const nearest = nearestIndexForAngle(projected);

        state.activeIndex = nearest;
        state.targetRingAngle = shortestTargetAngle(state.ringAngle, nearest);
        state.ringVelocity = state.dragVelocity;
        state.phase = state.dragStartedInFocus ? 'spinning' : 'idle';
        state.mode = state.dragStartedInFocus ? 'focused' : 'open';
        syncActiveMeta(nearest, true);

        window.setTimeout(() => {
            state.dragMoved = false;
        }, 0);
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    // Mouse-wheel stepping.
    stageEl.addEventListener(
        'wheel',
        (e) => {
            e.preventDefault();
            const now = performance.now();
            if (now - state.lastWheelAt < WHEEL_COOLDOWN_MS) return;
            const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (Math.abs(delta) < 4) return;
            state.lastWheelAt = now;
            markInteraction();
            stepBy(delta > 0 ? 1 : -1);
        },
        { passive: false },
    );

    // Keyboard navigation.
    window.addEventListener('keydown', (e) => {
        if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;

        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            markInteraction();
            stepBy(-1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            markInteraction();
            stepBy(1);
        } else if (e.key === 'Escape' && state.mode === 'focused') {
            markInteraction();
            toggleOpenCylinder();
        } else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement === stageEl) {
            e.preventDefault();
            markInteraction();
            toggleOpenCylinder();
        }
    });

    prevBtn?.addEventListener('click', () => {
        markInteraction();
        stepBy(-1);
    });
    nextBtn?.addEventListener('click', () => {
        markInteraction();
        stepBy(1);
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !state.autoSpin) {
            resetIdleTimer();
        }
    });

    function syncThemeStage(theme) {
        applyAdaptiveChrome(pageEl, theme === 'light' ? LIGHT_STAGE_HEX : DARK_STAGE_HEX);
    }

    window.addEventListener('portfolio-theme-change', (e) => {
        syncThemeStage(e.detail?.theme === 'light' ? 'light' : 'dark');
    });

    syncThemeStage(getActiveTheme());
    mountPanels();
    resizeStage();

    // Begin with a 3-second HorizonX orbital spin into the requested project, then rest 10s.
    if (!prefersReducedMotion.matches) {
        startTimedSpin('intro', performance.now());
    }

    window.addEventListener('resize', resizeStage);
    requestAnimationFrame(tick);
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
}

function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
}

function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t) {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
}

function normalizeDeg(deg) {
    return ((((deg + 180) % 360) + 360) % 360) - 180;
}

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
