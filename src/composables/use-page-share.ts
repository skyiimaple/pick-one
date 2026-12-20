import Taro, { useDidShow, useDidHide, useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { onUnmounted } from 'vue'

/** Share a clean page entry; never include the user's location, question or API key. */
export function usePageShare(title: string, path: string) {
  useShareAppMessage(() => ({ title, path }))
  useShareTimeline(() => ({ title, query: '' }))

  const copyUrl = () => ({ query: '' })
  const stop = () => {
    if (typeof Taro.offCopyUrl === 'function') Taro.offCopyUrl(copyUrl)
  }
  useDidShow(() => {
    stop()
    if (typeof Taro.onCopyUrl === 'function') Taro.onCopyUrl(copyUrl)
  })
  useDidHide(stop)
  onUnmounted(stop)
}
