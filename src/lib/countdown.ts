export const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000

export type CountdownPhase = 'normal' | 'final-ten' | 'arrived'

export interface NewYearTarget {
  targetYear: number
  targetMs: number
}

export interface CountdownDigits {
  d: string
  h: string
  m: string
  s: string
}

export interface CountdownSnapshot {
  targetYear: number
  targetMs: number
  remainingMs: number
  totalSeconds: number
  days: number
  hours: number
  minutes: number
  seconds: number
  digits: CountdownDigits
  phase: CountdownPhase
}

/** Current calendar year in Asia/Shanghai (UTC+8), independent of host timezone. */
export function getShanghaiYear(nowMs: number): number {
  return new Date(nowMs + SHANGHAI_OFFSET_MS).getUTCFullYear()
}

/** Exact UTC timestamp for YYYY-01-01 00:00:00+08:00. */
export function getNewYearTargetTimestamp(targetYear: number): number {
  return Date.UTC(targetYear, 0, 1, 0, 0, 0, 0) - SHANGHAI_OFFSET_MS
}

/** Next upcoming New Year's Day midnight in Asia/Shanghai. */
export function getNextNewYearTarget(nowMs: number): NewYearTarget {
  const targetYear = getShanghaiYear(nowMs) + 1
  return {
    targetYear,
    targetMs: getNewYearTargetTimestamp(targetYear),
  }
}

export function computeCountdownSnapshot(
  nowMs: number,
  targetMs: number,
  targetYear: number,
): CountdownSnapshot {
  const remainingMs = Math.max(0, targetMs - nowMs)
  const totalSeconds = remainingMs <= 0 ? 0 : Math.ceil(remainingMs / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const phase: CountdownPhase =
    totalSeconds <= 0 ? 'arrived' : totalSeconds <= 10 ? 'final-ten' : 'normal'

  return {
    targetYear,
    targetMs,
    remainingMs,
    totalSeconds,
    days,
    hours,
    minutes,
    seconds,
    digits: {
      d: days >= 100 ? String(days) : String(days).padStart(2, '0'),
      h: String(hours).padStart(2, '0'),
      m: String(minutes).padStart(2, '0'),
      s: String(seconds).padStart(2, '0'),
    },
    phase,
  }
}

/** Milliseconds to wait so the next UI tick aligns closely with the exact second boundary. */
export function msUntilNextSecondTick(nowMs: number, targetMs: number): number {
  const rem = targetMs - nowMs
  if (rem <= 0) return 1000
  const mod = rem % 1000
  return Math.max(30, mod === 0 ? 1000 : mod)
}

/** Create a simulated countdown target starting durationSeconds from nowMs. */
export function createDemoCountdownTarget(
  nowMs: number,
  durationSeconds: number,
  targetYear?: number,
): NewYearTarget {
  const safeSeconds = Math.max(0, durationSeconds)
  return {
    targetYear: targetYear ?? getNextNewYearTarget(nowMs).targetYear,
    targetMs: nowMs + safeSeconds * 1000,
  }
}

/* -------------------------------------------------------------------------- */
/*                       Canvas 2D Fireworks Simulation                       */
/* -------------------------------------------------------------------------- */

export interface FireworkRocket {
  x: number
  y: number
  vx: number
  vy: number
  targetY: number
  color: string
}

export interface FireworkParticle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
  kind: 'spark' | 'confetti'
  rot: number
  vRot: number
}

export interface FireworkState {
  rockets: FireworkRocket[]
  particles: FireworkParticle[]
  autoLaunchTimer: number
}

export const FIREWORK_PALETTE: readonly string[] = [
  '#f6d38b', // champagne gold
  '#ffdf9e', // warm ivory gold
  '#ff5f6d', // coral crimson
  '#e63946', // celebratory red
  '#ffe8c2', // soft starlight
  '#ffb74d', // amber glow
]

const MAX_PARTICLES = 260
const MAX_ROCKETS = 8

export function createFireworkState(): FireworkState {
  return {
    rockets: [],
    particles: [],
    autoLaunchTimer: 0.12,
  }
}

export function burstFirework(
  state: FireworkState,
  x: number,
  y: number,
  color?: string,
  rng: () => number = Math.random,
): void {
  const baseColor =
    color ?? FIREWORK_PALETTE[Math.floor(rng() * FIREWORK_PALETTE.length) % FIREWORK_PALETTE.length]!
  const accentColor =
    FIREWORK_PALETTE[Math.floor(rng() * FIREWORK_PALETTE.length) % FIREWORK_PALETTE.length]!
  const sparkCount = 26
  for (let i = 0; i < sparkCount; i++) {
    const angle = (i / sparkCount) * Math.PI * 2 + (rng() - 0.5) * 0.22
    const speed = 52 + rng() * 140
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 12,
      life: 0.9 + rng() * 0.65,
      maxLife: 1.55,
      size: 1.8 + rng() * 2.4,
      color: i % 3 === 0 ? accentColor : baseColor,
      kind: 'spark',
      rot: 0,
      vRot: 0,
    })
  }
  const confettiCount = 8
  for (let i = 0; i < confettiCount; i++) {
    const angle = rng() * Math.PI * 2
    const speed = 35 + rng() * 90
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 25,
      life: 1.4 + rng() * 0.9,
      maxLife: 2.3,
      size: 4 + rng() * 3.5,
      color: i % 2 === 0 ? '#f6d38b' : '#ff6b6b',
      kind: 'confetti',
      rot: rng() * Math.PI * 2,
      vRot: (rng() - 0.5) * 7,
    })
  }
  if (state.particles.length > MAX_PARTICLES) {
    state.particles.splice(0, state.particles.length - MAX_PARTICLES)
  }
}

export function launchFirework(
  state: FireworkState,
  width: number,
  height: number,
  x?: number,
  targetY?: number,
  rng: () => number = Math.random,
): void {
  if (state.rockets.length >= MAX_ROCKETS) return
  const safeW = Math.max(200, width)
  const safeH = Math.max(300, height)
  const startX = x ?? safeW * (0.14 + rng() * 0.72)
  const destY = targetY ?? safeH * (0.14 + rng() * 0.34)
  const color =
    FIREWORK_PALETTE[Math.floor(rng() * FIREWORK_PALETTE.length) % FIREWORK_PALETTE.length]!
  state.rockets.push({
    x: startX,
    y: safeH + 8,
    vx: (rng() - 0.5) * 32,
    vy: -(330 + rng() * 140),
    targetY: destY,
    color,
  })
}

export function stepFireworkState(
  state: FireworkState,
  dtSec: number,
  width: number,
  height: number,
  rng: () => number = Math.random,
): void {
  const dt = Number.isFinite(dtSec) ? Math.min(0.05, Math.max(0, dtSec)) : 0
  if (dt <= 0) return

  state.autoLaunchTimer -= dt
  if (state.autoLaunchTimer <= 0) {
    launchFirework(state, width, height, undefined, undefined, rng)
    state.autoLaunchTimer = 0.45 + rng() * 0.65
  }

  for (let i = state.rockets.length - 1; i >= 0; i--) {
    const r = state.rockets[i]!
    r.x += r.vx * dt
    r.y += r.vy * dt
    r.vy += 120 * dt
    if (r.y <= r.targetY || r.vy >= -40) {
      burstFirework(state, r.x, r.y, r.color, rng)
      state.rockets.splice(i, 1)
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i]!
    p.x += p.vx * dt
    p.y += p.vy * dt
    if (p.kind === 'spark') {
      p.vx *= Math.pow(0.28, dt)
      p.vy += 118 * dt
    } else {
      p.vx *= Math.pow(0.55, dt)
      p.vy += 58 * dt
      p.rot += p.vRot * dt
    }
    p.life -= dt
    if (p.life <= 0) state.particles.splice(i, 1)
  }
}
