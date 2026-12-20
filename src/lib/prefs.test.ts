import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFS, PREFS_KEY, parsePrefs, serializePrefs, todayLine } from './prefs.ts'

describe('prefs', () => {
  it('uses a namespaced key, an empty default address and preserves saved preferences', () => {
    expect(PREFS_KEY).toBe('eat-what:prefs')
    expect(DEFAULT_PREFS).toEqual({
      address: '',
      min: '15',
      max: '30',
      mood: '',
      tags: [],
      voter: 'laya',
    })
    const saved = {
      address: '湖南路',
      min: '',
      max: '',
      mood: '有点累',
      tags: ['清淡'] as const,
      voter: 'laya' as const,
    }
    expect(parsePrefs(serializePrefs({ ...saved, tags: ['清淡'] }))).toEqual({
      ...saved,
      tags: ['清淡'],
    })
    expect(parsePrefs('not-json')).toBeNull()
    expect(parsePrefs(null)).toBeNull()
  })

  it('lifts the old hidden default of 15–20 to 15–30 and composes today status', () => {
    expect(parsePrefs(JSON.stringify({ address: '曙光路', min: '15', max: '20' }))).toEqual({
      address: '曙光路',
      min: '15',
      max: '30',
      mood: '',
      tags: [],
      voter: 'laya',
    })
    expect(
      parsePrefs(JSON.stringify({ address: '曙光路', min: '15', max: '20', mood: '' })),
    ).toMatchObject({ max: '20' })
    expect(todayLine({ mood: '有点累', tags: ['想吃暖的', '赶时间'] })).toBe(
      '有点累 想吃暖的、赶时间',
    )
    expect(todayLine({ mood: '想吃暖的', tags: ['想吃暖的'] })).toBe('想吃暖的')
  })
})
