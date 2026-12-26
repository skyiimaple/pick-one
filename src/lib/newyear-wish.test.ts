import { describe, expect, it } from 'vitest'
import {
  NEWYEAR_WISH_SLIPS,
  drawNewYearWish,
  getNewYearWishById,
  loadSavedNewYearWish,
  saveNewYearWish,
} from './newyear-wish'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
}

describe('newyear-wish', () => {
  it('provides 20 unique slips evenly distributed across 4 directions', () => {
    expect(NEWYEAR_WISH_SLIPS).toHaveLength(20)
    expect(new Set(NEWYEAR_WISH_SLIPS.map((s) => s.id)).size).toBe(20)
    expect(new Set(NEWYEAR_WISH_SLIPS.map((s) => s.keyword)).size).toBe(20)
    for (const dir of ['wealth', 'freedom', 'passion', 'encounter'] as const) {
      expect(NEWYEAR_WISH_SLIPS.filter((s) => s.direction === dir)).toHaveLength(5)
    }
  })

  it('draws within selected direction and avoids repeating lastId', () => {
    const first = drawNewYearWish('wealth', null, () => 0)
    expect(first.direction).toBe('wealth')
    const second = drawNewYearWish('wealth', first.id, () => 0)
    expect(second.direction).toBe('wealth')
    expect(second.id).not.toBe(first.id)

    const anySlip = drawNewYearWish('all', first.id, () => 0.99)
    expect(anySlip.id).not.toBe(first.id)
    expect(getNewYearWishById(anySlip.id)?.keyword).toBe(anySlip.keyword)
  })

  it('persists and sanitizes saved wish locally', () => {
    const store = memoryStorage()
    expect(loadSavedNewYearWish(store)).toBeNull()

    saveNewYearWish(store, {
      slipId: 7,
      personalNote: '  今年要学会好好睡觉  ',
      updatedAt: '2026-12-31',
    })
    expect(loadSavedNewYearWish(store)).toEqual({
      slipId: 7,
      personalNote: '今年要学会好好睡觉',
      updatedAt: '2026-12-31',
    })

    // Invalid slip id returns null cleanly
    store.setItem('pickone_newyear_wish_2027_v1', JSON.stringify({ slipId: 999, personalNote: 'x' }))
    expect(loadSavedNewYearWish(store)).toBeNull()
  })
})
