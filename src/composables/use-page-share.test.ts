import { beforeEach, expect, it, vi } from 'vitest'
const hooks = vi.hoisted(() => ({
  useDidShow: vi.fn(),
  useDidHide: vi.fn(),
  useShareAppMessage: vi.fn(),
  useShareTimeline: vi.fn(),
  onCopyUrl: vi.fn(),
  offCopyUrl: vi.fn(),
  onUnmounted: vi.fn(),
}))
vi.mock('@tarojs/taro', () => ({ ...hooks, default: hooks }))
vi.mock('vue', () => ({ onUnmounted: hooks.onUnmounted }))
import { usePageShare } from './use-page-share'
beforeEach(() => vi.clearAllMocks())
it.each(['index', 'verdict'])(
  'shares the clean %s page and removes copy listener when hidden',
  (page) => {
    usePageShare('分享标题', `/pages/${page}/index`)
    expect(hooks.useShareAppMessage.mock.calls[0]![0]()).toEqual({
      title: '分享标题',
      path: `/pages/${page}/index`,
    })
    expect(hooks.useShareTimeline.mock.calls[0]![0]()).toEqual({ title: '分享标题', query: '' })
    hooks.useDidShow.mock.calls[0]![0]()
    const copy = hooks.onCopyUrl.mock.calls[0]![0]
    expect(copy()).toEqual({ query: '' })
    hooks.useDidHide.mock.calls[0]![0]()
    expect(hooks.offCopyUrl).toHaveBeenLastCalledWith(copy)
    hooks.onUnmounted.mock.calls[0]![0]()
    expect(hooks.offCopyUrl).toHaveBeenLastCalledWith(copy)
  },
)
