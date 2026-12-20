<script setup lang="ts">
import { usePageShare } from '../../composables/use-page-share'
import Taro, { useDidShow, useDidHide } from '@tarojs/taro'
import { computed } from 'vue'
import DecisionEgg from '../../components/DecisionEgg.vue'
import { recordDecision } from '../../lib/decision-stats'
import { storage, requestJson } from '../../lib/platform'
import { explainVerdict } from '../../lib/verdict-jev'
import { useVerdict } from '../../composables/use-verdict'

usePageShare('PickOne · 纠结的时候，选一个就好', '/pages/verdict/index')

const {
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
} = useVerdict({
  storage,
  explain: (context) => explainVerdict(context, requestJson),
  onDecision: () => recordDecision(storage, 'verdict'),
  vibrate: () => {
    void Taro.vibrateShort({ type: 'light' }).catch(() => {})
  },
})
useDidShow(activate)
useDidHide(deactivate)
const coinStyle = computed(() => ({
  transform: `rotateY(${coinAngle.value}deg)`,
  transitionDuration: busy.value ? '2200ms' : '0ms',
}))
const pointerStyle = computed(() => ({
  transform: `rotate(${wheelAngle.value}deg)`,
  transitionDuration: busy.value ? '3000ms' : '0ms',
}))
const actionLabel = computed(() =>
  busy.value
    ? mode.value === 'coin'
      ? '答案在空中…'
      : '让它慢慢停下来…'
    : result.value !== null
      ? mode.value === 'coin'
        ? '再抛一次'
        : '再转一次'
      : mode.value === 'coin'
        ? '抛一次硬币'
        : '让指针转起来',
)
const resultLine = computed(() => {
  if (result.value === null) return ''
  if (mode.value === 'wheel')
    return result.value === 1 ? '选 1，往前迈一小步。' : '选 0，先不做也没关系。'
  return result.value === chosenSide.value
    ? '这一次，答案站在你这边。'
    : '如果有一点失望，心里的答案大概已经很清楚了。'
})
</script>

<template>
  <view class="verdict-page">
    <DecisionEgg />
    <view class="v-intro"
      ><text class="v-heading">给纠结，找个出口。</text
      ><text class="v-subtitle">答案你可能早有了，让它替你说出口。</text></view
    >
    <view class="v-question">
      <view class="v-question-copy"
        ><text class="v-label">此刻，纠结什么？</text
        ><input
          v-model="question"
          class="v-question-input"
          :disabled="busy"
          :maxlength="80"
          placeholder="今天，要不要主动一点"
          placeholder-class="v-input-placeholder"
          :adjust-position="true"
          confirm-type="done"
      /></view>
      <view class="v-question-mark" aria-hidden="true"
        ><text>?</text><view class="v-mark-dot"
      /></view>
    </view>
    <view class="v-mode" role="tablist" aria-label="决定方式">
      <button
        class="v-mode-button"
        :class="{ 'is-active': mode === 'coin' }"
        role="tab"
        :aria-selected="mode === 'coin'"
        :disabled="busy"
        @tap="setMode('coin')"
      >
        <view class="v-mode-coin" /><text>抛硬币</text>
      </button>
      <button
        class="v-mode-button"
        :class="{ 'is-active': mode === 'wheel' }"
        role="tab"
        :aria-selected="mode === 'wheel'"
        :disabled="busy"
        @tap="setMode('wheel')"
      >
        <view class="v-mode-wheel" /><text>转一转</text>
      </button>
    </view>
    <view class="v-stage" :class="{ 'is-busy': busy }">
      <view v-if="mode === 'coin'" class="v-coin-scene" aria-hidden="true">
        <view class="v-coin-flight" :class="{ 'is-tossing': busy }">
          <view class="v-coin-rotor" :style="coinStyle">
            <view class="v-coin-face v-coin-front"
              ><view class="v-coin-rim"
                ><text class="v-coin-word">正面</text><text class="v-coin-number">1</text
                ><text class="v-coin-motto">试一试，又何妨</text></view
              ></view
            >
            <view class="v-coin-face v-coin-back"
              ><view class="v-coin-rim"
                ><text class="v-coin-word">反面</text><text class="v-coin-number">0</text
                ><text class="v-coin-motto">缓一缓，也很好</text></view
              ></view
            >
          </view>
        </view>
        <view class="v-coin-shadow" :class="{ 'is-tossing': busy }" />
      </view>
      <view v-else class="v-wheel-scene" aria-hidden="true">
        <view class="v-wheel">
          <view class="v-sector v-sector-0"><text>0</text></view
          ><view class="v-sector v-sector-1"><text>1</text></view
          ><view class="v-sector v-sector-2"><text>0</text></view
          ><view class="v-sector v-sector-3"><text>1</text></view>
          <view class="v-wheel-ring" />
        </view>
        <view class="v-pointer-rotor" :style="pointerStyle"
          ><view class="v-needle"><view class="v-needle-tip" /></view
        ></view>
        <view class="v-wheel-pin"><view /></view>
      </view>
    </view>
    <view v-if="mode === 'coin'" class="v-allegiance"
      ><text>我选</text
      ><button :class="{ 'is-selected': side === 1 }" :disabled="busy" @tap="setSide(1)">
        正面 · 1</button
      ><button :class="{ 'is-selected': side === 0 }" :disabled="busy" @tap="setSide(0)">
        反面 · 0</button
      ><text>，就这么定了！</text></view
    >
    <view v-else class="v-wheel-caption"
      ><view class="v-dot v-dot-light" /><text>0 · 先等等</text
      ><view class="v-dot v-dot-dark" /><text>1 · 试试看</text></view
    >
    <view class="v-answer" :class="{ 'has-result': result !== null }" aria-live="polite">
      <template v-if="result !== null"
        ><view class="v-answer-top"
          ><text class="v-answer-value">{{ result }}</text
          ><view
            ><text class="v-answer-question">{{ playedQuestion }}</text
            ><text class="v-answer-title">{{
              mode === 'coin' ? (result === 1 ? '正面朝上' : '反面朝上') : '指针替你选好了'
            }}</text></view
          ></view
        ><text class="v-answer-note">{{ resultLine }}</text>
        <text v-if="reflecting" class="v-answer-note">Jev 正在找一句贴心话…</text>
        <text v-else-if="reflection" class="v-answer-note">Jev 说：{{ reflection }}</text></template
      >
      <view v-else class="v-hint-row"
        ><text class="v-anticipation">{{
          busy
            ? '别急，给答案一点时间。'
            : mode === 'coin'
              ? '抛起的那一刻，你在期待哪一面？'
              : '指针停下前，听听自己的期待。'
        }}</text
        ><text class="v-inline-note">不一定听它的，听听自己就好。</text></view
      >
    </view>
    <text v-if="notice" class="v-notice" role="status">{{ notice }}</text>
    <text class="v-jev-disclosure"
      >填写问题后，结果落定时会将问题和结果发送给 Jev 选择一句解读，不影响随机结果。</text
    >
    <view class="pick-action-dock v-action-dock">
      <button class="v-action" :disabled="busy" @tap="play">
        <text>{{ actionLabel }}</text>
      </button>
    </view>
  </view>
</template>

<style src="./index.scss" lang="scss" />
