import { SKILLS_CATALOG, type SkillKey } from './navigation'
import { RED_GREEN_EGG_CARD } from './redgreen-tree'
import { TIME_CAPSULE_EGG_CARD } from './time-capsule'

export type HomeCardId = SkillKey | 'redgreen' | 'time-capsule'

export interface HomeCardItem {
  key: HomeCardId
  title: string
  subtitle: string
  badge: string
  tag?: string
  accent:
    | 'aurora'
    | 'ember'
    | 'amber'
    | 'blue'
    | 'redgreen'
    | 'gold'
    | 'crimson'
    | 'vermilion'
    | 'capsule'
  url: string
}

const registry: Record<HomeCardId, HomeCardItem> = {
  christmas: SKILLS_CATALOG.find((item) => item.key === 'christmas')!,
  hearth: SKILLS_CATALOG.find((item) => item.key === 'hearth')!,
  countdown: SKILLS_CATALOG.find((item) => item.key === 'countdown')!,
  'newyear-wish': SKILLS_CATALOG.find((item) => item.key === 'newyear-wish')!,
  'newyear-bingo': SKILLS_CATALOG.find((item) => item.key === 'newyear-bingo')!,
  eat: SKILLS_CATALOG.find((item) => item.key === 'eat')!,
  verdict: SKILLS_CATALOG.find((item) => item.key === 'verdict')!,
  redgreen: RED_GREEN_EGG_CARD,
  'time-capsule': TIME_CAPSULE_EGG_CARD,
}

export const HOME_CARD_REGISTRY: Readonly<Record<HomeCardId, HomeCardItem>> = registry

/** Resolve ordered card list from remote IDs, deduplicating and ignoring unknown IDs. */
export function resolveHomeCards(ids: readonly string[]): HomeCardItem[] {
  const seen = new Set<string>()
  const out: HomeCardItem[] = []
  for (const id of ids) {
    if (seen.has(id)) continue
    if (id in HOME_CARD_REGISTRY) {
      seen.add(id)
      out.push(HOME_CARD_REGISTRY[id as HomeCardId])
    }
  }
  return out
}
