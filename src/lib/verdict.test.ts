import { describe, expect, it } from 'vitest'
import {
  coinTarget,
  drawBinary,
  parseVerdictPrefs,
  VERDICT_PREFS_KEY,
  wheelResultAt,
  wheelTarget,
  type Binary,
} from './verdict'

const normalize = (angle: number) => ((angle % 360) + 360) % 360

describe('fair binary draw', () => {
  it.each([
    [0, 0],
    [0.499999999, 0],
    [0.5, 1],
    [0.999999999, 1],
  ])('maps %s to %s', (sample, result) => {
    expect(drawBinary(() => sample)).toBe(result)
  })
  it.each([-0.01, 1, Infinity, -Infinity, NaN])('rejects invalid sample %s', (sample) => {
    expect(() => drawBinary(() => sample)).toThrow()
  })
})

describe('coin animation targets', () => {
  it('advances at least four full turns and lands on the requested face repeatedly', () => {
    let previous = -123
    for (const result of [0, 1, 1, 0, 0, 1] as Binary[]) {
      const target = coinTarget(previous, result)
      expect(target - previous).toBeGreaterThanOrEqual(4 * 360)
      expect(normalize(target)).toBe(result === 1 ? 0 : 180)
      previous = target
    }
  })
})

describe('wheel visual mapping', () => {
  it.each([
    [0, 0],
    [89.999, 0],
    [90, 1],
    [179.999, 1],
    [180, 0],
    [269.999, 0],
    [270, 1],
    [359.999, 1],
    [360, 0],
    [-1, 1],
    [810, 1],
  ])('maps clockwise angle %s to %s', (angle, result) => {
    expect(wheelResultAt(angle)).toBe(result)
  })
  it('advances five full turns and can land safely in either matching sector', () => {
    for (const result of [0, 1] as Binary[]) {
      const sectors = new Set<number>()
      let previous = 271
      for (const sample of [0, 0.25, 0.499999, 0.5, 0.75, 0.999999]) {
        const target = wheelTarget(previous, result, () => sample)
        expect(target - previous).toBeGreaterThanOrEqual(5 * 360)
        expect(wheelResultAt(target)).toBe(result)
        const offset = normalize(target) % 90
        expect(offset).toBeGreaterThanOrEqual(15)
        expect(offset).toBeLessThanOrEqual(75)
        sectors.add(Math.floor(normalize(target) / 90))
        previous = target
      }
      expect([...sectors].sort()).toEqual(result === 0 ? [0, 2] : [1, 3])
    }
  })
  it.each([-1, 1, NaN, Infinity])('rejects invalid landing randomness %s', (sample) => {
    expect(() => wheelTarget(0, 1, () => sample)).toThrow()
  })
})

describe('verdict preferences', () => {
  const defaults = { mode: 'coin', side: 1 }
  it.each([null, '', '{', 'null', '[]', '0', '"coin"'])(
    'safely defaults malformed storage %s',
    (raw) => {
      expect(parseVerdictPrefs(raw)).toEqual(defaults)
    },
  )
  it('retains only validated preference fields', () => {
    expect(VERDICT_PREFS_KEY).toBe('pick-one:verdict')
    expect(
      parseVerdictPrefs(
        JSON.stringify({ mode: 'wheel', side: 0, gravity: true, question: 'private', result: 0 }),
      ),
    ).toEqual({ mode: 'wheel', side: 0 })
  })
  it('defaults invalid fields individually without coercion', () => {
    expect(parseVerdictPrefs('{"mode":"bad","side":"0","gravity":1}')).toEqual(defaults)
    expect(parseVerdictPrefs('{"mode":"wheel","side":2,"gravity":false}')).toEqual({
      ...defaults,
      mode: 'wheel',
    })
  })
})
