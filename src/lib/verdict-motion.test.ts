import { afterEach, describe, expect, it, vi } from 'vitest'
import { createVerdictMotion, type Acceleration, type MotionPlatform } from './verdict-motion'

function deferred() {
  let resolve!: (value?: unknown) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<unknown>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
function setup() {
  const listeners = new Set<(sample: Acceleration) => void>()
  const platform: MotionPlatform = {
    start: vi.fn(async () => {}),
    stop: vi.fn(async () => {}),
    subscribe: vi.fn((listener) => {
      listeners.add(listener)
    }),
    unsubscribe: vi.fn((listener) => {
      listeners.delete(listener)
    }),
  }
  const callbacks = { onTilt: vi.fn(), onShake: vi.fn(), onError: vi.fn() }
  const motion = createVerdictMotion(platform, callbacks)
  const emit = (sample: Acceleration) => {
    for (const listener of listeners) listener(sample)
  }
  return { platform, callbacks, motion, emit, listeners }
}
afterEach(() => vi.useRealTimers())
describe('verdict motion', () => {
  it('does not start until requested and starts idempotently', async () => {
    const { motion, platform, listeners } = setup()
    expect(platform.start).not.toHaveBeenCalled()
    const first = motion.start()
    const second = motion.start()
    expect(await first).toBe(true)
    expect(await second).toBe(true)
    expect(platform.start).toHaveBeenCalledTimes(1)
    expect(listeners.size).toBe(1)
    expect(await motion.start()).toBe(true)
    expect(platform.subscribe).toHaveBeenCalledTimes(1)
  })
  it('smooths and bounds finite tilt samples and immediately ignores samples after stop', async () => {
    const { motion, callbacks, emit, listeners, platform } = setup()
    await motion.start()
    emit({ x: 100, y: -100, z: 0 })
    const tilt = callbacks.onTilt.mock.calls[0][0]
    expect(tilt.x).toBeGreaterThan(0)
    expect(tilt.x).toBeLessThan(1)
    expect(tilt.y).toBeGreaterThan(-1)
    emit({ x: NaN, y: 0, z: 0 })
    emit({ x: 0, y: 0, z: Infinity })
    expect(callbacks.onTilt).toHaveBeenCalledTimes(1)
    const oldListener = [...listeners][0]
    motion.stop()
    oldListener({ x: 0, y: 0, z: 0 })
    expect(listeners.size).toBe(0)
    expect(callbacks.onTilt).toHaveBeenCalledTimes(1)
    expect(platform.stop).toHaveBeenCalledTimes(1)
  })
  it('reports unsupported start once and stays unsubscribed', async () => {
    const { motion, callbacks, platform, listeners } = setup()
    const error = new Error('unsupported')
    vi.mocked(platform.start).mockRejectedValue(error)
    expect(await Promise.all([motion.start(), motion.start()])).toEqual([false, false])
    expect(callbacks.onError).toHaveBeenCalledExactlyOnceWith(error)
    expect(listeners.size).toBe(0)
  })
  it('does not subscribe when a pending start resolves after stop', async () => {
    const { motion, platform, callbacks } = setup()
    const pending = deferred()
    vi.mocked(platform.start).mockReturnValue(pending.promise)
    const started = motion.start()
    await Promise.resolve()
    motion.stop()
    pending.resolve()
    expect(await started).toBe(false)
    expect(platform.subscribe).not.toHaveBeenCalled()
    expect(platform.stop).toHaveBeenCalledTimes(1)
    expect(callbacks.onError).not.toHaveBeenCalled()
  })
  it('cancels a start stopped before its hardware request begins', async () => {
    const { motion, platform } = setup()
    const started = motion.start()
    motion.stop()
    expect(await started).toBe(false)
    expect(platform.start).not.toHaveBeenCalled()
    expect(platform.subscribe).not.toHaveBeenCalled()
  })
  it('waits for a late successful start before restarting without stopping another page', async () => {
    const { motion, platform, listeners } = setup()
    const pending = deferred()
    vi.mocked(platform.start).mockReturnValueOnce(pending.promise)
    const old = motion.start()
    await Promise.resolve()
    motion.stop()
    const current = motion.start()
    expect(platform.start).toHaveBeenCalledTimes(1)
    pending.resolve()
    expect(await old).toBe(false)
    expect(await current).toBe(true)
    expect(platform.start).toHaveBeenCalledTimes(2)
    expect(platform.stop).toHaveBeenCalledTimes(1)
    expect(platform.subscribe).toHaveBeenCalledTimes(1)
    expect(listeners.size).toBe(1)
  })
  it('ignores old rejected start during restart', async () => {
    const { motion, platform, callbacks, listeners } = setup()
    const pending = deferred()
    vi.mocked(platform.start).mockReturnValueOnce(pending.promise)
    const old = motion.start()
    await Promise.resolve()
    motion.stop()
    const current = motion.start()
    pending.reject(new Error('old error'))
    expect(await old).toBe(false)
    expect(await current).toBe(true)
    expect(callbacks.onError).not.toHaveBeenCalled()
    expect(listeners.size).toBe(1)
  })
  it('cleans up subscription errors and swallows stop failures', async () => {
    const { motion, platform, callbacks } = setup()
    vi.mocked(platform.subscribe).mockImplementation(() => {
      throw new Error('subscribe')
    })
    vi.mocked(platform.stop).mockRejectedValue(new Error('stop'))
    expect(await motion.start()).toBe(false)
    expect(callbacks.onError).toHaveBeenCalledTimes(1)
    expect(() => motion.stop()).not.toThrow()
  })
  it('requires strong changes and respects shake cooldown', async () => {
    vi.useFakeTimers()
    const { motion, emit, callbacks } = setup()
    await motion.start()
    emit({ x: 0, y: 0, z: 1 })
    vi.advanceTimersByTime(100)
    emit({ x: 3, y: 0, z: 1 })
    vi.advanceTimersByTime(100)
    emit({ x: -3, y: 0, z: 1 })
    expect(callbacks.onShake).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    emit({ x: 3, y: 0, z: 1 })
    vi.advanceTimersByTime(100)
    emit({ x: -3, y: 0, z: 1 })
    expect(callbacks.onShake).toHaveBeenCalledTimes(1)
  })
})
