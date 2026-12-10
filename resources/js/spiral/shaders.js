/*
| GLSL for the curved glass cards.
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

varying vec2 vCardUv;
varying vec3 vNormal;
varying vec3 vViewDir;
varying float vWorldZ;
varying float vSideX;
varying float vEdgeCurl;

void main() {
    // The mesh reaches a little past the card (uPad) so the glass rim has room to draw.
    vec2 cardUv = vec2(
        mix(-uPad.x, 1.0 + uPad.x, aUv.x),
        mix(-uPad.y, 1.0 + uPad.y, aUv.y)
    );
    float localAngle = (cardUv.x - 0.5) * uCardArc;
    float theta = uCardTheta + localAngle;

    // Edge flare: where the card turns away at the left and right, its top edge
    // lifts and its bottom edge drops. Spin direction favors one side.
    float edgeCurl = pow(abs(sin(theta)), 3.6);
    float vNorm = 0.5 - cardUv.y;
    float isTop = smoothstep(-0.5, 0.5, vNorm);
    float dirBias = mix(1.0 - 0.36 * uSignedSpin, 1.0 + 0.36 * uSignedSpin, isTop);
    float flare = edgeCurl * (0.34 + 0.24 * uSpinEnergy) * dirBias;

    // Spin bend: the card bows down while spinning up and up while spinning down.
    float xSpan = (cardUv.x - 0.5) * 2.0;
    float spinBow = (1.0 - xSpan * xSpan) * (-0.11 * uSignedSpin)
                  + edgeCurl * (0.17 * uSignedSpin);

    float radius = uRadius * (1.0 + edgeCurl * 0.038 * (1.0 + 0.4 * uSpinEnergy));
    float x = sin(theta) * radius;
    float z = cos(theta) * radius;
    float y = -(uCardTheta + localAngle * uTiltFactor) * uPitch
            + vNorm * uCardHeight * (1.0 + flare)
            + spinBow;

    vec3 worldPos = vec3(x, y, z);
    gl_Position = uProj * vec4(x, y, z - uCamZ, 1.0);

    vCardUv = cardUv;
    vNormal = normalize(vec3(sin(theta), 0.0, cos(theta)));
    vViewDir = normalize(vec3(0.0, 0.0, uCamZ) - worldPos);
    vWorldZ = z;
    vSideX = x;
    vEdgeCurl = edgeCurl;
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

uniform sampler2D uTex;
uniform float uRadius;
uniform vec3 uBgColor;
uniform float uTime;
uniform float uSpinEnergy;
uniform float uSignedSpin;
uniform float uSpinDir;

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
    // Back faces read the texture mirrored so text is never reversed.
    vec2 uv = gl_FrontFacing ? vCardUv : vec2(1.0 - vCardUv.x, vCardUv.y);

    #ifdef NO_DERIVATIVES
        vec2 pixelSize = vec2(0.002);
    #else
        vec2 pixelSize = max(fwidth(vCardUv), vec2(0.00045));
    #endif

    // ---- How much glass effect this pixel gets ----
    // 0 where the card faces the camera, rising toward the curved side edges and while spinning.
    float facing = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float fresnel = clamp(1.0 - facing, 0.0, 1.0);
    float bend = pow(fresnel, 1.65);
    float edgeFocus = max(smoothstep(0.14, 0.85, bend), smoothstep(0.22, 0.92, vEdgeCurl));
    float spinBoost = uSpinEnergy * (0.28 + 0.72 * edgeFocus);
    float prism = edgeFocus * (0.95 + uSpinEnergy * 0.65) + uSpinEnergy * 0.24 * fresnel;

    // ---- Refraction: shift red, green and blue by different amounts ----
    float distY = uv.y - 0.5;
    float trail = -uSignedSpin * 0.014 * (0.35 + 0.65 * edgeFocus);
    float wave = sin(uv.y * 12.0 - uTime * 3.4 * uSpinDir + uv.x * 5.0) * 0.0032 * spinBoost;
    float lensY = distY * 0.03 * edgeFocus * (1.0 + uSpinEnergy * 0.5);
    float shiftY = distY * (0.048 * edgeFocus + 0.028 * spinBoost) + trail;
    float side = (vSideX >= 0.0 ? 1.0 : -1.0) * (gl_FrontFacing ? 1.0 : -1.0);
    float shiftX = (0.016 * edgeFocus + 0.012 * spinBoost) * side;

    vec2 uvR = uv + vec2(shiftX * 0.55, shiftY * 0.65 + wave);
    vec2 uvG = uv + vec2(0.0, lensY * 0.35 + wave * 0.45);
    vec2 uvB = uv + vec2(-shiftX * 0.85, -shiftY * 1.1 - wave);

    float blur = edgeFocus * 0.009 + spinBoost * 0.005;
    float maskR = cardMask(uvR, pixelSize, blur);
    float maskG = cardMask(uvG, pixelSize, blur * 0.65);
    float maskB = cardMask(uvB, pixelSize, blur * 1.25);

    // Red and blue get a small vertical blur on the bent edges; the flat front stays sharp.
    float tap = edgeFocus * 0.0055 + spinBoost * 0.003;
    vec2 cR = clampUv(uvR);
    vec2 cG = clampUv(uvG);
    vec2 cB = clampUv(uvB);

    float red = mix(
        texture2D(uTex, cR).r,
        0.5 * (texture2D(uTex, clampUv(cR + vec2(0.0, tap))).r +
               texture2D(uTex, clampUv(cR - vec2(0.0, tap))).r),
        clamp(prism * 0.65, 0.0, 0.75)
    );
    float green = texture2D(uTex, cG).g;
    float blue = mix(
        texture2D(uTex, cB).b,
        0.5 * (texture2D(uTex, clampUv(cB + vec2(0.0, tap * 1.2))).b +
               texture2D(uTex, clampUv(cB - vec2(0.0, tap * 1.2))).b),
        clamp(prism * 0.75, 0.0, 0.8)
    );
    vec3 color = vec3(red, green, blue);

    // ---- Shading ----
    color *= mix(0.93, 1.0, smoothstep(0.0, 0.65, facing));

    // Cards on the far side of the cylinder fade slightly into the page color.
    float depth = clamp((vWorldZ / uRadius + 1.0) * 0.5, 0.0, 1.0);
    color = mix(color, uBgColor, (1.0 - smoothstep(0.18, 0.72, depth)) * 0.13);

    // ---- Glass highlights ----
    float glossCenter = 0.5 + sin(uTime * 1.15 * uSpinDir) * 0.22 + (vSideX / uRadius) * 0.32 - uSignedSpin * 0.14;
    float glossOffset = (uv.x * 0.75 + uv.y * 0.45) - glossCenter;
    float gloss = exp(-glossOffset * glossOffset * 22.0) * (0.08 + 0.18 * uSpinEnergy) * (0.35 + 0.65 * fresnel);
    float rimGlow = pow(fresnel, 2.2) * (0.16 + 0.18 * uSpinEnergy);
    float lensArc = exp(-pow((vEdgeCurl - 0.68) / 0.22, 2.0)) * (0.14 + 0.18 * uSpinEnergy);
    vec3 sheen = vec3(0.94, 0.99, 1.0) * (gloss + rimGlow) + vec3(0.56, 0.82, 1.0) * lensArc;

    // ---- Glass rim on the top and bottom edges: cyan outside, amber inside ----
    float insideX = smoothstep(-0.005, 0.015, uv.x) * smoothstep(-0.005, 0.015, 1.0 - uv.x);
    float edgeDistance = min(uv.y, 1.0 - uv.y); // negative outside the card
    float outerCyan = exp(-pow((edgeDistance + 0.022) / 0.022, 2.0)) * insideX * prism;
    float innerAmber = exp(-pow((edgeDistance - 0.014) / 0.019, 2.0)) * insideX * prism;
    float sideEdge = pow(fresnel, 3.0) * cardMask(uv, pixelSize, 0.004) * (0.3 + 0.45 * uSpinEnergy);

    // ---- Combine ----
    float coreAlpha = clamp(max(maskG, max(maskR, maskB) * 0.88), 0.0, 1.0);
    vec3 body = color + sheen * maskG;

    // Colored fringe where the shifted channels separate.
    float cyanFringe = clamp(maskB - maskG, 0.0, 1.0) * prism;
    float amberFringe = clamp(maskR - maskB, 0.0, 1.0) * prism;
    body = mix(body, CYAN, cyanFringe * 0.72);
    body = mix(body, AMBER, amberFringe * 0.55);

    vec3 rimColor = CYAN * (outerCyan * 0.95) + AMBER * (innerAmber * 0.78);
    vec3 finalColor = mix(body, AMBER, innerAmber * 0.42 * coreAlpha);
    finalColor = mix(finalColor, CYAN, sideEdge * 0.26);

    float outerAlpha = outerCyan * 0.58 * (1.0 - coreAlpha);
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
