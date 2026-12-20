import { describe, expect, it } from 'vitest'
import { mapUrl } from './map.ts'

describe('mapUrl', () => {
  it('pins a shop when the coordinate is known', () => {
    const url = new URL(mapUrl({ name: '鸿运楼', address: '高科路', location: '113.40,23.16' }))
    expect(url.origin + url.pathname).toBe('https://uri.amap.com/marker')
    expect(url.searchParams.get('position')).toBe('113.40,23.16')
    expect(url.searchParams.get('name')).toBe('鸿运楼')
    expect(url.searchParams.get('coordinate')).toBe('gaode')
  })

  it('searches by name when there is no coordinate', () => {
    const url = new URL(mapUrl({ name: '老马兰州拉面', address: '示范路 12 号', location: null }))
    expect(url.origin + url.pathname).toBe('https://uri.amap.com/search')
    expect(url.searchParams.get('keyword')).toBe('老马兰州拉面 示范路 12 号')
  })
})
