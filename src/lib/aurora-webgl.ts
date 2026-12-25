import {
  AURORA_APEX_Y,
  AURORA_TREE_HEIGHT,
  BURST_PARTICLE_COUNT,
  FW_SLOTS,
  buildAuroraSceneGeometry,
  easeOutBack,
  easeOutCubic,
  smoothstep,
  type AuroraTreeState,
} from './aurora-tree'

export interface AuroraWebGLRenderer {
  resize: (width: number, height: number, dpr: number) => void
  render: (state: AuroraTreeState) => void
  dispose: () => void
}

const PREC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`

// Shared aurora & noise helper — bold vertical-ribbed emerald/teal/violet curtains
const GLSL_AURORA = `
float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = m * p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}
float ignDither(vec2 fc) {
  return fract(52.9829189 * fract(dot(fc, vec2(0.06711056, 0.00583715))));
}
vec3 evalAurora(vec3 dir, float t, float aurAmp, float dither, float isWater) {
  if (dir.y < 0.01) return vec3(0.0);
  float phi = atan(dir.x, -dir.z + 1e-6);
  vec2 unitP = vec2(cos(phi), sin(phi));
  float hz = length(dir.xz) / (dir.y + 0.30);
  float p1 = vnoise(vec2(cos(phi + t * 0.015), sin(phi + t * 0.015)) * 28.0);
  float p2 = vnoise(vec2(cos(phi - t * 0.022), sin(phi - t * 0.022)) * 72.0);
  float p3 = vnoise(vec2(cos(phi + t * 0.030), sin(phi + t * 0.030)) * 160.0);
  float pillars = p1 * 0.48 + p2 * 0.34 + p3 * 0.18;
  float nR = fbm(unitP * 2.2 + vec2(t * 0.022, -t * 0.016));
  float rMain = 1.48
    + 0.32 * sin(2.0 * phi + 0.045 * t)
    + 0.18 * sin(5.0 * phi - 0.032 * t + 1.3)
    + 0.08 * sin(11.0 * phi + 0.08 * t)
    + (nR - 0.5) * 0.42;
  float rSec = 2.25
    + 0.28 * sin(2.0 * phi - 0.038 * t + 2.1)
    + 0.14 * sin(5.0 * phi + 0.028 * t + 0.7)
    + (nR - 0.5) * 0.35;
  float secGap = smoothstep(-0.25, 0.55, sin(2.0 * phi + 0.8));
  float pulse = 0.72 + 0.28 * sin(5.0 * phi - 0.5 * t) * sin(2.0 * phi + 0.21 * t);
  vec3 colGreen = vec3(0.08, 0.88, 0.64);
  vec3 colTeal = vec3(0.14, 0.72, 0.78);
  vec3 colViolet = vec3(0.45, 0.36, 0.94);
  vec3 accum = vec3(0.0);
  if (isWater < 0.5) {
    for (int i = 0; i < 18; i++) {
      float k = (float(i) + dither) / 18.0;
      float L = hz * (1.0 + k * 0.95);
      float w1 = exp(-pow((L - rMain), 2.0) / 0.038);
      float w2 = exp(-pow((L - rSec), 2.0) / 0.035) * 0.62 * secGap;
      float band = (w1 + w2) * (0.45 + 0.95 * pillars);
      float shaped = smoothstep(0.32, 0.88, band) + 0.26 * band;
      float atten = pow(max(0.0, 1.0 - k), 1.25);
      vec3 hCol = mix(colGreen, colTeal, smoothstep(0.08, 0.45, k));
      hCol = mix(hCol, colViolet, smoothstep(0.45, 0.92, k));
      accum += hCol * shaped * atten;
    }
    return accum * (3.4 / 18.0) * pulse * aurAmp * smoothstep(0.01, 0.12, dir.y);
  }
  for (int i = 0; i < 10; i++) {
    float k = (float(i) + dither) / 10.0;
    float L = hz * (1.0 + k * 0.95);
    float w1 = exp(-pow((L - rMain), 2.0) / 0.042);
    float w2 = exp(-pow((L - rSec), 2.0) / 0.038) * 0.58 * secGap;
    float band = (w1 + w2) * (0.48 + 0.9 * pillars);
    float atten = pow(max(0.0, 1.0 - k), 1.25);
    vec3 hCol = mix(colGreen, colViolet, smoothstep(0.18, 0.9, k));
    accum += hCol * (smoothstep(0.30, 0.86, band) + 0.28 * band) * atten;
  }
  return accum * (4.4 / 10.0) * pulse * aurAmp * smoothstep(0.01, 0.12, dir.y);
}
`

const QUAD_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const SKY_FRAG = `
${PREC}
varying vec2 vUv;
uniform float uT;
uniform float uAur;
uniform float uAspect;
uniform float uYaw;
uniform float uPitch;

${GLSL_AURORA}

void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  float tanHalf = 0.3443276;
  vec3 dir = normalize(vec3(ndc.x * tanHalf * uAspect, ndc.y * tanHalf, -1.0));
  float cp = cos(-uPitch), sp = sin(-uPitch);
  dir = vec3(dir.x, dir.y * cp - dir.z * sp, dir.y * sp + dir.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  dir = vec3(dir.x * cy + dir.z * sy, dir.y, -dir.x * sy + dir.z * cy);

  float h = clamp(dir.y, 0.0, 1.0);
  vec3 zenith = vec3(0.008, 0.020, 0.048);
  vec3 mid = vec3(0.024, 0.056, 0.118);
  vec3 horiz = vec3(0.052, 0.105, 0.188);
  vec3 col = mix(horiz, mid, smoothstep(0.0, 0.26, h));
  col = mix(col, zenith, smoothstep(0.22, 0.78, h));

  // Vivid horizon twilight mist so dark pine forest silhouettes pop clearly!
  col += vec3(0.032, 0.088, 0.165) * exp(-pow(h * 5.2, 2.0));
  col += vec3(0.015, 0.068, 0.062) * exp(-pow((h - 0.16) * 3.8, 2.0)) * uAur;

  // Milky Way dust band
  vec3 mwN = normalize(vec3(0.55, 0.32, 0.77));
  float mwD = abs(dot(dir, mwN));
  float mwB = exp(-mwD * mwD * 14.0) * smoothstep(0.0, 0.18, dir.y);
  float mwDust = fbm(vec2(atan(dir.x, dir.z + 1e-5) * 3.5, dir.y * 5.2));
  col += mix(vec3(0.04, 0.08, 0.18), vec3(0.14, 0.20, 0.32), mwDust) * mwB * 0.48;

  // Procedural starfield (fine + bright)
  if (dir.y > 0.01) {
    float phi = atan(dir.x, dir.z + 1e-6);
    float th = acos(clamp(dir.y, -1.0, 1.0));
    vec2 su1 = vec2(phi * 0.1591549 + 0.5, th * 0.3183099) * vec2(190.0, 95.0);
    vec2 id1 = floor(su1);
    float r1 = hash21(id1);
    if (r1 > 0.960 - mwB * 0.02) {
      vec2 off = vec2(hash21(id1 + 11.3), hash21(id1 + 29.7)) - 0.5;
      float d = length(fract(su1) - 0.5 - off * 0.5);
      float tw = 0.8 + 0.2 * sin(uT * (0.9 + r1 * 1.4) + r1 * 50.0);
      vec3 sc = mix(vec3(0.76, 0.89, 1.0), vec3(1.0, 0.91, 0.78), hash21(id1 + 7.1));
      col += sc * exp(-d * d * 52.0) * tw * 0.95 * smoothstep(0.01, 0.09, dir.y);
    }

    // Shooting star after 9s
    if (uT > 9.0) {
      float cyc = (uT - 9.0) / 6.5;
      float idx = floor(cyc);
      float age = fract(cyc) * 6.5;
      if (age < 0.85) {
        float prog = age / 0.85;
        vec3 st = normalize(vec3(-0.35 + hash21(vec2(idx, 3.1)) * 0.7, 0.46 + hash21(vec2(idx, 8.2)) * 0.22, -0.78));
        vec3 vel = normalize(vec3(0.55, -0.32, 0.08));
        vec3 hd = normalize(st + vel * prog * 0.58);
        vec3 tl = normalize(st + vel * max(0.0, prog - 0.24) * 0.58);
        vec3 ht = hd - tl;
        float proj = clamp(dot(dir - tl, ht) / max(1e-5, dot(ht, ht)), 0.0, 1.0);
        float dl = length(dir - (tl + ht * proj));
        col += vec3(0.85, 0.94, 1.0) * exp(-dl * dl * 120000.0) * sin(prog * 3.14159) * proj * 2.0;
      }
    }

    float dither = ignDither(gl_FragCoord.xy);
    col += evalAurora(dir, uT, uAur, dither, 0.0);
  }

  gl_FragColor = vec4(col, 1.0);
}
`

// Real 3D 800x800 Ice Lake Water Plane at y = 0
const WATER_VERT = `
attribute vec3 aPos;
uniform mat4 uVP;
varying vec3 vWorld;
void main() {
  vWorld = aPos;
  gl_Position = uVP * vec4(aPos, 1.0);
}
`

const WATER_FRAG = `
${PREC}
varying vec3 vWorld;
uniform float uT;
uniform float uAur;
uniform float uWaveY;
uniform vec3 uCamPos;

${GLSL_AURORA}

float waterH(vec2 p, float dist) {
  float atten = mix(1.0, 0.12, smoothstep(10.0, 45.0, dist));
  float w = 0.0;
  w += sin(dot(p, vec2(0.82, 0.57)) * 1.15 + uT * 1.15) * 0.028;
  w += sin(dot(p, vec2(-0.62, 0.78)) * 1.85 - uT * 0.92) * 0.02;
  w += sin(dot(p, vec2(0.28, -0.96)) * 2.7 + uT * 1.4) * 0.012;
  w += (fbm(p * 0.35 + vec2(uT * 0.04, -uT * 0.03)) - 0.5) * 0.05;
  float r = length(p);
  w += sin(r * 2.8 - uT * 2.1) * exp(-r * 0.14) * 0.025;
  return w * atten;
}

void main() {
  vec3 toCam = uCamPos - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / max(1e-4, dist);

  float eps = 0.08 + dist * 0.01;
  float h0 = waterH(vWorld.xz, dist);
  float hx = waterH(vWorld.xz + vec2(eps, 0.0), dist);
  float hz = waterH(vWorld.xz + vec2(0.0, eps), dist);
  vec3 N = normalize(vec3(h0 - hx, eps, h0 - hz));

  vec3 R = reflect(-V, N);
  R.y = max(0.02, R.y);
  float fresnel = 0.08 + 0.92 * pow(max(0.0, 1.0 - clamp(dot(N, V), 0.0, 1.0)), 3.2);

  vec3 refSky = mix(vec3(0.035, 0.075, 0.145), vec3(0.008, 0.020, 0.048), pow(max(0.0, R.y), 0.55));
  float dither = ignDither(gl_FragCoord.xy);
  refSky += evalAurora(R, uT, uAur, dither, 1.0) * 2.2;

  vec3 deepCol = vec3(0.006, 0.026, 0.048);

  // Shimmering tree light column + golden glints
  float lit = smoothstep(-2.0, 5.0, uWaveY);
  float rXZ = length(vWorld.xz);
  float colGlow = exp(-vWorld.x * vWorld.x * 0.14) * exp(-rXZ * 0.055);
  float glint = pow(max(0.0, sin(vWorld.x * 3.8 + uT * 1.8) * cos(vWorld.z * 4.2 - uT * 1.5)), 10.0);
  vec3 treeGlow = mix(vec3(0.32, 0.62, 1.0), vec3(1.0, 0.80, 0.44), glint) * colGlow * (0.28 + glint * 0.55) * lit;

  // Emerald wave-crest highlights
  float crest = smoothstep(0.008, 0.04, h0);
  vec3 crestCol = vec3(0.10, 0.72, 0.60) * crest * uAur * 0.42;

  // Foreground cyan-green caustics
  float caustic = smoothstep(0.50, 0.88, fbm(vWorld.xz * 1.15 + N.xz * 2.6 + vec2(uT * 0.08, -uT * 0.06)));
  vec3 causCol = vec3(0.10, 0.58, 0.52) * caustic * exp(-rXZ * 0.06) * 0.24 * lit;

  vec3 col = mix(deepCol, refSky, fresnel) + treeGlow + crestCol + causCol;
  float fog = 1.0 - exp(-pow(dist * 0.020, 2.0));
  col = mix(col, vec3(0.032, 0.072, 0.135), clamp(fog, 0.0, 1.0));
  float alpha = mix(0.48, 0.94, smoothstep(7.0, 58.0, dist));
  gl_FragColor = vec4(col, alpha);
}
`

const FOREST_VERT = `
attribute vec3 aPos;
uniform mat4 uMVP;
uniform float uMirror;
varying float vDepth;
void main() {
  vec3 p = aPos;
  if (uMirror > 0.5) p.y = -p.y;
  vec4 clip = uMVP * vec4(p, 1.0);
  gl_Position = clip;
  vDepth = clip.w;
}
`

const FOREST_FRAG = `
${PREC}
varying float vDepth;
uniform float uMirror;
void main() {
  float fog = 1.0 - exp(-pow(max(0.0, vDepth) * 0.015, 2.0));
  vec3 col = mix(vec3(0.012, 0.025, 0.058), vec3(0.028, 0.055, 0.112), clamp(fog, 0.0, 1.0));
  gl_FragColor = vec4(col, uMirror > 0.5 ? 0.36 : 0.96);
}
`

// Lit 3D Solid Decor Mesh Shader (wrapped gifts, bears, 54 baubles, 12 poinsettias)
const SOLID_VERT = `
attribute vec3 aPos;
attribute vec3 aNrm;
attribute vec3 aCol;
attribute vec4 aMeta; // shininess, yReveal, emissive, isMetal

uniform mat4 uMVP;
uniform float uT;
uniform float uWaveY;
uniform float uMirror;

varying vec3 vNrm;
varying vec3 vWorld;
varying vec3 vCol;
varying vec4 vMeta;
varying float vPop;

void main() {
  float pop = uT < 5.85 ? 0.0 : clamp((uWaveY - aMeta.y) / 0.85, 0.0, 1.0);
  float sc = pop <= 0.0 ? 0.001 : (pop < 1.0 ? 1.0 + sin(pop * 3.14159) * 0.16 * (1.0 - pop) : 1.0) * pop;
  vec3 p = aPos;
  vec3 n = aNrm;
  if (sc < 0.999) {
    // Scale gently toward base height of ornament
    p.y = mix(aMeta.y, p.y, sc);
  }
  if (uMirror > 0.5) {
    p.y = -p.y;
    n.y = -n.y;
  }
  vWorld = p;
  vNrm = n;
  vCol = aCol;
  vMeta = aMeta;
  vPop = pop;
  gl_Position = uMVP * vec4(p, 1.0);
}
`

const SOLID_FRAG = `
${PREC}
varying vec3 vNrm;
varying vec3 vWorld;
varying vec3 vCol;
varying vec4 vMeta;
varying float vPop;

uniform vec3 uCamPos;
uniform float uMirror;
uniform float uT;

void main() {
  if (vPop <= 0.02) discard;
  vec3 N = normalize(vNrm);
  vec3 V = normalize(uCamPos - vWorld);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fres = pow(max(0.0, 1.0 - ndv), 2.35);

  float w1 = 0.5 + 0.5 * sin(vWorld.y * 2.8 - uT * 1.1 + vWorld.x * 1.3 + vMeta.z);
  float w2 = 0.5 + 0.5 * cos(vWorld.z * 2.2 + uT * 0.8 + vMeta.z * 0.7);
  vec3 aurCol = mix(vec3(0.10, 0.92, 0.70), vec3(0.50, 0.44, 1.0), w1);
  aurCol = mix(aurCol, vec3(0.45, 0.86, 1.0), w2 * 0.5);
  float holo = 0.82 + 0.18 * sin(vWorld.y * 16.0 - uT * 2.6 + vMeta.z);

  vec3 L1 = normalize(vec3(0.45, 0.78, 0.65));
  vec3 H1 = normalize(L1 + V);
  float spec = pow(max(0.0, abs(dot(N, H1))), max(48.0, vMeta.x));

  vec3 baseTint = mix(vCol, aurCol, 0.42);
  vec3 col = baseTint * (0.24 + fres * 1.18) * holo
           + mix(vec3(0.86, 0.96, 1.0), vCol, 0.35) * spec * (0.95 + vMeta.w * 0.55);
  float alpha = (0.075 + fres * 0.54 + spec * 0.38 + vMeta.w * 0.05) * vPop;

  if (uMirror > 0.5) {
    col *= 0.50;
    alpha *= 0.34 * exp(vWorld.y * 0.08);
  }
  gl_FragColor = vec4(col, alpha);
}
`

// Translucent Aurora-Glass Gift Shader (reuses SOLID_VERT; aMeta = [shininess, yReveal, phase, isRibbon])
const GIFT_FRAG = `
${PREC}
varying vec3 vNrm;
varying vec3 vWorld;
varying vec3 vCol;
varying vec4 vMeta;
varying float vPop;

uniform vec3 uCamPos;
uniform float uMirror;
uniform float uT;

void main() {
  if (vPop <= 0.02) discard;
  vec3 N = normalize(vNrm);
  vec3 V = normalize(uCamPos - vWorld);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fres = pow(max(0.0, 1.0 - ndv), 2.2);

  float w1 = 0.5 + 0.5 * sin(vWorld.y * 3.2 - uT * 1.15 + vWorld.x * 1.4 + vMeta.z);
  float w2 = 0.5 + 0.5 * cos(vWorld.z * 2.4 + uT * 0.85 - vWorld.y * 1.8 + vMeta.z * 0.7);
  vec3 aurCol = mix(vec3(0.08, 0.92, 0.68), vec3(0.46, 0.40, 0.98), w1);
  aurCol = mix(aurCol, vec3(0.42, 0.84, 1.0), w2 * 0.55);

  vec3 L1 = normalize(vec3(0.45, 0.78, 0.65));
  vec3 H1 = normalize(L1 + V);
  float spec = pow(max(0.0, abs(dot(N, H1))), vMeta.x);

  float isRib = vMeta.w;
  vec3 col;
  float alpha;
  if (isRib < 0.5) {
    col = mix(vCol, aurCol, 0.22) * (0.42 + fres * 1.15) + vec3(0.92, 0.97, 1.0) * spec * 0.85;
    alpha = (0.15 + fres * 0.46 + spec * 0.26) * vPop;
  } else {
    col = mix(vCol, aurCol, 0.16) * (0.68 + fres * 1.05) + vec3(0.96, 0.98, 1.0) * spec * 0.80;
    alpha = (0.24 + fres * 0.48 + spec * 0.28) * vPop;
  }

  if (uMirror > 0.5) {
    col *= 0.52;
    alpha *= 0.36 * exp(vWorld.y * 0.08);
  }
  gl_FragColor = vec4(col, alpha);
}
`

// Soft frosted-plush lighting for the 2 sitting bears (reuses SOLID_VERT; aMeta = [shininess, yRev, emissive, isGlossy])
const BEAR_FRAG = `
${PREC}
varying vec3 vNrm;
varying vec3 vWorld;
varying vec3 vCol;
varying vec4 vMeta;
varying float vPop;

uniform vec3 uCamPos;
uniform float uMirror;
uniform float uT;

void main() {
  if (vPop <= 0.02) discard;
  vec3 N = normalize(vNrm);
  vec3 V = normalize(uCamPos - vWorld);
  vec3 L1 = normalize(vec3(0.45, 0.78, 0.65));
  vec3 L2 = normalize(vec3(-0.55, 0.42, -0.45));
  vec3 Lcore = normalize(vec3(-vWorld.x, max(0.25, 2.4 - vWorld.y), -vWorld.z));

  float diff1 = max(0.0, dot(N, L1));
  float diff2 = max(0.0, dot(N, L2));
  float diffC = max(0.0, dot(N, Lcore)) * exp(-length(vWorld.xz) * 0.12);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fres = pow(max(0.0, 1.0 - ndv), 2.6);

  vec3 H1 = normalize(L1 + V);
  float spec = pow(max(0.0, dot(N, H1)), vMeta.x);
  vec3 rimCol = mix(vec3(0.42, 0.88, 1.0), vec3(0.18, 0.94, 0.72), 0.5 + 0.5 * sin(uT * 0.9 + vWorld.x));

  vec3 col = vCol * (0.38 + diff1 * 0.68 + diff2 * 0.24 + vMeta.z)
           + vec3(1.0, 0.88, 0.62) * diffC * 0.36
           + rimCol * fres * (0.48 - vMeta.w * 0.22)
           + vec3(1.0) * spec * (0.18 + vMeta.w * 1.1);

  float alpha = 0.90 * vPop;
  if (uMirror > 0.5) {
    col *= 0.60;
    alpha *= 0.40 * exp(vWorld.y * 0.08);
  }
  gl_FragColor = vec4(col, alpha);
}
`
const STAR_VERT = `
attribute vec3 aPos;
attribute vec3 aNrm;
attribute vec3 aBary;
attribute float aKind;

uniform mat4 uMVP;
uniform mat3 uRot;
uniform vec3 uOffset;
uniform float uScale;
uniform float uMirror;

varying vec3 vNrm;
varying vec3 vLocal;
varying vec3 vBary;
varying float vKind;

void main() {
  vec3 lp = uRot * (aPos * uScale);
  vec3 p = lp + uOffset;
  vec3 n = normalize(uRot * aNrm);
  if (uMirror > 0.5) {
    p.y = -p.y;
    n.y = -n.y;
  }
  vLocal = aPos;
  vNrm = n;
  vBary = aBary;
  vKind = aKind;
  gl_Position = uMVP * vec4(p, 1.0);
}
`

const STAR_FRAG = `
${PREC}
varying vec3 vNrm;
varying vec3 vLocal;
varying vec3 vBary;
varying float vKind;

uniform float uT;
uniform float uEmissive;
uniform float uOpacity;
uniform float uMirror;

void main() {
  vec3 N = normalize(vNrm);
  vec3 V = vec3(0.0, 0.0, 1.0);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + ndv * 1.7 + (vLocal.x - vLocal.y) * 0.48 + uT * 0.06 + vKind * 0.18));
  vec3 base = mix(vec3(1.0, 0.9, 0.72), film, 0.55);

  vec3 L1 = normalize(vec3(0.45, 0.75, 0.55));
  float diff = max(0.2, abs(dot(N, L1)));
  float spec = pow(max(0.0, dot(reflect(-L1, N), V)), 48.0);
  float edge = smoothstep(0.055, 0.0, min(vBary.x, min(vBary.y, vBary.z)));
  float kindGlow = mix(0.55, 1.15, vKind);

  vec3 col = base * (0.45 + diff * 0.65)
           + vec3(1.0, 0.88, 0.65) * kindGlow * uEmissive * 0.72
           + vec3(1.0, 0.97, 0.88) * (spec * 1.8 + edge * 1.5);
  float alpha = uOpacity * (uMirror > 0.5 ? 0.35 : 1.0);
  gl_FragColor = vec4(col, alpha);
}
`

const TREE_VERT = `
attribute vec3 aHomePos;
attribute vec3 aBurstPos;
attribute vec3 aCloudPos;
attribute vec3 aColor;
attribute vec4 aRnd;

uniform mat4 uMVP;
uniform float uT;
uniform float uPx;
uniform float uWaveY;
uniform float uGain;
uniform float uSway;
uniform float uMirror;

varying vec3 vColor;
varying float vAlpha;

vec3 rotY(vec3 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}
float easeInOutCubic(float t) {
  float k = clamp(t, 0.0, 1.0);
  return k < 0.5 ? 4.0 * k * k * k : 1.0 - pow(-2.0 * k + 2.0, 3.0) * 0.5;
}

void main() {
  vec3 apex = vec3(0.0, 10.6, 0.0);
  float pSize = aRnd.x;
  float phase = aRnd.y;
  float freq = aRnd.z;
  float grp = aRnd.w;

  vec3 localPos = apex;
  float alpha = 0.0;
  float bright = 1.0;
  float sizeMul = 1.0;

  float rDisk = length(aBurstPos.xz);
  float isRing = step(1.5, grp);
  float isPillar = step(0.5, grp) * (1.0 - isRing);
  float isDisk = 1.0 - isPillar - isRing;

  if (uT >= 3.2) {
    float delay = (isDisk * clamp(rDisk / 9.6, 0.0, 1.0) * 0.18
                 + isPillar * 0.07
                 + isRing * 0.03) + fract(phase * 13.71) * 0.06;
    float k = clamp((uT - 3.2 - delay) / 0.8, 0.0, 1.0);
    float e = (1.0 - pow(2.0, -9.0 * k)) / (1.0 - pow(2.0, -9.0));
    float rotSpeed = isDisk * (1.9 / (0.7 + rDisk * 0.22)) + isRing * 0.35 + isPillar * 0.8;
    vec3 rotBurst = rotY(aBurstPos, (uT - 3.2) * rotSpeed);
    vec3 startDir = normalize(rotBurst - apex + vec3(0.0, 1e-4, 0.0));
    vec3 startPt = apex + startDir * 0.12;
    float swirl = isDisk > 0.5 ? 1.5 : 0.6;
    vec3 burstAnim = apex + rotY(mix(startPt, rotBurst, e) - apex, (1.0 - e) * swirl);

    localPos = burstAnim;
    alpha = smoothstep(0.0, 0.12, k);
    bright = mix(1.8, 0.75, e);

    if (isRing > 0.5 || isPillar > 0.5) {
      float growUp = smoothstep(3.2, 3.65, uT);
      float rec = smoothstep(4.4, 5.5, uT);
      sizeMul *= mix(1.0, 2.3, growUp * (1.0 - rec));
    }
    float ringFade = 1.0;
    if (isRing > 0.5 && uT > 3.85) {
      float rk = clamp((uT - 3.85) / 0.8, 0.0, 1.0);
      vec3 rel = localPos - vec3(0.0, 9.8, 0.0);
      localPos = vec3(0.0, 9.8, 0.0) + rel * vec3(1.0 + 0.35 * rk, 1.0, 1.0 + 0.35 * rk) + vec3(0.0, 1.2 * rk, 0.0);
      ringFade = 1.0 - rk;
    }

    vec3 rotCloud = rotY(aCloudPos, (uT - 4.0) * 0.55);
    if (isRing < 0.5 && uT > 4.3) {
      float ck = easeInOutCubic((uT - 4.3) / 0.65);
      localPos = mix(burstAnim, rotCloud, ck);
      bright = mix(bright, 0.3, ck);
    }

    float hN = clamp(aHomePos.y / 10.6, 0.0, 1.0);
    float liftStart = 4.95 + hN * 0.42;
    if (uT > liftStart) {
      float lk = easeInOutCubic((uT - liftStart) / 0.63);
      vec3 fromP = isRing > 0.5 ? rotCloud : localPos;
      float r0 = length(fromP.xz);
      float a0 = atan(fromP.z, fromP.x + 1e-5);
      float r1 = length(aHomePos.xz);
      float a1 = atan(aHomePos.z, aHomePos.x + 1e-5);
      float rCur = mix(r0, r1, lk) + sin(lk * 3.14159265) * 0.6;
      float yCur = mix(fromP.y, aHomePos.y, lk);
      float angCur = mix(a0, a1, lk) + lk * 6.2831853;
      localPos = vec3(cos(angCur) * rCur, yCur, sin(angCur) * rCur);
      if (isRing > 0.5) ringFade = max(ringFade, lk);
    }
    if (isRing > 0.5) alpha *= ringFade;

    if (uT >= 5.85) {
      float w = clamp((uWaveY - aHomePos.y) / 0.9, 0.0, 1.0);
      float front = exp(-pow((aHomePos.y - uWaveY) / 0.45, 2.0)) * 0.95;
      bright = mix(0.55, 1.08, w) + front;
      localPos.x += (sin(uT * 0.72 + aHomePos.y * 0.42) * 0.02 + uSway * 0.45 * hN) * hN;
      localPos.z += cos(uT * 0.58 + aHomePos.y * 0.35) * 0.015 * hN;
      float breath = 0.78 + 0.22 * sin(uT * freq + phase);
      float tipMask = smoothstep(0.65, 1.0, length(aHomePos.xz) / max(0.3, 4.2 * (1.0 - hN * 0.9)));
      float flash = pow(max(0.0, sin(uT * freq * 0.7 + phase * 3.0)), 30.0) * tipMask * 1.45;
      bright = bright * breath + flash;
    }
  }

  vec3 wp = localPos;
  if (uMirror > 0.5) {
    wp.y = -wp.y;
    wp.x += sin(wp.y * 2.3 + uT * 1.3) * 0.03;
  }

  vec4 clip = uMVP * vec4(wp, 1.0);
  float depth = max(0.2, clip.w);
  float worldSize = 0.072 * pSize * sizeMul;
  float rawPx = worldSize * uPx / depth;
  float finalPx = max(1.8, rawPx);
  float floorFade = rawPx < 1.8 ? (rawPx / 1.8) * (rawPx / 1.8) : 1.0;
  alpha *= floorFade * uGain;
  if (uMirror > 0.5) alpha *= 0.48 * exp(wp.y * 0.09);

  gl_Position = clip;
  gl_PointSize = clamp(finalPx, 1.8, 32.0);
  vColor = aColor * bright;
  vAlpha = alpha;
}
`

const PARTICLE_FRAG = `
${PREC}
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  float d2 = dot(p, p);
  if (d2 > 1.0) discard;
  float g = exp(-d2 * 4.5) * 0.65 + exp(-d2 * 18.0) * 0.95;
  float a = g * vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vColor, min(1.0, a));
}
`

const SIMPLE_PT_VERT = `
attribute vec3 aPos;
attribute vec3 aCol;
attribute vec4 aMeta; // size, extraA, extraB, kind

uniform mat4 uMVP;
uniform float uT;
uniform float uPx;
uniform float uWaveY;
uniform float uSway;
uniform float uMirror;
uniform float uCamDist;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 p = aPos;
  vec3 col = aCol;
  float alpha = 1.0;
  float sz = aMeta.x;
  float kind = aMeta.w;

  if (kind < 0.5) {
    float u = aMeta.y;
    if (uT >= 0.6 && uT < 3.95) {
      float k = clamp((uT - 0.6) / 2.25, 0.0, 1.0);
      float uHead = k < 0.5 ? 2.0 * k * k : 1.0 - pow(-2.0 * k + 2.0, 2.0) * 0.5;
      float draw = step(u, uHead);
      float boost = exp(-pow((uHead - u) * 18.0, 2.0)) * 2.2;
      float fade = 1.0 - smoothstep(3.2, 3.95, uT);
      alpha = draw * fade * (0.72 + boost * 0.45);
      col *= 1.0 + boost;
    } else if (uT >= 5.85) {
      float rev = smoothstep(p.y - 0.35, p.y + 0.15, uWaveY);
      float gl = exp(-pow((p.y - uWaveY) / 0.45, 2.0)) * 1.1;
      alpha = rev * 0.85;
      col *= 0.92 + gl + 0.12 * sin(uT * 2.0 + u * 28.0);
    } else {
      alpha = 0.0;
    }
    p.x += uSway * 0.45 * pow(clamp(p.y / 10.6, 0.0, 1.0), 2.0);
  } else if (kind < 1.5) {
    float rev = smoothstep(p.y - 0.25, p.y + 0.15, uWaveY);
    float breath = 0.58 + 0.42 * sin(uT * aMeta.y + aMeta.z);
    alpha = rev * (0.55 + 0.45 * breath);
    col *= 1.05 + 0.8 * breath;
    sz *= 0.88 + 0.3 * breath;
    p.x += uSway * 0.45 * pow(clamp(p.y / 10.6, 0.0, 1.0), 2.0);
  } else if (kind < 2.5) {
    // Volumetric inner-core bloom glow sprites
    float pop = uT < 5.85 ? 0.0 : smoothstep(aMeta.y - 0.6, aMeta.y + 0.8, uWaveY);
    alpha = pop * 0.095 * (0.88 + 0.12 * sin(uT * 1.4 + aMeta.z));
    p.x += uSway * 0.45 * pow(clamp(p.y / 10.6, 0.0, 1.0), 2.0);
  } else if (kind < 3.5) {
    float dt = uT - 8.4;
    alpha = 0.0;
    if (dt > 0.0 && dt < 1.7) {
      float k = dt / 1.7;
      float e = 1.0 - pow(1.0 - k, 3.0);
      float rad = e * aMeta.y * (0.94 + aMeta.z * 0.12);
      p = vec3(aPos.x * rad, 11.1 + aPos.y * (0.3 + k * 2.2), aPos.z * rad);
      alpha = (1.0 - k) * (1.0 - k);
    }
  } else {
    float dens = uT < 8.4 ? 0.5 : 1.0;
    float vis = step(aCol.r, dens);
    col = vec3(0.88, 0.95, 1.0);
    p.y = mod(p.y - uT * aMeta.y, 32.0);
    p.x = mod(p.x + uT * 0.15 + sin(uT * 0.65 + aMeta.z) * 0.7 + 45.0, 90.0) - 45.0;
    p.z = mod(p.z + uT * 0.05 + cos(uT * 0.5 + aMeta.z) * 0.5 + 50.0, 80.0) - 50.0;
    alpha = vis * smoothstep(0.0, 1.6, p.y) * smoothstep(32.0, 29.0, p.y) * 0.68;
  }

  if (uMirror > 0.5) {
    p.y = -p.y;
    p.x += sin(p.y * 2.3 + uT * 1.3) * 0.03;
    alpha *= 0.45 * exp(p.y * 0.09);
  }

  vec4 clip = uMVP * vec4(p, 1.0);
  float depth = max(0.2, clip.w);
  float ptPx = sz * uPx / depth;
  if (kind > 3.5) {
    float coc = abs(depth - uCamDist) / max(1.0, uCamDist);
    float blur = min(40.0, coc * 4.5 * (depth < uCamDist ? 2.2 : 0.5));
    float finalSz = max(1.2, ptPx + blur);
    alpha *= clamp(ptPx / finalSz, 0.22, 1.0);
    ptPx = finalSz;
  }
  gl_Position = clip;
  gl_PointSize = clamp(ptPx, 1.2, 64.0);
  vColor = col;
  vAlpha = alpha;
}
`

const FW_VERT = `
attribute vec3 aDir;
attribute vec4 aAttr;

uniform mat4 uMVP;
uniform float uT;
uniform float uPx;
uniform float uMirror;
uniform vec3 uFwPos[${FW_SLOTS}];
uniform float uFwT0[${FW_SLOTS}];
uniform vec3 uFwColA[${FW_SLOTS}];
uniform vec3 uFwColB[${FW_SLOTS}];
uniform vec2 uFwMeta[${FW_SLOTS}];

varying vec3 vColor;
varying float vAlpha;

void main() {
  int slot = int(aAttr.x + 0.5);
  vec3 center = vec3(0.0, -100.0, 0.0);
  float t0 = -99.0;
  vec3 colA = vec3(1.0);
  vec3 colB = vec3(1.0);
  vec2 meta = vec2(1.0, 0.0);
  for (int i = 0; i < ${FW_SLOTS}; i++) {
    if (i == slot) {
      center = uFwPos[i];
      t0 = uFwT0[i];
      colA = uFwColA[i];
      colB = uFwColB[i];
      meta = uFwMeta[i];
    }
  }
  float dt = uT - t0;
  float alpha = 0.0;
  vec3 p = center;
  float sz = 0.1;
  vec3 col = colA;

  if (t0 > 0.0) {
    if (aAttr.y < -0.5) {
      float rAge = dt + 1.1;
      if (rAge > 0.0 && dt < 0.0) {
        float k = clamp((rAge - aAttr.z * 0.22) / 1.1, 0.0, 1.0);
        float e = 1.0 - pow(1.0 - k, 2.0);
        p = vec3(center.x, e * center.y, center.z);
        col = vec3(1.0, 0.85, 0.58) * 1.5;
        alpha = (1.0 - aAttr.z) * 0.88;
        sz = 0.12 * (1.0 - aAttr.z * 0.5);
      }
    } else {
      float isW = meta.y;
      float life = mix(2.3, 3.2, isW);
      float drag = mix(1.35, 0.82, isW);
      float grav = mix(1.45, 2.65, isW);
      float st = dt - aAttr.y * mix(0.032, 0.068, isW);
      if (st > 0.0 && dt < life) {
        float travel = (1.0 - exp(-drag * st)) / drag;
        p = center + aDir * (aAttr.z * meta.x * travel) + vec3(0.0, -0.5 * grav * st * st, 0.0);
        float trFade = 1.0 - aAttr.y / 10.0;
        float lFade = 1.0 - smoothstep(life * 0.35, life, dt);
        float flick = 0.84 + 0.16 * sin(uT * 12.0 + aAttr.w);
        col = mix(colA, colB, clamp(dt / life, 0.0, 1.0)) * (1.1 + trFade * 0.9);
        alpha = trFade * trFade * lFade * flick * 0.9;
        sz = (0.075 + 0.08 * trFade) * meta.x;
      }
    }
  }
  if (uMirror > 0.5) {
    p.y = -p.y;
    alpha *= 0.42 * exp(p.y * 0.06);
  }
  vec4 clip = uMVP * vec4(p, 1.0);
  gl_Position = clip;
  gl_PointSize = clamp(sz * uPx / max(0.2, clip.w), 1.4, 26.0);
  vColor = col;
  vAlpha = alpha;
}
`

// Pure edge-to-edge horizontal ice-blue anamorphic streak flare + core glow + soft flash (NO puffy star blob!)
const FLARE_FRAG = `
${PREC}
varying vec2 vUv;
uniform float uAspect;
uniform vec2 uStarCenter;
uniform float uFlareInt;
uniform float uFlash;
uniform float uApexY;

void main() {
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  if (uFlareInt > 0.004) {
    vec2 p = (vUv - uStarCenter) * 2.0;
    float d = length(vec2(p.x * uAspect * 0.72, p.y));
    float core = exp(-d * d * 210.0) * 1.45;
    float halo = exp(-d * 9.5) * 0.55;
    float streak = exp(-abs(p.y) * 115.0) * exp(-abs(p.x) * 1.2) * 1.35;
    float sHalo = exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 1.9) * 0.38;
    float fVal = (core + halo + streak + sHalo) * uFlareInt;
    col += mix(vec3(0.45, 0.72, 1.0), vec3(1.0, 0.96, 0.86), clamp(core, 0.0, 1.0)) * fVal;
    alpha = clamp(fVal, 0.0, 1.0);
  }
  if (uFlash > 0.002) {
    float dy = vUv.y - uApexY;
    float band = exp(-dy * dy * 38.0);
    float line = exp(-dy * dy * 1800.0);
    col += vec3(0.42, 0.66, 1.0) * uFlash * (0.55 + band * 1.15 + line * 1.85);
    alpha = max(alpha, clamp(uFlash * 1.4, 0.0, 0.9));
  }
  gl_FragColor = vec4(col, alpha);
}
`

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type)
  if (!s) return null
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s)
    return null
  }
  return s
}

function createProgram(gl: WebGLRenderingContext, vs: string, fs: string): WebGLProgram | null {
  const v = compileShader(gl, gl.VERTEX_SHADER, vs)
  const f = compileShader(gl, gl.FRAGMENT_SHADER, fs)
  if (!v || !f) {
    if (v) gl.deleteShader(v)
    if (f) gl.deleteShader(f)
    return null
  }
  const p = gl.createProgram()
  if (!p) return null
  gl.attachShader(p, v)
  gl.attachShader(p, f)
  gl.linkProgram(p)
  gl.deleteShader(v)
  gl.deleteShader(f)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p)
    return null
  }
  return p
}

function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovRad / 2)
  const nf = 1 / (near - far)
  const out = new Float32Array(16)
  out[0] = f / aspect
  out[5] = f
  out[10] = (far + near) * nf
  out[11] = -1
  out[14] = 2 * far * near * nf
  return out
}

function mat4LookAt(
  ex: number,
  ey: number,
  ez: number,
  cx: number,
  cy: number,
  cz: number,
): Float32Array {
  let zx = ex - cx
  let zy = ey - cy
  let zz = ez - cz
  let len = Math.hypot(zx, zy, zz) || 1
  zx /= len
  zy /= len
  zz /= len
  let xx = zz
  let xy = 0
  let xz = -zx
  len = Math.hypot(xx, xy, xz) || 1
  xx /= len
  xz /= len
  const yx = zy * xz - zz * xy
  const yy = zz * xx - zx * xz
  const yz = zx * xy - zy * xx
  const out = new Float32Array(16)
  out[0] = xx
  out[1] = yx
  out[2] = zx
  out[4] = xy
  out[5] = yy
  out[6] = zy
  out[8] = xz
  out[9] = yz
  out[10] = zz
  out[12] = -(xx * ex + xy * ey + xz * ez)
  out[13] = -(yx * ex + yy * ey + yz * ez)
  out[14] = -(zx * ex + zy * ey + zz * ez)
  out[15] = 1
  return out
}

function mat4Mul(a: Float32Array, b: Float32Array, out: Float32Array): void {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4]!
    const b1 = b[c * 4 + 1]!
    const b2 = b[c * 4 + 2]!
    const b3 = b[c * 4 + 3]!
    out[c * 4] = a[0]! * b0 + a[4]! * b1 + a[8]! * b2 + a[12]! * b3
    out[c * 4 + 1] = a[1]! * b0 + a[5]! * b1 + a[9]! * b2 + a[13]! * b3
    out[c * 4 + 2] = a[2]! * b0 + a[6]! * b1 + a[10]! * b2 + a[14]! * b3
    out[c * 4 + 3] = a[3]! * b0 + a[7]! * b1 + a[11]! * b2 + a[15]! * b3
  }
}

function mat4RotY(rad: number): Float32Array {
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  const out = new Float32Array(16)
  out[0] = c
  out[2] = -s
  out[5] = 1
  out[8] = s
  out[10] = c
  out[15] = 1
  return out
}

function mat3RotYZ(ry: number, rz: number): Float32Array {
  const cy = Math.cos(ry)
  const sy = Math.sin(ry)
  const cz = Math.cos(rz)
  const sz = Math.sin(rz)
  // Column-major Ry * Rz
  return new Float32Array([
    cy * cz, sz, -sy * cz,
    -cy * sz, cz, sy * sz,
    sy, 0, cy,
  ])
}

function projectPoint(m: Float32Array, x: number, y: number, z: number): [number, number, number] {
  const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!
  if (w <= 0.001) return [-10, -10, -1]
  const sx = (m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w
  const sy = (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w
  return [sx * 0.5 + 0.5, sy * 0.5 + 0.5, w]
}

function makeBuf(gl: WebGLRenderingContext, data: Float32Array): WebGLBuffer | null {
  const b = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, b)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  return b
}

export function createAuroraWebGLRenderer(
  gl: WebGLRenderingContext,
  width: number,
  height: number,
  dpr: number,
): AuroraWebGLRenderer | null {
  const skyProg = createProgram(gl, QUAD_VERT, SKY_FRAG)
  const waterProg = createProgram(gl, WATER_VERT, WATER_FRAG)
  const forestProg = createProgram(gl, FOREST_VERT, FOREST_FRAG)
  const solidProg = createProgram(gl, SOLID_VERT, SOLID_FRAG)
  const giftProg = createProgram(gl, SOLID_VERT, GIFT_FRAG)
  const bearProg = createProgram(gl, SOLID_VERT, BEAR_FRAG)
  const starProg = createProgram(gl, STAR_VERT, STAR_FRAG)
  const treeProg = createProgram(gl, TREE_VERT, PARTICLE_FRAG)
  const simpleProg = createProgram(gl, SIMPLE_PT_VERT, PARTICLE_FRAG)
  const fwProg = createProgram(gl, FW_VERT, PARTICLE_FRAG)
  const flareProg = createProgram(gl, QUAD_VERT, FLARE_FRAG)
  if (!skyProg || !waterProg || !forestProg || !solidProg || !giftProg || !bearProg || !starProg || !treeProg || !simpleProg || !fwProg || !flareProg) {
    return null
  }

  const maxAttribs = gl.getParameter(gl.MAX_VERTEX_ATTRIBS) || 8
  function resetAttribs() {
    for (let i = 0; i < Math.min(8, maxAttribs); i++) gl.disableVertexAttribArray(i)
  }

  const geo = buildAuroraSceneGeometry(1225)
  const quadBuf = makeBuf(gl, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]))
  const waterBuf = makeBuf(
    gl,
    new Float32Array([
      -400, 0, -400,
      400, 0, -400,
      -400, 0, 400,
      400, 0, 400,
    ]),
  )
  const forestBuf = makeBuf(gl, geo.forestPositions)

  const solidPBuf = makeBuf(gl, geo.solidDecor.positions)
  const solidNBuf = makeBuf(gl, geo.solidDecor.normals)
  const solidCBuf = makeBuf(gl, geo.solidDecor.colors)
  const solidMBuf = makeBuf(gl, geo.solidDecor.meta)

  const giftPBuf = makeBuf(gl, geo.auroraGifts.positions)
  const giftNBuf = makeBuf(gl, geo.auroraGifts.normals)
  const giftCBuf = makeBuf(gl, geo.auroraGifts.colors)
  const giftMBuf = makeBuf(gl, geo.auroraGifts.meta)

  const bearPBuf = makeBuf(gl, geo.bears.positions)
  const bearNBuf = makeBuf(gl, geo.bears.normals)
  const bearCBuf = makeBuf(gl, geo.bears.colors)
  const bearMBuf = makeBuf(gl, geo.bears.meta)

  const starPBuf = makeBuf(gl, geo.reliefStar.positions)
  const starNBuf = makeBuf(gl, geo.reliefStar.normals)
  const starBBuf = makeBuf(gl, geo.reliefStar.bary)
  const starKBuf = makeBuf(gl, geo.reliefStar.kind)

  const tHomeBuf = makeBuf(gl, geo.tree.homePos)
  const tBurstBuf = makeBuf(gl, geo.tree.burstPos)
  const tCloudBuf = makeBuf(gl, geo.tree.cloudPos)
  const tColBuf = makeBuf(gl, geo.tree.colors)
  const tRndBuf = makeBuf(gl, geo.tree.rnd)

  function packSimple(positions: Float32Array, cols: Float32Array, meta: Float32Array) {
    return { p: makeBuf(gl, positions), c: makeBuf(gl, cols), m: makeBuf(gl, meta), n: positions.length / 3 }
  }

  const ribCols = new Float32Array(geo.ribbon.count * 3)
  const ribMeta = new Float32Array(geo.ribbon.count * 4)
  for (let i = 0; i < geo.ribbon.count; i++) {
    ribCols[i * 3] = 0.88
    ribCols[i * 3 + 1] = 0.94
    ribCols[i * 3 + 2] = 1.0
    ribMeta[i * 4] = 0.072
    ribMeta[i * 4 + 1] = geo.ribbon.u[i]!
    ribMeta[i * 4 + 2] = 0
    ribMeta[i * 4 + 3] = 0
  }
  const ribPack = packSimple(geo.ribbon.positions, ribCols, ribMeta)

  const garCols = new Float32Array(geo.garland.count * 3)
  const garMeta = new Float32Array(geo.garland.count * 4)
  for (let i = 0; i < geo.garland.count; i++) {
    garCols[i * 3] = 1.0
    garCols[i * 3 + 1] = 0.76
    garCols[i * 3 + 2] = 0.40
    garMeta[i * 4] = 0.145
    garMeta[i * 4 + 1] = geo.garland.meta[i * 2]!
    garMeta[i * 4 + 2] = geo.garland.meta[i * 2 + 1]!
    garMeta[i * 4 + 3] = 1
  }
  const garPack = packSimple(geo.garland.positions, garCols, garMeta)

  const glowPack = packSimple(geo.treeGlow.positions, geo.treeGlow.colors, geo.treeGlow.meta)

  const shMeta = new Float32Array(geo.shock.count * 4)
  for (let i = 0; i < geo.shock.count; i++) {
    shMeta[i * 4] = geo.shock.meta[i * 4 + 2]!
    shMeta[i * 4 + 1] = geo.shock.meta[i * 4]!
    shMeta[i * 4 + 2] = geo.shock.meta[i * 4 + 1]!
    shMeta[i * 4 + 3] = 3
  }
  const shockPack = packSimple(geo.shock.positions, geo.shock.colors, shMeta)

  const snowCols = new Float32Array(geo.snow.count * 3)
  const snowMeta = new Float32Array(geo.snow.count * 4)
  for (let i = 0; i < geo.snow.count; i++) {
    snowCols[i * 3] = geo.snow.meta[i * 4 + 3]!
    snowMeta[i * 4] = geo.snow.meta[i * 4 + 1]!
    snowMeta[i * 4 + 1] = geo.snow.meta[i * 4]!
    snowMeta[i * 4 + 2] = geo.snow.meta[i * 4 + 2]!
    snowMeta[i * 4 + 3] = 4
  }
  const snowPack = packSimple(geo.snow.positions, snowCols, snowMeta)

  const fwDirBuf = makeBuf(gl, geo.fireworks.dir)
  const fwAttrBuf = makeBuf(gl, geo.fireworks.attr)

  const burstP = new Float32Array(BURST_PARTICLE_COUNT * 3)
  const burstC = new Float32Array(BURST_PARTICLE_COUNT * 3)
  const burstM = new Float32Array(BURST_PARTICLE_COUNT * 4)
  const burstPBuf = gl.createBuffer()
  const burstCBuf = gl.createBuffer()
  const burstMBuf = gl.createBuffer()

  const skyLoc = {
    aPos: gl.getAttribLocation(skyProg, 'aPos'),
    uT: gl.getUniformLocation(skyProg, 'uT'),
    uAur: gl.getUniformLocation(skyProg, 'uAur'),
    uAspect: gl.getUniformLocation(skyProg, 'uAspect'),
    uYaw: gl.getUniformLocation(skyProg, 'uYaw'),
    uPitch: gl.getUniformLocation(skyProg, 'uPitch'),
  }
  const wLoc = {
    aPos: gl.getAttribLocation(waterProg, 'aPos'),
    uVP: gl.getUniformLocation(waterProg, 'uVP'),
    uT: gl.getUniformLocation(waterProg, 'uT'),
    uAur: gl.getUniformLocation(waterProg, 'uAur'),
    uWaveY: gl.getUniformLocation(waterProg, 'uWaveY'),
    uCamPos: gl.getUniformLocation(waterProg, 'uCamPos'),
  }
  const forLoc = {
    aPos: gl.getAttribLocation(forestProg, 'aPos'),
    uMVP: gl.getUniformLocation(forestProg, 'uMVP'),
    uMirror: gl.getUniformLocation(forestProg, 'uMirror'),
  }
  const solLoc = {
    aPos: gl.getAttribLocation(solidProg, 'aPos'),
    aNrm: gl.getAttribLocation(solidProg, 'aNrm'),
    aCol: gl.getAttribLocation(solidProg, 'aCol'),
    aMeta: gl.getAttribLocation(solidProg, 'aMeta'),
    uMVP: gl.getUniformLocation(solidProg, 'uMVP'),
    uT: gl.getUniformLocation(solidProg, 'uT'),
    uWaveY: gl.getUniformLocation(solidProg, 'uWaveY'),
    uMirror: gl.getUniformLocation(solidProg, 'uMirror'),
    uCamPos: gl.getUniformLocation(solidProg, 'uCamPos'),
  }
  const gLoc = {
    aPos: gl.getAttribLocation(giftProg, 'aPos'),
    aNrm: gl.getAttribLocation(giftProg, 'aNrm'),
    aCol: gl.getAttribLocation(giftProg, 'aCol'),
    aMeta: gl.getAttribLocation(giftProg, 'aMeta'),
    uMVP: gl.getUniformLocation(giftProg, 'uMVP'),
    uT: gl.getUniformLocation(giftProg, 'uT'),
    uWaveY: gl.getUniformLocation(giftProg, 'uWaveY'),
    uMirror: gl.getUniformLocation(giftProg, 'uMirror'),
    uCamPos: gl.getUniformLocation(giftProg, 'uCamPos'),
  }
  const bLoc = {
    aPos: gl.getAttribLocation(bearProg, 'aPos'),
    aNrm: gl.getAttribLocation(bearProg, 'aNrm'),
    aCol: gl.getAttribLocation(bearProg, 'aCol'),
    aMeta: gl.getAttribLocation(bearProg, 'aMeta'),
    uMVP: gl.getUniformLocation(bearProg, 'uMVP'),
    uT: gl.getUniformLocation(bearProg, 'uT'),
    uWaveY: gl.getUniformLocation(bearProg, 'uWaveY'),
    uMirror: gl.getUniformLocation(bearProg, 'uMirror'),
    uCamPos: gl.getUniformLocation(bearProg, 'uCamPos'),
  }
  const stLoc = {
    aPos: gl.getAttribLocation(starProg, 'aPos'),
    aNrm: gl.getAttribLocation(starProg, 'aNrm'),
    aBary: gl.getAttribLocation(starProg, 'aBary'),
    aKind: gl.getAttribLocation(starProg, 'aKind'),
    uMVP: gl.getUniformLocation(starProg, 'uMVP'),
    uRot: gl.getUniformLocation(starProg, 'uRot'),
    uOffset: gl.getUniformLocation(starProg, 'uOffset'),
    uScale: gl.getUniformLocation(starProg, 'uScale'),
    uMirror: gl.getUniformLocation(starProg, 'uMirror'),
    uT: gl.getUniformLocation(starProg, 'uT'),
    uEmissive: gl.getUniformLocation(starProg, 'uEmissive'),
    uOpacity: gl.getUniformLocation(starProg, 'uOpacity'),
  }
  const tLoc = {
    aHomePos: gl.getAttribLocation(treeProg, 'aHomePos'),
    aBurstPos: gl.getAttribLocation(treeProg, 'aBurstPos'),
    aCloudPos: gl.getAttribLocation(treeProg, 'aCloudPos'),
    aColor: gl.getAttribLocation(treeProg, 'aColor'),
    aRnd: gl.getAttribLocation(treeProg, 'aRnd'),
    uMVP: gl.getUniformLocation(treeProg, 'uMVP'),
    uT: gl.getUniformLocation(treeProg, 'uT'),
    uPx: gl.getUniformLocation(treeProg, 'uPx'),
    uWaveY: gl.getUniformLocation(treeProg, 'uWaveY'),
    uGain: gl.getUniformLocation(treeProg, 'uGain'),
    uSway: gl.getUniformLocation(treeProg, 'uSway'),
    uMirror: gl.getUniformLocation(treeProg, 'uMirror'),
  }
  const sLoc = {
    aPos: gl.getAttribLocation(simpleProg, 'aPos'),
    aCol: gl.getAttribLocation(simpleProg, 'aCol'),
    aMeta: gl.getAttribLocation(simpleProg, 'aMeta'),
    uMVP: gl.getUniformLocation(simpleProg, 'uMVP'),
    uT: gl.getUniformLocation(simpleProg, 'uT'),
    uPx: gl.getUniformLocation(simpleProg, 'uPx'),
    uWaveY: gl.getUniformLocation(simpleProg, 'uWaveY'),
    uSway: gl.getUniformLocation(simpleProg, 'uSway'),
    uMirror: gl.getUniformLocation(simpleProg, 'uMirror'),
    uCamDist: gl.getUniformLocation(simpleProg, 'uCamDist'),
  }
  const fLoc = {
    aDir: gl.getAttribLocation(fwProg, 'aDir'),
    aAttr: gl.getAttribLocation(fwProg, 'aAttr'),
    uMVP: gl.getUniformLocation(fwProg, 'uMVP'),
    uT: gl.getUniformLocation(fwProg, 'uT'),
    uPx: gl.getUniformLocation(fwProg, 'uPx'),
    uMirror: gl.getUniformLocation(fwProg, 'uMirror'),
    uFwPos: gl.getUniformLocation(fwProg, 'uFwPos'),
    uFwT0: gl.getUniformLocation(fwProg, 'uFwT0'),
    uFwColA: gl.getUniformLocation(fwProg, 'uFwColA'),
    uFwColB: gl.getUniformLocation(fwProg, 'uFwColB'),
    uFwMeta: gl.getUniformLocation(fwProg, 'uFwMeta'),
  }
  const flLoc = {
    aPos: gl.getAttribLocation(flareProg, 'aPos'),
    uAspect: gl.getUniformLocation(flareProg, 'uAspect'),
    uStarCenter: gl.getUniformLocation(flareProg, 'uStarCenter'),
    uFlareInt: gl.getUniformLocation(flareProg, 'uFlareInt'),
    uFlash: gl.getUniformLocation(flareProg, 'uFlash'),
    uApexY: gl.getUniformLocation(flareProg, 'uApexY'),
  }

  let viewW = Math.max(1, width)
  let viewH = Math.max(1, height)
  let pixelRatio = Math.max(1, Math.min(2, dpr))
  const vp = new Float32Array(16)
  const mvpTree = new Float32Array(16)
  const fwPosFlat = new Float32Array(FW_SLOTS * 3)
  const fwT0Flat = new Float32Array(FW_SLOTS)
  const fwColAFlat = new Float32Array(FW_SLOTS * 3)
  const fwColBFlat = new Float32Array(FW_SLOTS * 3)
  const fwMetaFlat = new Float32Array(FW_SLOTS * 2)

  function resize(w: number, h: number, ratio: number) {
    viewW = Math.max(1, w)
    viewH = Math.max(1, h)
    pixelRatio = Math.max(1, Math.min(2, ratio))
    gl.viewport(0, 0, Math.round(viewW * pixelRatio), Math.round(viewH * pixelRatio))
  }
  resize(width, height, dpr)

  function drawSimple(pack: { p: WebGLBuffer | null; c: WebGLBuffer | null; m: WebGLBuffer | null; n: number }) {
    gl.bindBuffer(gl.ARRAY_BUFFER, pack.p)
    gl.enableVertexAttribArray(sLoc.aPos)
    gl.vertexAttribPointer(sLoc.aPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, pack.c)
    gl.enableVertexAttribArray(sLoc.aCol)
    gl.vertexAttribPointer(sLoc.aCol, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, pack.m)
    gl.enableVertexAttribArray(sLoc.aMeta)
    gl.vertexAttribPointer(sLoc.aMeta, 4, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.POINTS, 0, pack.n)
  }

  function drawSolid(mvp: Float32Array, T: number, waveY: number, eyeX: number, eyeY: number, eyeZ: number, mirror: number) {
    resetAttribs()
    gl.useProgram(solidProg)
    gl.uniformMatrix4fv(solLoc.uMVP, false, mvp)
    gl.uniform1f(solLoc.uT, T)
    gl.uniform1f(solLoc.uWaveY, waveY)
    gl.uniform1f(solLoc.uMirror, mirror)
    gl.uniform3f(solLoc.uCamPos, eyeX, eyeY, eyeZ)
    gl.bindBuffer(gl.ARRAY_BUFFER, solidPBuf)
    gl.enableVertexAttribArray(solLoc.aPos)
    gl.vertexAttribPointer(solLoc.aPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, solidNBuf)
    gl.enableVertexAttribArray(solLoc.aNrm)
    gl.vertexAttribPointer(solLoc.aNrm, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, solidCBuf)
    gl.enableVertexAttribArray(solLoc.aCol)
    gl.vertexAttribPointer(solLoc.aCol, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, solidMBuf)
    gl.enableVertexAttribArray(solLoc.aMeta)
    gl.vertexAttribPointer(solLoc.aMeta, 4, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, geo.solidDecor.vertexCount)
  }

  function drawAuroraGifts(mvp: Float32Array, T: number, waveY: number, eyeX: number, eyeY: number, eyeZ: number, mirror: number) {
    resetAttribs()
    gl.useProgram(giftProg)
    gl.uniformMatrix4fv(gLoc.uMVP, false, mvp)
    gl.uniform1f(gLoc.uT, T)
    gl.uniform1f(gLoc.uWaveY, waveY)
    gl.uniform1f(gLoc.uMirror, mirror)
    gl.uniform3f(gLoc.uCamPos, eyeX, eyeY, eyeZ)
    gl.bindBuffer(gl.ARRAY_BUFFER, giftPBuf)
    gl.enableVertexAttribArray(gLoc.aPos)
    gl.vertexAttribPointer(gLoc.aPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, giftNBuf)
    gl.enableVertexAttribArray(gLoc.aNrm)
    gl.vertexAttribPointer(gLoc.aNrm, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, giftCBuf)
    gl.enableVertexAttribArray(gLoc.aCol)
    gl.vertexAttribPointer(gLoc.aCol, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, giftMBuf)
    gl.enableVertexAttribArray(gLoc.aMeta)
    gl.vertexAttribPointer(gLoc.aMeta, 4, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, geo.auroraGifts.vertexCount)
  }

  function drawBears(mvp: Float32Array, T: number, waveY: number, eyeX: number, eyeY: number, eyeZ: number, mirror: number) {
    resetAttribs()
    gl.useProgram(bearProg)
    gl.uniformMatrix4fv(bLoc.uMVP, false, mvp)
    gl.uniform1f(bLoc.uT, T)
    gl.uniform1f(bLoc.uWaveY, waveY)
    gl.uniform1f(bLoc.uMirror, mirror)
    gl.uniform3f(bLoc.uCamPos, eyeX, eyeY, eyeZ)
    gl.bindBuffer(gl.ARRAY_BUFFER, bearPBuf)
    gl.enableVertexAttribArray(bLoc.aPos)
    gl.vertexAttribPointer(bLoc.aPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, bearNBuf)
    gl.enableVertexAttribArray(bLoc.aNrm)
    gl.vertexAttribPointer(bLoc.aNrm, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, bearCBuf)
    gl.enableVertexAttribArray(bLoc.aCol)
    gl.vertexAttribPointer(bLoc.aCol, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, bearMBuf)
    gl.enableVertexAttribArray(bLoc.aMeta)
    gl.vertexAttribPointer(bLoc.aMeta, 4, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, geo.bears.vertexCount)
  }

  function drawReliefStar(
    mvp: Float32Array,
    ox: number,
    oy: number,
    oz: number,
    scale: number,
    yawFace: number,
    roll: number,
    emissive: number,
    opacity: number,
    T: number,
    mirror: number,
  ) {
    resetAttribs()
    gl.useProgram(starProg)
    gl.uniformMatrix4fv(stLoc.uMVP, false, mvp)
    gl.uniformMatrix3fv(stLoc.uRot, false, mat3RotYZ(yawFace, roll))
    gl.uniform3f(stLoc.uOffset, ox, oy, oz)
    gl.uniform1f(stLoc.uScale, scale)
    gl.uniform1f(stLoc.uMirror, mirror)
    gl.uniform1f(stLoc.uT, T)
    gl.uniform1f(stLoc.uEmissive, emissive)
    gl.uniform1f(stLoc.uOpacity, opacity)
    gl.bindBuffer(gl.ARRAY_BUFFER, starPBuf)
    gl.enableVertexAttribArray(stLoc.aPos)
    gl.vertexAttribPointer(stLoc.aPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, starNBuf)
    gl.enableVertexAttribArray(stLoc.aNrm)
    gl.vertexAttribPointer(stLoc.aNrm, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, starBBuf)
    gl.enableVertexAttribArray(stLoc.aBary)
    gl.vertexAttribPointer(stLoc.aBary, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, starKBuf)
    gl.enableVertexAttribArray(stLoc.aKind)
    gl.vertexAttribPointer(stLoc.aKind, 1, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, geo.reliefStar.vertexCount)
  }

  function render(state: AuroraTreeState) {
    const T = state.elapsed
    const aspect = viewW / viewH
    const tanHalf = Math.tan((19 * Math.PI) / 180)
    const baseD = Math.max(15.0, 12.8 / aspect) / (2 * tanHalf)
    const dolly = T < 11 ? 1.0 + 0.1 * (1.0 - easeOutCubic(T / 11.0)) : 1.0
    const dist = baseD * dolly
    const uPx = (viewH * pixelRatio * 0.5) / tanHalf
    const eyeX = Math.sin(state.yaw) * Math.cos(state.pitch) * dist + Math.sin(T * 0.23) * 0.18
    const eyeY = Math.max(0.55, 5.6 + (Math.sin(state.pitch) - 0.062) * dist + Math.sin(T * 0.31 + 1.0) * 0.1)
    const eyeZ = Math.cos(state.yaw) * Math.cos(state.pitch) * dist

    const proj = mat4Perspective((38 * Math.PI) / 180, aspect, 0.05, 1200)
    const view = mat4LookAt(eyeX, eyeY, eyeZ, 0, 5.6, 0)
    mat4Mul(proj, view, vp)
    mat4Mul(vp, mat4RotY(state.treeAngle), mvpTree)

    const gain = 0.22 * Math.pow(150000 / geo.tree.count, 0.8) * (0.85 + state.auroraBoost * 0.45)

    gl.disable(gl.DEPTH_TEST)
    gl.depthMask(false)
    gl.disable(gl.BLEND)

    // 1. Sky + 18-Layer Vivid Vertical Aurora + Twilight Horizon
    resetAttribs()
    gl.useProgram(skyProg)
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
    gl.enableVertexAttribArray(skyLoc.aPos)
    gl.vertexAttribPointer(skyLoc.aPos, 2, gl.FLOAT, false, 0, 0)
    gl.uniform1f(skyLoc.uT, T)
    gl.uniform1f(skyLoc.uAur, state.aurAmp * (1.0 + state.auroraBoost * 0.7))
    gl.uniform1f(skyLoc.uAspect, aspect)
    gl.uniform1f(skyLoc.uYaw, state.yaw)
    gl.uniform1f(skyLoc.uPitch, state.pitch)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // 2. MIRROR PASS (Forest + Solid Decor + Tree + Ribbon/Garlands + Fireworks)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    resetAttribs()
    gl.useProgram(forestProg)
    gl.bindBuffer(gl.ARRAY_BUFFER, forestBuf)
    gl.enableVertexAttribArray(forLoc.aPos)
    gl.vertexAttribPointer(forLoc.aPos, 3, gl.FLOAT, false, 0, 0)
    gl.uniformMatrix4fv(forLoc.uMVP, false, vp)
    gl.uniform1f(forLoc.uMirror, 1)
    gl.drawArrays(gl.TRIANGLES, 0, geo.forestVertexCount)

    drawBears(mvpTree, T, state.waveY, eyeX, eyeY, eyeZ, 1)

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    drawSolid(mvpTree, T, state.waveY, eyeX, eyeY, eyeZ, 1)
    drawAuroraGifts(mvpTree, T, state.waveY, eyeX, eyeY, eyeZ, 1)
    resetAttribs()
    gl.useProgram(simpleProg)
    gl.uniformMatrix4fv(sLoc.uMVP, false, mvpTree)
    gl.uniform1f(sLoc.uT, T)
    gl.uniform1f(sLoc.uPx, uPx)
    gl.uniform1f(sLoc.uWaveY, state.waveY)
    gl.uniform1f(sLoc.uSway, state.swayAngle)
    gl.uniform1f(sLoc.uCamDist, dist)
    gl.uniform1f(sLoc.uMirror, 1)
    drawSimple(glowPack)
    drawSimple(ribPack)
    drawSimple(garPack)

    resetAttribs()
    gl.useProgram(treeProg)
    gl.uniformMatrix4fv(tLoc.uMVP, false, mvpTree)
    gl.uniform1f(tLoc.uT, T)
    gl.uniform1f(tLoc.uPx, uPx)
    gl.uniform1f(tLoc.uWaveY, state.waveY)
    gl.uniform1f(tLoc.uGain, gain)
    gl.uniform1f(tLoc.uSway, state.swayAngle)
    gl.uniform1f(tLoc.uMirror, 1)
    gl.bindBuffer(gl.ARRAY_BUFFER, tHomeBuf); gl.enableVertexAttribArray(tLoc.aHomePos); gl.vertexAttribPointer(tLoc.aHomePos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tBurstBuf); gl.enableVertexAttribArray(tLoc.aBurstPos); gl.vertexAttribPointer(tLoc.aBurstPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tCloudBuf); gl.enableVertexAttribArray(tLoc.aCloudPos); gl.vertexAttribPointer(tLoc.aCloudPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tColBuf); gl.enableVertexAttribArray(tLoc.aColor); gl.vertexAttribPointer(tLoc.aColor, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tRndBuf); gl.enableVertexAttribArray(tLoc.aRnd); gl.vertexAttribPointer(tLoc.aRnd, 4, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.POINTS, 0, geo.tree.count)

    // 3. REAL 3D 800x800 ICE LAKE WATER PLANE AT y = 0
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    resetAttribs()
    gl.useProgram(waterProg)
    gl.uniformMatrix4fv(wLoc.uVP, false, vp)
    gl.uniform1f(wLoc.uT, T)
    gl.uniform1f(wLoc.uAur, state.aurAmp * (1.0 + state.auroraBoost * 0.7))
    gl.uniform1f(wLoc.uWaveY, state.waveY)
    gl.uniform3f(wLoc.uCamPos, eyeX, eyeY, eyeZ)
    gl.bindBuffer(gl.ARRAY_BUFFER, waterBuf)
    gl.enableVertexAttribArray(wLoc.aPos)
    gl.vertexAttribPointer(wLoc.aPos, 3, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // 4. MAIN 360° PINE FOREST SILHOUETTES
    resetAttribs()
    gl.useProgram(forestProg)
    gl.bindBuffer(gl.ARRAY_BUFFER, forestBuf)
    gl.enableVertexAttribArray(forLoc.aPos)
    gl.vertexAttribPointer(forLoc.aPos, 3, gl.FLOAT, false, 0, 0)
    gl.uniformMatrix4fv(forLoc.uMVP, false, vp)
    gl.uniform1f(forLoc.uMirror, 0)
    gl.drawArrays(gl.TRIANGLES, 0, geo.forestVertexCount)

    // 5. VOLUMETRIC INNER BLOOM GLOW + 42,000 PINE TREE + RIBBON + GARLANDS
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    resetAttribs()
    gl.useProgram(simpleProg)
    gl.uniformMatrix4fv(sLoc.uMVP, false, mvpTree)
    gl.uniform1f(sLoc.uMirror, 0)
    drawSimple(glowPack)

    resetAttribs()
    gl.useProgram(treeProg)
    gl.uniform1f(tLoc.uMirror, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tHomeBuf); gl.enableVertexAttribArray(tLoc.aHomePos); gl.vertexAttribPointer(tLoc.aHomePos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tBurstBuf); gl.enableVertexAttribArray(tLoc.aBurstPos); gl.vertexAttribPointer(tLoc.aBurstPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tCloudBuf); gl.enableVertexAttribArray(tLoc.aCloudPos); gl.vertexAttribPointer(tLoc.aCloudPos, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tColBuf); gl.enableVertexAttribArray(tLoc.aColor); gl.vertexAttribPointer(tLoc.aColor, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, tRndBuf); gl.enableVertexAttribArray(tLoc.aRnd); gl.vertexAttribPointer(tLoc.aRnd, 4, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.POINTS, 0, geo.tree.count)

    resetAttribs()
    gl.useProgram(simpleProg)
    gl.uniformMatrix4fv(sLoc.uMVP, false, mvpTree)
    gl.uniform1f(sLoc.uMirror, 0)
    drawSimple(ribPack)
    drawSimple(garPack)

    // 6. FROSTED-PLUSH BEARS + VIRTUALIZED ORNAMENTS + TRANSLUCENT JEWEL AURORA GIFTS
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    gl.depthMask(true)
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    drawBears(mvpTree, T, state.waveY, eyeX, eyeY, eyeZ, 0)
    gl.depthMask(false)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    drawAuroraGifts(mvpTree, T, state.waveY, eyeX, eyeY, eyeZ, 0)
    gl.disable(gl.DEPTH_TEST)
    drawSolid(mvpTree, T, state.waveY, eyeX, eyeY, eyeZ, 0)

    // 7. DUAL SHOCKWAVES + 6-SLOT CONTINUOUS FIREWORKS + DOF SNOW
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE)
    resetAttribs()
    gl.useProgram(simpleProg)
    gl.uniformMatrix4fv(sLoc.uMVP, false, vp)
    gl.uniform1f(sLoc.uMirror, 0)
    drawSimple(shockPack)
    drawSimple(snowPack)

    for (let i = 0; i < FW_SLOTS; i++) {
      const slot = state.fireworks[i]!
      fwPosFlat[i * 3] = slot.x
      fwPosFlat[i * 3 + 1] = slot.y
      fwPosFlat[i * 3 + 2] = slot.z
      fwT0Flat[i] = slot.t0
      fwColAFlat[i * 3] = slot.colA[0]
      fwColAFlat[i * 3 + 1] = slot.colA[1]
      fwColAFlat[i * 3 + 2] = slot.colA[2]
      fwColBFlat[i * 3] = slot.colB[0]
      fwColBFlat[i * 3 + 1] = slot.colB[1]
      fwColBFlat[i * 3 + 2] = slot.colB[2]
      fwMetaFlat[i * 2] = slot.size
      fwMetaFlat[i * 2 + 1] = slot.isWillow
    }
    resetAttribs()
    gl.useProgram(fwProg)
    gl.uniformMatrix4fv(fLoc.uMVP, false, vp)
    gl.uniform1f(fLoc.uT, T)
    gl.uniform1f(fLoc.uPx, uPx)
    gl.uniform3fv(fLoc.uFwPos, fwPosFlat)
    gl.uniform1fv(fLoc.uFwT0, fwT0Flat)
    gl.uniform3fv(fLoc.uFwColA, fwColAFlat)
    gl.uniform3fv(fLoc.uFwColB, fwColBFlat)
    gl.uniform2fv(fLoc.uFwMeta, fwMetaFlat)
    gl.bindBuffer(gl.ARRAY_BUFFER, fwDirBuf); gl.enableVertexAttribArray(fLoc.aDir); gl.vertexAttribPointer(fLoc.aDir, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, fwAttrBuf); gl.enableVertexAttribArray(fLoc.aAttr); gl.vertexAttribPointer(fLoc.aAttr, 4, gl.FLOAT, false, 0, 0)
    gl.uniform1f(fLoc.uMirror, 1); gl.drawArrays(gl.POINTS, 0, geo.fireworks.count)
    gl.uniform1f(fLoc.uMirror, 0); gl.drawArrays(gl.POINTS, 0, geo.fireworks.count)

    // 8. Shake sparkle burst
    const active = Math.min(BURST_PARTICLE_COUNT, state.sparkles.length)
    if (active > 0) {
      for (let i = 0; i < active; i++) {
        const s = state.sparkles[i]!
        burstP[i * 3] = s.x; burstP[i * 3 + 1] = s.y; burstP[i * 3 + 2] = s.z
        burstC[i * 3] = s.r * Math.min(1.6, s.life * 1.4)
        burstC[i * 3 + 1] = s.g * Math.min(1.6, s.life * 1.4)
        burstC[i * 3 + 2] = s.b * Math.min(1.6, s.life * 1.4)
        burstM[i * 4] = 0.25 + 0.38 * Math.max(0, s.life)
        burstM[i * 4 + 1] = 0
        burstM[i * 4 + 2] = 0
        burstM[i * 4 + 3] = 2
      }
      resetAttribs()
      gl.useProgram(simpleProg)
      gl.uniformMatrix4fv(sLoc.uMVP, false, mvpTree)
      gl.uniform1f(sLoc.uWaveY, 99)
      gl.uniform1f(sLoc.uMirror, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, burstPBuf); gl.bufferData(gl.ARRAY_BUFFER, burstP.subarray(0, active * 3), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(sLoc.aPos); gl.vertexAttribPointer(sLoc.aPos, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, burstCBuf); gl.bufferData(gl.ARRAY_BUFFER, burstC.subarray(0, active * 3), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(sLoc.aCol); gl.vertexAttribPointer(sLoc.aCol, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, burstMBuf); gl.bufferData(gl.ARRAY_BUFFER, burstM.subarray(0, active * 4), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(sLoc.aMeta); gl.vertexAttribPointer(sLoc.aMeta, 4, gl.FLOAT, false, 0, 0)
      gl.drawArrays(gl.POINTS, 0, active)
    }

    // 9. Edge-to-Edge Razor Horizontal Anamorphic Flare + Fullscreen uFlash
    let starX = 0.5
    let starY = 0.8
    let starWorld: [number, number, number] = [0, AURORA_APEX_Y, 0]
    let starScale = 0
    let starEmissive = 1.0
    let starOpacity = 1.0
    let starRoll = 0
    let flareInt = 0
    const apexProj = projectPoint(vp, 0, AURORA_APEX_Y, 0)

    if (T < 3.48) {
      const cp = state.cometPos
      const cpProj = projectPoint(mvpTree, cp[0], cp[1], cp[2])
      starX = cpProj[0]; starY = cpProj[1]
      starWorld = cp
      if (T < 0.55) {
        starScale = easeOutBack(T / 0.55) * 0.82
        flareInt = 0.45 * starScale
        starRoll = T * 1.8
      } else if (T < 3.2) {
        const pre = T >= 2.85 ? (T - 2.85) / 0.35 : 0
        starScale = (1.0 - 0.18 * pre) * 0.82
        starEmissive = 1.0 + 1.6 * pre
        starRoll = T * 1.8 + pre * pre * 5.0
        flareInt = 0.48 + pre * pre * 0.55
      } else {
        const tb = (T - 3.2) / 0.28
        starScale = (0.82 + 0.88 * tb) * 0.82
        starOpacity = Math.max(0, 1 - tb)
        starEmissive = 2.6
        flareInt = (0.45 + 2.4 * smoothstep(0, 0.12, T - 3.2)) * Math.exp(-2.1 * (T - 3.2))
      }
    } else if (T >= 8.4) {
      const ta = T - 8.4
      starX = apexProj[0]; starY = apexProj[1]
      starScale = Math.max(0.01, easeOutBack(ta / 0.75))
      starRoll = Math.sin(ta * 0.72) * 0.48
      starEmissive = 1.1 + 1.4 * Math.exp(-2.5 * ta)
      flareInt = 0.65 + 1.85 * Math.exp(-3.5 * ta) + state.burstEnergy * 0.35
    } else {
      const tb = T - 3.2
      const bProj = projectPoint(vp, 0, AURORA_TREE_HEIGHT, 0)
      starX = bProj[0]; starY = bProj[1]
      flareInt = (0.45 + 2.4 * smoothstep(0, 0.12, tb)) * Math.exp(-2.1 * tb)
    }

    resetAttribs()
    gl.useProgram(flareProg)
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
    gl.enableVertexAttribArray(flLoc.aPos)
    gl.vertexAttribPointer(flLoc.aPos, 2, gl.FLOAT, false, 0, 0)
    gl.uniform1f(flLoc.uAspect, aspect)
    gl.uniform2f(flLoc.uStarCenter, starX, starY)
    gl.uniform1f(flLoc.uFlareInt, flareInt)
    gl.uniform1f(flLoc.uFlash, state.flash)
    gl.uniform1f(flLoc.uApexY, Math.max(0.1, Math.min(0.95, apexProj[1])))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // 10. REAL 3D 60-TRIANGLE BEVELLED 5-POINT RELIEF STAR ON TOP OF FLARE
    if (starScale > 0.02 && starOpacity > 0.02) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(true)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.DEPTH_TEST)
      drawReliefStar(
        T < 3.48 ? mvpTree : vp,
        starWorld[0],
        starWorld[1],
        starWorld[2],
        starScale,
        state.yaw,
        starRoll,
        starEmissive,
        starOpacity,
        T,
        0,
      )
      gl.disable(gl.DEPTH_TEST)
      gl.depthMask(false)
    }
  }

  function dispose() {
    const bufs = [
      quadBuf, waterBuf, forestBuf, solidPBuf, solidNBuf, solidCBuf, solidMBuf,
      giftPBuf, giftNBuf, giftCBuf, giftMBuf,
      bearPBuf, bearNBuf, bearCBuf, bearMBuf,
      starPBuf, starNBuf, starBBuf, starKBuf,
      tHomeBuf, tBurstBuf, tCloudBuf, tColBuf, tRndBuf,
      ribPack.p, ribPack.c, ribPack.m, garPack.p, garPack.c, garPack.m,
      glowPack.p, glowPack.c, glowPack.m, shockPack.p, shockPack.c, shockPack.m,
      snowPack.p, snowPack.c, snowPack.m, fwDirBuf, fwAttrBuf, burstPBuf, burstCBuf, burstMBuf,
    ]
    for (const b of bufs) if (b) gl.deleteBuffer(b)
    gl.deleteProgram(skyProg)
    gl.deleteProgram(waterProg)
    gl.deleteProgram(forestProg)
    gl.deleteProgram(solidProg)
    gl.deleteProgram(giftProg)
    gl.deleteProgram(bearProg)
    gl.deleteProgram(starProg)
    gl.deleteProgram(treeProg)
    gl.deleteProgram(simpleProg)
    gl.deleteProgram(fwProg)
    gl.deleteProgram(flareProg)
  }

  return { resize, render, dispose }
}
