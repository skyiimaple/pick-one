import { onScopeDispose, ref, watch } from 'vue'
import type { VerdictContext } from '../lib/verdict-jev'
import {
  coinTarget,
  drawBinary,
  parseVerdictPrefs,
  VERDICT_PREFS_KEY,
  wheelTarget,
  type Binary,
  type VerdictMode,
} from '../lib/verdict'

export const VERDICT_DURATION = { coin: 2200, wheel: 3000 } as const
interface Runtime {
  storage: { getItem(key: string): string | null; setItem(key: string, value: string): void }
  explain?: (context: VerdictContext) => Promise<string>
  random?: () => number
  onDecision?: () => void
  vibrate?: () => void
}
export function useVerdict(runtime: Runtime) {
  const prefs = parseVerdictPrefs(runtime.storage.getItem(VERDICT_PREFS_KEY))
  const mode = ref<VerdictMode>(prefs.mode)
  const side = ref<Binary>(prefs.side)
  const question = ref('')
  const playedQuestion = ref('')
  const chosenSide = ref<Binary>(prefs.side)
  const busy = ref(false)
  const result = ref<Binary | null>(null)
  const coinAngle = ref(0)
  const wheelAngle = ref(0)
  const notice = ref('')
  const reflection = ref('')
  const reflecting = ref(false)
  let reflectionGeneration = 0
  function clearReflection() {
    reflectionGeneration++
    reflection.value = ''
    reflecting.value = false
  }
  async function loadReflection(value: Binary) {
    const text = question.value.trim()
    if (!text || !runtime.explain) return
    const generation = reflectionGeneration
    reflecting.value = true
    try {
      const line = await runtime.explain({
        question: text,
        mode: mode.value,
        result: value,
        side: chosenSide.value,
      })
      if (visible && !disposed && generation === reflectionGeneration) reflection.value = line
    } catch {
      // Keep the original result and local hint when Jev is unavailable.
    } finally {
      if (generation === reflectionGeneration) reflecting.value = false
    }
  }
  let visible = false
  let disposed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(
    [mode, side],
    () => {
      runtime.storage.setItem(
        VERDICT_PREFS_KEY,
        JSON.stringify({ mode: mode.value, side: side.value }),
      )
    },
    { flush: 'sync' },
  )
  watch(
    question,
    () => {
      clearReflection()
      if (!busy.value) result.value = null
    },
    { flush: 'sync' },
  )
  function setMode(value: VerdictMode) {
    if (busy.value) return false
    clearReflection()
    mode.value = value
    result.value = null
    notice.value = ''
    return true
  }
  function setSide(value: Binary) {
    if (busy.value) return false
    clearReflection()
    side.value = value
    result.value = null
    return true
  }
  function play() {
    if (!visible || disposed || busy.value) return false
    clearReflection()
    const value = drawBinary(runtime.random)
    playedQuestion.value = question.value.trim() || '这次，选哪一个？'
    chosenSide.value = side.value
    result.value = null
    notice.value = ''
    busy.value = true
    if (mode.value === 'coin') coinAngle.value = coinTarget(coinAngle.value, value)
    else wheelAngle.value = wheelTarget(wheelAngle.value, value, runtime.random)
    timer = setTimeout(() => {
      timer = undefined
      if (!visible || disposed) return
      runtime.onDecision?.()
      result.value = value
      busy.value = false
      void loadReflection(value)
      try {
        runtime.vibrate?.()
      } catch {
        /* Haptics are optional. */
      }
    }, VERDICT_DURATION[mode.value])
    return true
  }
  function activate() {
    if (visible || disposed) return
    visible = true
  }
  function deactivate() {
    clearReflection()
    visible = false
    clearTimeout(timer)
    timer = undefined
    if (busy.value) {
      busy.value = false
      result.value = null
      coinAngle.value = 0
      wheelAngle.value = 0
    }
  }
  function dispose() {
    disposed = true
    deactivate()
  }
  onScopeDispose(dispose)
  return {
    mode,
    side,
    question,
    playedQuestion,
    chosenSide,
    busy,
    result,
    coinAngle,
    wheelAngle,
    notice,
    reflection,
    reflecting,
    setMode,
    setSide,
    play,
    activate,
    deactivate,
    dispose,
  }
}
