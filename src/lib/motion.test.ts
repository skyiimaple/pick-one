import { describe, expect, it, vi } from 'vitest'

const native = vi.hoisted(() => ({
  startAccelerometer: vi.fn(async () => {}),
  stopAccelerometer: vi.fn(async () => {}),
  onAccelerometerChange: vi.fn(),
  offAccelerometerChange: vi.fn(),
}))
vi.mock('@tarojs/taro', () => ({ default: native }))
import { createPageMotion, listenWhenReady } from './motion'

describe('listenWhenReady', () => {
  it('starts the accelerometer before listening, and skips a listener after cancellation', async () => {
    const order: string[] = []
    let current = true
    const motion = {
      start: async () => {
        order.push('start')
      },
      subscribe: () => {
        order.push('listen')
      },
    }
    await listenWhenReady(
      motion,
      () => {},
      () => current,
    )
    current = false
    await listenWhenReady(
      motion,
      () => {},
      () => current,
    )
    expect(order).toEqual(['start', 'listen', 'start'])
  })
})

describe('page motion native adapter', () => {
  it('shares the native hardware queue across page owners', async () => {
    const a = createPageMotion(),
      b = createPageMotion()
    expect(native.startAccelerometer).not.toHaveBeenCalled()
    await a.start()
    let resolve!: () => void
    native.stopAccelerometer.mockReturnValueOnce(
      new Promise<void>((yes) => {
        resolve = yes
      }),
    )
    const stopped = a.stop()
    await Promise.resolve()
    const started = b.start()
    await Promise.resolve()
    expect(native.startAccelerometer).toHaveBeenCalledTimes(1)
    resolve()
    await Promise.all([stopped, started])
    expect(native.startAccelerometer).toHaveBeenCalledTimes(2)
    expect(native.startAccelerometer).toHaveBeenLastCalledWith({ interval: 'game' })
    const listener = vi.fn()
    b.subscribe(listener)
    const wrapped = native.onAccelerometerChange.mock.calls[0][0]
    wrapped({ x: 0, y: 0, z: 1 })
    expect(listener).toHaveBeenCalledTimes(1)
    await b.stop()
    wrapped({ x: 0, y: 0, z: 1 })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(native.offAccelerometerChange).toHaveBeenCalledWith(wrapped)
  })

  it('treats already-started error as active without retrying other intervals', async () => {
    native.startAccelerometer.mockClear()
    native.startAccelerometer.mockRejectedValueOnce({
      errMsg: 'startAccelerometer:fail already start',
    })
    const owner = createPageMotion()
    await expect(owner.start()).resolves.toBeUndefined()
    expect(native.startAccelerometer).toHaveBeenCalledTimes(1)
    expect(native.startAccelerometer).toHaveBeenCalledWith({ interval: 'game' })
    await owner.stop()
  })

  it('falls back from game to ui and normal intervals when start fails', async () => {
    native.startAccelerometer.mockClear()
    native.startAccelerometer
      .mockRejectedValueOnce({ errMsg: 'startAccelerometer:fail unsupported interval' })
      .mockRejectedValueOnce({ errMsg: 'startAccelerometer:fail unsupported interval' })
      .mockResolvedValueOnce(undefined)
    const owner = createPageMotion()
    await expect(owner.start()).resolves.toBeUndefined()
    expect(native.startAccelerometer.mock.calls).toEqual([
      [{ interval: 'game' }],
      [{ interval: 'ui' }],
      [{ interval: 'normal' }],
    ])
    await owner.stop()
  })
})
