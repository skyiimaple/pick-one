import { expect, it } from 'vitest'
import { preferredTab, readStats, recordDecision, updateStats } from './decision-stats'
function setup(raw: string | null = null) {
  let data = raw
  return {
    getItem: () => data,
    setItem: (_: string, value: string) => {
      data = value
    },
  }
}
it('defaults safely and does not count while disabled', () => {
  for (const raw of [null, '{', 'null', '{"enabled":true,"eat":-1,"verdict":1.5}']) {
    const s = setup(raw)
    expect(readStats(s).eat).toBe(0)
    expect(readStats(s).verdict).toBe(0)
  }
  const s = setup()
  recordDecision(s, 'eat')
  expect(readStats(s)).toEqual({ enabled: false, eat: 0, verdict: 0 })
})
it('counts both tabs, retains counts while off and clears without disabling', () => {
  const s = setup()
  updateStats(s, { enabled: true })
  recordDecision(s, 'eat')
  recordDecision(s, 'verdict')
  recordDecision(s, 'verdict')
  expect(preferredTab(readStats(s))).toBe('verdict')
  updateStats(s, { enabled: false })
  recordDecision(s, 'eat')
  expect(readStats(s).eat).toBe(1)
  expect(preferredTab(readStats(s))).toBe('eat')
  updateStats(s, { enabled: true, eat: 0, verdict: 0 })
  expect(readStats(s)).toEqual({ enabled: true, eat: 0, verdict: 0 })
  expect(preferredTab(readStats(s))).toBe('eat')
})
it('prefers Eat What on ties', () => {
  expect(preferredTab({ enabled: true, eat: 3, verdict: 3 })).toBe('eat')
})
