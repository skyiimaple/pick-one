import { describe, expect, it } from 'vitest'
import { CHRISTMAS_SLIPS, drawChristmasSlip } from './christmas-slips'

const VALID_CATEGORIES = new Set(['今晚仪式', '冬日好运', '暖心一句', '圣诞盲盒'])
const VALID_TONES = new Set(['gold', 'crimson', 'blue', 'pine'])

describe('christmas-slips', () => {
  it('has a unique, well-formed catalog of slips', () => {
    expect(CHRISTMAS_SLIPS.length).toBeGreaterThanOrEqual(32)
    const ids = new Set<number>()
    const codes = new Set<string>()
    for (const slip of CHRISTMAS_SLIPS) {
      expect(ids.has(slip.id)).toBe(false)
      expect(codes.has(slip.code)).toBe(false)
      ids.add(slip.id)
      codes.add(slip.code)
      expect(VALID_CATEGORIES.has(slip.category)).toBe(true)
      expect(VALID_TONES.has(slip.tone)).toBe(true)
      expect(slip.title.trim().length).toBeGreaterThan(0)
      expect(slip.body.trim().length).toBeGreaterThan(0)
    }
  })

  it('never immediately repeats the previous slip id', () => {
    for (const previous of [CHRISTMAS_SLIPS[0]!, CHRISTMAS_SLIPS[15]!, CHRISTMAS_SLIPS[31]!]) {
      expect(drawChristmasSlip(previous.id, () => 0).id).not.toBe(previous.id)
      expect(drawChristmasSlip(previous.id, () => 0.5).id).not.toBe(previous.id)
      expect(drawChristmasSlip(previous.id, () => 0.9999).id).not.toBe(previous.id)
    }
  })
})
