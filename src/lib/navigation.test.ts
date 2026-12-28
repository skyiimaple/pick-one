import { describe, expect, it } from 'vitest'
import { PAGE_URLS, SKILLS_CATALOG, preferredSkillKey } from './navigation'

describe('navigation', () => {
  it('exposes the 2-column home catalog with festival and daily skills', () => {
    expect(SKILLS_CATALOG).toHaveLength(7)
    expect(SKILLS_CATALOG.map((item) => item.key)).toEqual([
      'christmas',
      'hearth',
      'countdown',
      'newyear-wish',
      'newyear-bingo',
      'eat',
      'verdict',
    ])
    expect(SKILLS_CATALOG.find((item) => item.key === 'christmas')?.tag).toBe('节日')
    expect(SKILLS_CATALOG.find((item) => item.key === 'hearth')?.tag).toBe('冬夜')
    expect(SKILLS_CATALOG.find((item) => item.key === 'countdown')?.tag).toBe('元旦')
    expect(SKILLS_CATALOG.find((item) => item.key === 'newyear-wish')?.tag).toBe('元旦')
    expect(SKILLS_CATALOG.find((item) => item.key === 'newyear-bingo')?.tag).toBe('活动')
    expect(SKILLS_CATALOG.find((item) => item.key === 'eat')?.tag).toBeUndefined()
    expect(SKILLS_CATALOG.find((item) => item.key === 'verdict')?.tag).toBeUndefined()
    for (const item of SKILLS_CATALOG) {
      expect(item.url).toBe(PAGE_URLS[item.key])
      expect(item.title.trim().length).toBeGreaterThan(0)
      expect(item.subtitle.trim().length).toBeGreaterThan(0)
    }
    expect(Object.keys(PAGE_URLS).sort()).toEqual([
      'christmas',
      'countdown',
      'eat',
      'hearth',
      'newyear-bingo',
      'newyear-wish',
      'skills',
      'verdict',
    ])
  })

  it('highlights the strictly more frequent skill only when stats are enabled', () => {
    expect(preferredSkillKey({ enabled: false, eat: 5, verdict: 1 })).toBeNull()
    expect(preferredSkillKey({ enabled: true, eat: 3, verdict: 3 })).toBeNull()
    expect(preferredSkillKey({ enabled: true, eat: 4, verdict: 2 })).toBe('eat')
    expect(preferredSkillKey({ enabled: true, eat: 1, verdict: 6 })).toBe('verdict')
  })
})
