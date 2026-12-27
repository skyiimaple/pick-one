import { describe, expect, it } from 'vitest'
import {
  DEFAULT_HOME_CONFIG,
  DEFAULT_NEWYEAR_EGG,
  HOME_CONFIG_CACHE_KEY,
  isDateInSchedule,
  isEasterEggUnlocked,
  loadCachedHomeConfig,
  loadDevSkinOverride,
  resolveActiveSkin,
  resolveSkinWithLocalOverride,
  sanitizeHomeConfig,
  saveCachedHomeConfig,
  saveDevSkinOverride,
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
    removeItem: (key: string) => {
      map.delete(key)
    },
  }
}

describe('home-config', () => {
  it('defaults to the default skin on all dates when no remote admin config is loaded', () => {
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-11').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-12').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-25').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-27').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-28').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2026-12-31').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2027-01-01').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2027-01-05').skinId).toBe('default')
    expect(resolveActiveSkin(DEFAULT_HOME_CONFIG, '2027-01-06').skinId).toBe('default')
  })

  it('activates scheduled skins only when provided by remote admin config', () => {
    const adminConfig = sanitizeHomeConfig({
      defaultSkin: 'default',
      forceSkin: null,
      skins: [
        { id: 'default', schedule: null, pet: 'zodiac', cards: ['eat', 'verdict'] },
        {
          id: 'winter-snow',
          schedule: { mode: 'annual', start: '12-12', end: '12-27' },
          pet: 'snowman',
          cards: ['christmas', 'eat', 'verdict'],
        },
        {
          id: 'new-year',
          schedule: { mode: 'annual', start: '12-28', end: '01-05' },
          pet: 'lantern',
          cards: ['countdown', 'newyear-wish', 'newyear-bingo', 'eat', 'verdict'],
        },
      ],
    })
    expect(resolveActiveSkin(adminConfig, '2026-12-11').skinId).toBe('default')
    expect(resolveActiveSkin(adminConfig, '2026-12-12').skinId).toBe('winter-snow')
    expect(resolveActiveSkin(adminConfig, '2026-12-25').skinId).toBe('winter-snow')
    expect(resolveActiveSkin(adminConfig, '2026-12-27').skinId).toBe('winter-snow')
    expect(resolveActiveSkin(adminConfig, '2026-12-28').skinId).toBe('new-year')
    expect(resolveActiveSkin(adminConfig, '2027-01-05').skinId).toBe('new-year')
    expect(resolveActiveSkin(adminConfig, '2027-01-06').skinId).toBe('default')

    // Malformed payload or missing schedule falls back to default skin even on holiday dates.
    expect(resolveActiveSkin(sanitizeHomeConfig(null), '2026-12-25').skinId).toBe('default')
    expect(resolveActiveSkin(sanitizeHomeConfig({}), '2027-01-01').skinId).toBe('default')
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

  it('locks limited-time winter-snow pet to snowman and new-year pet to lantern', () => {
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
        {
          id: 'new-year',
          pet: 'zodiac',
          petYearOverride: 2025,
          cards: ['countdown', 'newyear-wish', 'newyear-bingo'],
        },
      ],
    })
    const winter = cfg.skins.find((s) => s.id === 'winter-snow')!
    expect(winter.pet).toBe('snowman')
    expect(winter.petYearOverride).toBeNull()
    const newYear = cfg.skins.find((s) => s.id === 'new-year')!
    expect(newYear.pet).toBe('lantern')
    expect(newYear.petYearOverride).toBeNull()
    const def = cfg.skins.find((s) => s.id === 'default')!
    expect(def.pet).toBe('zodiac')
    expect(def.petYearOverride).toBe(2024)
  })

  it('persists new-year time-capsule Easter egg unlock state', () => {
    const store = memoryStorage()
    const egg = DEFAULT_HOME_CONFIG.skins.find((s) => s.id === 'new-year')!.easterEgg!
    expect(egg.unlockCard).toBe('time-capsule')
    expect(isEasterEggUnlocked(store, egg)).toBe(false)
    unlockEasterEgg(store, egg)
    expect(isEasterEggUnlocked(store, egg)).toBe(true)
  })

  it('supports local dev skin override persistence and resolution', () => {
    const store = memoryStorage()
    expect(loadDevSkinOverride(store)).toBeNull()

    saveDevSkinOverride(store, 'new-year')
    expect(loadDevSkinOverride(store)).toBe('new-year')
    expect(resolveSkinWithLocalOverride(DEFAULT_HOME_CONFIG, '2026-06-15', 'new-year').skinId).toBe(
      'new-year',
    )

    saveDevSkinOverride(store, 'winter-snow')
    expect(loadDevSkinOverride(store)).toBe('winter-snow')
    expect(
      resolveSkinWithLocalOverride(DEFAULT_HOME_CONFIG, '2026-06-15', 'winter-snow').skinId,
    ).toBe('winter-snow')

    saveDevSkinOverride(store, null)
    expect(loadDevSkinOverride(store)).toBeNull()
    expect(resolveSkinWithLocalOverride(DEFAULT_HOME_CONFIG, '2026-06-15', null).skinId).toBe(
      'default',
    )
  })

  it('uses concise New Year greeting copy for the lantern pet', () => {
    expect(DEFAULT_NEWYEAR_EGG.tapText).toBe('元旦快乐！')
    expect(DEFAULT_NEWYEAR_EGG.tapText).not.toContain('再点')
  })
})
