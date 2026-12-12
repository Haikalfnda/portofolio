/*
| GLSL for the morphable curved cards:
|   uMorph = 0.0 -> 3D Liquid-Glass Spiral Helix
|   uMorph = 1.0 -> Reel Flux Horizontal Wave Ribbon with concave edge flare & colour fringe
|
| Both shaders are written once in GLSL ES 1.00 syntax. For WebGL2 a small header
| maps the old keywords to GLSL ES 3.00, so the two WebGL versions share one source.
*/

const VERTEX = /* glsl */ `
precision highp float;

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

// Morph + Reel Flux horizontal ribbon uniforms
uniform float uMorph;
uniform float uMobileT;
uniform float uCardStep;
uniform float uWorldHalfW;
uniform float uReelCardW;
uniform float uReelCardH;
uniform float uReelStepX;
uniform float uReelEdgeStart;
uniform float uReelFlareAmp;
uniform float uReelWaveScale;
uniform float uWavePhase;
uniform float uReelWaveAmp;

varying vec2 vCardUv;
varying vec3 vNormal;
varying vec3 vViewDir;
varying float vWorldZ;
varying float vSideX;
varying float vEdgeCurl;
varying float vReelEdge;

void main() {
    // The mesh reaches a little past the card (uPad) so the glass/chromatic rim has room to draw.
    vec2 cardUv = vec2(
        mix(-uPad.x, 1.0 + uPad.x, aUv.x),
        mix(-uPad.y, 1.0 + uPad.y, aUv.y)
    );
    float uNorm = cardUv.x - 0.5;
    float vNorm = 0.5 - cardUv.y;

    // ---- 1. 3D Spiral Helix position ----
    float localAngle = uNorm * uCardArc;
    float theta = uCardTheta + localAngle;

    float spiralEdgeCurl = pow(abs(sin(theta)), 3.6);
    float isTop = smoothstep(-0.5, 0.5, vNorm);
    float dirBias = mix(1.0 - 0.36 * uSignedSpin, 1.0 + 0.36 * uSignedSpin, isTop);
    float spiralFlare = spiralEdgeCurl * (0.34 + 0.24 * uSpinEnergy) * dirBias;

    float xSpan = uNorm * 2.0;
    float spinBow = (1.0 - xSpan * xSpan) * (-0.11 * uSignedSpin)
                  + spiralEdgeCurl * (0.17 * uSignedSpin);

    float spiralRadius = uRadius * (1.0 + spiralEdgeCurl * 0.038 * (1.0 + 0.4 * uSpinEnergy));
    vec3 spiralPos = vec3(
        sin(theta) * spiralRadius,
        -(uCardTheta + localAngle * uTiltFactor) * uPitch
            + vNorm * uCardHeight * (1.0 + spiralFlare)
            + spinBow,
        cos(theta) * spiralRadius
    );
    vec3 spiralNormal = normalize(vec3(sin(theta), 0.0, cos(theta)));

    // ---- 2. Reel Flux horizontal ribbon position ----
    float slotOffset = uCardTheta / max(uCardStep, 0.001);
    float reelX = slotOffset * uReelStepX + uNorm * uReelCardW;
    float uScreen = reelX / max(uWorldHalfW, 0.001);
    float edgeT = clamp((abs(uScreen) - uReelEdgeStart) / max(1.0 - uReelEdgeStart, 0.05), 0.0, 1.0);
    float reelFlare = pow(edgeT, mix(2.15, 1.85, uMobileT)) * uReelFlareAmp;
    float waveField = sin(uScreen * mix(3.45, 2.75, uMobileT) - uWavePhase) * uReelWaveAmp * uReelCardH * uReelWaveScale;
    float reelY = waveField + vNorm * uReelCardH * (1.0 + reelFlare);
    float reelZ = -abs(slotOffset) * 0.002;
    vec3 reelPos = vec3(reelX, reelY, reelZ);
    vec3 reelNormal = vec3(0.0, 0.0, 1.0);

    // ---- 3. Smooth morph between Spiral and Reel Flux ----
    float midArc = sin(uMorph * 3.14159265) * 0.55 * (1.0 - smoothstep(0.0, 3.0, abs(slotOffset)));
    vec3 worldPos = mix(spiralPos, reelPos, uMorph) + vec3(0.0, 0.0, midArc);

    gl_Position = uProj * vec4(worldPos.x, worldPos.y, worldPos.z - uCamZ, 1.0);

    vCardUv = cardUv;
    vNormal = normalize(mix(spiralNormal, reelNormal, uMorph));
    vViewDir = normalize(vec3(0.0, 0.0, uCamZ) - worldPos);
    vWorldZ = worldPos.z;
    vSideX = worldPos.x;
    vEdgeCurl = mix(spiralEdgeCurl, reelFlare * 0.85, uMorph);
    vReelEdge = edgeT;
}
`;

const FRAGMENT = /* glsl */ `
precision highp float;

varying vec2 vCardUv;
varying vec3 vNormal;
varying vec3 vViewDir;
varying float vWorldZ;
varying float vSideX;
varying float vEdgeCurl;
varying float vReelEdge;

uniform sampler2D uTex;
uniform float uRadius;
uniform vec3 uBgColor;
uniform float uTime;
uniform float uSpinEnergy;
uniform float uSignedSpin;
uniform float uSpinDir;
uniform float uMorph;
uniform float uMobileT;
uniform float uReelWaveAmp;

const vec3 CYAN = vec3(0.44, 0.74, 0.99);
const vec3 AMBER = vec3(0.96, 0.73, 0.41);

// 1 inside the card rectangle, fading to 0 across a soft edge.
float cardMask(vec2 uv, vec2 pixelSize, float softness) {
    vec2 edge = max(pixelSize * 1.25, vec2(softness));
    float mx = smoothstep(0.0, edge.x, uv.x) * smoothstep(0.0, edge.x, 1.0 - uv.x);
    float my = smoothstep(0.0, edge.y, uv.y) * smoothstep(0.0, edge.y, 1.0 - uv.y);
    return mx * my;
}

vec2 clampUv(vec2 uv) {
    return clamp(uv, 0.001, 0.999);
}

void main() {
    // Back faces read the texture mirrored so text is never reversed during spiral or morph.
    vec2 uv = gl_FrontFacing ? vCardUv : vec2(1.0 - vCardUv.x, vCardUv.y);

    #ifdef NO_DERIVATIVES
        vec2 pixelSize = vec2(0.002);
    #else
        vec2 pixelSize = max(fwidth(vCardUv), vec2(0.00045));
    #endif

    // ---- Optical effect intensity: liquid-glass in Spiral, crisp center + edge fringe in Reel Flux ----
    float spiralAmt = 1.0 - uMorph;
    float facing = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float fresnel = clamp(1.0 - facing, 0.0, 1.0) * spiralAmt;
    float bend = pow(fresnel, 1.65);

    float spiralFocus = max(smoothstep(0.14, 0.85, bend), smoothstep(0.22, 0.92, vEdgeCurl));
    float reelEdgeGlow = smoothstep(0.08, 0.94, vReelEdge);
    float edgeFocus = mix(spiralFocus, reelEdgeGlow, uMorph);

    float spinBoost = uSpinEnergy * (0.28 + 0.72 * spiralFocus) * spiralAmt
                    + uReelWaveAmp * 0.22 * reelEdgeGlow * uMorph;
    float spiralPrism = spiralFocus * (0.95 + uSpinEnergy * 0.65) + uSpinEnergy * 0.24 * fresnel;
    float mobileEdgeScale = mix(1.0, 0.62, uMobileT);
    float reelPrism = reelEdgeGlow * (0.78 + uReelWaveAmp * 0.28) * mobileEdgeScale;
    float prism = mix(spiralPrism, reelPrism, uMorph);

    // ---- Refraction & streak smear on curved edges (0 on flat Reel Flux center card) ----
    float distY = uv.y - 0.5;
    float trail = -uSignedSpin * 0.014 * (0.35 + 0.65 * spiralFocus) * spiralAmt;
    float wave = sin(uv.y * 12.0 - uTime * 3.4 * uSpinDir + uv.x * 5.0) * 0.0032 * spinBoost;
    float lensY = distY * 0.03 * edgeFocus * (1.0 + uSpinEnergy * 0.5 * spiralAmt);
    float shiftY = distY * (0.048 * spiralFocus * spiralAmt + 0.022 * reelEdgeGlow * mobileEdgeScale * uMorph + 0.028 * spinBoost) + trail;
    float side = (vSideX >= 0.0 ? 1.0 : -1.0) * (gl_FrontFacing ? 1.0 : -1.0);
    float shiftX = (0.016 * spiralFocus * spiralAmt + 0.009 * reelEdgeGlow * mobileEdgeScale * uMorph + 0.012 * spinBoost) * side;

    vec2 uvR = uv + vec2(shiftX * 0.55, shiftY * 0.65 + wave);
    vec2 uvG = uv + vec2(0.0, lensY * 0.35 * spiralAmt + wave * 0.45);
    vec2 uvB = uv + vec2(-shiftX * 0.85, -shiftY * 1.1 - wave);

    float blur = spiralFocus * 0.009 * spiralAmt + reelEdgeGlow * 0.005 * uMorph + spinBoost * 0.005;
    float maskR = cardMask(uvR, pixelSize, blur);
    float maskG = cardMask(uvG, pixelSize, blur * 0.65);
    float maskB = cardMask(uvB, pixelSize, blur * 1.25);

    // Subtle vertical smear on flared/bent edges; flat center stays razor sharp.
    float tap = (spiralFocus * 0.0055 * spiralAmt + reelEdgeGlow * 0.0045 * uMorph) + spinBoost * 0.003;
    vec2 cR = clampUv(uvR);
    vec2 cG = clampUv(uvG);
    vec2 cB = clampUv(uvB);

    float red = mix(
        texture2D(uTex, cR).r,
        0.5 * (texture2D(uTex, clampUv(cR + vec2(0.0, tap))).r +
               texture2D(uTex, clampUv(cR - vec2(0.0, tap))).r),
        clamp(prism * 0.6, 0.0, 0.72)
    );
    float green = texture2D(uTex, cG).g;
    float blue = mix(
        texture2D(uTex, cB).b,
        0.5 * (texture2D(uTex, clampUv(cB + vec2(0.0, tap * 1.2))).b +
               texture2D(uTex, clampUv(cB - vec2(0.0, tap * 1.2))).b),
        clamp(prism * 0.7, 0.0, 0.78)
    );
    vec3 color = vec3(red, green, blue);

    // ---- Spiral-only depth shading & cylinder lighting (disabled cleanly in Reel Flux) ----
    color *= mix(1.0, mix(0.93, 1.0, smoothstep(0.0, 0.65, facing)), spiralAmt);
    float depth = clamp((vWorldZ / uRadius + 1.0) * 0.5, 0.0, 1.0);
    color = mix(color, uBgColor, (1.0 - smoothstep(0.18, 0.72, depth)) * 0.13 * spiralAmt);

    // ---- Glass highlights (Spiral mode) ----
    float glossCenter = 0.5 + sin(uTime * 1.15 * uSpinDir) * 0.22 + (vSideX / uRadius) * 0.32 - uSignedSpin * 0.14;
    float glossOffset = (uv.x * 0.75 + uv.y * 0.45) - glossCenter;
    float gloss = exp(-glossOffset * glossOffset * 22.0) * (0.08 + 0.18 * uSpinEnergy) * (0.35 + 0.65 * fresnel) * spiralAmt;
    float rimGlow = pow(fresnel, 2.2) * (0.16 + 0.18 * uSpinEnergy) * spiralAmt;
    float lensArc = exp(-pow((vEdgeCurl - 0.68) / 0.22, 2.0)) * (0.14 + 0.18 * uSpinEnergy) * spiralAmt;
    vec3 sheen = vec3(0.94, 0.99, 1.0) * (gloss + rimGlow) + vec3(0.56, 0.82, 1.0) * lensArc;

    // ---- Cyan outer / amber inner rim along curved top & bottom contours ----
    float insideX = smoothstep(-0.005, 0.015, uv.x) * smoothstep(-0.005, 0.015, 1.0 - uv.x);
    float edgeDistance = min(uv.y, 1.0 - uv.y); // negative outside the card
    float outerCyan = exp(-pow((edgeDistance + 0.02) / 0.02, 2.0)) * insideX * prism;
    float innerAmber = exp(-pow((edgeDistance - 0.013) / 0.018, 2.0)) * insideX * prism;
    float sideEdge = pow(fresnel, 3.0) * cardMask(uv, pixelSize, 0.004) * (0.3 + 0.45 * uSpinEnergy) * spiralAmt;

    // ---- Combine ----
    float coreAlpha = clamp(max(maskG, max(maskR, maskB) * 0.88), 0.0, 1.0);
    vec3 body = color + sheen * maskG;

    float cyanFringe = clamp(maskB - maskG, 0.0, 1.0) * prism;
    float amberFringe = clamp(maskR - maskB, 0.0, 1.0) * prism;
    body = mix(body, CYAN, cyanFringe * 0.72);
    body = mix(body, AMBER, amberFringe * 0.55);

    vec3 rimColor = CYAN * (outerCyan * 0.92) + AMBER * (innerAmber * 0.72);
    vec3 finalColor = mix(body, AMBER, innerAmber * 0.36 * coreAlpha);
    finalColor = mix(finalColor, CYAN, sideEdge * 0.26);

    float outerAlpha = outerCyan * 0.56 * (1.0 - coreAlpha);
    float alpha = clamp(coreAlpha + outerAlpha, 0.0, 1.0);
    if (alpha < 0.015) discard;

    // Output is premultiplied alpha.
    vec3 premultiplied = finalColor * coreAlpha
                       + (CYAN * 0.92 + AMBER * 0.12) * outerAlpha
                       + rimColor * 0.14 * coreAlpha;
    gl_FragColor = vec4(premultiplied, alpha);
}
`;

const WEBGL2_VERTEX_HEADER = `#version 300 es
#define attribute in
#define varying out
`;

const WEBGL2_FRAGMENT_HEADER = `#version 300 es
#define varying in
#define texture2D texture
out highp vec4 fragColor;
#define gl_FragColor fragColor
`;

export function buildShaderSources({ isWebGL2, hasDerivatives }) {
    if (isWebGL2) {
        return {
            vertex: WEBGL2_VERTEX_HEADER + VERTEX,
            fragment: WEBGL2_FRAGMENT_HEADER + FRAGMENT,
        };
    }

    const fragmentHeader = hasDerivatives ? '#extension GL_OES_standard_derivatives : enable\n' : '#define NO_DERIVATIVES\n';
    return {
        vertex: VERTEX,
        fragment: fragmentHeader + FRAGMENT,
    };
}
