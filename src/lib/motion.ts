import Taro from '@tarojs/taro'
import { createMotionHub } from './motion-hub'

type Acceleration = { x: number; y: number; z: number }
type AccelerometerInterval = 'game' | 'ui' | 'normal'

interface WxAccelerometerApi {
  startAccelerometer?: (options: {
    interval: AccelerometerInterval
    success?: () => void
    fail?: (err: unknown) => void
  }) => void
}

const ACCELEROMETER_INTERVALS: readonly AccelerometerInterval[] = ['game', 'ui', 'normal']

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const maybe = error as { errMsg?: unknown; message?: unknown }
    if (typeof maybe.errMsg === 'string' && maybe.errMsg) return maybe.errMsg
    if (typeof maybe.message === 'string' && maybe.message) return maybe.message
  }
  return String(error ?? '')
}

function isAlreadyStartedError(error: unknown): boolean {
  return /already\s*start/i.test(getErrorMessage(error))
}

function callStartAccelerometer(interval: AccelerometerInterval): Promise<unknown> {
  if (typeof Taro.startAccelerometer === 'function') {
    return Taro.startAccelerometer({ interval })
  }
  const wxStart = (globalThis as { wx?: WxAccelerometerApi }).wx?.startAccelerometer
  if (typeof wxStart === 'function') {
    return new Promise<void>((resolve, reject) => {
      wxStart({
        interval,
        success: () => resolve(),
        fail: (err) => reject(err),
      })
    })
  }
  return Promise.reject(new Error('startAccelerometer unavailable'))
}

async function startAccelerometerWithFallback(): Promise<void> {
  let lastError: unknown
  for (const interval of ACCELEROMETER_INTERVALS) {
    try {
      await callStartAccelerometer(interval)
      return
    } catch (error) {
      if (isAlreadyStartedError(error)) return
      lastError = error
    }
  }
  throw lastError
}

/** Register after startup and ignore a session that has already been cancelled. */
export async function listenWhenReady(
  motion: {
    start: () => Promise<unknown>
    subscribe: (listener: (sample: Acceleration) => void) => void
  },
  listener: (sample: Acceleration) => void,
  isCurrent: () => boolean = () => true,
): Promise<void> {
  await motion.start()
  if (!isCurrent()) return
  motion.subscribe(listener)
}

// Both pages obtain owners from this single native device queue.
const motionHub = createMotionHub({
  start: () => startAccelerometerWithFallback(),
  stop: () => Taro.stopAccelerometer(),
  subscribe: (listener) => Taro.onAccelerometerChange(listener),
  unsubscribe: (listener) => {
    if (typeof Taro.offAccelerometerChange === 'function') {
      Taro.offAccelerometerChange(listener)
    }
  },
})

export function createPageMotion() {
  return motionHub.owner()
}
