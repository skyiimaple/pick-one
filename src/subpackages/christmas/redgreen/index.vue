<script setup lang="ts">
import Taro, { useDidHide, useDidShow, useReady } from '@tarojs/taro'
import { onMounted, onUnmounted, ref } from 'vue'
import { usePageShare } from '../../../composables/use-page-share'
import { createPageMotion, listenWhenReady } from '../../../lib/motion'
import { renderRedGreenTree, type Canvas2DContextLike } from '../../../lib/redgreen-canvas'
import {
  createRedGreenState,
  drawRedGreenSlip,
  stepRedGreenState,
  toggleRedGreenTurbo,
  triggerRedGreenParty,
  type RedGreenSlip,
  type RedGreenTreeState,
} from '../../../lib/redgreen-tree'
import { createShakeDetector } from '../../../lib/shake'
import './index.scss'

usePageShare('红配绿赛狗屁圣诞树 · 土到极致就是潮！', '/subpackages/christmas/redgreen/index')

interface Canvas2DNodeLike {
  width: number
  height: number
  getContext: (type: '2d') => Canvas2DContextLike | null
  requestAnimationFrame?: (cb: () => void) => number
  cancelAnimationFrame?: (id: number) => void
}

const turboOn = ref(false)
const canvasFailed = ref(false)
const modalOpen = ref(false)
const currentSlip = ref<RedGreenSlip | null>(null)
const slipSeq = ref(0)
const shakeUnavailable = ref(false)

let state: RedGreenTreeState = createRedGreenState(375, 667)
let canvasNode: Canvas2DNodeLike | null = null
let ctx2d: Canvas2DContextLike | null = null
let canvasWidth = 375
let canvasHeight = 667
let rafId: number | null = null
let fallbackTimer: ReturnType<typeof setTimeout> | null = null
let lastFrameAt = 0
let loopActive = false

const pageMotion = createPageMotion()
let detectShake = createShakeDetector()
let shakeGeneration = 0
let shakeActive = false

function vibrateLight() {
  if (typeof Taro.vibrateShort === 'function') {
    void Taro.vibrateShort({ type: 'light' }).catch(() => {})
  }
}

function getPixelRatio(): number {
  try {
    if (typeof Taro.getWindowInfo === 'function') {
      return Math.min(2, Taro.getWindowInfo().pixelRatio || 2)
    }
    return Math.min(2, Taro.getSystemInfoSync().pixelRatio || 2)
  } catch {
    return 2
  }
}

function scheduleNextFrame() {
  if (!loopActive || !canvasNode) return
  if (typeof canvasNode.requestAnimationFrame === 'function') {
    rafId = canvasNode.requestAnimationFrame(tick)
  } else {
    fallbackTimer = setTimeout(tick, 16)
  }
}

function tick() {
  if (!loopActive || !ctx2d) return
  const now = Date.now()
  const dtSec = lastFrameAt ? (now - lastFrameAt) / 1000 : 0.016
  lastFrameAt = now
  stepRedGreenState(state, dtSec, canvasWidth, canvasHeight)
  renderRedGreenTree(ctx2d, canvasWidth, canvasHeight, state)
  scheduleNextFrame()
}

function startLoop() {
  if (loopActive || !ctx2d) return
  loopActive = true
  lastFrameAt = Date.now()
  scheduleNextFrame()
}

function stopLoop() {
  loopActive = false
  if (rafId !== null && canvasNode && typeof canvasNode.cancelAnimationFrame === 'function') {
    canvasNode.cancelAnimationFrame(rafId)
  }
  rafId = null
  if (fallbackTimer !== null) {
    clearTimeout(fallbackTimer)
    fallbackTimer = null
  }
}

function initCanvas() {
  Taro.createSelectorQuery()
    .select('#redgreen-canvas')
    .fields({ node: true, size: true })
    .exec((res) => {
      const info = res?.[0] as
        | { node?: Canvas2DNodeLike; width?: number; height?: number }
        | undefined
      if (!info?.node) {
        canvasFailed.value = true
        return
      }
      const w = Math.max(240, Math.round(info.width || 375))
      const h = Math.max(360, Math.round(info.height || 667))
      const dpr = getPixelRatio()
      info.node.width = Math.round(w * dpr)
      info.node.height = Math.round(h * dpr)
      const ctx = info.node.getContext('2d')
      if (!ctx) {
        canvasFailed.value = true
        return
      }
      ctx.scale(dpr, dpr)
      canvasNode = info.node
      ctx2d = ctx
      canvasWidth = w
      canvasHeight = h
      state = createRedGreenState(w, h)
      renderRedGreenTree(ctx2d, canvasWidth, canvasHeight, state)
      startLoop()
    })
}

const onAcceleration = (sample: { x: number; y: number; z: number }) => {
  if (!shakeActive) {
    detectShake = createShakeDetector()
    return
  }
  if (detectShake(sample)) {
    if (!modalOpen.value) modalOpen.value = true
    drawSlip()
  }
}

function startShake() {
  if (shakeActive) return
  const token = ++shakeGeneration
  detectShake = createShakeDetector()
  shakeActive = true
  shakeUnavailable.value = false
  void listenWhenReady(pageMotion, onAcceleration, () => token === shakeGeneration).catch(() => {
    if (token === shakeGeneration) {
      shakeActive = false
      shakeUnavailable.value = true
    }
  })
}

function stopShake() {
  shakeGeneration++
  shakeActive = false
  void pageMotion.stop().catch(() => {})
}

function onTapCanvas() {
  triggerRedGreenParty(state, canvasWidth, canvasHeight)
  vibrateLight()
}

function onToggleTurbo() {
  turboOn.value = toggleRedGreenTurbo(state)
  triggerRedGreenParty(state, canvasWidth, canvasHeight)
  vibrateLight()
}

function onFireBarrage() {
  triggerRedGreenParty(state, canvasWidth, canvasHeight)
  vibrateLight()
}

function openSlipModal() {
  modalOpen.value = true
  drawSlip()
  if (!shakeActive) startShake()
}

function closeSlipModal() {
  modalOpen.value = false
}

function drawSlip() {
  triggerRedGreenParty(state, canvasWidth, canvasHeight)
  currentSlip.value = drawRedGreenSlip(currentSlip.value?.id ?? null)
  slipSeq.value += 1
  vibrateLight()
}

onMounted(() => {
  startShake()
})

useReady(() => {
  initCanvas()
})

useDidShow(() => {
  if (ctx2d) startLoop()
  startShake()
})

useDidHide(() => {
  stopLoop()
  stopShake()
})

onUnmounted(() => {
  stopLoop()
  stopShake()
})
</script>

<template>
  <view class="rg-page">
    <canvas
      v-if="!canvasFailed"
      id="redgreen-canvas"
      canvas-id="redgreen-canvas"
      type="2d"
      class="rg-canvas"
      :disable-scroll="true"
      @tap="onTapCanvas"
    />

    <view v-else class="rg-fallback" @tap="openSlipModal">
      <text class="rg-fallback-title">红配绿赛狗屁圣诞树</text>
      <text class="rg-fallback-desc">当前环境暂不支持 2D Canvas，直接点下方抽土味好运签！</text>
    </view>

    <view class="rg-top-hud">
      <view class="rg-badge-strip">
        <text class="rg-badge-text">🔥 东北大花 × 迪斯科限定彩蛋</text>
      </view>
      <view class="rg-pills">
        <button class="rg-pill" :class="{ 'is-turbo': turboOn }" @tap="onToggleTurbo">
          {{ turboOn ? '⚡ 疯狂蹦迪中' : '⚡ 蹦迪加速' }}
        </button>
        <button class="rg-pill is-party" @tap="onFireBarrage">🧨 放弹幕</button>
      </view>
    </view>

    <view class="rg-bottom-hud">
      <button class="rg-cta-btn" @tap="openSlipModal">
        <text>🧧 抽一张土味圣诞签</text>
      </button>
    </view>

    <view v-if="modalOpen" class="rg-modal-mask" @tap="closeSlipModal" @touchmove.stop.prevent>
      <view class="rg-modal-card" role="dialog" aria-label="土味好运圣诞签" @tap.stop>
        <view class="rg-modal-head">
          <view>
            <text class="rg-modal-kicker">RED × GREEN FORTUNE</text>
            <text class="rg-modal-title">红配绿 · 土味圣诞签</text>
          </view>
          <button class="rg-modal-close" aria-label="关闭" @tap="closeSlipModal">
            <view class="rg-modal-close-icon" aria-hidden="true" />
          </button>
        </view>

        <view
          v-if="currentSlip"
          :key="slipSeq"
          class="rg-slip-stage"
          :class="`tone-${currentSlip.tone}`"
        >
          <view class="rg-slip-meta">
            <text class="rg-slip-badge">{{ currentSlip.badge }}</text>
            <text class="rg-slip-code">{{ currentSlip.code }}</text>
          </view>
          <text class="rg-slip-title">{{ currentSlip.title }}</text>
          <text class="rg-slip-body">{{ currentSlip.body }}</text>
        </view>

        <button class="rg-redraw-btn" @tap="drawSlip">再来一张 · 越土越旺</button>
        <text class="rg-modal-foot">{{
          shakeUnavailable
            ? '点击上方按钮即可继续抽土味好运签。'
            : '点屏幕狂飙弹幕，摇一摇或点按钮再抽一张。'
        }}</text>
      </view>
    </view>
  </view>
</template>
