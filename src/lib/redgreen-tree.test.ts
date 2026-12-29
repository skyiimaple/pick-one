import { describe, expect, it } from 'vitest'
import {
  RED_GREEN_EGG_CARD,
  RED_GREEN_EGG_KEY,
  createRedGreenState,
  drawRedGreenSlip,
  isRedGreenEggUnlocked,
  stepRedGreenState,
  toggleRedGreenTurbo,
  triggerRedGreenParty,
  unlockRedGreenEgg,
} from './redgreen-tree'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
}

describe('redgreen-tree', () => {
  it('persists unlock state and exposes the 4th card metadata', () => {
    const store = memoryStorage()
    expect(isRedGreenEggUnlocked(store)).toBe(false)
    unlockRedGreenEgg(store)
    expect(store.getItem(RED_GREEN_EGG_KEY)).toBe('1')
    expect(isRedGreenEggUnlocked(store)).toBe(true)
    expect(RED_GREEN_EGG_CARD.key).toBe('redgreen')
    expect(RED_GREEN_EGG_CARD.url).toBe('/subpackages/christmas/redgreen/index')
  })

  it('draws hilarious slips without repeating the previous slip immediately', () => {
    const first = drawRedGreenSlip(null, () => 0.1)
    const second = drawRedGreenSlip(first.id, () => 0.1)
    expect(second.id).not.toBe(first.id)
    expect(first.title.length).toBeGreaterThan(0)
    expect(second.body.length).toBeGreaterThan(0)
  })

  it('steps animations, triggers party bursts/barrages, and toggles turbo', () => {
    const state = createRedGreenState(375, 667, () => 0.5)
    expect(state.turbo).toBe(false)
    expect(toggleRedGreenTurbo(state)).toBe(true)
    const initialBarrages = state.barrages.length
    triggerRedGreenParty(state, 375, 667, () => 0.5)
    expect(state.bounceEnergy).toBe(1)
    expect(state.bursts.length).toBe(28)
    expect(state.barrages.length).toBeGreaterThan(initialBarrages)
    stepRedGreenState(state, 0.04, 375, 667, () => 0.5)
    expect(state.elapsed).toBeGreaterThan(0)
  })
})
