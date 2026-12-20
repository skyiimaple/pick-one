export type Binary = 0 | 1
export type VerdictMode = 'coin' | 'wheel'

export interface VerdictPrefs {
  mode: VerdictMode
  side: Binary
}

export const VERDICT_PREFS_KEY = 'pick-one:verdict'

function sampleRandom(random: () => number): number {
  const sample = random()
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
    throw new RangeError('Random sample must be in [0, 1)')
  }
  return sample
}

function normalize(angle: number): number {
  if (!Number.isFinite(angle)) throw new RangeError('Angle must be finite')
  return ((angle % 360) + 360) % 360
}

function advanceTo(previous: number, landing: number, turns: number): number {
  const offset = normalize(landing - normalize(previous))
  return previous + turns * 360 + offset
}

export function drawBinary(random: () => number = Math.random): Binary {
  return sampleRandom(random) < 0.5 ? 0 : 1
}

export function coinTarget(previous: number, result: Binary): number {
  return advanceTo(previous, result === 1 ? 0 : 180, 4)
}

/** Pointer angle starts at the top and increases clockwise on a fixed wheel. */
export function wheelResultAt(angle: number): Binary {
  return Math.floor(normalize(angle) / 90) % 2 === 0 ? 0 : 1
}

export function wheelTarget(
  previous: number,
  result: Binary,
  random: () => number = Math.random,
): number {
  const sample = sampleRandom(random)
  const sector = result + (sample < 0.5 ? 0 : 2)
  // Reuse the uniform sample's fractional half for a safe point within the sector.
  const landing = sector * 90 + 15 + ((sample * 2) % 1) * 60
  return advanceTo(previous, landing, 5)
}

export function parseVerdictPrefs(raw: string | null): VerdictPrefs {
  const defaults: VerdictPrefs = { mode: 'coin', side: 1 }
  if (raw === null) return defaults
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return defaults
    const value = parsed as Record<string, unknown>
    return {
      mode: value.mode === 'coin' || value.mode === 'wheel' ? value.mode : defaults.mode,
      side: value.side === 0 || value.side === 1 ? value.side : defaults.side,
    }
  } catch {
    return defaults
  }
}
