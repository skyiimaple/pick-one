import { describe, expect, it } from 'vitest'
import { mulberry32 } from './aurora-tree'
import { generateHomeSnowLayout } from './snow-layout'

describe('snow-layout', () => {
  it('generates 7 title letters, 3 cards with distinct snow levels, and 1 note drift', () => {
    const layout = generateHomeSnowLayout(3, mulberry32(42))
    expect(layout.letters).toHaveLength(7)
    expect(layout.letters.map((l) => l.ch).join('')).toBe('PickOne')
    expect(layout.letters.filter((l) => l.visible).length).toBeGreaterThanOrEqual(5)

    expect(layout.cards).toHaveLength(3)
    const levels = layout.cards.map((c) => c.level).sort()
    expect(levels).toEqual(['heavy', 'medium', 'sparse'])
    expect(layout.note.level).toBe('wisp')
    expect(layout.note.mounds.length).toBeGreaterThanOrEqual(1)
  })

  it('produces varied snow layouts across different seeds', () => {
    const a = generateHomeSnowLayout(3, mulberry32(101))
    const b = generateHomeSnowLayout(3, mulberry32(999))
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b))
  })
})
