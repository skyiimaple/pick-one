import { CRAVINGS, withinWalkLimit } from '../shared/food'
import type { Restaurant } from '../shared/types'

/** Explicit dishes constrain the draw; broad moods remain weighted by diceScore. */
export function dicePool(places: Restaurant[], mood: string) {
  const bounded = withinWalkLimit(places, mood)
  const exclusions = [...mood.matchAll(/(?:不想吃|不吃|不要|别吃)([^，。,、；;\s]{1,12})/g)].map(
    (match) => match[1]!,
  )
  const positive = mood.replace(/(?:不想吃|不吃|不要|别吃)[^，。,、；;\s]{1,12}/g, '')
  const allowed = bounded.filter(
    (place) => !exclusions.some((word) => `${place.name}${place.type}`.includes(word)),
  )
  const cravings = CRAVINGS.filter((item) => positive.includes(item.needle))
  const labels = cravings
    .filter(
      (item) =>
        !cravings.some(
          (other) => other.needle !== item.needle && other.needle.includes(item.needle),
        ),
    )
    .map((item) => item.needle)
  if (!cravings.length) return { places: allowed, fallback: allowed, missing: '' }
  const matches = allowed.filter((place) =>
    cravings.some((item) => item.hit.test(`${place.name}${place.type}`)),
  )
  return { places: matches, fallback: allowed, missing: matches.length ? '' : labels.join('、') }
}
