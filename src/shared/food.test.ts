import { describe, expect, it } from 'vitest'
import {
  dayBuff,
  diceScore,
  isDrinkPlace,
  matchesBuff,
  pickWeightedIndex,
  rankPlaces,
  recommendationScore,
  shiftDate,
  statusScore,
  walkLimitMeters,
} from './food'
import type { Restaurant } from './types'

function place(name: string, type: string, cost: number | null = 20): Restaurant {
  return { id: name, name, address: '', distance: 300, type, cost, rating: 4 }
}

const budget = { min: 15, max: 30 }

describe('drinks', () => {
  it('drops coffee, milk tea, and Starbucks, and keeps meals', () => {
    expect(isDrinkPlace('星巴克', '咖啡厅')).toBe(true)
    expect(isDrinkPlace('瑞幸咖啡', '饮品')).toBe(true)
    expect(isDrinkPlace('蜜雪冰城', '冷饮店')).toBe(true)
    expect(isDrinkPlace('霸王茶姬', '茶饮')).toBe(true)
    expect(isDrinkPlace('CoCo都可(天河智慧城店)', '甜品店')).toBe(true)
    expect(isDrinkPlace('手作糖水铺', '甜品店')).toBe(true)
    expect(isDrinkPlace('CITYEVER城也', '甜品店')).toBe(true)
    expect(isDrinkPlace('Breaker', '冷饮店')).toBe(true)
    expect(isDrinkPlace('茶餐厅', '港式茶餐厅')).toBe(false)
    expect(isDrinkPlace('老马兰州拉面', '面馆')).toBe(false)
    expect(isDrinkPlace('原麦山丘', '糕饼店')).toBe(false)
  })
})

describe('stated walking distance', () => {
  it('reads an explicit nearby limit and drops places beyond it', () => {
    expect(walkLimitMeters('就在200米内')).toBe(200)
    expect(walkLimitMeters('200米以内，想吃面')).toBe(200)
    expect(walkLimitMeters('不超过1公里')).toBe(1000)
    expect(walkLimitMeters('有点累')).toBeNull()
    expect(walkLimitMeters('这家在200米外')).toBeNull()
    const near = place('社区面馆', '面馆', 18)
    near.distance = 180
    const far = place('江边火锅', '火锅', 80)
    far.distance = 560
    const unknown = place('无名小炒', '小炒', 20)
    unknown.distance = null
    const ranked = rankPlaces([far, unknown, near], {
      date: '2026-10-20',
      avoidNames: [],
      budget,
      mood: '就在200米内',
    })
    expect(ranked.map((item) => item.name)).toEqual(['社区面馆'])
  })
})

describe('daily buff', () => {
  it('raises KFC on Thursday, a feast on Friday, and lowers yesterday’s place', () => {
    expect(dayBuff('2026-10-22').label).toBe('疯狂星期四')
    expect(dayBuff('2026-10-23').label).toBe('快乐周五')
    expect(shiftDate('2026-10-22', -1)).toBe('2026-10-21')
    const kfc = place('肯德基', '快餐厅', 32)
    const noodles = place('牛肉面', '面馆', 18)
    const hotpot = place('巷口火锅', '火锅', 98)
    const thursday = { date: '2026-10-22', avoidNames: [], budget }
    expect(matchesBuff(kfc, thursday.date)).toBe(true)
    expect(recommendationScore(kfc, thursday)).toBeGreaterThan(
      recommendationScore(noodles, thursday),
    )
    const friday = { date: '2026-10-23', avoidNames: [], budget }
    expect(recommendationScore(hotpot, friday)).toBeGreaterThan(
      recommendationScore(noodles, friday),
    )
    const again = { date: '2026-10-23', avoidNames: ['巷口火锅'], budget }
    expect(recommendationScore(hotpot, again)).toBeLessThan(recommendationScore(hotpot, friday))
    const monday = { date: '2026-10-19', avoidNames: [], budget, mood: '回广西，想吃热乎的螺蛳粉' }
    const snail = place('阿六卤味螺蛳粉', '粉', 16)
    const dumpling = place('东北饺子馆', '饺子', 22)
    expect(statusScore(snail, monday.mood)).toBeGreaterThan(0)
    expect(statusScore(dumpling, monday.mood)).toBeLessThan(0)
    expect(recommendationScore(snail, monday)).toBeGreaterThan(
      recommendationScore(dumpling, monday),
    )
    const pricey = place('贵的烧烤', '烧烤', 88)
    const cheap = place('清汤面', '面馆', 18)
    expect(diceScore(cheap, { budget, mood: '想吃热乎的面' })).toBeGreaterThan(
      diceScore(pricey, { budget, mood: '想吃热乎的面' }),
    )
    const weights = [1, 9]
    expect(pickWeightedIndex(weights, -1, () => 0.95)).toBe(1)
  })
})
