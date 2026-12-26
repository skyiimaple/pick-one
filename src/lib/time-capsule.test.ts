import { describe, expect, it } from 'vitest'
import { updateStats } from './decision-stats'
import {
  daysUntilCapsuleOpen,
  ensureTimeCapsule,
  formatShanghaiDateTime,
  generateTicketNo,
  sealTimeCapsule,
  stampMidnightWitness,
  unsealTimeCapsule,
} from './time-capsule'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
}

describe('time-capsule', () => {
  it('formats Shanghai time and ticket numbers deterministically', () => {
    const ms = Date.parse('2026-12-31T15:58:00.000Z') // 2026-12-31 23:58 +08:00
    expect(formatShanghaiDateTime(ms)).toBe('2026.12.31 23:58')
    expect(generateTicketNo(2027, () => 0.04185)).toBe('NO.2027-0418')
  })

  it('snapshots enabled PickOne decision stats on first creation', () => {
    const store = memoryStorage()
    updateStats(store, { enabled: true, eat: 12, verdict: 8 })
    const t = Date.parse('2026-12-31T14:00:00.000Z')
    const record = ensureTimeCapsule(store, t, () => 0.1234)
    expect(record.ticketNo).toBe('NO.2027-1234')
    expect(record.fromYear).toBe(2026)
    expect(record.toYear).toBe(2027)
    expect(record.decisionCountSnapshot).toBe(20)

    // Subsequent call keeps the original record unchanged
    const same = ensureTimeCapsule(store, t + 60000, () => 0.9999)
    expect(same.ticketNo).toBe('NO.2027-1234')
  })

  it('seals, unseals, and stamps midnight witness idempotently', () => {
    const store = memoryStorage()
    const t0 = Date.parse('2026-12-31T15:00:00.000Z')
    const t1 = Date.parse('2026-12-31T16:00:00.000Z')
    const base = ensureTimeCapsule(store, t0, () => 0.5)

    const sealed = sealTimeCapsule(
      store,
      base,
      { keywords: ['熬过难关', '遇见好人', '保持热爱', '多余标签'], letter: '  你好，一年后的自己！  ' },
      t0,
    )
    expect(sealed.sealed).toBe(true)
    expect(sealed.keywords).toEqual(['熬过难关', '遇见好人', '保持热爱'])
    expect(sealed.letter).toBe('你好，一年后的自己！')

    const stamped = stampMidnightWitness(store, t1)
    expect(stamped.midnightWitnessed).toBe(true)
    expect(stamped.midnightWitnessedAt).toBe('2027.01.01 00:00')

    // Calling again keeps original witness time
    const stampedAgain = stampMidnightWitness(store, t1 + 3600000)
    expect(stampedAgain.midnightWitnessedAt).toBe('2027.01.01 00:00')

    const unsealed = unsealTimeCapsule(store, stampedAgain)
    expect(unsealed.sealed).toBe(false)
    expect(unsealed.midnightWitnessed).toBe(true)
  })

  it('calculates remaining days until end-of-year capsule opening', () => {
    const jan1 = Date.parse('2026-12-31T16:00:00.000Z') // 2027-01-01 00:00 +08:00
    expect(daysUntilCapsuleOpen(jan1, 2027)).toBe(364)
    const afterOpen = Date.parse('2027-12-31T00:00:00.000Z')
    expect(daysUntilCapsuleOpen(afterOpen, 2027)).toBe(0)
  })
})
