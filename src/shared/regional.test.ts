import { expect, it } from 'vitest'
import { diceScore, statusScore, recommendationScore } from './food'
const place = (name: string, type = '中餐厅') => ({
  id: name,
  name,
  type,
  address: '',
  distance: 300,
  cost: 20,
  rating: 4,
})
const budget = { min: 15, max: 30 }
it('links Guangxi mentions to its food without requiring a dish name', () => {
  expect(statusScore(place('柳州螺蛳粉'), '想起广西了')).toBeGreaterThan(
    statusScore(place('盖饭'), '想起广西了'),
  )
  expect(statusScore(place('桂林米粉'), '想起广西了')).toBeGreaterThan(0)
})
it('links city aliases to regional dishes', () => {
  expect(statusScore(place('肉夹馍'), '想念西安')).toBeGreaterThan(
    statusScore(place('粤式烧腊'), '想念西安'),
  )
  expect(statusScore(place('潮汕牛肉火锅'), '想念潮州')).toBeGreaterThan(0)
})
it('moderately lowers both chains in dice and recommendation', () => {
  const plain = place('家常饭')
  for (const name of ['沙县小吃', '肯德基', 'KFC']) {
    const chain = place(name)
    expect(diceScore(chain, { budget })).toBeLessThan(diceScore(plain, { budget }))
    expect(recommendationScore(chain, { budget, date: '2026-10-20', avoidNames: [] })).toBeLessThan(
      recommendationScore(plain, { budget, date: '2026-10-20', avoidNames: [] }),
    )
  }
})
it('explicitly craving KFC still overcomes its default reduction', () => {
  expect(diceScore(place('肯德基'), { budget, mood: '今天想吃肯德基' })).toBeGreaterThan(
    diceScore(place('盖饭'), { budget, mood: '今天想吃肯德基' }),
  )
})
