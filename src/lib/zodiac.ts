export type ZodiacId =
  | 'rat'
  | 'ox'
  | 'tiger'
  | 'rabbit'
  | 'dragon'
  | 'snake'
  | 'horse'
  | 'goat'
  | 'monkey'
  | 'rooster'
  | 'dog'
  | 'pig'

export interface ZodiacMeta {
  id: ZodiacId
  zh: string
  greeting: string
  primaryColor: string
  accentColor: string
  cheekColor: string
}

/** Standard Chinese zodiac cycle starting at year % 12 === 4 (e.g. 2020 = rat, 2026 = horse). */
export const ZODIAC_ORDER: readonly ZodiacId[] = [
  'rat',
  'ox',
  'tiger',
  'rabbit',
  'dragon',
  'snake',
  'horse',
  'goat',
  'monkey',
  'rooster',
  'dog',
  'pig',
]

export const ZODIAC_MAP: Record<ZodiacId, ZodiacMeta> = {
  rat: {
    id: 'rat',
    zh: '鼠',
    greeting: '鼠年灵光一闪，今天选啥都顺手！',
    primaryColor: '#a8b0bc',
    accentColor: '#f7c5c8',
    cheekColor: '#ff9ca6',
  },
  ox: {
    id: 'ox',
    zh: '牛',
    greeting: '牛气满满，稳稳挑一个就好！',
    primaryColor: '#8d6448',
    accentColor: '#f1c25a',
    cheekColor: '#f4a29a',
  },
  tiger: {
    id: 'tiger',
    zh: '虎',
    greeting: '虎虎生威，别纠结啦，冲！',
    primaryColor: '#f39c38',
    accentColor: '#2d2520',
    cheekColor: '#ff9b8f',
  },
  rabbit: {
    id: 'rabbit',
    zh: '兔',
    greeting: '蹦蹦跳跳，好运悄悄来啦！',
    primaryColor: '#fff5ec',
    accentColor: '#f8a8b8',
    cheekColor: '#ff9fb0',
  },
  dragon: {
    id: 'dragon',
    zh: '龙',
    greeting: '瑞龙送福，今天顺风顺水！',
    primaryColor: '#36b58f',
    accentColor: '#f6c84c',
    cheekColor: '#ff9e8e',
  },
  snake: {
    id: 'snake',
    zh: '蛇',
    greeting: '灵蛇转运，轻松搞定小选择！',
    primaryColor: '#56c271',
    accentColor: '#e8525d',
    cheekColor: '#ff9ea8',
  },
  horse: {
    id: 'horse',
    zh: '马',
    greeting: '马到成功！今天想先挑哪个？',
    primaryColor: '#c48352',
    accentColor: '#5c341f',
    cheekColor: '#f59f95',
  },
  goat: {
    id: 'goat',
    zh: '羊',
    greeting: '洋洋得意，愿你今天暖融融～',
    primaryColor: '#fff8ec',
    accentColor: '#d9a452',
    cheekColor: '#ffb0b8',
  },
  monkey: {
    id: 'monkey',
    zh: '猴',
    greeting: '机灵一跳，纠结通通退散！',
    primaryColor: '#b87a48',
    accentColor: '#fae0be',
    cheekColor: '#ff9898',
  },
  rooster: {
    id: 'rooster',
    zh: '鸡',
    greeting: '喔喔加油，好事马上就到！',
    primaryColor: '#fff4d6',
    accentColor: '#e63c3c',
    cheekColor: '#ff9e96',
  },
  dog: {
    id: 'dog',
    zh: '狗',
    greeting: '旺旺！陪你开心选一个～',
    primaryColor: '#e2a85c',
    accentColor: '#fff4dd',
    cheekColor: '#ff9b95',
  },
  pig: {
    id: 'pig',
    zh: '猪',
    greeting: '福气满满，吃好喝好心情好！',
    primaryColor: '#f9b8c8',
    accentColor: '#f07b96',
    cheekColor: '#ff8da1',
  },
}

/** Resolve Chinese zodiac using Gregorian calendar year (switches on Jan 1). */
export function zodiacForYear(year: number): ZodiacMeta {
  const y = Number.isFinite(year) ? Math.trunc(year) : 2026
  const idx = (((y - 4) % 12) + 12) % 12
  const id = ZODIAC_ORDER[idx] ?? 'horse'
  return ZODIAC_MAP[id]
}

export function zodiacForDate(ymd: string): ZodiacMeta {
  const match = /^(\d{4})/.exec(ymd.trim())
  const year = match ? Number(match[1]) : 2026
  return zodiacForYear(year)
}
