import { expect, it } from 'vitest'
import { rankPlaces } from './food'
const place = (name: string, type: string) => ({
  id: name,
  name,
  type,
  address: '',
  distance: 300,
  cost: 20,
  rating: 4,
})
it('today mood takes priority over repeated long-term preferences', () => {
  const warm = place('清汤面', '面馆')
  const grill = place('烧烤', '烧烤')
  const ranked = rankPlaces([grill, warm], {
    date: '2026-10-20',
    budget: { min: 15, max: 30 },
    avoidNames: [],
    mood: '今天想吃暖的',
    taste: Array(30).fill('喜欢烧烤').join('\n'),
  })
  expect(ranked[0]).toEqual(warm)
})
