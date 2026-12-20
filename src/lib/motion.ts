import Taro from '@tarojs/taro'
import { createMotionHub } from './motion-hub'

type Acceleration = { x: number; y: number; z: number }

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

// Both tab pages obtain owners from this single native device queue.
const motionHub = createMotionHub({
  start: () => Taro.startAccelerometer({ interval: 'game' }),
  stop: () => Taro.stopAccelerometer(),
  subscribe: (listener) => Taro.onAccelerometerChange(listener),
  unsubscribe: (listener) => Taro.offAccelerometerChange(listener),
})

export function createPageMotion() {
  return motionHub.owner()
}
