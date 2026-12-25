export type SkillKey = 'christmas' | 'eat' | 'verdict'

export interface SkillItem {
  key: SkillKey
  title: string
  subtitle: string
  badge: string
  tag?: string
  accent: 'aurora' | 'amber' | 'blue'
  url: string
}

export const PAGE_URLS = {
  christmas: '/pages/christmas/index',
  skills: '/pages/skills/index',
  eat: '/pages/index/index',
  verdict: '/pages/verdict/index',
} as const

/** Add future cards here to automatically tile in the 2-column grid. */
export const SKILLS_CATALOG: readonly SkillItem[] = [
  {
    key: 'christmas',
    title: '圣诞树',
    subtitle: '冬夜极光 · 摇圣诞小签',
    badge: 'XMAS',
    tag: '节日',
    accent: 'aurora',
    url: PAGE_URLS.christmas,
  },
  {
    key: 'eat',
    title: '今天吃啥',
    subtitle: '摇色子 · 选附近餐馆',
    badge: 'EAT',
    accent: 'amber',
    url: PAGE_URLS.eat,
  },
  {
    key: 'verdict',
    title: '抛硬币',
    subtitle: '0 / 1 · 抛币或转盘',
    badge: '0 / 1',
    accent: 'blue',
    url: PAGE_URLS.verdict,
  },
] as const

export function preferredSkillKey(stats: {
  enabled: boolean
  eat: number
  verdict: number
}): 'eat' | 'verdict' | null {
  if (!stats.enabled) return null
  if (stats.eat > stats.verdict) return 'eat'
  if (stats.verdict > stats.eat) return 'verdict'
  return null
}
