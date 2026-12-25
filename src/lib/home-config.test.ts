import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HOME_CONFIG,
  HOME_CONFIG_CACHE_KEY,
  isDateInSchedule,
  isEasterEggUnlocked,
  loadCachedHomeConfig,
  resolveActiveSkin,
  sanitizeHomeConfig,
  saveCachedHomeConfig,
  unlockEasterEgg,
} from './home-config'
import { RED_GREEN_EGG_KEY } from './redgreen-tree'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
}

describe('home-config', () => {
  it('activates winter-snow skin annually from Dec 12 through Dec 27', () => {
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-11').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-12').skinId).toBe('winter-snow')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-25').skinId).toBe('winter-snow')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-27').skinId).toBe('winter-snow')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-28').skinId).toBe('default')
  })

  it('supports cross-year annual windows and fixed date ranges', () => {
    const crossYear = { mode: 'annual' as const, start: '12-20', end: '01-05' }
    expect(isDateInSchedule('2026-12-19', crossYear)).toBe(false)
    expect(isDateInSchedule('2026-12-25', crossYear)).toBe(true)
    expect(isDateInSchedule('2027-01-03', crossYear)).toBe(true)
    expect(isDateInSchedule('2027-01-06', crossYear)).toBe(false)

    const fixed = { mode: 'range' as const, start: '2026-11-01', end: '2026-11-05' }
    expect(isDateInSchedule('2026-10-31', fixed)).toBe(false)
    expect(isDateInSchedule('2026-11-03', fixed)).toBe(true)
    expect(isDateInSchedule('2027-11-03', fixed)).toBe(false)
  })

  it('honors forceSkin, defaultSkin override, and petYearOverride', () => {
    const forced = sanitizeHomeConfig({
      defaultSkin: 'default',
      forceSkin: 'winter-snow',
      skins: [],
    })
    expect(resolveActiveSkin(forced, '2026-06-15').skinId).toBe('winter-snow')

    const defaultWinter = sanitizeHomeConfig({
      defaultSkin: 'winter-snow',
      skins: [
        {
          id: 'default',
          pet: 'zodiac',
          petYearOverride: 2024,
          cards: ['verdict', 'unknown-card', 'eat'],
        },
        {
          id: 'winter-snow',
          schedule: null,
          pet: 'snowman',
          cards: ['christmas', 'eat'],
        },
      ],
    })
    expect(resolveActiveSkin(defaultWinter, '2026-06-15').skinId).toBe('winter-snow')
    const defOnly = sanitizeHomeConfig({
      defaultSkin: 'default',
      skins: [
        {
          id: 'default',
          pet: 'zodiac',
          petYearOverride: 2024,
          cards: ['verdict', 'unknown-card', 'eat'],
        },
        {
          id: 'winter-snow',
          schedule: null,
          pet: 'snowman',
          cards: ['christmas', 'eat'],
        },
      ],
    })
    const active = resolveActiveSkin(defOnly, '2026-06-15')
    expect(active.skinId).toBe('default')
    expect(active.zodiac.id).toBe('dragon')
    expect(active.cards.map((c) => c.key)).toEqual(['verdict', 'eat'])
  })

  it('caches sanitized config and falls back on malformed payloads', () => {
    const store = memoryStorage()
    store.setItem(HOME_CONFIG_CACHE_KEY, '{bad-json')
    expect(loadCachedHomeConfig(store).defaultSkin).toBe('default')

    const custom = sanitizeHomeConfig({
      defaultSkin: 'winter-snow',
      forceSkin: null,
      skins: [{ id: 'winter-snow', pet: 'snowman', cards: ['christmas'] }],
    })
    saveCachedHomeConfig(store, custom)
    expect(loadCachedHomeConfig(store).defaultSkin).toBe('winter-snow')
  })

  it('persists Easter egg unlocks and stays compatible with legacy redgreen key', () => {
    const store = memoryStorage()
    const egg = DEFAULT_HOME_CONFIG.skins.find((s) => s.id === 'winter-snow')!.easterEgg!
    expect(isEasterEggUnlocked(store, egg)).toBe(false)
    store.setItem(RED_GREEN_EGG_KEY, '1')
    expect(isEasterEggUnlocked(store, egg)).toBe(true)

    const store2 = memoryStorage()
    unlockEasterEgg(store2, egg)
    expect(isEasterEggUnlocked(store2, egg)).toBe(true)
    expect(store2.getItem(RED_GREEN_EGG_KEY)).toBe('1')
  })

  it('locks limited-time winter-snow pet to snowman even if remote sends zodiac', () => {
    const cfg = sanitizeHomeConfig({
      defaultSkin: 'default',
      forceSkin: null,
      skins: [
        { id: 'default', pet: 'zodiac', petYearOverride: 2024, cards: ['eat', 'verdict'] },
        {
          id: 'winter-snow',
          pet: 'zodiac',
          petYearOverride: 2024,
          cards: ['christmas', 'eat', 'verdict'],
        },
      ],
    })
    const winter = cfg.skins.find((s) => s.id === 'winter-snow')!
    expect(winter.pet).toBe('snowman')
    expect(winter.petYearOverride).toBeNull()
    const def = cfg.skins.find((s) => s.id === 'default')!
    expect(def.pet).toBe('zodiac')
    expect(def.petYearOverride).toBe(2024)
  })
})
