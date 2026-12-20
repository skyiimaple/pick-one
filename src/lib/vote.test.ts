import { describe, expect, it } from 'vitest'
import { voteRows } from './vote.ts'

describe('voteRows', () => {
  it('drops rows that round to 0%', () => {
    const rows = voteRows([
      { id: 'a', name: '面馆', probability: 0.8 },
      { id: 'b', name: '米线', probability: 0.004 },
      { id: 'c', name: '饺子', probability: 0.196 },
    ])
    expect(rows.map((item) => item.id)).toEqual(['a', 'c'])
  })
})
