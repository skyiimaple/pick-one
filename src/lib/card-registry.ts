import { SKILLS_CATALOG, type SkillKey } from './navigation'
import { RED_GREEN_EGG_CARD } from './redgreen-tree'

export type HomeCardId = SkillKey | 'redgreen'

export interface HomeCardItem {
  key: HomeCardId
  title: string
  subtitle: string
  badge: string
  tag?: string
  accent: 'aurora' | 'amber' | 'blue' | 'redgreen'
  url: string
}

const registry: Record<HomeCardId, HomeCardItem> = {
  christmas: SKILLS_CATALOG.find((item) => item.key === 'christmas')!,
  eat: SKILLS_CATALOG.find((item) => item.key === 'eat')!,
  verdict: SKILLS_CATALOG.find((item) => item.key === 'verdict')!,
  redgreen: RED_GREEN_EGG_CARD,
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
