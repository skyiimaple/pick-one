export const AURORA_TREE_HEIGHT = 10.6
export const AURORA_BASE_RADIUS = 4.2
export const AURORA_APEX_Y = AURORA_TREE_HEIGHT + 0.5

export const TREE_PARTICLE_COUNT = 42000
export const TREE_GLOW_COUNT = 160
export const RIBBON_COUNT = 5000
export const TRAIL_COUNT = 2400
export const GARLAND_STRANDS = 7
export const GARLAND_PER_STRAND = 160
export const GARLAND_COUNT = GARLAND_STRANDS * GARLAND_PER_STRAND
export const SHOCK_RING_PER = 800
export const SHOCK_RING_COUNT = SHOCK_RING_PER * 2
export const SNOW_PARTICLE_COUNT = 2400
export const BURST_PARTICLE_COUNT = 180

export const FW_SLOTS = 6
export const FW_SPARKS = 200
export const FW_TRAIL = 10
export const FW_ROCKET = 18
export const FW_PER_SLOT = FW_SPARKS * FW_TRAIL + FW_ROCKET
export const FW_TOTAL = FW_SLOTS * FW_PER_SLOT

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function gauss(rand: () => number): number {
  const u1 = Math.max(1e-7, rand())
  const u2 = rand()
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(Math.PI * 2.0 * u2)
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function easeInOutQuad(x: number): number {
  const t = clamp(x, 0, 1)
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

export function easeInOutCubic(x: number): number {
  const t = clamp(x, 0, 1)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - clamp(x, 0, 1), 3)
}

export function easeOutBack(x: number): number {
  const t = clamp(x, 0, 1)
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

export function surfR(y: number): number {
  return AURORA_BASE_RADIUS * (1 - clamp((y - 0.3) / (AURORA_TREE_HEIGHT - 0.3), 0, 1)) * 0.97 + 0.1
}

export function waveHeightAt(t: number): number {
  if (t < 5.85) return -10
  if (t > 8.4) return 99
  return -0.4 + easeInOutCubic((t - 5.85) / 2.55) * (AURORA_TREE_HEIGHT + 1.4)
}

export function treeAngleAt(t: number): number {
  const wMax = 0.13
  const t0 = 5.85
  const t1 = 9.0
  if (t <= t0) return 0
  if (t >= t1) return wMax * (t1 - t0) * 0.5 + wMax * (t - t1)
  const u = (t - t0) / (t1 - t0)
  return wMax * (t1 - t0) * (u * u * u - 0.5 * u * u * u * u)
}

export function ribbonPointAt(u: number): [number, number, number] {
  const y = 0.4 + 10.2 * u
  const rad = surfR(y) * 1.2 + 0.45 + 0.15 * (0.5 + 0.5 * Math.sin(14 * Math.PI * u))
  const ang = 4.5 * Math.PI * 2 * u + 0.4
  return [Math.cos(ang) * rad, y, Math.sin(ang) * rad]
}

export function cometPosAt(t: number): [number, number, number] {
  if (t < 0.6) return [0, 6.0, 0]
  if (t <= 2.85) {
    const k = (t - 0.6) / 2.25
    const u = easeInOutQuad(k)
    const p = ribbonPointAt(u)
    if (k < 0.12) {
      const b = smoothstep(0, 0.12, k)
      return [p[0] * b, 6.0 + (p[1] - 6.0) * b, p[2] * b]
    }
    return p
  }
  const top = ribbonPointAt(1)
  const e = easeInOutCubic((t - 2.85) / 0.35)
  return [top[0] * (1 - e), top[1] + (AURORA_TREE_HEIGHT - top[1]) * e, top[2] * (1 - e)]
}

export interface SolidMeshData {
  positions: Float32Array
  normals: Float32Array
  colors: Float32Array
  /** Per-vertex [shininess, yReveal, emissive, isMetal] */
  meta: Float32Array
  vertexCount: number
}

export interface ReliefStarMeshData {
  positions: Float32Array
  normals: Float32Array
  bary: Float32Array
  kind: Float32Array
  vertexCount: number
}

export interface TreeBuffers {
  homePos: Float32Array
  burstPos: Float32Array
  cloudPos: Float32Array
  colors: Float32Array
  rnd: Float32Array
  count: number
}

export interface TreeGlowBuffers {
  positions: Float32Array
  colors: Float32Array
  meta: Float32Array // size, yReveal, phase, kind
  count: number
}

export interface AuroraSceneBuffers {
  tree: TreeBuffers
  treeGlow: TreeGlowBuffers
  ribbon: { positions: Float32Array; u: Float32Array; count: number }
  trail: { positions: Float32Array; drift: Float32Array; meta: Float32Array; count: number }
  garland: { positions: Float32Array; meta: Float32Array; count: number }
  solidDecor: SolidMeshData
  auroraGifts: SolidMeshData
  bears: SolidMeshData
  reliefStar: ReliefStarMeshData
  shock: { positions: Float32Array; meta: Float32Array; colors: Float32Array; count: number }
  snow: { positions: Float32Array; meta: Float32Array; count: number }
  fireworks: { dir: Float32Array; attr: Float32Array; count: number }
  forestPositions: Float32Array
  forestVertexCount: number
  count: number
}

export interface FireworkSlotState {
  x: number
  y: number
  z: number
  t0: number
  colA: [number, number, number]
  colB: [number, number, number]
  size: number
  isWillow: number
}

export interface SparkleBurstItem {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  r: number
  g: number
  b: number
}

export interface AuroraTreeState {
  elapsed: number
  paused: boolean
  introProgress: number
  waveY: number
  treeAngle: number
  aurAmp: number
  flash: number
  cometPos: [number, number, number]
  yaw: number
  targetYaw: number
  pitch: number
  swayAngle: number
  swayVelocity: number
  auroraBoost: number
  auroraBoostTarget: 0 | 1
  burstEnergy: number
  snowGust: number
  showCalligraphy: boolean
  fireworks: FireworkSlotState[]
  fwSlotIdx: number
  fwLaunchCount: number
  nextFwT: number
  fwRng: () => number
  sparkles: SparkleBurstItem[]
}

const FW_PALETTES: readonly [[number, number, number], [number, number, number], boolean][] = [
  [[1.0, 0.84, 0.48], [1.0, 0.56, 0.24], true],
  [[0.92, 0.96, 1.0], [0.56, 0.74, 1.0], false],
  [[0.18, 0.95, 0.74], [0.56, 0.42, 1.0], false],
  [[0.64, 0.84, 1.0], [0.72, 0.56, 1.0], false],
]

/** Build the exact 60-triangle 3D bevelled 5-point relief star (non-indexed, flat normals). */
export function buildReliefStarMesh(Ro = 0.7): ReliefStarMeshData {
  const Ri = Ro * 0.43
  const depth = Ro * 0.36
  const outer: [number, number, number][] = []
  const shoulder: [number, number, number][] = []
  for (let i = 0; i < 10; i++) {
    const ang = Math.PI * 0.5 - (i * Math.PI) / 5
    const rOut = i % 2 === 0 ? Ro : Ri
    const rSh = rOut * (i % 2 === 0 ? 0.84 : 0.8)
    outer.push([Math.cos(ang) * rOut, Math.sin(ang) * rOut, 0])
    shoulder.push([Math.cos(ang) * rSh, Math.sin(ang) * rSh, depth * 0.24])
  }

  const pos: number[] = []
  const nrm: number[] = []
  const bary: number[] = []
  const kind: number[] = []

  function pushTri(
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    k: number,
  ) {
    const abx = b[0] - a[0]
    const aby = b[1] - a[1]
    const abz = b[2] - a[2]
    const acx = c[0] - a[0]
    const acy = c[1] - a[1]
    const acz = c[2] - a[2]
    let nx = aby * acz - abz * acy
    let ny = abz * acx - abx * acz
    let nz = abx * acy - aby * acx
    const len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
    nrm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz)
    bary.push(1, 0, 0, 0, 1, 0, 0, 0, 1)
    kind.push(k, k, k)
  }

  for (let side = -1; side <= 1; side += 2) {
    const center: [number, number, number] = [0, 0, depth * side]
    for (let i = 0; i < 10; i++) {
      const j = (i + 1) % 10
      const sA: [number, number, number] = [shoulder[i]![0], shoulder[i]![1], shoulder[i]![2] * side]
      const sB: [number, number, number] = [shoulder[j]![0], shoulder[j]![1], shoulder[j]![2] * side]
      const oA = outer[i]!
      const oB = outer[j]!
      if (side === 1) {
        pushTri(center, sB, sA, 1)
        pushTri(sA, sB, oB, 0)
        pushTri(sA, oB, oA, 0)
      } else {
        pushTri(center, sA, sB, 1)
        pushTri(sB, sA, oA, 0)
        pushTri(sB, oA, oB, 0)
      }
    }
  }

  return {
    positions: new Float32Array(pos),
    normals: new Float32Array(nrm),
    bary: new Float32Array(bary),
    kind: new Float32Array(kind),
    vertexCount: pos.length / 3,
  }
}

function createMeshBuilder() {
  const pos: number[] = []
  const nrm: number[] = []
  const col: number[] = []
  const meta: number[] = []

  function pushVert(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    c: readonly [number, number, number],
    shininess: number,
    yReveal: number,
    emissive: number,
    isMetal: number,
  ) {
    pos.push(x, y, z)
    nrm.push(nx, ny, nz)
    col.push(c[0], c[1], c[2])
    meta.push(shininess, yReveal, emissive, isMetal)
  }

  function pushQuad(
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    n: [number, number, number],
    color: readonly [number, number, number],
    shininess: number,
    yRev: number,
    emissive: number,
    isMetal: number,
  ) {
    pushVert(a[0], a[1], a[2], n[0], n[1], n[2], color, shininess, yRev, emissive, isMetal)
    pushVert(b[0], b[1], b[2], n[0], n[1], n[2], color, shininess, yRev, emissive, isMetal)
    pushVert(c[0], c[1], c[2], n[0], n[1], n[2], color, shininess, yRev, emissive, isMetal)
    pushVert(a[0], a[1], a[2], n[0], n[1], n[2], color, shininess, yRev, emissive, isMetal)
    pushVert(c[0], c[1], c[2], n[0], n[1], n[2], color, shininess, yRev, emissive, isMetal)
    pushVert(d[0], d[1], d[2], n[0], n[1], n[2], color, shininess, yRev, emissive, isMetal)
  }

  function pushBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    rotY: number,
    color: readonly [number, number, number],
    shininess: number,
    yRev: number,
    emissive: number,
    isMetal: number,
  ) {
    const cs = Math.cos(rotY)
    const sn = Math.sin(rotY)
    const hx = sx * 0.5
    const hy = sy * 0.5
    const hz = sz * 0.5
    const xform = (x: number, y: number, z: number): [number, number, number] => [
      cx + x * cs + z * sn,
      cy + y,
      cz - x * sn + z * cs,
    ]
    const nform = (x: number, y: number, z: number): [number, number, number] => [
      x * cs + z * sn,
      y,
      -x * sn + z * cs,
    ]
    pushQuad(xform(-hx, -hy, hz), xform(hx, -hy, hz), xform(hx, hy, hz), xform(-hx, hy, hz), nform(0, 0, 1), color, shininess, yRev, emissive, isMetal)
    pushQuad(xform(hx, -hy, -hz), xform(-hx, -hy, -hz), xform(-hx, hy, -hz), xform(hx, hy, -hz), nform(0, 0, -1), color, shininess, yRev, emissive, isMetal)
    pushQuad(xform(hx, -hy, hz), xform(hx, -hy, -hz), xform(hx, hy, -hz), xform(hx, hy, hz), nform(1, 0, 0), color, shininess, yRev, emissive, isMetal)
    pushQuad(xform(-hx, -hy, -hz), xform(-hx, -hy, hz), xform(-hx, hy, hz), xform(-hx, hy, -hz), nform(-1, 0, 0), color, shininess, yRev, emissive, isMetal)
    pushQuad(xform(-hx, hy, hz), xform(hx, hy, hz), xform(hx, hy, -hz), xform(-hx, hy, -hz), nform(0, 1, 0), color, shininess, yRev, emissive, isMetal)
    pushQuad(xform(-hx, -hy, -hz), xform(hx, -hy, -hz), xform(hx, -hy, hz), xform(-hx, -hy, hz), nform(0, -1, 0), color, shininess, yRev, emissive, isMetal)
  }

  function pushSphere(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    segU: number,
    segV: number,
    color: readonly [number, number, number],
    shininess: number,
    yRev: number,
    emissive: number,
    isMetal: number,
  ) {
    for (let iv = 0; iv < segV; iv++) {
      const v0 = (iv / segV) * Math.PI
      const v1 = ((iv + 1) / segV) * Math.PI
      for (let iu = 0; iu < segU; iu++) {
        const u0 = (iu / segU) * Math.PI * 2
        const u1 = ((iu + 1) / segU) * Math.PI * 2
        const pt = (u: number, v: number): [[number, number, number], [number, number, number]] => {
          const sx = Math.sin(v) * Math.cos(u)
          const sy = Math.cos(v)
          const sz = Math.sin(v) * Math.sin(u)
          return [[cx + sx * rx, cy + sy * ry, cz + sz * rz], [sx, sy, sz]]
        }
        const [p00, n00] = pt(u0, v0)
        const [p10, n10] = pt(u1, v0)
        const [p11, n11] = pt(u1, v1)
        const [p01, n01] = pt(u0, v1)
        pushVert(p00[0], p00[1], p00[2], n00[0], n00[1], n00[2], color, shininess, yRev, emissive, isMetal)
        pushVert(p10[0], p10[1], p10[2], n10[0], n10[1], n10[2], color, shininess, yRev, emissive, isMetal)
        pushVert(p11[0], p11[1], p11[2], n11[0], n11[1], n11[2], color, shininess, yRev, emissive, isMetal)
        pushVert(p00[0], p00[1], p00[2], n00[0], n00[1], n00[2], color, shininess, yRev, emissive, isMetal)
        pushVert(p11[0], p11[1], p11[2], n11[0], n11[1], n11[2], color, shininess, yRev, emissive, isMetal)
        pushVert(p01[0], p01[1], p01[2], n01[0], n01[1], n01[2], color, shininess, yRev, emissive, isMetal)
      }
    }
  }

  return {
    pushBox,
    pushSphere,
    build(): SolidMeshData {
      return {
        positions: new Float32Array(pos),
        normals: new Float32Array(nrm),
        colors: new Float32Array(col),
        meta: new Float32Array(meta),
        vertexCount: pos.length / 3,
      }
    },
  }
}

/** Build virtualized ornaments (baubles, poinsettias), translucent jewel aurora gifts, and frosted plush bears. */
function buildDecorMeshes(): {
  solidDecor: SolidMeshData
  auroraGifts: SolidMeshData
  bears: SolidMeshData
} {
  const solid = createMeshBuilder()
  const gifts = createMeshBuilder()
  const bears = createMeshBuilder()

  function addAuroraGift(
    cx: number,
    y0: number,
    cz: number,
    size: number,
    rotY: number,
    boxCol: [number, number, number],
    ribCol: [number, number, number],
    yRev: number,
    phase: number,
  ) {
    // Sleek translucent crystal prism body + hovering lid (aMeta.w = 0, aMeta.z = aurora phase)
    gifts.pushBox(cx, y0 + size * 0.4, cz, size, size * 0.8, size, rotY, boxCol, 72, yRev, phase, 0)
    gifts.pushBox(cx, y0 + size * 0.89, cz, size * 1.05, size * 0.14, size * 1.05, rotY, boxCol, 72, yRev, phase + 0.4, 0)
    // Delicate luminous cross aurora ribbons + airy twin bow loops (aMeta.w = 1)
    gifts.pushBox(cx, y0 + size * 0.48, cz, size * 1.07, size * 0.95, size * 0.09, rotY, ribCol, 110, yRev, phase + 0.2, 1)
    gifts.pushBox(cx, y0 + size * 0.48, cz, size * 0.09, size * 0.95, size * 1.07, rotY, ribCol, 110, yRev, phase + 0.2, 1)
    const cs = Math.cos(rotY)
    const sn = Math.sin(rotY)
    gifts.pushSphere(cx, y0 + size * 1.0, cz, size * 0.065, size * 0.065, size * 0.065, 6, 4, ribCol, 110, yRev, phase + 0.5, 1)
    gifts.pushSphere(cx - size * 0.14 * cs, y0 + size * 1.05, cz + size * 0.14 * sn, size * 0.13, size * 0.075, size * 0.055, 6, 4, ribCol, 110, yRev, phase + 0.6, 1)
    gifts.pushSphere(cx + size * 0.14 * cs, y0 + size * 1.05, cz - size * 0.14 * sn, size * 0.13, size * 0.075, size * 0.055, 6, 4, ribCol, 110, yRev, phase + 0.6, 1)
  }

  function addBear(
    cx: number,
    y0: number,
    cz: number,
    scale: number,
    rotY: number,
    furCol: [number, number, number],
    bellyCol: [number, number, number],
    scarfCol: [number, number, number],
    yRev: number,
    emissive = 0.34,
  ) {
    const cs = Math.cos(rotY)
    const sn = Math.sin(rotY)
    const xf = (x: number, y: number, z: number): [number, number, number] => [
      cx + (x * cs + z * sn) * scale,
      y0 + y * scale,
      cz + (-x * sn + z * cs) * scale,
    ]
    let p = xf(0, 0.34, 0); bears.pushSphere(p[0], p[1], p[2], 0.32 * scale, 0.36 * scale, 0.29 * scale, 8, 6, furCol, 24, yRev, emissive, 0.05)
    p = xf(0, 0.32, 0.21); bears.pushSphere(p[0], p[1], p[2], 0.2 * scale, 0.21 * scale, 0.12 * scale, 6, 5, bellyCol, 20, yRev, emissive + 0.04, 0.05)
    p = xf(0, 0.72, 0.02); bears.pushSphere(p[0], p[1], p[2], 0.25 * scale, 0.24 * scale, 0.24 * scale, 8, 6, furCol, 24, yRev, emissive, 0.05)
    for (const s of [-1, 1]) {
      p = xf(s * 0.2, 0.92, 0); bears.pushSphere(p[0], p[1], p[2], 0.09 * scale, 0.09 * scale, 0.08 * scale, 6, 4, furCol, 22, yRev, emissive, 0.05)
      p = xf(s * 0.34, 0.44, 0.08); bears.pushSphere(p[0], p[1], p[2], 0.1 * scale, 0.17 * scale, 0.1 * scale, 6, 4, furCol, 22, yRev, emissive, 0.05)
      p = xf(s * 0.18, 0.12, 0.22); bears.pushSphere(p[0], p[1], p[2], 0.12 * scale, 0.11 * scale, 0.17 * scale, 6, 4, furCol, 22, yRev, emissive, 0.05)
      p = xf(s * 0.09, 0.76, 0.22); bears.pushSphere(p[0], p[1], p[2], 0.032 * scale, 0.032 * scale, 0.032 * scale, 5, 4, [0.06, 0.06, 0.08], 140, yRev, 0, 0.75)
    }
    p = xf(0, 0.67, 0.21); bears.pushSphere(p[0], p[1], p[2], 0.095 * scale, 0.08 * scale, 0.08 * scale, 6, 4, bellyCol, 22, yRev, emissive, 0.05)
    p = xf(0, 0.7, 0.28); bears.pushSphere(p[0], p[1], p[2], 0.038 * scale, 0.034 * scale, 0.034 * scale, 5, 4, [0.06, 0.06, 0.08], 140, yRev, 0, 0.75)
    p = xf(0, 0.54, 0.02); bears.pushSphere(p[0], p[1], p[2], 0.25 * scale, 0.06 * scale, 0.23 * scale, 8, 4, scarfCol, 34, yRev, emissive + 0.06, 0.05)
  }

  function addPoinsettia(cx: number, cy: number, cz: number, ang: number, isWhite: boolean, yRev: number, phase: number) {
    const pCol: [number, number, number] = isWhite ? [0.84, 0.96, 1.0] : [0.9, 0.46, 0.8]
    const lCol: [number, number, number] = [0.14, 0.84, 0.74]
    const cCol: [number, number, number] = [1.0, 0.88, 0.56]
    const nx = Math.cos(ang)
    const nz = Math.sin(ang)
    const tx = -nz
    const tz = nx
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      const len = i % 2 === 0 ? 0.34 : 0.25
      const px = cx + (tx * ca * 0.55 + nx * 0.35) * len
      const py = cy + (sa * 0.55 + 0.18) * len
      const pz = cz + (tz * ca * 0.55 + nz * 0.35) * len
      solid.pushSphere(px, py, pz, 0.095, 0.1, 0.065, 5, 4, pCol, 92, yRev, phase + i * 0.18, 0.35)
    }
    solid.pushSphere(cx - nx * 0.05, cy - 0.04, cz - nz * 0.05, 0.18, 0.18, 0.09, 6, 4, lCol, 86, yRev, phase + 0.6, 0.28)
    solid.pushSphere(cx + nx * 0.08, cy + 0.04, cz + nz * 0.08, 0.068, 0.068, 0.068, 5, 4, cCol, 140, yRev, phase + 0.9, 0.9)
  }

  const dRand = mulberry32(5512)
  const giftThemes: [[number, number, number], [number, number, number]][] = [
    [[1.0, 0.22, 0.42], [1.0, 0.86, 0.42]],   // ruby rose + champagne gold ribbon
    [[1.0, 0.7, 0.2], [0.42, 0.9, 1.0]],     // amber gold + ice cyan ribbon
    [[0.16, 0.95, 0.56], [1.0, 0.84, 0.4]],  // aurora emerald + warm gold ribbon
    [[0.76, 0.34, 1.0], [0.9, 0.96, 1.0]],   // amethyst violet + starlight silver ribbon
    [[0.22, 0.66, 1.0], [1.0, 0.68, 0.82]],  // sapphire cyan + rose pearl ribbon
  ]

  // 9 large under-tree translucent aurora gifts + ~half stacked mini prism
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + (dRand() - 0.5) * 0.18
    const dist = 3.55 + dRand() * 0.75
    const sz = 0.65 + dRand() * 0.35
    const [bCol, rCol] = giftThemes[i % giftThemes.length]!
    const rotY = dRand() * Math.PI * 2
    const phase = i * 1.15 + dRand() * 1.5
    const gx = Math.cos(ang) * dist
    const gz = Math.sin(ang) * dist
    addAuroraGift(gx, 0, gz, sz, rotY, bCol, rCol, 0.4, phase)
    if (dRand() < 0.52) {
      const [mBox, mRib] = giftThemes[(i + 2) % giftThemes.length]!
      addAuroraGift(gx, sz * 0.96, gz, sz * 0.54, rotY + 0.5, mBox, mRib, 0.5, phase + 0.9)
    }
  }

  // 2 sitting frosted-plush bears under tree (clearly visible with dark glossy eyes & scarves)
  addBear(0.15, 0, 3.65, 1.15, 0.05, [0.96, 0.93, 0.88], [1.0, 0.98, 0.94], [0.92, 0.18, 0.28], 0.55, 0.34)
  addBear(-2.4, 0, 2.7, 1.05, 0.55, [0.76, 0.48, 0.26], [0.92, 0.74, 0.54], [0.24, 0.72, 0.98], 0.55, 0.28)

  // 54 holographic aurora-crystal baubles
  const bRand = mulberry32(3311)
  const bPals: [[number, number, number], number][] = [
    [[1.0, 0.86, 0.54], 0.85],  // starlight gold
    [[0.82, 0.94, 1.0], 0.55],  // frost silver
    [[0.34, 0.84, 1.0], 0.35],  // glacier cyan
    [[0.22, 0.96, 0.76], 0.35], // aurora emerald
    [[0.66, 0.56, 1.0], 0.65],  // polar violet
  ]
  const golden = 2.3999632297
  for (let i = 0; i < 54; i++) {
    const f = i / 53
    const y = 0.9 + f * 8.4
    const rad = surfR(y) * 0.86
    const ang = i * golden + (bRand() - 0.5) * 0.14
    const r = (0.22 + (0.11 - 0.22) * f) * (0.8 + bRand() * 0.4) * 0.82
    const [bCol, metal] = bPals[i % bPals.length]!
    const bx = Math.cos(ang) * rad
    const bz = Math.sin(ang) * rad
    solid.pushSphere(bx, y, bz, r, r, r, 10, 7, bCol, metal > 0.5 ? 150 : 120, y, i * 0.73, metal)
    solid.pushBox(bx, y + r * 1.06, bz, r * 0.44, r * 0.22, r * 0.44, ang, [0.95, 0.86, 0.6], 130, y, i * 0.73 + 0.3, 0.85)
  }

  // 12 translucent frost-crystal poinsettias (every 3rd ice-pearl)
  for (let i = 0; i < 12; i++) {
    const y = 1.6 + (i / 11) * 6.8
    const ang = i * 2.1 + 0.4
    const rad = surfR(y) * 0.94
    addPoinsettia(Math.cos(ang) * rad, y, Math.sin(ang) * rad, ang, i % 3 === 0, y, i * 1.1 + 0.5)
  }

  // 9 mini branch aurora-glass gifts
  for (let i = 0; i < 9; i++) {
    const y = 1.5 + (i / 8) * 5.8
    const ang = i * 2.4 + 1.1
    const rad = surfR(y) * 0.86
    const [mBox, mRib] = giftThemes[(i + 1) % giftThemes.length]!
    addAuroraGift(Math.cos(ang) * rad, y, Math.sin(ang) * rad, 0.32, ang, mBox, mRib, y, i * 0.85 + 2.2)
  }

  return {
    solidDecor: solid.build(),
    auroraGifts: gifts.build(),
    bears: bears.build(),
  }
}

export function buildAuroraSceneGeometry(seed = 1225): AuroraSceneBuffers {
  const rand = mulberry32(seed)

  // 1) 9-tier procedural pine particle tree (42,000 pts)
  const branches: { ang: number; y0: number; len: number; lift: number; curl: number }[] = []
  for (let t = 0; t < 9; t++) {
    const f = t / 8
    const baseY = 0.7 + f * (AURORA_TREE_HEIGHT - 2.0)
    const reachBase = AURORA_BASE_RADIUS * Math.pow(1 - 0.92 * f, 1.08)
    const count = 7 + 2 * t
    for (let b = 0; b < count; b++) {
      branches.push({
        ang: (b / count) * Math.PI * 2 + (rand() * 2 - 1) * 0.275 + t * 0.61,
        y0: baseY + (rand() * 2 - 1) * 0.21,
        len: reachBase * (0.8 + rand() * 0.32),
        lift: 0.2 + rand() * 0.1,
        curl: (rand() * 2 - 1) * 0.175,
      })
    }
  }
  let totalLen = 0
  const cdf = new Float32Array(branches.length)
  for (let i = 0; i < branches.length; i++) {
    totalLen += branches[i]!.len
    cdf[i] = totalLen
  }

  const homePos = new Float32Array(TREE_PARTICLE_COUNT * 3)
  const burstPos = new Float32Array(TREE_PARTICLE_COUNT * 3)
  const cloudPos = new Float32Array(TREE_PARTICLE_COUNT * 3)
  const colors = new Float32Array(TREE_PARTICLE_COUNT * 3)
  const rnd = new Float32Array(TREE_PARTICLE_COUNT * 4)

  for (let i = 0; i < TREE_PARTICLE_COUNT; i++) {
    const i3 = i * 3
    const i4 = i * 4
    const pick = i / TREE_PARTICLE_COUNT
    let hx = 0
    let hy = 0
    let hz = 0
    let sParam = 0.5
    let isTip = false

    if (pick < 0.035) {
      const a = rand() * Math.PI * 2
      const rad = Math.sqrt(rand()) * 0.16
      hy = 0.2 + rand() * (AURORA_TREE_HEIGHT - 0.5)
      hx = Math.cos(a) * rad
      hz = Math.sin(a) * rad
      sParam = 0.08 + rand() * 0.15
    } else if (pick < 0.06) {
      const f = rand()
      const a = rand() * Math.PI * 2
      const rad = (1 - f) * 0.32 * Math.sqrt(rand())
      hy = AURORA_TREE_HEIGHT - 0.95 + f * 0.95
      hx = Math.cos(a) * rad
      hz = Math.sin(a) * rad
      sParam = 0.8 + f * 0.2
      isTip = rand() < 0.05
    } else if (pick < 0.085) {
      const a = rand() * Math.PI * 2
      const rad = AURORA_BASE_RADIUS * (0.55 + rand() * 0.5)
      hy = 0.06 + rand() * 0.45
      hx = Math.cos(a) * rad
      hz = Math.sin(a) * rad
      sParam = 0.55 + rand() * 0.4
    } else {
      const target = rand() * totalLen
      let lo = 0
      let hi = branches.length - 1
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (cdf[mid]! < target) lo = mid + 1
        else hi = mid
      }
      const br = branches[lo]!
      const s = Math.sqrt(rand())
      const sSeg = (Math.round(s * 12) / 12) * 0.2 + s * 0.8
      const ang = br.ang + br.curl * sSeg * sSeg
      const rad = sSeg * br.len
      const bx = Math.cos(ang) * rad
      const bz = Math.sin(ang) * rad
      const by = br.y0 + br.lift * sSeg * br.len - 0.28 * sSeg * sSeg * br.len
      const dirX = Math.cos(ang)
      const dirZ = Math.sin(ang)
      const sideX = -dirZ
      const sideZ = dirX
      const w =
        (0.1 + 0.36 * Math.sin(Math.PI * Math.min(1, 0.95 * sSeg + 0.05))) *
        (0.45 + 0.55 * (br.len / AURORA_BASE_RADIUS))
      if (rand() < 0.62) {
        const sign = rand() < 0.5 ? -1 : 1
        const l = 1.5 * w * Math.pow(rand(), 0.75)
        hx = bx + sign * sideX * l + dirX * (0.55 * l)
        hz = bz + sign * sideZ * l + dirZ * (0.55 * l)
        hy = by - 0.32 * l
      } else {
        const lat = gauss(rand) * 0.35 * w
        const vert = gauss(rand) * 0.22 * w
        hx = bx + sideX * lat
        hz = bz + sideZ * lat
        hy = by + vert
      }
      hy = Math.max(0.05, hy)
      sParam = sSeg
      isTip = sSeg > 0.85 && rand() < 0.03
    }

    homePos[i3] = hx
    homePos[i3 + 1] = hy
    homePos[i3 + 2] = hz

    let cr: number
    let cg: number
    let cb: number
    if (sParam < 0.6) {
      const k = sParam / 0.6
      cr = 0.1 + (0.62 - 0.1) * k
      cg = 0.2 + (0.78 - 0.2) * k
      cb = 0.48 + (1.0 - 0.48) * k
    } else {
      const k = (sParam - 0.6) / 0.4
      cr = 0.62 + (0.92 - 0.62) * k
      cg = 0.78 + (0.97 - 0.78) * k
      cb = 1.0
    }
    let lum = (0.36 + 0.72 * Math.pow(sParam, 1.15)) * (0.85 + rand() * 0.3)
    let sizeMul = 0.65 + rand() * 0.85
    if (isTip) {
      lum *= 1.6
      sizeMul *= 2.2
    }
    colors[i3] = Math.min(2.4, cr * lum)
    colors[i3 + 1] = Math.min(2.4, cg * lum)
    colors[i3 + 2] = Math.min(2.4, cb * lum)

    const bp = rand()
    let groupId = 0
    if (bp < 0.18) {
      groupId = 2
      const a = rand() * Math.PI * 2
      const rad = 7.6 + gauss(rand) * 0.35
      burstPos[i3] = Math.cos(a) * rad
      burstPos[i3 + 1] = 9.8 + gauss(rand) * 0.24
      burstPos[i3 + 2] = Math.sin(a) * rad
    } else if (bp < 0.25) {
      groupId = 1
      const a = rand() * Math.PI * 2
      const rad = 0.15 + rand() * 0.6
      burstPos[i3] = Math.cos(a) * rad
      burstPos[i3 + 1] = 1.4 + rand() * 9.4
      burstPos[i3 + 2] = Math.sin(a) * rad
    } else {
      groupId = 0
      const rad = 0.35 + Math.pow(rand(), 0.85) * 9.6
      const arm = rand() < 0.5 ? 0 : Math.PI
      const ang =
        rand() < 0.18
          ? rand() * Math.PI * 2
          : arm + Math.log(rad / 0.35) / 0.33 + gauss(rand) * 0.28
      burstPos[i3] = Math.cos(ang) * rad
      burstPos[i3 + 1] = 0.9 + gauss(rand) * 0.32
      burstPos[i3 + 2] = Math.sin(ang) * rad
    }

    const cRad = 5.6 * Math.pow(rand(), 0.9)
    const cAng = rand() * Math.PI * 2 + cRad * 0.6
    cloudPos[i3] = Math.cos(cAng) * cRad
    cloudPos[i3 + 1] = 1.6 + gauss(rand) * 0.45
    cloudPos[i3 + 2] = Math.sin(cAng) * cRad * 0.55

    rnd[i4] = sizeMul
    rnd[i4 + 1] = rand() * Math.PI * 2
    rnd[i4 + 2] = 0.8 + rand() * 2.6
    rnd[i4 + 3] = groupId
  }

  // 2) 160 Volumetric Inner-Core Bloom Glow Sprites (simulating UnrealBloomPass!)
  const gPos = new Float32Array(TREE_GLOW_COUNT * 3)
  const gCol = new Float32Array(TREE_GLOW_COUNT * 3)
  const gMeta = new Float32Array(TREE_GLOW_COUNT * 4)
  const gr = mulberry32(1999)
  for (let i = 0; i < TREE_GLOW_COUNT; i++) {
    const f = Math.pow(gr(), 1.15)
    const y = 0.9 + f * 8.8
    const rad = surfR(y) * (0.18 + gr() * 0.58)
    const ang = gr() * Math.PI * 2
    gPos[i * 3] = Math.cos(ang) * rad
    gPos[i * 3 + 1] = y
    gPos[i * 3 + 2] = Math.sin(ang) * rad
    const warm = gr() < 0.45
    gCol[i * 3] = warm ? 1.0 : 0.72
    gCol[i * 3 + 1] = warm ? 0.86 : 0.88
    gCol[i * 3 + 2] = warm ? 0.62 : 1.0
    gMeta[i * 4] = 1.3 + gr() * 1.15
    gMeta[i * 4 + 1] = y
    gMeta[i * 4 + 2] = gr() * 6.28
    gMeta[i * 4 + 3] = 2
  }

  // 3) Silver spiral ribbon (5,000 pts)
  const ribbonPos = new Float32Array(RIBBON_COUNT * 3)
  const ribbonU = new Float32Array(RIBBON_COUNT)
  for (let i = 0; i < RIBBON_COUNT; i++) {
    const u = i / (RIBBON_COUNT - 1)
    const p = ribbonPointAt(u)
    ribbonPos[i * 3] = p[0]
    ribbonPos[i * 3 + 1] = p[1]
    ribbonPos[i * 3 + 2] = p[2]
    ribbonU[i] = u
  }

  // 4) Comet stardust trail (2,400 pts)
  const tRand = mulberry32(9911)
  const trailPos = new Float32Array(TRAIL_COUNT * 3)
  const trailDrift = new Float32Array(TRAIL_COUNT * 3)
  const trailMeta = new Float32Array(TRAIL_COUNT * 4)
  const clusters = Array.from({ length: 70 }, () => tRand())
  for (let i = 0; i < TRAIL_COUNT; i++) {
    const u = i < TRAIL_COUNT * 0.65 ? clusters[i % 70]! : tRand()
    const spread = i < TRAIL_COUNT * 0.65 ? 0.22 : 0.09
    const kApprox = u < 0.5 ? Math.sqrt(u * 0.5) : 1 - Math.sqrt((1 - u) * 0.5)
    const base = ribbonPointAt(u)
    trailPos[i * 3] = base[0] + gauss(tRand) * spread
    trailPos[i * 3 + 1] = base[1] + gauss(tRand) * spread
    trailPos[i * 3 + 2] = base[2] + gauss(tRand) * spread
    trailDrift[i * 3] = gauss(tRand) * 0.14
    trailDrift[i * 3 + 1] = -0.22 - tRand() * 0.28
    trailDrift[i * 3 + 2] = gauss(tRand) * 0.14
    trailMeta[i * 4] = 0.6 + kApprox * 2.25
    trailMeta[i * 4 + 1] = 0.06 + tRand() * 0.09
    trailMeta[i * 4 + 2] = tRand() < 0.22 ? 1 : 0
    trailMeta[i * 4 + 3] = tRand() * Math.PI * 2
  }

  // 5) 7 Champagne gold garlands (7 x 160)
  const gRand = mulberry32(777)
  const garPos = new Float32Array(GARLAND_COUNT * 3)
  const garMeta = new Float32Array(GARLAND_COUNT * 2)
  const turnCycle = [2.7, 2.95, 3.2]
  let gc = 0
  for (let s = 0; s < GARLAND_STRANDS; s++) {
    const ph0 = (s / GARLAND_STRANDS) * Math.PI * 2
    const turns = turnCycle[s % 3]!
    for (let j = 0; j < GARLAND_PER_STRAND; j++) {
      const u = j / (GARLAND_PER_STRAND - 1)
      const y = 0.55 + 9.45 * u - 0.18 * Math.pow(Math.sin(9 * Math.PI * u), 2)
      const rad = surfR(y) * 0.99 + 0.06
      const ang = ph0 + turns * Math.PI * 2 * u
      garPos[gc * 3] = Math.cos(ang) * rad
      garPos[gc * 3 + 1] = y
      garPos[gc * 3 + 2] = Math.sin(ang) * rad
      garMeta[gc * 2] = 1.2 + gRand() * 2.8
      garMeta[gc * 2 + 1] = gRand() * Math.PI * 2
      gc++
    }
  }

  // 6) Dual shockwave rings emitted at 8.4s
  const shPos = new Float32Array(SHOCK_RING_COUNT * 3)
  const shMeta = new Float32Array(SHOCK_RING_COUNT * 4)
  const shCol = new Float32Array(SHOCK_RING_COUNT * 3)
  const shRand = mulberry32(2032)
  for (let i = 0; i < SHOCK_RING_COUNT; i++) {
    const isInner = i < SHOCK_RING_PER
    const a = ((i % SHOCK_RING_PER) / SHOCK_RING_PER) * Math.PI * 2 + (shRand() - 0.5) * 0.04
    shPos[i * 3] = Math.cos(a)
    shPos[i * 3 + 1] = (shRand() - 0.5) * 0.5
    shPos[i * 3 + 2] = Math.sin(a)
    shMeta[i * 4] = isInner ? 20 : 32
    shMeta[i * 4 + 1] = shRand()
    shMeta[i * 4 + 2] = 0.16 + shRand() * 0.24
    shMeta[i * 4 + 3] = shRand() * 6.28
    shCol[i * 3] = isInner ? 1.0 : 0.72
    shCol[i * 3 + 1] = isInner ? 0.78 : 0.86
    shCol[i * 3 + 2] = isInner ? 0.42 : 1.0
  }

  // 7) DOF Snowfall (2,400 pts)
  const sRand = mulberry32(2026)
  const snowPos = new Float32Array(SNOW_PARTICLE_COUNT * 3)
  const snowMeta = new Float32Array(SNOW_PARTICLE_COUNT * 4)
  for (let i = 0; i < SNOW_PARTICLE_COUNT; i++) {
    snowPos[i * 3] = (sRand() - 0.5) * 90
    snowPos[i * 3 + 1] = sRand() * 32
    snowPos[i * 3 + 2] = sRand() * 80 - 50
    snowMeta[i * 4] = 0.65 + sRand() * 1.35
    snowMeta[i * 4 + 1] = 0.08 + Math.pow(sRand(), 1.8) * 0.17
    snowMeta[i * 4 + 2] = sRand() * Math.PI * 2
    snowMeta[i * 4 + 3] = i / SNOW_PARTICLE_COUNT
  }

  // 8) 6-Slot continuous GPU Fireworks pool (10 trails)
  const fwRand = mulberry32(8888)
  const fwDir = new Float32Array(FW_TOTAL * 3)
  const fwAttr = new Float32Array(FW_TOTAL * 4)
  let fc = 0
  for (let slot = 0; slot < FW_SLOTS; slot++) {
    for (let sp = 0; sp < FW_SPARKS; sp++) {
      const th = Math.acos(fwRand() * 2 - 1)
      const ph = fwRand() * Math.PI * 2
      const dx = Math.sin(th) * Math.cos(ph)
      const dy = Math.cos(th)
      const dz = Math.sin(th) * Math.sin(ph)
      const spd = 2.8 + Math.pow(fwRand(), 0.7) * 5.2
      const p0 = fwRand() * Math.PI * 2
      for (let tr = 0; tr < FW_TRAIL; tr++) {
        fwDir[fc * 3] = dx
        fwDir[fc * 3 + 1] = dy
        fwDir[fc * 3 + 2] = dz
        fwAttr[fc * 4] = slot
        fwAttr[fc * 4 + 1] = tr
        fwAttr[fc * 4 + 2] = spd
        fwAttr[fc * 4 + 3] = p0
        fc++
      }
    }
    for (let rk = 0; rk < FW_ROCKET; rk++) {
      fwDir[fc * 3] = 0
      fwDir[fc * 3 + 1] = 1
      fwDir[fc * 3 + 2] = 0
      fwAttr[fc * 4] = slot
      fwAttr[fc * 4 + 1] = -1 - rk
      fwAttr[fc * 4 + 2] = rk / FW_ROCKET
      fwAttr[fc * 4 + 3] = fwRand() * 6.28
      fc++
    }
  }

  // 9) 360° Pine forest cone silhouette triangles
  const fRand = mulberry32(4321)
  const fVerts: number[] = []
  function pushCone(x: number, y0: number, z: number, r: number, h: number, segs = 7) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2
      const a1 = ((i + 1) / segs) * Math.PI * 2
      fVerts.push(x, y0 + h, z)
      fVerts.push(x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r)
      fVerts.push(x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r)
    }
  }
  function addPine(x: number, z: number, h: number, br: number) {
    pushCone(x, 0, z, br, h * 0.48)
    pushCone(x, h * 0.25, z, br * 0.78, h * 0.44)
    pushCone(x, h * 0.5, z, br * 0.55, h * 0.46)
  }
  for (let i = 0; i < 16; i++) {
    const x = (fRand() * 2 - 1) * 60
    const z = -30 - fRand() * 30
    const h = 5 + fRand() * 10
    addPine(x, z, h, h * 0.24)
  }
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const x = side * (20 + fRand() * 18)
    const z = -20 - fRand() * 10
    const h = 5 + fRand() * 9
    addPine(x, z, h, h * 0.24)
  }
  for (let i = 0; i < 56; i++) {
    const az = ((62 + (i / 55) * (298 - 62)) + (fRand() - 0.5) * 4) * (Math.PI / 180)
    const r = 31 + fRand() * 32
    const h = 5 + fRand() * 10 + (r > 47 ? 3 : 0)
    addPine(Math.sin(az) * r, -Math.cos(az) * r, h, h * 0.23)
  }

  const decor = buildDecorMeshes()

  return {
    tree: { homePos, burstPos, cloudPos, colors, rnd, count: TREE_PARTICLE_COUNT },
    treeGlow: { positions: gPos, colors: gCol, meta: gMeta, count: TREE_GLOW_COUNT },
    ribbon: { positions: ribbonPos, u: ribbonU, count: RIBBON_COUNT },
    trail: { positions: trailPos, drift: trailDrift, meta: trailMeta, count: TRAIL_COUNT },
    garland: { positions: garPos, meta: garMeta, count: GARLAND_COUNT },
    solidDecor: decor.solidDecor,
    auroraGifts: decor.auroraGifts,
    bears: decor.bears,
    reliefStar: buildReliefStarMesh(0.76),
    shock: { positions: shPos, meta: shMeta, colors: shCol, count: SHOCK_RING_COUNT },
    snow: { positions: snowPos, meta: snowMeta, count: SNOW_PARTICLE_COUNT },
    fireworks: { dir: fwDir, attr: fwAttr, count: FW_TOTAL },
    forestPositions: new Float32Array(fVerts),
    forestVertexCount: fVerts.length / 3,
    count: TREE_PARTICLE_COUNT,
  }
}

function makeEmptyFwSlots(): FireworkSlotState[] {
  return Array.from({ length: FW_SLOTS }, () => ({
    x: 0,
    y: -100,
    z: 0,
    t0: -99,
    colA: [1, 0.84, 0.48],
    colB: [1, 1, 1],
    size: 1,
    isWillow: 0,
  }))
}

export function createAuroraState(): AuroraTreeState {
  return {
    elapsed: 0,
    paused: false,
    introProgress: 0,
    waveY: -10,
    treeAngle: 0,
    aurAmp: 0.28,
    flash: 0,
    cometPos: [0, 6.0, 0],
    yaw: 0,
    targetYaw: 0,
    pitch: 0.06,
    swayAngle: 0,
    swayVelocity: 0,
    auroraBoost: 0,
    auroraBoostTarget: 0,
    burstEnergy: 0,
    snowGust: 0,
    showCalligraphy: false,
    fireworks: makeEmptyFwSlots(),
    fwSlotIdx: 0,
    fwLaunchCount: 0,
    nextFwT: 8.85,
    fwRng: mulberry32(6543),
    sparkles: [],
  }
}

export function toggleAuroraBoost(state: AuroraTreeState): 0 | 1 {
  state.auroraBoostTarget = state.auroraBoostTarget === 1 ? 0 : 1
  return state.auroraBoostTarget
}

export function replayAuroraIntro(state: AuroraTreeState): void {
  state.elapsed = 0
  state.paused = false
  state.introProgress = 0
  state.waveY = -10
  state.treeAngle = 0
  state.aurAmp = 0.28
  state.flash = 0
  state.cometPos = [0, 6.0, 0]
  state.showCalligraphy = false
  state.burstEnergy = 0
  state.fireworks = makeEmptyFwSlots()
  state.fwSlotIdx = 0
  state.fwLaunchCount = 0
  state.nextFwT = 8.85
  state.fwRng = mulberry32(6543)
}

export function applyOrbitDrag(state: AuroraTreeState, dx: number, dy: number): void {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return
  state.targetYaw -= dx * 0.0065
  state.pitch = Math.max(-0.08, Math.min(0.42, state.pitch + dy * 0.004))
}

function launchFirework(state: AuroraTreeState, t: number) {
  const slot = state.fireworks[state.fwSlotIdx % FW_SLOTS]!
  state.fwSlotIdx++
  state.fwLaunchCount++
  const side = state.fwLaunchCount % 2 === 0 ? 1 : -1
  const lx = side * (6.5 + state.fwRng() * 9.5)
  const ly = 12.2 + state.fwRng() * 6.8
  const lz = -(10 + state.fwRng() * 14)
  const cs = Math.cos(state.yaw)
  const sn = Math.sin(state.yaw)
  slot.x = lx * cs + lz * sn
  slot.y = ly
  slot.z = -lx * sn + lz * cs
  slot.t0 = t
  const pal = FW_PALETTES[state.fwLaunchCount % FW_PALETTES.length]!
  slot.colA = pal[0]
  slot.colB = pal[1]
  slot.size = 0.9 + state.fwRng() * 0.45
  slot.isWillow = pal[2] && state.fwRng() < 0.6 ? 1 : 0
}

export function triggerAuroraShake(
  state: AuroraTreeState,
  rng: () => number = Math.random,
): void {
  const dir = state.swayVelocity >= 0 ? 1 : -1
  state.swayVelocity = dir * 2.4
  state.burstEnergy = 1.0
  state.snowGust = 1.0
  if (state.elapsed > 8.4) launchFirework(state, state.elapsed + 0.05)

  const palette: readonly [number, number, number][] = [
    [1.0, 0.95, 0.72],
    [1.0, 0.85, 0.49],
    [0.45, 0.85, 1.0],
  ]
  state.sparkles = []
  for (let i = 0; i < BURST_PARTICLE_COUNT; i++) {
    const t = rng()
    const y = 0.8 + t * 9.2
    const maxR = Math.pow(1 - t, 0.88) * AURORA_BASE_RADIUS * 0.95
    const ang = rng() * Math.PI * 2
    const rad = maxR * (0.25 + rng() * 0.75)
    const spd = 1.8 + rng() * 3.4
    const col = palette[i % palette.length]!
    state.sparkles.push({
      x: Math.cos(ang) * rad,
      y,
      z: Math.sin(ang) * rad,
      vx: Math.cos(ang) * spd,
      vy: 0.9 + rng() * 2.5,
      vz: Math.sin(ang) * spd,
      life: 0.75 + rng() * 0.45,
      r: col[0],
      g: col[1],
      b: col[2],
    })
  }
}

export function stepAuroraState(state: AuroraTreeState, dtSec: number): void {
  const dt = Number.isFinite(dtSec) ? Math.min(0.05, Math.max(0, dtSec)) : 0
  if (dt <= 0) return

  state.yaw += (state.targetYaw - state.yaw) * (1 - Math.exp(-dt * 6.0))
  if (state.paused) return

  state.elapsed += dt
  const T = state.elapsed

  state.introProgress = clamp(T / 8.4, 0, 1)
  state.waveY = waveHeightAt(T)
  state.treeAngle = treeAngleAt(T)
  state.aurAmp = 0.42 + 0.58 * smoothstep(3.5, 9.0, T)
  state.cometPos = cometPosAt(T)
  state.showCalligraphy = T >= 8.95

  let fl = 0
  if (T >= 3.2) {
    const tb = T - 3.2
    fl += 0.34 * Math.exp(-3.6 * tb) * smoothstep(0, 0.14, tb)
  }
  if (T >= 8.4) {
    const ta = T - 8.4
    fl += 0.3 * Math.exp(-6.0 * ta) * smoothstep(0, 0.06, ta)
  }
  state.flash = fl

  state.auroraBoost += (state.auroraBoostTarget - state.auroraBoost) * (1 - Math.exp(-dt * 3.0))
  state.burstEnergy = Math.max(0, state.burstEnergy - dt * 1.1)
  state.snowGust = Math.max(0, state.snowGust - dt * 0.7)

  const accel = -46.0 * state.swayAngle - 4.4 * state.swayVelocity
  state.swayVelocity += accel * dt
  state.swayAngle += state.swayVelocity * dt
  if (Math.abs(state.swayAngle) < 0.0004 && Math.abs(state.swayVelocity) < 0.0004) {
    state.swayAngle = 0
    state.swayVelocity = 0
  }

  if (T >= state.nextFwT) {
    launchFirework(state, T)
    if (state.fwLaunchCount % 7 === 0) {
      launchFirework(state, T + 0.12)
      launchFirework(state, T + 0.24)
    }
    state.nextFwT = T + 0.55 + state.fwRng() * 0.85
  }

  for (let i = state.sparkles.length - 1; i >= 0; i--) {
    const s = state.sparkles[i]!
    s.life -= dt * 0.85
    if (s.life <= 0) {
      state.sparkles.splice(i, 1)
      continue
    }
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.z += s.vz * dt
    s.vy -= 2.6 * dt
    const drag = 1 - dt * 1.1
    s.vx *= drag
    s.vz *= drag
  }
}

export function isTreeTapRegion(nx: number, ny: number): boolean {
  if (ny < 0.08 || ny > 0.84) return false
  const t = (ny - 0.08) / (0.84 - 0.08)
  const halfW = 0.09 + t * 0.34
  return Math.abs(nx - 0.5) <= halfW
}
