type Acceleration = { x: number; y: number; z: number }
type Sample = Acceleration & { time: number }

const HIT = 1.8
const WINDOW_MS = 80
const PAIR_MS = 700
const COOLDOWN_MS = 2500
const MEMORY_MS = 350

/** Compare a short history rather than one fixed phase of high-frequency sensor samples. */
export function createShakeDetector() {
  let recent: Sample[] = []
  let firstHit: number | undefined
  let firstDirection: Acceleration | undefined
  let lastTrigger = -Infinity
  return (sample: Acceleration, now = Date.now()): boolean => {
    if (![sample.x, sample.y, sample.z].every(Number.isFinite)) return false
    const candidates = recent.filter((item) => now - item.time > 0 && now - item.time <= MEMORY_MS)
    let change = 0
    let direction: Acceleration = { x: 0, y: 0, z: 0 }
    for (const baseline of candidates) {
      const delta = { x: sample.x - baseline.x, y: sample.y - baseline.y, z: sample.z - baseline.z }
      const magnitude = Math.hypot(delta.x, delta.y, delta.z)
      if (magnitude > change) {
        change = magnitude
        direction = delta
      }
    }
    recent.push({ x: sample.x, y: sample.y, z: sample.z, time: now })
    recent = recent.filter((item) => now - item.time <= MEMORY_MS)
    if (now - lastTrigger < COOLDOWN_MS) {
      firstHit = undefined
      return false
    }
    if (change < HIT) return false
    if (firstHit === undefined || now - firstHit > PAIR_MS) {
      firstHit = now
      firstDirection = direction
      return false
    }
    if (now - firstHit < WINDOW_MS) return false
    if (
      firstDirection &&
      firstDirection.x * direction.x +
        firstDirection.y * direction.y +
        firstDirection.z * direction.z >=
        0
    )
      return false
    firstHit = undefined
    lastTrigger = now
    return true
  }
}
