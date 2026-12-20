import { describe, expect, it } from 'vitest'
import { mealOn, parseMeals, rememberMeal, yesterdayNames } from './meals.ts'

describe('meals', () => {
  it('remembers today’s choice and names yesterday for the penalty', () => {
    const saved = rememberMeal([], { date: '2026-10-21', id: 'kfc', name: '肯德基' })
    const next = rememberMeal(saved, { date: '2026-10-22', id: 'lm', name: '老马兰州拉面' })
    expect(mealOn(next, '2026-10-22')?.name).toBe('老马兰州拉面')
    expect(yesterdayNames(next, '2026-10-22')).toEqual(['肯德基'])
    expect(parseMeals(JSON.stringify(next))).toEqual(next)
    expect(parseMeals('nope')).toEqual([])
  })
})
