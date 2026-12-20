import { expect, it, vi } from 'vitest'
import { shanghaiDate } from '../shared/food'
it('formats Shanghai midnight without Intl support', () => {
  vi.stubGlobal('Intl', undefined)
  try {
    expect(shanghaiDate(new Date('2026-10-19T16:00:00Z'))).toBe('2026-10-20')
    expect(shanghaiDate(new Date('2026-10-19T15:59:59Z'))).toBe('2026-10-19')
  } finally {
    vi.unstubAllGlobals()
  }
})
