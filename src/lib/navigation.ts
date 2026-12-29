export type SkillKey =
  | 'christmas'
  | 'hearth'
  | 'eat'
  | 'verdict'
  | 'countdown'
  | 'newyear-wish'
  | 'newyear-bingo'

export interface SkillItem {
  key: SkillKey
  title: string
  subtitle: string
  badge: string
  tag?: string
  accent: 'aurora' | 'ember' | 'amber' | 'blue' | 'gold' | 'crimson' | 'vermilion'
  url: string
}

export const PAGE_URLS = {
  christmas: '/subpackages/christmas/aurora/index',
  hearth: '/subpackages/hearth/index/index',
  countdown: '/subpackages/newyear/countdown/index',
  'newyear-wish': '/subpackages/newyear/wish/index',
  'newyear-bingo': '/subpackages/newyear/bingo/index',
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
    key: 'hearth',
    title: '重力壁炉',
    subtitle: '五套手绘壁炉 · 反重力柴火',
    badge: 'HEARTH',
    tag: '冬夜',
    accent: 'ember',
    url: PAGE_URLS.hearth,
  },
  {
    key: 'countdown',
    title: '跨年翻页钟',
    subtitle: '全屏翻页 · 零点烟花盛典',
    badge: '2027',
    tag: '元旦',
    accent: 'gold',
    url: PAGE_URLS.countdown,
  },
  {
    key: 'newyear-wish',
    title: '年度第一签',
    subtitle: '长按火漆 · 揭启年度一字',
    badge: 'WISH',
    tag: '元旦',
    accent: 'crimson',
    url: PAGE_URLS['newyear-wish'],
  },
  {
    key: 'newyear-bingo',
    title: '新年九宫格',
    subtitle: '随机心愿 · 锁格全年打卡',
    badge: 'BINGO',
    tag: '活动',
    accent: 'vermilion',
    url: PAGE_URLS['newyear-bingo'],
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
