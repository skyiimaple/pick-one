import { describe, expect, it } from 'vitest'
import { ZODIAC_MAP, ZODIAC_ORDER, zodiacForDate, zodiacForYear } from './zodiac'

describe('zodiac', () => {
  it('maps Gregorian years to the 12 Chinese zodiac animals accurately', () => {
    expect(zodiacForYear(2020).id).toBe('rat')
    expect(zodiacForYear(2021).id).toBe('ox')
    expect(zodiacForYear(2022).id).toBe('tiger')
    expect(zodiacForYear(2023).id).toBe('rabbit')
    expect(zodiacForYear(2024).id).toBe('dragon')
    expect(zodiacForYear(2025).id).toBe('snake')
    expect(zodiacForYear(2026).id).toBe('horse')
    expect(zodiacForYear(2027).id).toBe('goat')
    expect(zodiacForYear(2028).id).toBe('monkey')
    expect(zodiacForYear(2029).id).toBe('rooster')
    expect(zodiacForYear(2030).id).toBe('dog')
    expect(zodiacForYear(2031).id).toBe('pig')
    expect(zodiacForDate('2026-12-25').id).toBe('horse')
    expect(zodiacForDate('2027-01-01').id).toBe('goat')
  })

  it('provides complete localized metadata for all 12 zodiacs', () => {
    expect(ZODIAC_ORDER).toHaveLength(12)
    for (const id of ZODIAC_ORDER) {
      const meta = ZODIAC_MAP[id]
      expect(meta.id).toBe(id)
      expect(meta.zh.length).toBe(1)
      expect(meta.greeting.trim().length).toBeGreaterThan(0)
      expect(meta.primaryColor).toMatch(/^#/)
    }
  })
})
