import { describe, expect, it, vi } from 'vitest'
import { createMotionHub } from './motion-hub'
import type { Acceleration, MotionPlatform } from './verdict-motion'

function deferred() {
  let resolve!: () => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<void>((yes, no) => {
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
  const hub = createMotionHub(platform)
  return {
    platform,
    a: hub.owner(),
    b: hub.owner(),
    emit: () => {
      for (const listener of listeners) listener({ x: 1, y: 0, z: 0 })
    },
    listeners,
  }
}

describe('shared page motion hub', () => {
  it('waits for an already running native stop before starting the next page', async () => {
    const { platform, a, b } = setup()
    await a.start()
    const slow = deferred()
    vi.mocked(platform.stop).mockReturnValueOnce(slow.promise)
    const stopped = a.stop()
    await Promise.resolve()
    const started = b.start()
    await Promise.resolve()
    expect(platform.start).toHaveBeenCalledTimes(1)
    slow.resolve()
    await Promise.all([stopped, started])
    expect(platform.start).toHaveBeenCalledTimes(2)
    expect(platform.stop).toHaveBeenCalledTimes(1)
  })
  it('skips an old queued stop once another page wants the device', async () => {
    const { platform, a, b } = setup()
    const slow = deferred()
    vi.mocked(platform.start).mockReturnValueOnce(slow.promise)
    const oldStart = a.start()
    await Promise.resolve()
    const stopped = a.stop()
    const started = b.start()
    slow.resolve()
    await Promise.all([oldStart, stopped, started])
    expect(platform.stop).not.toHaveBeenCalled()
    expect(platform.start).toHaveBeenCalledTimes(2)
    await a.stop()
    expect(platform.stop).not.toHaveBeenCalled()
  })
  it('does not let an old failure or cleanup stop the new owner', async () => {
    const { platform, a, b, emit } = setup()
    const slow = deferred()
    vi.mocked(platform.start).mockReturnValueOnce(slow.promise)
    const oldStart = a.start().catch(() => a.stop())
    await Promise.resolve()
    const hidden = a.stop()
    const nextStart = b.start()
    const onB = vi.fn()
    b.subscribe(onB)
    slow.reject(new Error('old failure'))
    await Promise.all([oldStart, hidden, nextStart])
    emit()
    expect(onB).toHaveBeenCalledTimes(1)
    expect(platform.stop).not.toHaveBeenCalled()
  })
  it('keeps listeners exclusive, deduplicates and cleans up repeated show/hide', async () => {
    const { a, b, emit, listeners, platform } = setup()
    const onA = vi.fn(),
      onB = vi.fn()
    a.subscribe(onA)
    a.subscribe(onA)
    await Promise.all([a.start(), a.start()])
    emit()
    expect(onA).toHaveBeenCalledTimes(1)
    b.subscribe(onB)
    await b.start()
    emit()
    expect(onA).toHaveBeenCalledTimes(1)
    expect(onB).toHaveBeenCalledTimes(1)
    await a.stop()
    emit()
    expect(onB).toHaveBeenCalledTimes(2)
    await b.stop()
    expect(listeners.size).toBe(0)
    for (let index = 0; index < 3; index++) {
      a.subscribe(onA)
      await a.start()
      await a.stop()
    }
    expect(listeners.size).toBe(0)
    expect(platform.start).toHaveBeenCalledTimes(5)
  })
  it('continues after native stop rejection', async () => {
    const { a, b, platform } = setup()
    await a.start()
    vi.mocked(platform.stop).mockRejectedValueOnce(new Error('stop failure'))
    await expect(a.stop()).rejects.toThrow('stop failure')
    await expect(b.start()).resolves.toBeUndefined()
  })
})
