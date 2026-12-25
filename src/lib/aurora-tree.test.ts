import { describe, expect, it } from 'vitest'
import {
  BURST_PARTICLE_COUNT,
  FW_TOTAL,
  GARLAND_COUNT,
  RIBBON_COUNT,
  SHOCK_RING_COUNT,
  SNOW_PARTICLE_COUNT,
  TRAIL_COUNT,
  TREE_GLOW_COUNT,
  TREE_PARTICLE_COUNT,
  applyOrbitDrag,
  buildAuroraSceneGeometry,
  buildReliefStarMesh,
  createAuroraState,
  isTreeTapRegion,
  mulberry32,
  replayAuroraIntro,
  stepAuroraState,
  toggleAuroraBoost,
  triggerAuroraShake,
} from './aurora-tree'

describe('aurora-tree', () => {
  it('uses deterministic mulberry32 and builds solid 3D decor + 60-tri relief star', () => {
    const r1 = mulberry32(1225)
    const r2 = mulberry32(1225)
    expect(r1()).toBe(r2())

    const star = buildReliefStarMesh(0.76)
    expect(star.vertexCount).toBe(180) // 60 triangles

    const geo = buildAuroraSceneGeometry(1225)
    expect(geo.tree.count).toBe(TREE_PARTICLE_COUNT)
    expect(geo.treeGlow.count).toBe(TREE_GLOW_COUNT)
    expect(geo.ribbon.count).toBe(RIBBON_COUNT)
    expect(geo.trail.count).toBe(TRAIL_COUNT)
    expect(geo.garland.count).toBe(GARLAND_COUNT)
    expect(geo.solidDecor.vertexCount).toBeGreaterThan(3000)
    expect(geo.auroraGifts.vertexCount).toBeGreaterThan(1000)
    expect(geo.bears.vertexCount).toBeGreaterThan(500)
    expect(geo.shock.count).toBe(SHOCK_RING_COUNT)
    expect(geo.snow.count).toBe(SNOW_PARTICLE_COUNT)
    expect(geo.fireworks.count).toBe(FW_TOTAL)
    expect(geo.forestVertexCount).toBeGreaterThan(300)

    for (let i = 0; i < geo.solidDecor.positions.length; i += 211) {
      expect(Number.isFinite(geo.solidDecor.positions[i]!)).toBe(true)
    }
    for (let i = 0; i < geo.auroraGifts.positions.length; i += 97) {
      expect(Number.isFinite(geo.auroraGifts.positions[i]!)).toBe(true)
    }
  })

  it('advances the full 11s opening timeline, fireworks, pause, and replay', () => {
    const state = createAuroraState()
    expect(state.showCalligraphy).toBe(false)
    expect(state.waveY).toBeLessThan(0)

    for (let i = 0; i < 300; i++) stepAuroraState(state, 0.04)
    expect(state.elapsed).toBeCloseTo(12.0, 1)
    expect(state.waveY).toBe(99)
    expect(state.treeAngle).toBeGreaterThan(0.3)
    expect(state.showCalligraphy).toBe(true)
    expect(state.fwLaunchCount).toBeGreaterThanOrEqual(1)

    const frozenT = state.elapsed
    state.paused = true
    stepAuroraState(state, 0.04)
    expect(state.elapsed).toBe(frozenT)

    replayAuroraIntro(state)
    expect(state.elapsed).toBe(0)
    expect(state.showCalligraphy).toBe(false)
    expect(state.fwLaunchCount).toBe(0)
    expect(state.paused).toBe(false)
  })

  it('handles shake bursts, aurora boost, orbit NaN guards, and tap hit-test', () => {
    const state = createAuroraState()
    expect(toggleAuroraBoost(state)).toBe(1)
    triggerAuroraShake(state, () => 0.4)
    expect(state.sparkles.length).toBe(BURST_PARTICLE_COUNT)
    expect(state.burstEnergy).toBe(1)

    applyOrbitDrag(state, 80, -400)
    const prevYaw = state.targetYaw
    const prevPitch = state.pitch
    applyOrbitDrag(state, Number.NaN, Number.NaN)
    expect(state.targetYaw).toBe(prevYaw)
    expect(state.pitch).toBe(prevPitch)

    expect(isTreeTapRegion(0.5, 0.45)).toBe(true)
    expect(isTreeTapRegion(0.04, 0.45)).toBe(false)
  })
})
