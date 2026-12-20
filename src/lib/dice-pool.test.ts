import { expect, it } from 'vitest'
import { dicePool } from './dice-pool'
const place = (name: string, type = '中餐厅') => ({
  id: name,
  name,
  type,
  address: '路1号',
  distance: 100,
  cost: 20,
  rating: null,
})
it('restricts an explicit craving to matching places', () => {
  const snail = place('柳州螺蛳粉')
  expect(dicePool([place('肯德基'), snail], '想吃螺蛳粉').places).toEqual([snail])
})
it('reports missing craving rather than silently choosing unrelated food', () => {
  const result = dicePool([place('肯德基')], '想吃螺蛳粉')
  expect(result.places).toEqual([])
  expect(result.missing).toContain('螺蛳粉')
})
it('does not turn a negative preference into a craving', () => {
  const rice = place('盖浇饭')
  expect(dicePool([place('螺蛳粉'), rice], '不想吃螺蛳粉').places).toEqual([rice])
})
it('drops places beyond a stated walking distance', () => {
  const near = place('社区面馆')
  const far = { ...place('江边火锅', '火锅'), distance: 560 }
  expect(dicePool([far, near], '200米内').places).toEqual([near])
  expect(dicePool([far], '200米内').places).toEqual([])
})
it('retains the pool for general mood and removes explicit exclusions', () => {
  const rice = place('盖浇饭')
  expect(dicePool([place('肯德基'), rice], '有点累，不吃肯德基').places).toEqual([rice])
})
