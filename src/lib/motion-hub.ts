import type { Acceleration, MotionPlatform } from './verdict-motion'

type Listener = (sample: Acceleration) => void

/** Share the native sensor queue across pages, including unfinished teardown. */
export function createMotionHub(platform: MotionPlatform): { owner: () => MotionPlatform } {
  let wantedOwner: object | undefined
  let queue: Promise<unknown> = Promise.resolve()
  const enqueue = (operation: () => Promise<unknown>): Promise<unknown> => {
    const result = queue.then(operation)
    queue = result.catch(() => undefined)
    return result
  }

  return {
    owner() {
      const identity = {}
      const listeners = new Map<Listener, Listener>()
      let generation = 0
      let starting: Promise<unknown> | undefined
      const unsubscribe = (listener: Listener) => {
        const wrapped = listeners.get(listener)
        if (!wrapped) return
        listeners.delete(listener)
        platform.unsubscribe(wrapped)
      }
      return {
        start() {
          if (wantedOwner === identity && starting) return starting
          wantedOwner = identity
          const token = ++generation
          starting = enqueue(async () => {
            if (wantedOwner !== identity || token !== generation) return
            await platform.start()
          })
          return starting
        },
        stop() {
          generation++
          starting = undefined
          if (wantedOwner === identity) wantedOwner = undefined
          // Detach synchronously, even when an older native request is pending.
          for (const listener of listeners.keys()) {
            try {
              unsubscribe(listener)
            } catch {
              /* Ownership guard suppresses late callbacks. */
            }
          }
          return enqueue(async () => {
            // A different page (or a new session) may already want the sensor.
            if (wantedOwner !== undefined) return
            await platform.stop()
          })
        },
        subscribe(listener) {
          if (listeners.has(listener)) return
          const wrapped: Listener = (sample) => {
            if (wantedOwner === identity && listeners.get(listener) === wrapped) listener(sample)
          }
          listeners.set(listener, wrapped)
          try {
            platform.subscribe(wrapped)
          } catch (error) {
            try {
              unsubscribe(listener)
            } catch {
              /* Preserve the subscription error. */
            }
            throw error
          }
        },
        unsubscribe,
      }
    },
  }
}
