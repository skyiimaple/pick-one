import { describe, expect, it } from 'vitest'
import { diceBlurb, pickIndex } from './dice.ts'

describe('dice', () => {
  it('picks inside the pool and skips the previous face when it can', () => {
    const seq = (values: number[]) => {
      let index = 0
      return () => values[index++] ?? 0
    }
    expect(pickIndex(1, 0)).toBe(0)
    expect(pickIndex(4, -1, seq([0.1]))).toBe(0)
    expect(pickIndex(4, 0, seq([0.1, 0]))).toBe(1)
    expect(pickIndex(4, 2, seq([0.6, 0.9]))).toBe(1)
  })

  it('mentions the roll and today status', () => {
    expect(diceBlurb('巷口麻辣烫', '想吃暖的')).toContain('巷口麻辣烫')
    expect(diceBlurb('巷口麻辣烫', '想吃暖的')).toContain('想吃暖的')
    expect(diceBlurb('巷口麻辣烫', '')).not.toContain('今天的状态')
  })
})
