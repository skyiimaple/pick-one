import { HOME_CARD_REGISTRY, resolveHomeCards, type HomeCardId, type HomeCardItem } from './card-registry'
import { RED_GREEN_EGG_KEY } from './redgreen-tree'
import { zodiacForDate, zodiacForYear, type ZodiacMeta } from './zodiac'

export const HOME_CONFIG_API_PATH = '/api/v1/miniapp/pick-one/config'
export const HOME_CONFIG_CACHE_KEY = 'pickone_home_config_v1'
export const DEV_SKIN_OVERRIDE_KEY = 'pickone_dev_skin_override_v1'
export const EGG_UNLOCK_KEY_PREFIX = 'pickone_egg_unlocked_'

export type SkinId = 'default' | 'winter-snow' | 'new-year'
export type PetKind = 'zodiac' | 'snowman' | 'lantern'

export interface SkinSchedule {
  mode: 'annual' | 'range'
  /** MM-DD for annual, YYYY-MM-DD for range */
  start: string
  /** MM-DD for annual, YYYY-MM-DD for range */
  end: string
}

export interface EasterEggConfig {
  id: string
  unlockCard: string
  triggerTaps: number
  windowMs: number
  hintText: string
  tapText: string
  unlockText: string
  unlockedTapText: string
}

export interface SkinConfig {
  id: SkinId
  schedule?: SkinSchedule | null
  pet: PetKind
  petYearOverride?: number | null
  cards: string[]
  easterEgg?: EasterEggConfig | null
}

export interface HomeRemoteConfig {
  defaultSkin: SkinId
  forceSkin?: SkinId | null
  skins: SkinConfig[]
}

export interface ResolvedHomeSkin {
  skinId: SkinId
  pet: PetKind
  zodiac: ZodiacMeta
  cards: HomeCardItem[]
  easterEgg: EasterEggConfig | null
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem?: (key: string) => void
}

const VALID_SKIN_IDS = new Set<string>(['default', 'winter-snow', 'new-year'])
const VALID_PET_KINDS = new Set<string>(['zodiac', 'snowman', 'lantern'])

export const LOCKED_SKIN_PETS: Partial<Record<SkinId, PetKind>> = {
  'winter-snow': 'snowman',
  'new-year': 'lantern',
}

export const DEFAULT_WINTER_EGG: EasterEggConfig = {
  id: 'redgreen-winter',
  unlockCard: 'redgreen',
  triggerTaps: 3,
  windowMs: 2200,
  hintText: '连续点击有彩蛋哦',
  tapText: '圣诞节快乐呀！',
  unlockText: '彩蛋解锁！新卡片已出现 🎄🔥',
  unlockedTapText: '彩蛋卡片已经亮出来啦，快点进去嗨！🎄',
}

export const DEFAULT_NEWYEAR_EGG: EasterEggConfig = {
  id: 'time-capsule-2027',
  unlockCard: 'time-capsule',
  triggerTaps: 3,
  windowMs: 2200,
  hintText: '轻点 3 下小灯笼有纪念彩蛋',
  tapText: '元旦快乐！',
  unlockText: '时光船票已启封！快去写给 2027 年底的自己',
  unlockedTapText: '你的 2026→2027 时光船票已就绪，去盖章吧！',
}

export const DEFAULT_HOME_CONFIG: HomeRemoteConfig = {
  defaultSkin: 'default',
  forceSkin: null,
  skins: [
    {
      id: 'default',
      schedule: null,
      pet: 'zodiac',
      petYearOverride: null,
      cards: ['eat', 'verdict'],
      easterEgg: null,
    },
    {
      id: 'winter-snow',
      schedule: {
        mode: 'annual',
        start: '12-12',
        end: '12-27',
      },
      pet: 'snowman',
      petYearOverride: null,
      cards: ['christmas', 'eat', 'verdict'],
      easterEgg: { ...DEFAULT_WINTER_EGG },
    },
    {
      id: 'new-year',
      schedule: {
        mode: 'annual',
        start: '12-28',
        end: '01-05',
      },
      pet: 'lantern',
      petYearOverride: null,
      cards: ['countdown', 'newyear-wish', 'newyear-bingo', 'eat', 'verdict'],
      easterEgg: { ...DEFAULT_NEWYEAR_EGG },
    },
  ],
}

function isValidSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && VALID_SKIN_IDS.has(value)
}

function isValidPetKind(value: unknown): value is PetKind {
  return typeof value === 'string' && VALID_PET_KINDS.has(value)
}

function isValidMMDD(value: unknown): value is string {
  return typeof value === 'string' && /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)
}

function isValidYMD(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)
  )
}

function sanitizeSchedule(raw: unknown): SkinSchedule | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as { mode?: unknown; start?: unknown; end?: unknown }
  if (s.mode === 'annual' && isValidMMDD(s.start) && isValidMMDD(s.end)) {
    return { mode: 'annual', start: s.start, end: s.end }
  }
  if (s.mode === 'range' && isValidYMD(s.start) && isValidYMD(s.end) && s.start <= s.end) {
    return { mode: 'range', start: s.start, end: s.end }
  }
  return null
}

function sanitizeEasterEgg(raw: unknown): EasterEggConfig | null {
  if (!raw || typeof raw !== 'object') return null
  const e = raw as Record<string, unknown>
  if (typeof e.id !== 'string' || !e.id.trim()) return null
  if (typeof e.unlockCard !== 'string' || !(e.unlockCard in HOME_CARD_REGISTRY)) return null
  const triggerTaps =
    typeof e.triggerTaps === 'number' && Number.isFinite(e.triggerTaps)
      ? Math.max(1, Math.min(20, Math.round(e.triggerTaps)))
      : 3
  const windowMs =
    typeof e.windowMs === 'number' && Number.isFinite(e.windowMs)
      ? Math.max(600, Math.min(10000, Math.round(e.windowMs)))
      : 2200
  return {
    id: e.id.trim(),
    unlockCard: e.unlockCard,
    triggerTaps,
    windowMs,
    hintText: typeof e.hintText === 'string' ? e.hintText.trim() : '',
    tapText: typeof e.tapText === 'string' && e.tapText.trim() ? e.tapText.trim() : '彩蛋就在附近哦！',
    unlockText:
      typeof e.unlockText === 'string' && e.unlockText.trim()
        ? e.unlockText.trim()
        : '彩蛋解锁！新卡片已出现',
    unlockedTapText:
      typeof e.unlockedTapText === 'string' && e.unlockedTapText.trim()
        ? e.unlockedTapText.trim()
        : '彩蛋卡片已经亮出来啦，快点进去看看！',
  }
}

function sanitizeSkin(raw: unknown): SkinConfig | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Record<string, unknown>
  if (!isValidSkinId(s.id)) return null
  const fallback = DEFAULT_HOME_CONFIG.skins.find((item) => item.id === s.id)!
  const lockedPet = LOCKED_SKIN_PETS[s.id]
  const pet: PetKind = lockedPet ?? (isValidPetKind(s.pet) ? s.pet : fallback.pet)
  const petYearOverride =
    pet === 'zodiac' &&
    typeof s.petYearOverride === 'number' &&
    Number.isInteger(s.petYearOverride) &&
    s.petYearOverride >= 1900 &&
    s.petYearOverride <= 2200
      ? s.petYearOverride
      : null
  const cards = Array.isArray(s.cards)
    ? s.cards.filter((id): id is string => typeof id === 'string')
    : [...fallback.cards]
  const resolvedCards = resolveHomeCards(cards)
  const finalCards = resolvedCards.length > 0 ? resolvedCards.map((c) => c.key) : [...fallback.cards]
  const schedule =
    s.schedule === undefined ? fallback.schedule ?? null : sanitizeSchedule(s.schedule)
  const easterEgg =
    s.easterEgg === undefined ? fallback.easterEgg ?? null : sanitizeEasterEgg(s.easterEgg)
  return {
    id: s.id,
    schedule,
    pet,
    petYearOverride,
    cards: finalCards,
    easterEgg,
  }
}

/** Validate and normalize remote API config, safely falling back to defaults for invalid fields. */
export function sanitizeHomeConfig(raw: unknown): HomeRemoteConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_HOME_CONFIG
  const obj = raw as Record<string, unknown>
  const defaultSkin: SkinId = isValidSkinId(obj.defaultSkin)
    ? obj.defaultSkin
    : DEFAULT_HOME_CONFIG.defaultSkin
  const forceSkin: SkinId | null = isValidSkinId(obj.forceSkin) ? obj.forceSkin : null

  const byId = new Map<SkinId, SkinConfig>()
  for (const fallback of DEFAULT_HOME_CONFIG.skins) {
    byId.set(fallback.id, fallback)
  }
  if (Array.isArray(obj.skins)) {
    for (const item of obj.skins) {
      const cleaned = sanitizeSkin(item)
      if (cleaned) byId.set(cleaned.id, cleaned)
    }
  }

  return {
    defaultSkin,
    forceSkin,
    skins: [...byId.values()],
  }
}

/** Return whether YYYY-MM-DD falls within an annual (supports cross-year) or fixed date schedule. */
export function isDateInSchedule(ymd: string, schedule?: SkinSchedule | null): boolean {
  if (!schedule || !isValidYMD(ymd)) return false
  if (schedule.mode === 'range') {
    return ymd >= schedule.start && ymd <= schedule.end
  }
  const mmdd = ymd.slice(5, 10)
  if (schedule.start <= schedule.end) {
    return mmdd >= schedule.start && mmdd <= schedule.end
  }
  // Cross-year annual window, e.g. 12-20 ~ 01-05
  return mmdd >= schedule.start || mmdd <= schedule.end
}

/** Resolve active skin using priority: forceSkin > matching schedule > defaultSkin > 'default'. */
export function resolveActiveSkin(config: HomeRemoteConfig, ymd: string): ResolvedHomeSkin {
  const byId = new Map<SkinId, SkinConfig>(config.skins.map((s) => [s.id, s]))
  let chosen: SkinConfig | undefined

  if (config.forceSkin && byId.has(config.forceSkin)) {
    chosen = byId.get(config.forceSkin)
  }
  if (!chosen) {
    chosen = config.skins.find((skin) => isDateInSchedule(ymd, skin.schedule))
  }
  if (!chosen) {
    chosen =
      byId.get(config.defaultSkin) ??
      byId.get('default') ??
      DEFAULT_HOME_CONFIG.skins[0]!
  }

  const zodiac =
    typeof chosen.petYearOverride === 'number'
      ? zodiacForYear(chosen.petYearOverride)
      : zodiacForDate(ymd)

  return {
    skinId: chosen.id,
    pet: chosen.pet,
    zodiac,
    cards: resolveHomeCards(chosen.cards),
    easterEgg: chosen.easterEgg ?? null,
  }
}

export function loadCachedHomeConfig(storage: Pick<StorageLike, 'getItem'>): HomeRemoteConfig {
  try {
    const raw = storage.getItem(HOME_CONFIG_CACHE_KEY)
    if (!raw) return DEFAULT_HOME_CONFIG
    return sanitizeHomeConfig(JSON.parse(raw))
  } catch {
    return DEFAULT_HOME_CONFIG
  }
}

export function saveCachedHomeConfig(
  storage: Pick<StorageLike, 'setItem'>,
  config: HomeRemoteConfig,
): void {
  try {
    storage.setItem(HOME_CONFIG_CACHE_KEY, JSON.stringify(config))
  } catch {
    /* Caching is best-effort. */
  }
}

export function loadDevSkinOverride(storage: Pick<StorageLike, 'getItem'>): SkinId | null {
  try {
    const raw = storage.getItem(DEV_SKIN_OVERRIDE_KEY)
    return isValidSkinId(raw) ? raw : null
  } catch {
    return null
  }
}

export function saveDevSkinOverride(
  storage: Pick<StorageLike, 'setItem' | 'removeItem'>,
  skinId: SkinId | null,
): void {
  try {
    if (skinId === null) {
      if (typeof storage.removeItem === 'function') {
        storage.removeItem(DEV_SKIN_OVERRIDE_KEY)
      } else {
        storage.setItem(DEV_SKIN_OVERRIDE_KEY, '')
      }
      return
    }
    storage.setItem(DEV_SKIN_OVERRIDE_KEY, skinId)
  } catch {
    /* Best-effort dev override persistence. */
  }
}

export function resolveSkinWithLocalOverride(
  config: HomeRemoteConfig,
  ymd: string,
  localOverride: SkinId | null,
): ResolvedHomeSkin {
  if (localOverride) {
    return resolveActiveSkin({ ...config, forceSkin: localOverride }, ymd)
  }
  return resolveActiveSkin(config, ymd)
}

export function getEggUnlockStorageKey(egg: EasterEggConfig): string {
  return `${EGG_UNLOCK_KEY_PREFIX}${egg.id}`
}

export function isEasterEggUnlocked(
  storage: Pick<StorageLike, 'getItem'>,
  egg: EasterEggConfig | null,
): boolean {
  if (!egg) return false
  try {
    if (storage.getItem(getEggUnlockStorageKey(egg)) === '1') return true
    if (egg.unlockCard === 'redgreen' && storage.getItem(RED_GREEN_EGG_KEY) === '1') return true
    return false
  } catch {
    return false
  }
}

export function unlockEasterEgg(
  storage: Pick<StorageLike, 'setItem'>,
  egg: EasterEggConfig,
): void {
  try {
    storage.setItem(getEggUnlockStorageKey(egg), '1')
    if (egg.unlockCard === 'redgreen') {
      storage.setItem(RED_GREEN_EGG_KEY, '1')
    }
  } catch {
    /* Non-fatal if storage is unavailable. */
  }
}

export function getHomeCardById(id: string): HomeCardItem | null {
  return id in HOME_CARD_REGISTRY ? HOME_CARD_REGISTRY[id as HomeCardId] : null
}
