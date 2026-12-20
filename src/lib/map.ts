import type { Restaurant } from '../shared/types'

const COORDINATE = /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/

export function mapUrl(place: Pick<Restaurant, 'name' | 'address' | 'location'>): string {
  const name = place.name.trim()
  const position = place.location && COORDINATE.test(place.location) ? place.location : ''
  if (position) {
    const url = new URL('https://uri.amap.com/marker')
    url.searchParams.set('position', position)
    url.searchParams.set('name', name)
    url.searchParams.set('src', 'eat-what')
    url.searchParams.set('coordinate', 'gaode')
    url.searchParams.set('callnative', '1')
    return url.toString()
  }
  const url = new URL('https://uri.amap.com/search')
  const keyword = [name, place.address.trim()].filter(Boolean).join(' ')
  url.searchParams.set('keyword', keyword)
  url.searchParams.set('src', 'eat-what')
  url.searchParams.set('callnative', '1')
  return url.toString()
}
