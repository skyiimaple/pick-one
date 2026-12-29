<script setup lang="ts">
import Taro, { useDidHide, useDidShow, useReady } from '@tarojs/taro'
import { onMounted, onUnmounted, ref } from 'vue'
import { usePageShare } from '../../../composables/use-page-share'
import {
  applyOrbitDrag,
  createAuroraState,
  isTreeTapRegion,
  replayAuroraIntro,
  stepAuroraState,
  toggleAuroraBoost,
  triggerAuroraShake,
  type AuroraTreeState,
} from '../../../lib/aurora-tree'
import { createAuroraWebGLRenderer, type AuroraWebGLRenderer } from '../../../lib/aurora-webgl'
import { drawChristmasSlip, type ChristmasSlip } from '../../../lib/christmas-slips'
import { createPageMotion, listenWhenReady } from '../../../lib/motion'
import { createShakeDetector } from '../../../lib/shake'
import './index.scss'

usePageShare('冬夜极光粒子圣诞树 · 轻触树身摇一张圣诞小签', '/subpackages/christmas/aurora/index')

interface WebGLCanvasNodeLike {
  width: number
  height: number
  getContext: (type: 'webgl', attrs?: Record<string, unknown>) => WebGLRenderingContext | null
  requestAnimationFrame?: (cb: () => void) => number
  cancelAnimationFrame?: (id: number) => void
}

const boostActive = ref(false)
const paused = ref(false)
const showCalligraphy = ref(false)
const webglFailed = ref(false)
const modalOpen = ref(false)
const currentSlip = ref<ChristmasSlip | null>(null)
const slipSeq = ref(0)
const shakeUnavailable = ref(false)
const shakeErrorReason = ref<'none' | 'permission' | 'unavailable'>('none')

const state: AuroraTreeState = createAuroraState()
let canvasNode: WebGLCanvasNodeLike | null = null
let renderer: AuroraWebGLRenderer | null = null
let canvasWidth = 375
let canvasHeight = 667
let canvasRect = { left: 0, top: 0 }
let rafId: number | null = null
let fallbackTimer: ReturnType<typeof setTimeout> | null = null
let lastFrameAt = 0
let loopActive = false

// Orbit vs tap tracking
let touchStartX = 0
let touchStartY = 0
let lastTouchX = 0
let lastTouchY = 0
let touchMoved = false

// Shake listener
const pageMotion = createPageMotion()
let detectShake = createShakeDetector()
let shakeGeneration = 0
let shakeActive = false

interface TouchPointLike {
  x?: number
  y?: number
  clientX?: number
  clientY?: number
}

function readCanvasTouch(touch: TouchPointLike | undefined): { x: number; y: number } | null {
  if (!touch) return null
  if (
    typeof touch.x === 'number' &&
    Number.isFinite(touch.x) &&
    typeof touch.y === 'number' &&
    Number.isFinite(touch.y)
  ) {
    return { x: touch.x, y: touch.y }
  }
  if (
    typeof touch.clientX === 'number' &&
    Number.isFinite(touch.clientX) &&
    typeof touch.clientY === 'number' &&
    Number.isFinite(touch.clientY)
  ) {
    return { x: touch.clientX - canvasRect.left, y: touch.clientY - canvasRect.top }
  }
  return null
}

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
  if (!loopActive || !renderer) return
  const now = Date.now()
  const dtSec = lastFrameAt ? (now - lastFrameAt) / 1000 : 0.016
  lastFrameAt = now
  stepAuroraState(state, dtSec)
  if (showCalligraphy.value !== state.showCalligraphy) {
    showCalligraphy.value = state.showCalligraphy
  }
  renderer.render(state)
  scheduleNextFrame()
}

function startLoop() {
  if (loopActive || !renderer) return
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

function initWebGL() {
  Taro.createSelectorQuery()
    .select('#aurora-webgl-canvas')
    .fields({ node: true, size: true, rect: true })
    .exec((res) => {
      const info = res?.[0] as
        | {
            node?: WebGLCanvasNodeLike
            width?: number
            height?: number
            left?: number
            top?: number
          }
        | undefined
      if (!info?.node) {
        webglFailed.value = true
        return
      }
      const w = Math.max(200, Math.round(info.width || 375))
      const h = Math.max(300, Math.round(info.height || 667))
      const dpr = getPixelRatio()
      info.node.width = Math.round(w * dpr)
      info.node.height = Math.round(h * dpr)
      const gl = info.node.getContext('webgl', {
        alpha: false,
        depth: true,
        antialias: false,
        preserveDrawingBuffer: false,
      })
      if (!gl) {
        webglFailed.value = true
        return
      }
      const created = createAuroraWebGLRenderer(gl, w, h, dpr)
      if (!created) {
        webglFailed.value = true
        return
      }
      canvasNode = info.node
      renderer = created
      canvasWidth = w
      canvasHeight = h
      canvasRect = { left: info.left || 0, top: info.top || 0 }
      renderer.render(state)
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
  shakeErrorReason.value = 'none'
  void listenWhenReady(pageMotion, onAcceleration, () => token === shakeGeneration).catch((err) => {
    if (token === shakeGeneration) {
      console.warn('[christmas] startAccelerometer failed:', err)
      shakeActive = false
      shakeUnavailable.value = true
      const msg = String(
        (err as { errMsg?: string; message?: string })?.errMsg ||
          (err as { message?: string })?.message ||
          err ||
          '',
      )
      shakeErrorReason.value = /privacy|auth|deny|permission/i.test(msg)
        ? 'permission'
        : 'unavailable'
    }
  })
}

function stopShake() {
  shakeGeneration++
  shakeActive = false
  void pageMotion.stop().catch(() => {})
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
  triggerAuroraShake(state)
  const next = drawChristmasSlip(currentSlip.value?.id ?? null)
  currentSlip.value = next
  slipSeq.value += 1
  vibrateLight()
}

function onToggleBoost() {
  boostActive.value = toggleAuroraBoost(state) === 1
  vibrateLight()
}

function onTogglePause() {
  state.paused = !state.paused
  paused.value = state.paused
}

function onReplay() {
  replayAuroraIntro(state)
  paused.value = false
  showCalligraphy.value = false
  vibrateLight()
}

function onTouchStart(e: { touches?: ArrayLike<TouchPointLike> }) {
  const pt = readCanvasTouch(e.touches?.[0])
  if (!pt) return
  touchStartX = pt.x
  touchStartY = pt.y
  lastTouchX = pt.x
  lastTouchY = pt.y
  touchMoved = false
}

function onTouchMove(e: { touches?: ArrayLike<TouchPointLike> }) {
  const pt = readCanvasTouch(e.touches?.[0])
  if (!pt) return
  const dx = pt.x - lastTouchX
  const dy = pt.y - lastTouchY
  lastTouchX = pt.x
  lastTouchY = pt.y
  if (Math.hypot(pt.x - touchStartX, pt.y - touchStartY) >= 8) {
    touchMoved = true
  }
  applyOrbitDrag(state, dx, dy)
}

function onTouchEnd(e: { changedTouches?: ArrayLike<TouchPointLike> }) {
  if (touchMoved) return
  const pt = readCanvasTouch(e.changedTouches?.[0])
  if (!pt) return
  const nx = pt.x / Math.max(1, canvasWidth)
  const ny = pt.y / Math.max(1, canvasHeight)
  if (isTreeTapRegion(nx, ny)) {
    openSlipModal()
  }
}

onMounted(() => {
  startShake()
})

useReady(() => {
  initWebGL()
})

useDidShow(() => {
  if (renderer) startLoop()
  startShake()
})

useDidHide(() => {
  stopLoop()
  stopShake()
})

onUnmounted(() => {
  stopLoop()
  stopShake()
  renderer?.dispose()
  renderer = null
})
</script>

<template>
  <view class="aurora-page">
    <canvas
      v-if="!webglFailed"
      id="aurora-webgl-canvas"
      canvas-id="aurora-webgl-canvas"
      type="webgl"
      class="aurora-canvas"
      :disable-scroll="true"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
    />

    <view v-else class="aurora-fallback" @tap="openSlipModal">
      <view class="aurora-fallback-glow" />
      <text class="aurora-fallback-title">冬夜极光圣诞树</text>
      <text class="aurora-fallback-desc">当前环境暂不支持 WebGL，轻触此处一样可以摇圣诞小签。</text>
    </view>

    <view class="aurora-top-hud">
      <view class="aurora-pills">
        <button class="aurora-pill" @tap="onReplay">↻ 重播</button>
        <button class="aurora-pill" :class="{ 'is-active': paused }" @tap="onTogglePause">
          {{ paused ? '继续' : '暂停' }}
        </button>
        <button class="aurora-pill" :class="{ 'is-active': boostActive }" @tap="onToggleBoost">
          极光
        </button>
      </view>
    </view>

    <view v-if="showCalligraphy" class="aurora-calligraphy" aria-hidden="true">
      <text class="aurora-calligraphy-text">Merry Christmas</text>
    </view>

    <view class="aurora-bottom-hud">
      <button class="aurora-hint-btn" @tap="openSlipModal">
        <text>✦ 轻触圣诞树 · 摇一摇抽圣诞小签</text>
      </button>
    </view>

    <view
      v-if="modalOpen"
      class="aurora-modal-mask"
      @tap="closeSlipModal"
      @touchmove.stop.prevent
    >
      <view class="aurora-modal-card" role="dialog" aria-label="摇一摇抽圣诞小签" @tap.stop>
        <view class="aurora-modal-head">
          <view>
            <text class="aurora-modal-kicker">AURORA FORTUNE</text>
            <text class="aurora-modal-title">摇一摇 · 抽圣诞小签</text>
          </view>
          <button class="aurora-modal-close" aria-label="关闭" @tap="closeSlipModal">
            <view class="aurora-modal-close-icon" aria-hidden="true" />
          </button>
        </view>

        <view
          v-if="currentSlip"
          :key="slipSeq"
          class="aurora-slip-stage is-drawn"
          :class="`tone-${currentSlip.tone}`"
        >
          <view class="aurora-slip-meta">
            <text class="aurora-slip-badge">{{ currentSlip.category }}</text>
            <text class="aurora-slip-code">{{ currentSlip.code }}</text>
          </view>
          <text class="aurora-slip-title">{{ currentSlip.title }}</text>
          <text class="aurora-slip-body">{{ currentSlip.body }}</text>
        </view>

        <button class="aurora-shake-btn" @tap="drawSlip">
          {{ currentSlip ? '再摇一张小签' : '摇一摇抽签' }}
        </button>
        <text class="aurora-modal-foot">{{
          shakeUnavailable
            ? shakeErrorReason === 'permission'
              ? '未开启摇一摇权限，点击上方按钮即可抽签。'
              : '当前环境无法启用摇一摇，点击上方按钮即可抽签。'
            : '手机摇一摇或点击按钮，圣诞树也会跟着轻颤。'
        }}</text>
      </view>
    </view>
  </view>
</template>
