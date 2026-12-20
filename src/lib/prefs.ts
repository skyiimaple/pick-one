export const PREFS_KEY = 'eat-what:prefs'

export const STATUS_TAGS = ['想吃暖的', '清淡', '重口', '赶时间', '可多走'] as const

export type StatusTag = (typeof STATUS_TAGS)[number]

export type VoterChoice = 'laya' | 'jev'

export type Prefs = {
  address: string
  min: string
  max: string
  mood: string
  tags: StatusTag[]
  voter: VoterChoice
}

export const DEFAULT_ADDRESS = ''

export const DEFAULT_PREFS: Prefs = {
  address: DEFAULT_ADDRESS,
  min: '15',
  max: '30',
  mood: '',
  tags: [],
  voter: 'laya',
}

export function todayLine(prefs: Pick<Prefs, 'mood' | 'tags'>): string {
  const mood = prefs.mood.trim()
  const tags = prefs.tags.filter((tag) => !mood.includes(tag))
  if (mood && tags.length > 0) return `${mood} ${tags.join('、')}`
  return mood || prefs.tags.join('、')
}

export function parsePrefs(raw: string | null): Prefs | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as {
      address?: unknown
      min?: unknown
      max?: unknown
      mood?: unknown
      tags?: unknown
      voter?: unknown
    }
    if (!data || typeof data !== 'object') return null
    const legacyDefault = !('mood' in data) && data.min === '15' && data.max === '20'
    return {
      address: typeof data.address === 'string' ? data.address : '',
      min: typeof data.min === 'string' ? (legacyDefault ? '15' : data.min) : '',
      max: typeof data.max === 'string' ? (legacyDefault ? '30' : data.max) : '',
      mood: typeof data.mood === 'string' ? data.mood : '',
      tags: readTags(data.tags),
      voter: data.voter === 'jev' ? 'jev' : 'laya',
    }
  } catch {
    return null
  }
}

export function serializePrefs(prefs: Prefs): string {
  return JSON.stringify({
    address: prefs.address,
    min: prefs.min,
    max: prefs.max,
    mood: prefs.mood,
    tags: prefs.tags,
    voter: prefs.voter,
  })
}

function readTags(value: unknown): StatusTag[] {
  if (!Array.isArray(value)) return []
  const known = new Set<string>(STATUS_TAGS)
  const picked: StatusTag[] = []
  for (const item of value) {
    if (typeof item === 'string' && known.has(item) && !picked.includes(item as StatusTag)) {
      picked.push(item as StatusTag)
    }
  }
  return picked
}
