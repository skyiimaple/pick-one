import { expect, it, vi } from 'vitest'
import { explainVerdict } from './verdict-jev'
it('sends the settled result and returns only a validated reflection', async () => {
  const request = vi.fn().mockResolvedValue({ answers: { reflection: { choice: 'listen' } } })
  const text = await explainVerdict(
    { question: '要不要试试', mode: 'coin', result: 0, side: 1 },
    request,
  )
  expect(text).toContain('心里的期待')
  expect(request.mock.calls[0][0]).toBe('/api/v1/jev/evaluate')
  expect(JSON.parse(request.mock.calls[0][1].state)).toMatchObject({
    randomResult: 0,
    expectedSide: 1,
  })
})
it('rejects invalid answers rather than presenting unverified model text', async () => {
  for (const response of [null, {}, { answers: { reflection: { choice: '__proto__' } } }]) {
    await expect(
      explainVerdict({ question: '问题', mode: 'wheel', result: 1, side: 0 }, async () => response),
    ).rejects.toThrow()
  }
})
