import { expect, it } from 'vitest'
import { createShakeDetector } from './shake'

it('ignores stillness and gentle motion, requires repeated strong motion', () => {
  const sample = createShakeDetector()
  expect(sample({ x: 0, y: 0, z: 1 }, 0)).toBe(false)
  expect(sample({ x: 0.1, y: 0, z: 1 }, 100)).toBe(false)
  expect(sample({ x: 2, y: 0, z: 1 }, 200)).toBe(false)
  expect(sample({ x: -2, y: 0, z: 1 }, 350)).toBe(true)
  expect(sample({ x: 2, y: 0, z: 1 }, 500)).toBe(false)
  expect(sample({ x: -2, y: 0, z: 1 }, 650)).toBe(false)
})
it('detects one back-and-forth shake when Android samples every 20ms', () => {
  const sample = createShakeDetector()
  const frames = [
    [0, 0],
    [20, 0.5],
    [40, 1],
    [60, 1.6],
    [80, 2.2],
    [100, 2.6],
    [120, 2.6],
    [140, 2.6],
    [160, 2.6],
    [180, 1.2],
    [200, 0],
    [220, -1.4],
    [240, -2.6],
  ] as const
  const triggered = frames
    .filter(([time, x]) => sample({ x, y: 0, z: 1 }, time))
    .map(([time]) => time)
  expect(triggered).toEqual([200])
})
it('expires isolated bumps and allows another shake after cooldown', () => {
  const sample = createShakeDetector()
  sample({ x: 0, y: 0, z: 1 }, 0)
  expect(sample({ x: 2, y: 0, z: 1 }, 100)).toBe(false)
  expect(sample({ x: -2, y: 0, z: 1 }, 2000)).toBe(false)
  expect(sample({ x: 2, y: 0, z: 1 }, 2150)).toBe(false)
  expect(sample({ x: -2, y: 0, z: 1 }, 2300)).toBe(true)
  expect(sample({ x: 0, y: 0, z: 1 }, 5000)).toBe(false)
  expect(sample({ x: -2, y: 0, z: 1 }, 5150)).toBe(false)
  expect(sample({ x: 2, y: 0, z: 1 }, 5300)).toBe(true)
})

it('does not miss fast alternating motion when 80ms samples land at the same phase', () => {
  const detect = createShakeDetector()
  const hits: number[] = []
  for (let time = 0; time <= 500; time += 20) {
    const x = time === 0 ? 0 : Math.floor(time / 40) % 2 === 0 ? 1.1 : -1.1
    if (detect({ x, y: 0, z: 1 }, time)) hits.push(time)
  }
  expect(hits).toHaveLength(1)
})

it.each([20, 60, 100, 200])('detects alternating motion at %sms delivery intervals', (interval) => {
  const detect = createShakeDetector()
  let hits = 0
  for (let i = 0; i <= 10; i++)
    if (detect({ x: 0, y: i === 0 ? 0 : i % 2 ? 1.2 : -1.2, z: 1 }, i * interval)) hits++
  expect(hits).toBe(1)
})
it('does not count sustained one-direction movement as a back-and-forth shake', () => {
  const detect = createShakeDetector()
  const hits = [0, 1, 2, 3, 4, 5].filter((x, i) => detect({ x, y: 0, z: 1 }, i * 40))
  expect(hits).toHaveLength(0)
})
