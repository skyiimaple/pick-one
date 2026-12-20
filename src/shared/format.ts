import type { Budget } from './types'

export function trimNum(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} 米`
  return `${(meters / 1000).toFixed(1)} 公里`
}

export function budgetLabel(budget: Budget): string {
  const { min, max } = budget
  if (min == null && max == null) return '不限预算'
  if (min != null && max != null) return `人均 ${trimNum(min)}–${trimNum(max)} 元`
  if (min != null) return `人均 ${trimNum(min)} 元起`
  return `人均 ${trimNum(max ?? 0)} 元以内`
}

export function confidencePercent(confidence: number): number {
  return Math.max(0, Math.min(100, Math.round(confidence * 100)))
}

export function confidenceLabel(confidence: number): string {
  if (confidence >= 0.66) return '比较有把握'
  if (confidence >= 0.33) return '还能分出高低'
  return '几家差不多'
}

export function probabilityPercent(probability: number): number {
  return Math.max(0, Math.min(100, Math.round(probability * 100)))
}
