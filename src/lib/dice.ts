import type { Restaurant } from '../shared/types'
import { formatDistance, trimNum } from '../shared/format'

export const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'] as const

export function pickIndex(length: number, avoid = -1, random: () => number = Math.random): number {
  if (length <= 1) return 0
  let index = Math.floor(random() * length)
  if (index < 0) index = 0
  if (index >= length) index = length - 1
  if (index !== avoid) return index
  const shift = 1 + Math.floor(random() * (length - 1))
  return (index + shift) % length
}

export function diceMeta(place: Restaurant): string {
  const bits = [
    '状态和价格',
    place.distance != null ? formatDistance(place.distance) : '',
    place.cost != null ? `¥${trimNum(place.cost)}` : '人均未知',
    '可再掷',
  ].filter(Boolean)
  return bits.join(' · ')
}

export function diceBlurb(name: string, mood: string): string {
  const state = mood ? `今天的状态是「${mood}」。` : ''
  const heat = /暖|热|汤/.test(mood) ? `${name}也算一份热乎。` : ''
  return `骰子落在「${name}」。${state}${heat}不喜欢就再掷一次。`
}
