import { describe, expect, it } from 'vitest'
import {
  burstFirework,
  computeCountdownSnapshot,
  createDemoCountdownTarget,
  createFireworkState,
  getNewYearTargetTimestamp,
  getNextNewYearTarget,
  getShanghaiYear,
  launchFirework,
  msUntilNextSecondTick,
  stepFireworkState,
} from './countdown'

describe('countdown', () => {
  it('computes Shanghai UTC+8 New Year boundaries independent of host timezone', () => {
    const tenBefore2027 = Date.parse('2026-12-31T15:59:50.000Z') // 2026-12-31 23:59:50 +08:00
    expect(getShanghaiYear(tenBefore2027)).toBe(2026)

    const target = getNextNewYearTarget(tenBefore2027)
    expect(target.targetYear).toBe(2027)
    expect(target.targetMs).toBe(getNewYearTargetTimestamp(2027))
    expect(new Date(target.targetMs).toISOString()).toBe('2026-12-31T16:00:00.000Z')

    const snap10 = computeCountdownSnapshot(tenBefore2027, target.targetMs, target.targetYear)
    expect(snap10.phase).toBe('final-ten')
    expect(snap10.totalSeconds).toBe(10)
    expect(snap10.digits).toEqual({ d: '00', h: '00', m: '00', s: '10' })

    const exact2027 = Date.parse('2026-12-31T16:00:00.000Z') // 2027-01-01 00:00:00 +08:00
    const snapArrived = computeCountdownSnapshot(exact2027, target.targetMs, target.targetYear)
    expect(snapArrived.phase).toBe('arrived')
    expect(snapArrived.totalSeconds).toBe(0)
    expect(snapArrived.digits).toEqual({ d: '00', h: '00', m: '00', s: '00' })

    expect(getShanghaiYear(exact2027)).toBe(2027)
    expect(getNextNewYearTarget(exact2027).targetYear).toBe(2028)
  })

  it('pads multi-day countdown digits and keeps 3-digit days unpadded', () => {
    const now = Date.parse('2026-12-26T00:00:00.000Z')
    const target = getNewYearTargetTimestamp(2027)
    const snap = computeCountdownSnapshot(now, target, 2027)
    expect(snap.phase).toBe('normal')
    expect(snap.days).toBe(5)
    expect(snap.hours).toBe(16)
    expect(snap.digits.d).toBe('05')
    expect(snap.digits.h).toBe('16')

    const farTarget = now + 125 * 86400 * 1000
    const farSnap = computeCountdownSnapshot(now, farTarget, 2027)
    expect(farSnap.digits.d).toBe('125')
  })

  it('creates demo targets and aligns next tick to second boundaries', () => {
    const now = Date.parse('2026-12-26T08:00:00.350Z')
    const demo = createDemoCountdownTarget(now, 15)
    expect(demo.targetYear).toBe(2027)
    expect(demo.targetMs).toBe(now + 15000)

    expect(msUntilNextSecondTick(now, demo.targetMs)).toBe(1000)
    expect(msUntilNextSecondTick(now + 250, demo.targetMs)).toBe(750)
    expect(msUntilNextSecondTick(demo.targetMs + 100, demo.targetMs)).toBe(1000)
  })

  it('steps fireworks rockets and caps total particles cleanly', () => {
    const state = createFireworkState()
    launchFirework(state, 375, 667, 180, 140, () => 0.4)
    expect(state.rockets).toHaveLength(1)

    for (let i = 0; i < 40; i++) {
      stepFireworkState(state, 0.04, 375, 667, () => 0.5)
    }
    expect(state.particles.length).toBeGreaterThan(0)
    expect(state.particles.length).toBeLessThanOrEqual(260)

    // Repeated bursts stay capped
    for (let i = 0; i < 15; i++) {
      burstFirework(state, 180, 200, '#f6d38b', () => 0.3)
    }
    expect(state.particles.length).toBeLessThanOrEqual(260)
  })
})
