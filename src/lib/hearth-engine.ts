export type HearthThemeId = 'cabin' | 'chalet' | 'starship' | 'bakery' | 'library'
export type TwistKind = 'gravity' | 'weather' | 'warp' | 'oven' | 'storm'
export type LogSpriteKind = 'log-a' | 'log-b'
export type StockingSpriteKind = 'stocking-a' | 'stocking-b'
export type PropSpriteKind = 'chair' | 'cat' | 'book'
export type InteractivePropId = StockingSpriteKind | PropSpriteKind

export interface HangingStocking {
  id: StockingSpriteKind
  sprite: StockingSpriteKind
  hookX: number
  hookY: number
  widthRatio: number
  pivotOffsetX: number
  pivotOffsetY: number
  angle: number
  vAngle: number
  dir: number
  phase: number
}

export interface FloatingProp {
  id: PropSpriteKind
  sprite: PropSpriteKind
  nx: number
  ny: number
  restX: number
  restY: number
  vx: number
  vy: number
  widthRatio: number
  angle: number
  vAngle: number
  liftMax: number
  phase: number
}

export interface NormRect {
  x: number
  y: number
  w: number
  h: number
}

export interface NormPoint {
  x: number
  y: number
}

export interface TwistPreset {
  value: number
  shortValue: string
  label: string
}

export interface HearthThemeSpec {
  id: HearthThemeId
  shortLabel: string
  englishTitle: string
  roomUrl: string
  windowBgUrl?: string
  firebox: NormRect
  window: NormRect
  candles: readonly NormPoint[]
  ambientBg: string
  skyTop: string
  skyBottom: string
  flameOuter: string
  flameMid: string
  flameCore: string
  emberColor: string
  spillRgb: string
  twist: {
    kind: TwistKind
    label: string
    min: number
    max: number
    defaultValue: number
    formatValue: (v: number) => string
    presets: readonly TwistPreset[]
  }
}

export interface HearthLog {
  id: number
  sprite: LogSpriteKind
  nx: number
  ny: number
  vx: number
  vy: number
  widthRatio: number
  angle: number
  vAngle: number
  restXRatio: number
  restYRatio: number
  restAngle: number
  phase: number
}

export interface HearthFlame {
  xRatio: number
  heightScale: number
  widthScale: number
  phase: number
  speed: number
}

export interface HearthEmber {
  nx: number
  ny: number
  vx: number
  vy: number
  size: number
  life: number
  maxLife: number
  phase: number
  foreground: boolean
}

export interface WindowParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  phase: number
  depth: number
}

export interface SteamCurl {
  nx: number
  ny: number
  vy: number
  size: number
  life: number
  maxLife: number
  phase: number
}

export interface AsteroidSpec {
  x: number
  y: number
  vx: number
  r: number
  angle: number
  vAngle: number
}

export interface HearthState {
  themeId: HearthThemeId
  twistValue: number
  timeSec: number
  burstBoost: number
  plasmaPulse: number
  windGust: number
  lightningAlpha: number
  nextLightningAt: number
  candlesLit: boolean[]
  stockings: HangingStocking[]
  props: FloatingProp[]
  logs: HearthLog[]
  flames: HearthFlame[]
  embers: HearthEmber[]
  windowParticles: WindowParticle[]
  steam: SteamCurl[]
  asteroids: AsteroidSpec[]
  seed: number
}

export const HEARTH_THEMES: readonly HearthThemeSpec[] = [
  {
    id: 'cabin',
    shortLabel: '石木小屋',
    englishTitle: 'Gravity Hearth',
    roomUrl: '/subpackages/hearth/assets/cabin-room.png',
    firebox: { x: 0.2609, y: 0.4722, w: 0.1836, h: 0.3 },
    window: { x: 0.7086, y: 0.175, w: 0.1945, h: 0.3833 },
    candles: [
      { x: 0.163, y: 0.118 },
      { x: 0.505, y: 0.178 },
      { x: 0.533, y: 0.186 },
    ],
    ambientBg: '#160d09',
    skyTop: '#07142b',
    skyBottom: '#1c375e',
    flameOuter: 'rgba(232, 68, 16, 0.85)',
    flameMid: 'rgba(255, 158, 42, 0.94)',
    flameCore: 'rgba(255, 244, 186, 0.98)',
    emberColor: '#ffc25c',
    spillRgb: '255, 146, 56',
    twist: {
      kind: 'gravity',
      label: 'GRAVITY',
      min: -0.3,
      max: 1.0,
      defaultValue: 1.0,
      formatValue: (v) => (Math.abs(v) < 0.02 ? '0.00g' : `${v.toFixed(2)}g`),
      presets: [
        { value: 1.0, shortValue: '1.0g', label: '经典' },
        { value: 0.16, shortValue: '0.16g', label: '月球' },
        { value: 0.0, shortValue: '0.0g', label: '失重' },
        { value: -0.3, shortValue: '-0.3g', label: '反重力' },
      ],
    },
  },
  {
    id: 'chalet',
    shortLabel: '极光木屋',
    englishTitle: 'Aurora Chalet',
    roomUrl: '/subpackages/hearth/assets/chalet-room.png',
    firebox: { x: 0.2602, y: 0.6361, w: 0.1375, h: 0.1417 },
    window: { x: 0.35, y: 0.0, w: 0.6492, h: 0.7833 },
    candles: [],
    ambientBg: '#18100a',
    skyTop: '#041221',
    skyBottom: '#0c3042',
    flameOuter: 'rgba(232, 82, 18, 0.84)',
    flameMid: 'rgba(255, 174, 52, 0.92)',
    flameCore: 'rgba(255, 246, 198, 0.98)',
    emberColor: '#ffcf70',
    spillRgb: '255, 152, 62',
    twist: {
      kind: 'weather',
      label: 'WEATHER',
      min: 0.0,
      max: 1.0,
      defaultValue: 0.2,
      formatValue: (v) => {
        if (v < 0.35) return '温馨木屋'
        if (v < 0.65) return '暴雪夜'
        if (v < 0.9) return '极光爆发'
        return '浮空火星'
      },
      presets: [
        { value: 0.2, shortValue: '温馨', label: '木屋' },
        { value: 0.5, shortValue: '暴雪', label: '风雪夜' },
        { value: 0.8, shortValue: '极光', label: '爆发' },
        { value: 1.0, shortValue: '浮空', label: '火星' },
      ],
    },
  },
  {
    id: 'starship',
    shortLabel: '星舰观测',
    englishTitle: 'Plasma Lounge',
    roomUrl: '/subpackages/hearth/assets/starship-room.png',
    windowBgUrl: '/subpackages/hearth/assets/starship-nebula.jpg',
    firebox: { x: 0.14, y: 0.44, w: 0.26, h: 0.28 },
    window: { x: 0.47, y: 0.11, w: 0.47, h: 0.54 },
    candles: [],
    ambientBg: '#0c101b',
    skyTop: '#060718',
    skyBottom: '#1c123a',
    flameOuter: 'rgba(116, 48, 232, 0.82)',
    flameMid: 'rgba(84, 198, 255, 0.92)',
    flameCore: 'rgba(232, 248, 255, 0.98)',
    emberColor: '#a2e4ff',
    spillRgb: '126, 152, 255',
    twist: {
      kind: 'warp',
      label: 'WARP',
      min: 0.0,
      max: 1.0,
      defaultValue: 0.25,
      formatValue: (v) => `Warp ${(v * 9.8).toFixed(1)}`,
      presets: [
        { value: 0.0, shortValue: '0.0', label: '巡航' },
        { value: 0.35, shortValue: '3.4', label: '亚光速' },
        { value: 0.7, shortValue: '6.9', label: '跃迁' },
        { value: 1.0, shortValue: '9.8', label: '超光速' },
      ],
    },
  },
  {
    id: 'bakery',
    shortLabel: '姜饼烘焙',
    englishTitle: 'Gingerbread',
    roomUrl: '/subpackages/hearth/assets/bakery-room.png',
    firebox: { x: 0.3148, y: 0.4208, w: 0.1266, h: 0.1931 },
    window: { x: 0.743, y: 0.2139, w: 0.1664, h: 0.3292 },
    candles: [],
    ambientBg: '#1c110b',
    skyTop: '#0a1830',
    skyBottom: '#233f64',
    flameOuter: 'rgba(228, 72, 20, 0.86)',
    flameMid: 'rgba(255, 168, 54, 0.94)',
    flameCore: 'rgba(255, 245, 194, 0.98)',
    emberColor: '#ffd278',
    spillRgb: '255, 162, 68',
    twist: {
      kind: 'oven',
      label: 'OVEN',
      min: 0.15,
      max: 1.0,
      defaultValue: 0.65,
      formatValue: (v) => `${Math.round(140 + v * 120)}°C`,
      presets: [
        { value: 0.25, shortValue: '170°C', label: '慢焙' },
        { value: 0.55, shortValue: '206°C', label: '焦香' },
        { value: 0.8, shortValue: '236°C', label: '旺火' },
        { value: 1.0, shortValue: '260°C', label: '脆烤' },
      ],
    },
  },
  {
    id: 'library',
    shortLabel: '书房',
    englishTitle: 'Storm Library',
    roomUrl: '/subpackages/hearth/assets/library-room.png',
    firebox: { x: 0.2742, y: 0.5611, w: 0.1281, h: 0.2736 },
    window: { x: 0.7766, y: 0.0875, w: 0.1477, h: 0.5389 },
    candles: [
      { x: 0.227, y: 0.233 },
      { x: 0.263, y: 0.278 },
      { x: 0.424, y: 0.292 },
      { x: 0.453, y: 0.272 },
    ],
    ambientBg: '#120b09',
    skyTop: '#080e1c',
    skyBottom: '#1a2538',
    flameOuter: 'rgba(220, 66, 18, 0.86)',
    flameMid: 'rgba(255, 152, 42, 0.94)',
    flameCore: 'rgba(255, 240, 182, 0.98)',
    emberColor: '#ffb85a',
    spillRgb: '255, 138, 52',
    twist: {
      kind: 'storm',
      label: 'STORM',
      min: 0.0,
      max: 1.0,
      defaultValue: 0.45,
      formatValue: (v) => {
        if (v < 0.28) return '细雨'
        if (v < 0.6) return '夜雨'
        if (v < 0.85) return '雷鸣'
        return '暴雨'
      },
      presets: [
        { value: 0.15, shortValue: '细雨', label: '微湿' },
        { value: 0.45, shortValue: '夜雨', label: '敲窗' },
        { value: 0.75, shortValue: '雷鸣', label: '远雷' },
        { value: 1.0, shortValue: '暴雨', label: '电闪' },
      ],
    },
  },
]

const MAX_EMBERS = 72
const WEATHER_COUNT = 56
const STEAM_COUNT = 12

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.max(min, Math.min(max, value))
}

function nextRand(state: HearthState): number {
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0
  return state.seed / 0x100000000
}

export function getThemeSpec(themeId: HearthThemeId): HearthThemeSpec {
  return HEARTH_THEMES.find((item) => item.id === themeId) ?? HEARTH_THEMES[0]!
}

function seedStockings(themeId: HearthThemeId): HangingStocking[] {
  if (themeId !== 'cabin') return []
  return [
    {
      id: 'stocking-a',
      sprite: 'stocking-a',
      hookX: 0.1938,
      hookY: 0.2944,
      widthRatio: 0.068,
      pivotOffsetX: 0.4368,
      pivotOffsetY: 0.0497,
      angle: 0,
      vAngle: 0,
      dir: 1,
      phase: 0.5,
    },
    {
      id: 'stocking-b',
      sprite: 'stocking-b',
      hookX: 0.2531,
      hookY: 0.3167,
      widthRatio: 0.0664,
      pivotOffsetX: 0.4118,
      pivotOffsetY: 0.0427,
      angle: 0,
      vAngle: 0,
      dir: -1,
      phase: 2.1,
    },
  ]
}

function seedProps(themeId: HearthThemeId): FloatingProp[] {
  if (themeId === 'cabin') {
    return [
      {
        id: 'chair',
        sprite: 'chair',
        nx: 0.8328,
        ny: 0.7042,
        restX: 0.8328,
        restY: 0.7042,
        vx: 0,
        vy: 0,
        widthRatio: 0.2687,
        angle: 0,
        vAngle: 0,
        liftMax: 0.088,
        phase: 0.8,
      },
      {
        id: 'cat',
        sprite: 'cat',
        nx: 0.625,
        ny: 0.77,
        restX: 0.625,
        restY: 0.77,
        vx: 0,
        vy: 0,
        widthRatio: 0.108,
        angle: 0,
        vAngle: 0,
        liftMax: 0.115,
        phase: 2.4,
      },
      {
        id: 'book',
        sprite: 'book',
        nx: 0.195,
        ny: 0.76,
        restX: 0.195,
        restY: 0.76,
        vx: 0,
        vy: 0,
        widthRatio: 0.095,
        angle: 0,
        vAngle: 0,
        liftMax: 0.165,
        phase: 3.9,
      },
    ]
  }
  if (themeId === 'library') {
    return [
      {
        id: 'book',
        sprite: 'book',
        nx: 0.48,
        ny: 0.82,
        restX: 0.48,
        restY: 0.82,
        vx: 0,
        vy: 0,
        widthRatio: 0.095,
        angle: 0,
        vAngle: 0,
        liftMax: 0.04,
        phase: 1.3,
      },
    ]
  }
  return []
}

function seedLogs(themeId: HearthThemeId): HearthLog[] {
  const fb = getThemeSpec(themeId).firebox
  const specs: Array<{
    sprite: LogSpriteKind
    rx: number
    ry: number
    w: number
    angle: number
    phase: number
  }> = [
    { sprite: 'log-b', rx: 0.44, ry: 0.84, w: 0.62, angle: -0.1, phase: 0.4 },
    { sprite: 'log-a', rx: 0.56, ry: 0.83, w: 0.6, angle: 0.14, phase: 1.9 },
    { sprite: 'log-a', rx: 0.49, ry: 0.72, w: 0.48, angle: -0.22, phase: 3.3 },
  ]
  return specs.map((spec, id) => ({
    id,
    sprite: spec.sprite,
    nx: fb.x + fb.w * spec.rx,
    ny: fb.y + fb.h * spec.ry,
    vx: 0,
    vy: 0,
    widthRatio: spec.w,
    angle: spec.angle,
    vAngle: 0,
    restXRatio: spec.rx,
    restYRatio: spec.ry,
    restAngle: spec.angle,
    phase: spec.phase,
  }))
}

function createFlames(): HearthFlame[] {
  return [
    { xRatio: 0.24, heightScale: 0.58, widthScale: 0.82, phase: 0.3, speed: 4.1 },
    { xRatio: 0.34, heightScale: 0.84, widthScale: 0.96, phase: 1.2, speed: 4.5 },
    { xRatio: 0.45, heightScale: 1.04, widthScale: 1.12, phase: 2.3, speed: 4.2 },
    { xRatio: 0.53, heightScale: 1.14, widthScale: 1.18, phase: 3.2, speed: 4.7 },
    { xRatio: 0.63, heightScale: 0.88, widthScale: 0.98, phase: 4.2, speed: 4.4 },
    { xRatio: 0.73, heightScale: 0.6, widthScale: 0.8, phase: 5.1, speed: 3.9 },
    { xRatio: 0.48, heightScale: 0.76, widthScale: 0.68, phase: 2.8, speed: 5.4 },
  ]
}

function spawnEmber(state: HearthState, burst = false): HearthEmber {
  const fb = getThemeSpec(state.themeId).firebox
  const spread = burst ? 0.68 : 0.5
  const maxLife = 1.4 + nextRand(state) * 2.0
  return {
    nx: fb.x + fb.w * (0.5 + (nextRand(state) - 0.5) * spread),
    ny: fb.y + fb.h * (0.62 + nextRand(state) * 0.24),
    vx: (nextRand(state) - 0.5) * (burst ? 0.14 : 0.065),
    vy: -(0.045 + nextRand(state) * (burst ? 0.12 : 0.075)),
    size: burst ? 1.8 + nextRand(state) * 2.2 : 1.0 + nextRand(state) * 1.8,
    life: maxLife,
    maxLife,
    phase: nextRand(state) * Math.PI * 2,
    foreground: nextRand(state) < (burst ? 0.52 : 0.3),
  }
}

function seedWindowParticles(state: HearthState): WindowParticle[] {
  const spec = getThemeSpec(state.themeId)
  const isRain = spec.id === 'library'
  const isStars = spec.id === 'starship'
  const list: WindowParticle[] = []
  for (let i = 0; i < WEATHER_COUNT; i += 1) {
    const depth = 0.35 + nextRand(state) * 0.9
    list.push({
      x: nextRand(state),
      y: nextRand(state),
      vx: isRain ? -0.14 : isStars ? -0.18 * depth : (nextRand(state) - 0.5) * 0.06,
      vy: isRain ? 1.15 * depth : isStars ? 0 : (0.14 + nextRand(state) * 0.22) * depth,
      size: isRain ? 9 + depth * 9 : isStars ? 0.8 + depth * 1.2 : 1.1 + depth * 2.0,
      alpha: isRain ? 0.32 + depth * 0.36 : 0.38 + nextRand(state) * 0.56,
      phase: nextRand(state) * Math.PI * 2,
      depth,
    })
  }
  return list
}

function spawnSteam(state: HearthState): SteamCurl {
  const fb = getThemeSpec(state.themeId).firebox
  const maxLife = 2.4 + nextRand(state) * 1.6
  return {
    nx: fb.x + fb.w * (0.25 + nextRand(state) * 0.5),
    ny: fb.y + fb.h * 0.14,
    vy: 0.032 + nextRand(state) * 0.024,
    size: 8 + nextRand(state) * 12,
    life: maxLife,
    maxLife,
    phase: nextRand(state) * Math.PI * 2,
  }
}

function seedAsteroids(state: HearthState): AsteroidSpec[] {
  const out: AsteroidSpec[] = []
  for (let i = 0; i < 5; i += 1) {
    out.push({
      x: nextRand(state),
      y: 0.15 + nextRand(state) * 0.72,
      vx: -(0.025 + nextRand(state) * 0.045),
      r: 3 + nextRand(state) * 7,
      angle: nextRand(state) * Math.PI * 2,
      vAngle: (nextRand(state) - 0.5) * 0.65,
    })
  }
  return out
}

export function createHearthState(themeId: HearthThemeId = 'cabin'): HearthState {
  const spec = getThemeSpec(themeId)
  const state: HearthState = {
    themeId: spec.id,
    twistValue: spec.twist.defaultValue,
    timeSec: 0,
    burstBoost: 0,
    plasmaPulse: 0,
    windGust: 0,
    lightningAlpha: 0,
    nextLightningAt: 4.5,
    candlesLit: spec.candles.map(() => true),
    stockings: seedStockings(spec.id),
    props: seedProps(spec.id),
    logs: seedLogs(spec.id),
    flames: createFlames(),
    embers: [],
    windowParticles: [],
    steam: [],
    asteroids: [],
    seed: 20261228,
  }
  state.windowParticles = seedWindowParticles(state)
  state.asteroids = seedAsteroids(state)
  for (let i = 0; i < 28; i += 1) {
    const e = spawnEmber(state, false)
    e.life *= nextRand(state)
    e.ny -= nextRand(state) * spec.firebox.h * 0.55
    state.embers.push(e)
  }
  if (spec.id === 'bakery') {
    for (let i = 0; i < 6; i += 1) state.steam.push(spawnSteam(state))
  }
  return state
}

export function setHearthTheme(state: HearthState, themeId: HearthThemeId): void {
  const spec = getThemeSpec(themeId)
  state.themeId = spec.id
  state.twistValue = spec.twist.defaultValue
  state.burstBoost = 0
  state.plasmaPulse = 0
  state.windGust = 0
  state.lightningAlpha = 0
  state.nextLightningAt = state.timeSec + 3.2 + nextRand(state) * 4.5
  state.candlesLit = spec.candles.map(() => true)
  state.stockings = seedStockings(spec.id)
  state.props = seedProps(spec.id)
  state.logs = seedLogs(spec.id)
  state.windowParticles = seedWindowParticles(state)
  state.embers = []
  for (let i = 0; i < 28; i += 1) {
    const e = spawnEmber(state, false)
    e.life *= nextRand(state)
    e.ny -= nextRand(state) * spec.firebox.h * 0.55
    state.embers.push(e)
  }
  state.steam = []
  if (spec.id === 'bakery') {
    for (let i = 0; i < 6; i += 1) state.steam.push(spawnSteam(state))
  }
}

export function setTwistValue(state: HearthState, value: number): void {
  const t = getThemeSpec(state.themeId).twist
  state.twistValue = clamp(value, t.min, t.max)
}

export function getActivePresetIndex(state: HearthState): number {
  const presets = getThemeSpec(state.themeId).twist.presets
  let bestIdx = 0
  let bestDist = Infinity
  for (let i = 0; i < presets.length; i += 1) {
    const d = Math.abs(state.twistValue - presets[i]!.value)
    if (d < bestDist) {
      bestDist = d
      bestIdx = i
    }
  }
  return bestDist < 0.08 ? bestIdx : -1
}

export function stirFirebox(state: HearthState, dvx = 0, dvy = -0.06, strong = true): void {
  const power = strong ? 1.0 : 0.45
  state.burstBoost = clamp(state.burstBoost + 0.52 * power, 0, 1.15)
  if (state.themeId === 'starship') {
    state.plasmaPulse = clamp(state.plasmaPulse + 0.9 * power, 0, 1.2)
  }
  for (const log of state.logs) {
    log.vx += dvx * 0.5 + (nextRand(state) - 0.5) * 0.07 * power
    log.vy += dvy * 0.5 - (0.025 + nextRand(state) * 0.04) * power
    log.vAngle += (nextRand(state) - 0.5) * 1.4 * power
  }
  const add = strong ? 16 : 6
  for (let i = 0; i < add; i += 1) {
    if (state.embers.length >= MAX_EMBERS) state.embers.shift()
    state.embers.push(spawnEmber(state, strong))
  }
}

export function triggerWindowGust(state: HearthState): void {
  state.windGust = 1.0
  if (state.themeId === 'library') {
    state.lightningAlpha = 0.88
    state.nextLightningAt = state.timeSec + 5.0 + nextRand(state) * 6.0
  }
}

export function toggleCandle(state: HearthState, index: number): boolean {
  if (index < 0 || index >= state.candlesLit.length) return false
  state.candlesLit[index] = !state.candlesLit[index]
  return state.candlesLit[index]!
}

export function nudgeProp(state: HearthState, id: InteractivePropId): boolean {
  const stocking = state.stockings.find((item) => item.id === id)
  if (stocking) {
    stocking.vAngle += stocking.dir * 3.8
    return true
  }
  const prop = state.props.find((item) => item.id === id)
  if (prop) {
    prop.vy -= 0.14
    prop.vx += (nextRand(state) - 0.5) * 0.04
    prop.vAngle += (nextRand(state) > 0.5 ? 1 : -1) * 1.1
    return true
  }
  return false
}

export function computeEffectiveGravity(state: HearthState): number {
  if (state.themeId === 'cabin') return state.twistValue
  if (state.themeId === 'chalet' && state.twistValue >= 0.88) return 0.0
  return 1.0
}

export function computeFireIntensity(state: HearthState): number {
  switch (state.themeId) {
    case 'cabin':
      return 0.96 + (state.twistValue < 0.2 ? 0.14 : 0)
    case 'chalet':
      return 0.82 + state.twistValue * 0.52
    case 'starship':
      return 0.78 + state.twistValue * 0.65
    case 'bakery':
      return 0.45 + state.twistValue * 0.95
    case 'library':
      return 0.85 + state.twistValue * 0.28
  }
}

export function stepHearthState(state: HearthState, dtSec: number): void {
  const dt = clamp(dtSec, 0.001, 0.05)
  const spec = getThemeSpec(state.themeId)
  const fb = spec.firebox
  const g = computeEffectiveGravity(state)
  const intensity = computeFireIntensity(state)

  state.timeSec += dt
  state.burstBoost = Math.max(0, state.burstBoost - dt * 0.44)
  state.plasmaPulse = Math.max(0, state.plasmaPulse - dt * 1.15)
  state.windGust = Math.max(0, state.windGust - dt * 0.55)

  if (state.themeId === 'library') {
    state.lightningAlpha = Math.max(0, state.lightningAlpha - dt * 1.9)
    const storm = state.twistValue
    if (storm > 0.32 && state.timeSec >= state.nextLightningAt) {
      state.lightningAlpha = 0.45 + storm * 0.5
      const baseInterval = Math.max(2.6, 11.5 - storm * 7.8)
      state.nextLightningAt = state.timeSec + baseInterval + nextRand(state) * 4.2
    }
  } else {
    state.lightningAlpha = 0
  }

  const floatNorm = clamp((1.0 - g) / 1.3, 0, 1)
  for (const s of state.stockings) {
    const restAngle =
      s.dir *
      (g <= -0.15
        ? 1.72 + Math.sin(state.timeSec * 1.1 + s.phase) * 0.18
        : floatNorm * 1.28 +
          Math.sin(state.timeSec * (1.2 + floatNorm * 0.5) + s.phase) * (0.04 + floatNorm * 0.14))
    s.vAngle += (restAngle - s.angle) * (g > 0.5 ? 14 : 6.5) * dt
    s.vAngle *= Math.pow(0.18, dt)
    s.angle += s.vAngle * dt
  }

  for (const prop of state.props) {
    const liftFactor = g > 0.5 ? 0 : g >= 0.08 ? 0.24 : g >= -0.05 ? 0.68 : 1.0
    const bobY =
      liftFactor > 0
        ? Math.sin(state.timeSec * (1.05 + prop.phase * 0.1) + prop.phase) * 0.018 * liftFactor
        : 0
    const driftX =
      liftFactor > 0 ? Math.cos(state.timeSec * 0.72 + prop.phase) * 0.01 * liftFactor : 0
    const targetX = prop.restX + driftX
    const targetY = prop.restY - prop.liftMax * liftFactor + bobY
    const targetAngle =
      liftFactor > 0
        ? Math.sin(state.timeSec * 0.85 + prop.phase) *
          (prop.id === 'chair' ? 0.08 : 0.18) *
          liftFactor
        : 0

    prop.vx += (targetX - prop.nx) * (liftFactor > 0 ? 5.2 : 18) * dt
    prop.vy += (targetY - prop.ny) * (liftFactor > 0 ? 5.2 : 18) * dt
    prop.vAngle += (targetAngle - prop.angle) * (liftFactor > 0 ? 4.8 : 14) * dt
    prop.vx *= Math.pow(liftFactor > 0 ? 0.26 : 0.08, dt)
    prop.vy *= Math.pow(liftFactor > 0 ? 0.26 : 0.08, dt)
    prop.vAngle *= Math.pow(0.18, dt)
    prop.nx += prop.vx * dt
    prop.ny += prop.vy * dt
    prop.angle += prop.vAngle * dt
  }

  const isFloating = g <= 0.22
  const padX = fb.w * 0.14
  const minX = fb.x + padX
  const maxX = fb.x + fb.w - padX
  const minY = fb.y + fb.h * 0.18
  const maxY = fb.y + fb.h * 0.88

  for (const log of state.logs) {
    const restX = fb.x + fb.w * log.restXRatio
    const restY = fb.y + fb.h * log.restYRatio

    if (!isFloating) {
      const jitter = Math.sin(state.timeSec * 2.5 + log.phase) * 0.002 * (1 + state.burstBoost)
      log.vx += (restX - log.nx) * 18 * dt
      log.vy += (restY + jitter - log.ny) * 22 * dt
      log.vAngle += (log.restAngle - log.angle) * 12 * dt
      log.vx *= Math.pow(0.08, dt)
      log.vy *= Math.pow(0.06, dt)
      log.vAngle *= Math.pow(0.08, dt)
    } else {
      const liftRatio = clamp((0.22 - g) / 0.52, 0, 1)
      const orbitX =
        fb.x +
        fb.w * 0.5 +
        Math.cos(state.timeSec * (0.75 + log.id * 0.18) + log.phase) *
          fb.w *
          (0.16 + liftRatio * 0.08)
      const orbitY =
        fb.y +
        fb.h * (0.58 - liftRatio * 0.22) +
        Math.sin(state.timeSec * (1.05 + log.id * 0.14) + log.phase) *
          fb.h *
          (0.1 + liftRatio * 0.05)
      const targetAngle = log.restAngle + Math.sin(state.timeSec * 0.65 + log.phase) * 0.42

      log.vx += (orbitX - log.nx) * 5.2 * dt
      log.vy += (orbitY - log.ny) * 5.6 * dt
      log.vAngle += (targetAngle - log.angle) * 4.5 * dt
      log.vx *= Math.pow(0.28, dt)
      log.vy *= Math.pow(0.26, dt)
      log.vAngle *= Math.pow(0.24, dt)
    }

    log.nx = clamp(log.nx + log.vx * dt, minX, maxX)
    log.ny = clamp(log.ny + log.vy * dt, minY, maxY)
    log.angle += log.vAngle * dt
  }

  const targetEmbers = Math.round(20 + (intensity + state.burstBoost) * 20)
  if (state.embers.length < Math.min(MAX_EMBERS, targetEmbers)) {
    state.embers.push(spawnEmber(state, false))
  }
  for (let i = state.embers.length - 1; i >= 0; i -= 1) {
    const e = state.embers[i]!
    e.life -= dt
    if (e.life <= 0 || e.ny < -0.05 || e.ny > 1.05 || e.nx < -0.05 || e.nx > 1.05) {
      state.embers.splice(i, 1)
      continue
    }
    const swirl = Math.sin(state.timeSec * 3.1 + e.phase) * (isFloating ? 0.08 : 0.04)
    const accelY = g < 0 ? -0.22 * (1 + Math.abs(g)) : -0.09 * (0.45 + intensity * 0.65)
    e.vx += swirl * dt
    e.vy += accelY * dt
    e.vx *= Math.pow(0.42, dt)
    e.vy *= Math.pow(0.75, dt)
    e.nx += e.vx * dt
    e.ny += e.vy * dt
  }

  if (state.themeId === 'bakery') {
    const targetSteam = Math.round(5 + state.twistValue * (STEAM_COUNT - 5))
    if (state.steam.length < targetSteam && nextRand(state) < dt * 4.2) {
      state.steam.push(spawnSteam(state))
    }
    for (let i = state.steam.length - 1; i >= 0; i -= 1) {
      const s = state.steam[i]!
      s.life -= dt
      if (s.life <= 0) {
        state.steam.splice(i, 1)
        continue
      }
      s.ny -= s.vy * (0.55 + state.twistValue * 0.9) * dt
      s.nx += Math.sin(state.timeSec * 1.4 + s.phase) * 0.012 * dt
      s.size += dt * 9
    }
  }

  const isStarship = state.themeId === 'starship'
  const isLibrary = state.themeId === 'library'
  const isChalet = state.themeId === 'chalet'

  for (const p of state.windowParticles) {
    if (isStarship) {
      const warpSpeed = 0.05 + state.twistValue * 1.85 + state.windGust * 0.6
      p.x -= warpSpeed * p.depth * dt
      if (p.x < -0.08) {
        p.x = 1.06
        p.y = nextRand(state)
      }
    } else if (isLibrary) {
      const storm = 0.45 + state.twistValue * 1.25 + state.windGust * 0.5
      p.x += (-0.18 - state.windGust * 0.28) * storm * dt
      p.y += (1.1 + state.twistValue * 0.9) * p.depth * dt
      if (p.y > 1.08) {
        p.y = -0.08
        p.x = nextRand(state) * 1.18
      }
      if (p.x < -0.1) p.x = 1.08
    } else {
      const blizzard = isChalet ? 0.55 + state.twistValue * 1.55 : 1.0
      const windPush =
        (isChalet ? -state.twistValue * 0.28 : 0) -
        state.windGust * 0.42 +
        Math.sin(state.timeSec * 1.4 + p.phase) * 0.08 * blizzard
      const targetVy =
        Math.abs(g) < 0.05
          ? Math.cos(state.timeSec * 0.9 + p.phase) * 0.03
          : (0.24 + 0.16 * p.depth) * g * blizzard
      p.vx += (windPush - p.vx) * 2.4 * dt
      p.vy += (targetVy - p.vy) * 3.0 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.y > 1.06) {
        p.y = -0.05
        p.x = nextRand(state)
      } else if (p.y < -0.06) {
        p.y = 1.05
        p.x = nextRand(state)
      }
      if (p.x > 1.06) p.x = -0.05
      if (p.x < -0.06) p.x = 1.05
    }
  }

  if (isStarship) {
    const warpMult = 0.6 + state.twistValue * 2.2
    for (const a of state.asteroids) {
      a.x += a.vx * warpMult * dt
      a.angle += a.vAngle * dt
      if (a.x < -0.12) {
        a.x = 1.12
        a.y = 0.15 + nextRand(state) * 0.72
      }
    }
  }
}
