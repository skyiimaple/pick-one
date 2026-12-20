import { shiftDate } from '../shared/food'

export const MEALS_KEY = 'eat-what:meals'

export type Meal = {
  date: string
  id: string
  name: string
}

export function parseMeals(raw: string | null): Meal[] {
  if (!raw) return []
  try {
    const data = JSON.parse(raw) as unknown
    if (!Array.isArray(data)) return []
    const meals: Meal[] = []
    for (const item of data) {
      if (!item || typeof item !== 'object') continue
      const record = item as { date?: unknown; id?: unknown; name?: unknown }
      if (typeof record.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(record.date)) continue
      if (typeof record.name !== 'string' || !record.name.trim()) continue
      meals.push({
        date: record.date,
        id: typeof record.id === 'string' ? record.id : '',
        name: record.name.trim().slice(0, 40),
      })
    }
    return meals.slice(-14)
  } catch {
    return []
  }
}

export function rememberMeal(meals: Meal[], meal: Meal): Meal[] {
  return [...meals.filter((item) => item.date !== meal.date), meal].slice(-14)
}

export function yesterdayNames(meals: Meal[], today: string): string[] {
  const yesterday = shiftDate(today, -1)
  return meals.filter((item) => item.date === yesterday).map((item) => item.name)
}

export function mealOn(meals: Meal[], date: string): Meal | null {
  return meals.find((item) => item.date === date) ?? null
}
