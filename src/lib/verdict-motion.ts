import { createShakeDetector } from './shake'

export interface Acceleration {
  x: number
  y: number
  z: number
}
export interface MotionPlatform {
  start(): Promise<unknown>
  stop(): Promise<unknown>
  subscribe(listener: (sample: Acceleration) => void): void
  unsubscribe(listener: (sample: Acceleration) => void): void
}

/** A page-owned controller: creating it never requests hardware access. */
export function createVerdictMotion(
  platform: MotionPlatform,
  callbacks: {
    onTilt: (sample: { x: number; y: number }) => void
    onShake: () => void
    onError: (error: unknown) => void
  },
): { start: () => Promise<boolean>; stop: () => void } {
  let generation = 0
  let wanted = false
  let listener: ((sample: Acceleration) => void) | undefined
  let current: Promise<boolean> | undefined
  let hardwareQueue: Promise<unknown> = Promise.resolve()

  const stopHardware = async () => {
    try {
      await platform.stop()
    } catch {
      /* Manual operation remains available. */
    }
  }
  const detach = () => {
    const previous = listener
    listener = undefined
    if (previous) {
      try {
        platform.unsubscribe(previous)
      } catch {
        /* Generation also guards late events. */
      }
    }
  }

  const start = (): Promise<boolean> => {
    if (wanted && current) return current
    wanted = true
    const token = ++generation
    const isCurrent = () => wanted && generation === token
    // Serialize this controller's starts. A stale completion must not stop
    // the global sensor: another page may already have acquired it.
    current = hardwareQueue.then(async () => {
      if (!isCurrent()) return false
      try {
        await platform.start()
        if (!isCurrent()) return false
        const detectShake = createShakeDetector()
        let x = 0
        let y = 0
        listener = (sample) => {
          if (!isCurrent() || ![sample.x, sample.y, sample.z].every(Number.isFinite)) return
          x += (Math.max(-1, Math.min(1, sample.x)) - x) * 0.2
          y += (Math.max(-1, Math.min(1, sample.y)) - y) * 0.2
          callbacks.onTilt({ x, y })
          if (isCurrent() && detectShake(sample)) callbacks.onShake()
        }
        platform.subscribe(listener)
        return isCurrent()
      } catch (error) {
        if (!isCurrent()) return false
        wanted = false
        detach()
        await stopHardware()
        // Hiding or restarting while cleanup awaited must suppress stale errors.
        if (generation === token) callbacks.onError(error)
        return false
      }
    })
    hardwareQueue = current.then(() => undefined)
    return current
  }

  const stop = () => {
    if (!wanted && !listener) return
    wanted = false
    generation++
    current = undefined
    detach()
    const stopped = stopHardware()
    hardwareQueue = Promise.all([hardwareQueue, stopped]).then(() => undefined)
  }
  return { start, stop }
}
