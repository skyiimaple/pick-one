import { describe, expect, it } from 'vitest'
import {
  budgetLabel,
  confidenceLabel,
  confidencePercent,
  formatDistance,
  trimNum,
} from './format'

describe('format', () => {
  it('formats money, distance, budget, and confidence', () => {
    expect(trimNum(18)).toBe('18')
    expect(trimNum(18.5)).toBe('18.5')
    expect(formatDistance(180)).toBe('180 米')
    expect(formatDistance(1600)).toBe('1.6 公里')
    expect(budgetLabel({ min: null, max: null })).toBe('不限预算')
    expect(budgetLabel({ min: 15, max: 20 })).toBe('人均 15–20 元')
    expect(budgetLabel({ min: 15, max: null })).toBe('人均 15 元起')
    expect(budgetLabel({ min: null, max: 20 })).toBe('人均 20 元以内')
    expect(confidencePercent(0.78)).toBe(78)
    expect(confidencePercent(1.4)).toBe(100)
    expect(confidenceLabel(0.8)).toBe('比较有把握')
    expect(confidenceLabel(0.4)).toBe('还能分出高低')
    expect(confidenceLabel(0.1)).toBe('几家差不多')
  })
})
