import { SHANGHAI_OFFSET_MS } from './countdown'
import { readStats } from './decision-stats'

export const TIME_CAPSULE_STORAGE_KEY = 'pickone_time_capsule_2027_v1'

export const TIME_CAPSULE_EGG_CARD = {
  key: 'time-capsule' as const,
  title: '时光船票',
  subtitle: '2026→2027 · 封存纪念胶囊',
  badge: 'TICKET',
  tag: '纪念',
  accent: 'capsule' as const,
  url: '/pages/time-capsule/index',
}

export const CAPSULE_MEMORY_TAGS: readonly string[] = [
  '熬过难关',
  '遇见好人',
  '好好吃饭',
  '学会放手',
  '走过远路',
  '小有收获',
  '重新出发',
  '稳稳长大',
  '被爱治愈',
  '保持热爱',
  '收获平静',
  '闪闪发光',
]

export interface TimeCapsuleRecord {
  version: 1
  ticketNo: string
  fromYear: number
  toYear: number
  issuedAt: string
  keywords: string[]
  letter: string
  sealed: boolean
  sealedAt: string | null
  midnightWitnessed: boolean
  midnightWitnessedAt: string | null
  decisionCountSnapshot: number | null
}

export interface CapsuleStorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** Format timestamp as YYYY.MM.DD HH:mm in Asia/Shanghai (UTC+8). */
export function formatShanghaiDateTime(nowMs: number): string {
  const d = new Date(nowMs + SHANGHAI_OFFSET_MS)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  return `${y}.${m}.${day} ${hh}:${mm}`
}

export function generateTicketNo(toYear: number, rng: () => number = Math.random): string {
  const serial = Math.floor(rng() * 10000) % 10000
  return `NO.${toYear}-${String(serial).padStart(4, '0')}`
}

function sanitizeRecord(raw: unknown): TimeCapsuleRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<TimeCapsuleRecord>
  if (typeof r.ticketNo !== 'string' || !r.ticketNo.trim()) return null
  if (typeof r.fromYear !== 'number' || typeof r.toYear !== 'number') return null
  return {
    version: 1,
    ticketNo: r.ticketNo,
    fromYear: r.fromYear,
    toYear: r.toYear,
    issuedAt: typeof r.issuedAt === 'string' ? r.issuedAt : '',
    keywords: Array.isArray(r.keywords)
      ? r.keywords.filter((k): k is string => typeof k === 'string').slice(0, 3)
      : [],
    letter: typeof r.letter === 'string' ? r.letter.slice(0, 160) : '',
    sealed: r.sealed === true,
    sealedAt: typeof r.sealedAt === 'string' ? r.sealedAt : null,
    midnightWitnessed: r.midnightWitnessed === true,
    midnightWitnessedAt: typeof r.midnightWitnessedAt === 'string' ? r.midnightWitnessedAt : null,
    decisionCountSnapshot:
      typeof r.decisionCountSnapshot === 'number' && Number.isFinite(r.decisionCountSnapshot)
        ? r.decisionCountSnapshot
        : null,
  }
}

function saveRecord(storage: Pick<CapsuleStorageLike, 'setItem'>, record: TimeCapsuleRecord): void {
  try {
    storage.setItem(TIME_CAPSULE_STORAGE_KEY, JSON.stringify(record))
  } catch {
    /* Best-effort persistence. */
  }
}

export function loadTimeCapsule(storage: Pick<CapsuleStorageLike, 'getItem'>): TimeCapsuleRecord | null {
  try {
    const raw = storage.getItem(TIME_CAPSULE_STORAGE_KEY)
    if (!raw) return null
    return sanitizeRecord(JSON.parse(raw))
  } catch {
    return null
  }
}

export function ensureTimeCapsule(
  storage: CapsuleStorageLike,
  nowMs = Date.now(),
  rng: () => number = Math.random,
): TimeCapsuleRecord {
  const existing = loadTimeCapsule(storage)
  if (existing) return existing

  const stats = readStats(storage)
  const decisionTotal = stats.enabled && stats.eat + stats.verdict > 0 ? stats.eat + stats.verdict : null

  const record: TimeCapsuleRecord = {
    version: 1,
    ticketNo: generateTicketNo(2027, rng),
    fromYear: 2026,
    toYear: 2027,
    issuedAt: formatShanghaiDateTime(nowMs),
    keywords: [],
    letter: '',
    sealed: false,
    sealedAt: null,
    midnightWitnessed: false,
    midnightWitnessedAt: null,
    decisionCountSnapshot: decisionTotal,
  }
  saveRecord(storage, record)
  return record
}

export function sealTimeCapsule(
  storage: Pick<CapsuleStorageLike, 'setItem'>,
  current: TimeCapsuleRecord,
  input: { keywords: string[]; letter: string },
  nowMs = Date.now(),
): TimeCapsuleRecord {
  const cleanedKeywords = [...new Set(input.keywords.map((k) => k.trim()).filter(Boolean))].slice(
    0,
    3,
  )
  const next: TimeCapsuleRecord = {
    ...current,
    keywords: cleanedKeywords,
    letter: input.letter.trim().slice(0, 160),
    sealed: true,
    sealedAt: formatShanghaiDateTime(nowMs),
  }
  saveRecord(storage, next)
  return next
}

export function unsealTimeCapsule(
  storage: Pick<CapsuleStorageLike, 'setItem'>,
  current: TimeCapsuleRecord,
): TimeCapsuleRecord {
  const next: TimeCapsuleRecord = {
    ...current,
    sealed: false,
  }
  saveRecord(storage, next)
  return next
}

export function stampMidnightWitness(
  storage: CapsuleStorageLike,
  nowMs = Date.now(),
  rng: () => number = Math.random,
): TimeCapsuleRecord {
  const current = ensureTimeCapsule(storage, nowMs, rng)
  if (current.midnightWitnessed) return current
  const next: TimeCapsuleRecord = {
    ...current,
    midnightWitnessed: true,
    midnightWitnessedAt: formatShanghaiDateTime(nowMs),
  }
  saveRecord(storage, next)
  return next
}

/** Days remaining until toYear-12-31 00:00:00+08:00, clamped at 0. */
export function daysUntilCapsuleOpen(nowMs: number, toYear = 2027): number {
  const openMs = Date.UTC(toYear, 11, 31, 0, 0, 0, 0) - SHANGHAI_OFFSET_MS
  if (nowMs >= openMs) return 0
  return Math.ceil((openMs - nowMs) / 86400000)
}
