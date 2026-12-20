import { effectScope } from 'vue'
import { afterEach, expect, it, vi } from 'vitest'
import { useVerdict } from './use-verdict'
import type { VerdictContext } from '../lib/verdict-jev'
const scopes: ReturnType<typeof effectScope>[] = []
afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop()
  vi.useRealTimers()
})
function setup(explain?: (context: VerdictContext) => Promise<string>) {
  vi.useFakeTimers()
  const storage = { getItem: vi.fn().mockReturnValue(null), setItem: vi.fn() }
  const onDecision = vi.fn()
  const scope = effectScope()
  scopes.push(scope)
  const state = scope.run(() =>
    useVerdict({ storage, onDecision, explain, random: () => 0.9, vibrate: vi.fn() }),
  )!
  return { state, storage, onDecision }
}
it('requires an active page, draws once and reveals only after the coin animation', () => {
  const { state } = setup()
  expect(state.play()).toBe(false)
  state.activate()
  expect(state.play()).toBe(true)
  expect(state.busy.value).toBe(true)
  expect(state.result.value).toBeNull()
  expect(state.play()).toBe(false)
  expect(state.setMode('wheel')).toBe(false)
  vi.advanceTimersByTime(2200)
  expect(state.result.value).toBe(1)
  expect(state.busy.value).toBe(false)
})
it('cancels hidden animations and does not reveal a stale result when returning', () => {
  const { state } = setup()
  state.activate()
  state.play()
  state.deactivate()
  vi.advanceTimersByTime(5000)
  expect(state.result.value).toBeNull()
  expect(state.busy.value).toBe(false)
  state.activate()
  expect(state.play()).toBe(true)
})
it('wheel mode settles consistently and supports another draw', () => {
  const { state } = setup()
  state.activate()
  state.setMode('wheel')
  state.play()
  vi.advanceTimersByTime(2999)
  expect(state.result.value).toBeNull()
  vi.advanceTimersByTime(1)
  expect(state.result.value).toBe(1)
  expect(state.play()).toBe(true)
})
it('never persists the question or result and clears results when editing', () => {
  const { state, storage } = setup()
  state.question.value = 'private question'
  state.activate()
  state.play()
  vi.advanceTimersByTime(2200)
  state.question.value = 'a different question'
  expect(state.result.value).toBeNull()
  state.setSide(0)
  expect(storage.setItem).toHaveBeenCalled()
  for (const [, value] of storage.setItem.mock.calls)
    expect(Object.keys(JSON.parse(value)).sort()).toEqual(['mode', 'side'])
})

it('counts only completed decisions and never counts cancelled or duplicate draws', () => {
  const { state, onDecision } = setup()
  state.activate()
  state.play()
  state.play()
  expect(onDecision).not.toHaveBeenCalled()
  vi.advanceTimersByTime(2200)
  expect(onDecision).toHaveBeenCalledTimes(1)
  state.play()
  state.deactivate()
  vi.advanceTimersByTime(5000)
  expect(onDecision).toHaveBeenCalledTimes(1)
})

it('requests Jev only after settling and never changes the random result', async () => {
  const explain = vi.fn().mockResolvedValue('一句解读')
  const { state } = setup(explain)
  state.activate()
  state.question.value = '要不要试试'
  state.play()
  expect(explain).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(2200)
  expect(explain).toHaveBeenCalledTimes(1)
  expect(explain).toHaveBeenCalledWith({ question: '要不要试试', result: 1, side: 1, mode: 'coin' })
  expect(state.reflection.value).toBe('一句解读')
  expect(state.result.value).toBe(1)
})
it('skips empty questions and keeps results when Jev fails', async () => {
  const explain = vi.fn().mockRejectedValue(new Error('offline'))
  const { state } = setup(explain)
  state.activate()
  state.play()
  await vi.advanceTimersByTimeAsync(2200)
  expect(explain).not.toHaveBeenCalled()
  state.question.value = '试试'
  state.play()
  await vi.advanceTimersByTimeAsync(2200)
  expect(state.result.value).toBe(1)
  expect(state.reflection.value).toBe('')
  expect(state.reflecting.value).toBe(false)
})
it.each(['edit', 'redraw', 'hide', 'mode', 'side'])(
  'ignores a late Jev response after %s',
  async (action) => {
    let resolve!: (value: string) => void
    const explain = vi.fn(
      () =>
        new Promise<string>((done) => {
          resolve = done
        }),
    )
    const { state } = setup(explain)
    state.activate()
    state.question.value = '问题'
    state.play()
    await vi.advanceTimersByTimeAsync(2200)
    expect(state.reflecting.value).toBe(true)
    if (action === 'edit') state.question.value = '新问题'
    if (action === 'redraw') state.play()
    if (action === 'hide') state.deactivate()
    if (action === 'mode') state.setMode('wheel')
    if (action === 'side') state.setSide(0)
    resolve('旧回复')
    await vi.advanceTimersByTimeAsync(0)
    expect(state.reflection.value).toBe('')
    expect(state.reflecting.value).toBe(false)
  },
)
