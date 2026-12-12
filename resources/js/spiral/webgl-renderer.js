/*
| WebGL renderer: draws every card as a curved mesh using the glass shader.
| Prefers WebGL2 and falls back to WebGL1. Returns null when WebGL is unavailable.
|
| Renderer interface (shared with canvas-renderer.js):
|   textureSize                  pixel size card textures should be drawn at
|   resize(pixelW, pixelH, ...)  called when the canvas size changes
|   uploadTexture(old, canvas)   turns a card canvas into something render() can draw
|   render(slots, cards, view, motion)
*/
import {
    CARD_ARC,
    CARD_HEIGHT,
    CARD_TILT,
    GLASS_MARGIN_X,
    GLASS_MARGIN_Y,
    MESH_COLUMNS,
    MESH_ROWS,
    PAGE_BG_DARK_RGB,
    PAGE_BG_RGB,
    PITCH,
    RADIUS,
} from './config.js';
import { perspectiveMatrix } from './geometry.js';
import { buildShaderSources } from './shaders.js';

const CONTEXT_OPTIONS = {
    alpha: true,
    antialias: true,
    depth: true,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
};

const UNIFORM_NAMES = [
    'uProj',
    'uCardTheta',
    'uRadius',
    'uCardArc',
    'uCardHeight',
    'uPitch',
    'uTiltFactor',
    'uCamZ',
    'uPad',
    'uTex',
    'uBgColor',
    'uTime',
    'uSpinEnergy',
    'uSignedSpin',
    'uSpinDir',
    'uMorph',
    'uMobileT',
    'uCardStep',
    'uWorldHalfW',
    'uReelCardW',
    'uReelCardH',
    'uReelStepX',
    'uReelEdgeStart',
    'uReelFlareAmp',
    'uReelWaveScale',
    'uWavePhase',
    'uReelWaveAmp',
];

export function createWebGLRenderer(canvas) {
    let gl = canvas.getContext('webgl2', CONTEXT_OPTIONS);
    const isWebGL2 = Boolean(gl);
    if (!gl) {
        gl = canvas.getContext('webgl', CONTEXT_OPTIONS) || canvas.getContext('experimental-webgl', CONTEXT_OPTIONS);
    }
    if (!gl) return null;

    const hasDerivatives = isWebGL2 || Boolean(gl.getExtension('OES_standard_derivatives'));
    const shaders = buildShaderSources({ isWebGL2, hasDerivatives });
    const program = createProgram(gl, shaders.vertex, shaders.fragment);
    if (!program) return null;

    const anisotropy = getAnisotropy(gl);
    const mesh = createCardMesh(gl, program);
    const uniforms = Object.fromEntries(UNIFORM_NAMES.map((name) => [name, gl.getUniformLocation(program, name)]));

    // Values that never change between frames.
    gl.useProgram(program);
    gl.uniform1f(uniforms.uRadius, RADIUS);
    gl.uniform1f(uniforms.uCardArc, CARD_ARC);
    gl.uniform1f(uniforms.uCardHeight, CARD_HEIGHT);
    gl.uniform1f(uniforms.uPitch, PITCH);
    gl.uniform1f(uniforms.uTiltFactor, CARD_TILT);
    gl.uniform2f(uniforms.uPad, GLASS_MARGIN_X, GLASS_MARGIN_Y);
    gl.uniform1i(uniforms.uTex, 0);
    const activeBgRgb = () => (document.documentElement.dataset.theme === 'dark' ? PAGE_BG_DARK_RGB : PAGE_BG_RGB);
    gl.uniform3fv(uniforms.uBgColor, activeBgRgb());

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // shader outputs premultiplied alpha
    gl.clearColor(0, 0, 0, 0);

    return {
        // WebGL1 needs power-of-two textures for mipmaps, WebGL2 does not.
        textureSize: isWebGL2 ? { w: 1920, h: 1056 } : { w: 2048, h: 1024 },

        resize(pixelW, pixelH) {
            gl.viewport(0, 0, pixelW, pixelH);
        },

        uploadTexture(existing, sourceCanvas) {
            const texture = existing || gl.createTexture();
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            gl.generateMipmap(gl.TEXTURE_2D);
            if (anisotropy) {
                gl.texParameterf(gl.TEXTURE_2D, anisotropy.ext.TEXTURE_MAX_ANISOTROPY_EXT, anisotropy.max);
            }
            return texture;
        },

        render(slots, cards, view, motion) {
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            const aspect = view.width / Math.max(1, view.height);
            gl.uniformMatrix4fv(uniforms.uProj, false, perspectiveMatrix(view.fov, aspect, 0.5, 60.0));
            gl.uniform1f(uniforms.uRadius, view.radius);
            gl.uniform1f(uniforms.uCardArc, view.cardArc);
            gl.uniform1f(uniforms.uCardHeight, view.cardHeight);
            gl.uniform1f(uniforms.uPitch, view.pitch);
            gl.uniform1f(uniforms.uTiltFactor, view.tilt);
            gl.uniform1f(uniforms.uCamZ, view.cameraZ);
            gl.uniform3fv(uniforms.uBgColor, activeBgRgb());
            gl.uniform1f(uniforms.uTime, motion.time);
            gl.uniform1f(uniforms.uSpinEnergy, motion.spinEnergy);
            gl.uniform1f(uniforms.uSignedSpin, motion.signedSpin);
            gl.uniform1f(uniforms.uSpinDir, motion.spinDirection);
            gl.uniform1f(uniforms.uMorph, motion.morph ?? 0);
            gl.uniform1f(uniforms.uMobileT, view.mobileT ?? 0);
            gl.uniform1f(uniforms.uCardStep, view.cardStep);
            gl.uniform1f(uniforms.uWorldHalfW, view.worldHalfW);
            gl.uniform1f(uniforms.uReelCardW, view.reelCardWidth);
            gl.uniform1f(uniforms.uReelCardH, view.reelCardHeight);
            gl.uniform1f(uniforms.uReelStepX, view.reelStepX);
            gl.uniform1f(uniforms.uReelEdgeStart, view.reelEdgeStart);
            gl.uniform1f(uniforms.uReelFlareAmp, view.reelFlareAmp);
            gl.uniform1f(uniforms.uReelWaveScale, view.reelWaveScale);
            gl.uniform1f(uniforms.uWavePhase, motion.wavePhase ?? 0);
            gl.uniform1f(uniforms.uReelWaveAmp, motion.reelWaveAmp ?? 0);

            // Slots arrive sorted back to front, so blending over earlier cards is correct.
            for (const slot of slots) {
                const card = cards[slot.projectIndex];
                if (!card?.texture) continue;
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, card.texture);
                gl.uniform1f(uniforms.uCardTheta, slot.angle);
                gl.drawElements(gl.TRIANGLES, mesh.indexCount, gl.UNSIGNED_SHORT, 0);
            }
        },
    };
}

// A flat grid of UV coordinates. The vertex shader bends it onto the cylinder.
function createCardMesh(gl, program) {
    const uvs = [];
    for (let row = 0; row <= MESH_ROWS; row++) {
        for (let col = 0; col <= MESH_COLUMNS; col++) {
            uvs.push(col / MESH_COLUMNS, row / MESH_ROWS);
        }
    }

    const indices = [];
    const stride = MESH_COLUMNS + 1;
    for (let row = 0; row < MESH_ROWS; row++) {
        for (let col = 0; col < MESH_COLUMNS; col++) {
            const topLeft = row * stride + col;
            const topRight = topLeft + 1;
            const bottomLeft = topLeft + stride;
            const bottomRight = bottomLeft + 1;
            indices.push(topLeft, bottomLeft, topRight, topRight, bottomLeft, bottomRight);
        }
    }

    const uvBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);

    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const uvLocation = gl.getAttribLocation(program, 'aUv');
    gl.enableVertexAttribArray(uvLocation);
    gl.vertexAttribPointer(uvLocation, 2, gl.FLOAT, false, 0, 0);

    return { indexCount: indices.length };
}

// Anisotropic filtering keeps text sharp on cards seen at a steep angle.
function getAnisotropy(gl) {
    const ext =
        gl.getExtension('EXT_texture_filter_anisotropic') ||
        gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
        gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (!ext) return null;
    return { ext, max: Math.min(gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4, 16) };
}

function createProgram(gl, vertexSource, fragmentSource) {
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertexShader || !fragmentShader) return null;

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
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
