import { describe, expect, it } from 'vitest'
import {
  HEARTH_THEMES,
  computeEffectiveGravity,
  createHearthState,
  getActivePresetIndex,
  setHearthTheme,
  setTwistValue,
  stepHearthState,
  stirFirebox,
  toggleCandle,
  triggerWindowGust,
} from './hearth-engine'

describe('hearth-engine (5 official themes)', () => {
  it('exposes all 5 official themes with 4 presets each', () => {
    expect(HEARTH_THEMES.map((t) => t.id)).toEqual([
      'cabin',
      'chalet',
      'starship',
      'bakery',
      'library',
    ])
    for (const theme of HEARTH_THEMES) {
      expect(theme.twist.presets).toHaveLength(4)
    }
  })

  it('levitates cabin logs under 0.0g and -0.3g', () => {
    const state = createHearthState('cabin')
    expect(getActivePresetIndex(state)).toBe(0)
    for (let i = 0; i < 60; i += 1) stepHearthState(state, 0.016)
    const restY = state.logs.reduce((s, l) => s + l.ny, 0) / state.logs.length

    setTwistValue(state, -0.3)
    expect(computeEffectiveGravity(state)).toBe(-0.3)
    for (let i = 0; i < 160; i += 1) stepHearthState(state, 0.02)
    const floatY = state.logs.reduce((s, l) => s + l.ny, 0) / state.logs.length
    expect(floatY).toBeLessThan(restY - 0.04)
  })

  it('reverses cabin snowfall direction under -0.3g', () => {
    const state = createHearthState('cabin')
    for (const p of state.windowParticles) {
      p.y = 0.5
      p.vy = 0
    }
    setTwistValue(state, 1.0)
    for (let i = 0; i < 20; i += 1) stepHearthState(state, 0.016)
    const downAvg =
      state.windowParticles.reduce((s, p) => s + p.y, 0) / state.windowParticles.length
    expect(downAvg).toBeGreaterThan(0.5)

    for (const p of state.windowParticles) {
      p.y = 0.5
      p.vy = 0
    }
    setTwistValue(state, -0.3)
    for (let i = 0; i < 30; i += 1) stepHearthState(state, 0.016)
    const upAvg = state.windowParticles.reduce((s, p) => s + p.y, 0) / state.windowParticles.length
    expect(upAvg).toBeLessThan(0.5)
  })

  it('swings stockings upward and lifts chair, cat, and book under -0.3g', () => {
    const state = createHearthState('cabin')
    expect(state.stockings).toHaveLength(2)
    expect(state.props.map((p) => p.id)).toEqual(['chair', 'cat', 'book'])

    setTwistValue(state, -0.3)
    for (let i = 0; i < 160; i += 1) stepHearthState(state, 0.02)

    for (const s of state.stockings) {
      expect(Math.abs(s.angle)).toBeGreaterThan(1.2)
    }
    for (const p of state.props) {
      expect(p.ny).toBeLessThan(p.restY - 0.03)
    }
  })

  it('supports candle toggling, firebox stirring, and all themes staying finite', () => {
    const state = createHearthState('cabin')
    expect(toggleCandle(state, 0)).toBe(false)
    expect(toggleCandle(state, 0)).toBe(true)

    const beforeEmbers = state.embers.length
    stirFirebox(state, 0.02, -0.08, true)
    expect(state.burstBoost).toBeGreaterThan(0.4)
    expect(state.embers.length).toBeGreaterThan(beforeEmbers)

    for (const id of ['chalet', 'starship', 'bakery', 'library'] as const) {
      setHearthTheme(state, id)
      setTwistValue(state, 1.0)
      triggerWindowGust(state)
      for (let i = 0; i < 60; i += 1) stepHearthState(state, 0.025)
      expect(state.logs.every((l) => Number.isFinite(l.nx) && Number.isFinite(l.ny))).toBe(true)
    }
  })
})
