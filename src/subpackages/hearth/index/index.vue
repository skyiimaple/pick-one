<script setup lang="ts">
import Taro, { useDidHide, useDidShow, useReady } from '@tarojs/taro'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { usePageShare } from '../../../composables/use-page-share'
import { readDefaultAssetsBaseUrl, resolveHearthAssetCandidates } from '../../../lib/hearth-assets'
import { createHearthAudio } from '../../../lib/hearth-audio'
import {
  computeRoomViewport,
  hitTestNormRect,
  renderHearthScene,
  type HearthCanvas2DContextLike,
  type HearthImageLike,
  type RoomViewport,
} from '../../../lib/hearth-canvas'
import {
  HEARTH_THEMES,
  createHearthState,
  getActivePresetIndex,
  getThemeSpec,
  nudgeProp,
  setHearthTheme,
  setTwistValue,
  stepHearthState,
  stirFirebox,
  toggleCandle,
  triggerWindowGust,
  type HearthState,
  type HearthThemeId,
} from '../../../lib/hearth-engine'
import './index.scss'

usePageShare('Gravity Hearth · 五套手绘反重力壁炉', '/subpackages/hearth/index/index')

interface Canvas2DNodeLike {
  width: number
  height: number
  getContext: (type: '2d') => HearthCanvas2DContextLike | null
  createImage?: () => HearthImageLike
  requestAnimationFrame?: (cb: () => void) => number
  cancelAnimationFrame?: (id: number) => void
}

const themeId = ref<HearthThemeId>('cabin')
const twistValue = ref(1.0)
const soundOn = ref(false)
const immersed = ref(false)
const zoomed = ref(false)
const panOffset = ref(0.16)
const isPortrait = ref(true)
const canvasFailed = ref(false)

const menuTop = ref(30)
const menuHeight = ref(32)
const hudSubTop = ref(72)
const controlsRightInset = ref(12)

const currentTheme = computed(() => getThemeSpec(themeId.value))
const twistText = computed(() => currentTheme.value.twist.formatValue(twistValue.value))
const sliderMin = computed(() => Math.round(currentTheme.value.twist.min * 100))
const sliderMax = computed(() => Math.round(currentTheme.value.twist.max * 100))
const sliderValue = computed(() => Math.round(twistValue.value * 100))
const activePresetIdx = computed(() => {
  void twistValue.value
  void themeId.value
  return getActivePresetIndex(state)
})

const audio = createHearthAudio()
const state: HearthState = createHearthState('cabin')
let canvasNode: Canvas2DNodeLike | null = null
let ctx2d: HearthCanvas2DContextLike | null = null
let canvasWidth = 375
let canvasHeight = 667
let lastVp: RoomViewport = computeRoomViewport(375, 667)
let rafId: number | null = null
let fallbackTimer: ReturnType<typeof setTimeout> | null = null
let lastFrameAt = 0
let loopActive = false
let disposed = false
let touchStartX = 0
let touchStartPan = 0.16
let touchMoved = false

const loadedImages = new Map<string, HearthImageLike>()
const readyKeys = new Set<string>()
const loadingKeys = new Set<string>()
const imageCache = {
  get: (key: string) => (readyKeys.has(key) ? (loadedImages.get(key) ?? null) : null),
}

function vibrateLight() {
  if (typeof Taro.vibrateShort === 'function') {
    void Taro.vibrateShort({ type: 'light' }).catch(() => {})
  }
}

function setKeepScreen(on: boolean) {
  if (typeof Taro.setKeepScreenOn === 'function') {
    void Taro.setKeepScreenOn({ keepScreenOn: on }).catch(() => {})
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

function readSafeTop() {
  let sbTop = 24
  let winWidth = 375
  try {
    if (typeof Taro.getWindowInfo === 'function') {
      const info = Taro.getWindowInfo()
      sbTop = Math.max(12, info.statusBarHeight || 24)
      winWidth = info.windowWidth || 375
    } else {
      const sys = Taro.getSystemInfoSync()
      sbTop = Math.max(12, sys.statusBarHeight || 24)
      winWidth = sys.windowWidth || 375
    }
  } catch {
    sbTop = 24
  }
  menuTop.value = sbTop + 6
  menuHeight.value = 32
  hudSubTop.value = menuTop.value + menuHeight.value + 10
  controlsRightInset.value = 12
  try {
    if (typeof Taro.getMenuButtonBoundingClientRect === 'function') {
      const rect = Taro.getMenuButtonBoundingClientRect()
      if (rect && rect.height > 0 && rect.bottom > 0) {
        menuTop.value = rect.top
        menuHeight.value = rect.height
        hudSubTop.value = rect.bottom + 10
        controlsRightInset.value = Math.max(12, winWidth - rect.left + 8)
      }
    }
  } catch {
    // Keep status-bar fallbacks when capsule metrics are unavailable.
  }
}

function tryLoadCandidates(node: Canvas2DNodeLike, key: string, candidates: string[], idx = 0) {
  if (disposed || readyKeys.has(key) || typeof node.createImage !== 'function') return
  const candidate = candidates[idx]
  if (!candidate) {
    loadingKeys.delete(key)
    return
  }
  const img = node.createImage()
  img.onload = () => {
    if (disposed) return
    if (img.width > 0) {
      loadedImages.set(key, img)
      readyKeys.add(key)
      loadingKeys.delete(key)
      return
    }
    tryLoadCandidates(node, key, candidates, idx + 1)
  }
  img.onerror = () => {
    tryLoadCandidates(node, key, candidates, idx + 1)
  }
  img.src = candidate
}

function preloadImage(node: Canvas2DNodeLike, key: string, src: string) {
  if (readyKeys.has(key) || loadingKeys.has(key) || typeof node.createImage !== 'function') return
  loadingKeys.add(key)
  const candidates = resolveHearthAssetCandidates(src, readDefaultAssetsBaseUrl())
  const primary = candidates[0]
  const rest = candidates.slice(1)
  // Resolve primary asset via getImageInfo first so remote HTTPS and local package assets decode reliably on iOS WeChat Canvas 2D.
  if (typeof Taro.getImageInfo === 'function') {
    Taro.getImageInfo({
      src: primary,
      success: (res) => {
        const resolved = res?.path ? [res.path, ...candidates] : candidates
        tryLoadCandidates(node, key, resolved, 0)
      },
      fail: () => {
        tryLoadCandidates(node, key, rest.length > 0 ? rest : candidates, 0)
      },
    })
  } else {
    tryLoadCandidates(node, key, candidates, 0)
  }
}

function preloadAllAssets(node: Canvas2DNodeLike) {
  preloadImage(node, 'log-a', '/subpackages/hearth/assets/log-a.png')
  preloadImage(node, 'log-b', '/subpackages/hearth/assets/log-b.png')
  preloadImage(node, 'stocking-a', '/subpackages/hearth/assets/stocking-a.png')
  preloadImage(node, 'stocking-b', '/subpackages/hearth/assets/stocking-b.png')
  preloadImage(node, 'chair', '/subpackages/hearth/assets/chair.png')
  preloadImage(node, 'cat', '/subpackages/hearth/assets/cat.png')
  preloadImage(node, 'book', '/subpackages/hearth/assets/book.png')
  for (const theme of HEARTH_THEMES) {
    preloadImage(node, `room-${theme.id}`, theme.roomUrl)
    if (theme.windowBgUrl) {
      preloadImage(node, `bg-${theme.id}`, theme.windowBgUrl)
    }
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
  stepHearthState(state, dtSec)
  lastVp = renderHearthScene(ctx2d, canvasWidth, canvasHeight, state, imageCache, {
    zoom: zoomed.value,
    pan: panOffset.value,
  })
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

function resizeCanvas() {
  if (!canvasNode) return
  Taro.createSelectorQuery()
    .select('#hearth-canvas')
    .fields({ size: true })
    .exec((res) => {
      const info = res?.[0] as { width?: number; height?: number } | undefined
      if (!info || !canvasNode) return
      const w = Math.max(240, Math.round(info.width || canvasWidth))
      const h = Math.max(240, Math.round(info.height || canvasHeight))
      const dpr = getPixelRatio()
      canvasNode.width = Math.round(w * dpr)
      canvasNode.height = Math.round(h * dpr)
      const ctx = canvasNode.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)
      ctx2d = ctx
      canvasWidth = w
      canvasHeight = h
      isPortrait.value = w < h * 1.1
      readSafeTop()
      lastVp = renderHearthScene(ctx2d, canvasWidth, canvasHeight, state, imageCache, {
        zoom: zoomed.value,
        pan: panOffset.value,
      })
    })
}

function initCanvas() {
  Taro.createSelectorQuery()
    .select('#hearth-canvas')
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
      const h = Math.max(240, Math.round(info.height || 667))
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
      isPortrait.value = w < h * 1.1
      preloadAllAssets(info.node)
      lastVp = renderHearthScene(ctx2d, canvasWidth, canvasHeight, state, imageCache, {
        zoom: zoomed.value,
        pan: panOffset.value,
      })
      startLoop()
    })
}

function goBack() {
  const pages = Taro.getCurrentPages()
  if (pages.length > 1) {
    void Taro.navigateBack()
  } else {
    void Taro.reLaunch({ url: '/pages/skills/index' })
  }
}

function selectTheme(next: HearthThemeId) {
  themeId.value = next
  setHearthTheme(state, next)
  twistValue.value = state.twistValue
  vibrateLight()
}

function applyTwist(nextVal: number) {
  setTwistValue(state, nextVal)
  twistValue.value = state.twistValue
}

function onSliderChanging(event: unknown) {
  const raw = Number((event as { detail?: { value?: number } })?.detail?.value)
  if (Number.isFinite(raw)) applyTwist(raw / 100)
}

function onSliderChange(event: unknown) {
  const raw = Number((event as { detail?: { value?: number } })?.detail?.value)
  if (Number.isFinite(raw)) {
    applyTwist(raw / 100)
    vibrateLight()
  }
}

function pickPreset(val: number) {
  applyTwist(val)
  vibrateLight()
}

function onTouchStart(event: unknown) {
  const touch = (event as { touches?: Array<{ clientX?: number }> })?.touches?.[0]
  if (touch && typeof touch.clientX === 'number') {
    touchStartX = touch.clientX
    touchStartPan = panOffset.value
    touchMoved = false
  }
}

function onTouchMove(event: unknown) {
  if (!zoomed.value || !isPortrait.value) return
  const touch = (event as { touches?: Array<{ clientX?: number }> })?.touches?.[0]
  if (!touch || typeof touch.clientX !== 'number') return
  const dx = touch.clientX - touchStartX
  if (Math.abs(dx) > 6) touchMoved = true
  const maxPan = Math.max(1, canvasWidth * 0.62)
  panOffset.value = Math.max(0, Math.min(1, touchStartPan - dx / maxPan))
}

function onTapCanvas(event: unknown) {
  if (touchMoved) {
    touchMoved = false
    return
  }
  const detail = (event as { detail?: { x?: number; y?: number } })?.detail
  if (detail && typeof detail.x === 'number' && typeof detail.y === 'number') {
    const nx = (detail.x - lastVp.x) / lastVp.width
    const ny = (detail.y - lastVp.y) / lastVp.height
    const spec = currentTheme.value
    for (const s of state.stockings) {
      if (Math.hypot(nx - s.hookX, ny - (s.hookY + 0.08)) < 0.075) {
        nudgeProp(state, s.id)
        vibrateLight()
        return
      }
    }
    for (const prop of [...state.props].reverse()) {
      const halfW = prop.widthRatio * 0.58
      const halfH = prop.id === 'chair' ? 0.24 : 0.1
      if (Math.abs(nx - prop.nx) <= halfW && Math.abs(ny - prop.ny) <= halfH) {
        nudgeProp(state, prop.id)
        vibrateLight()
        return
      }
    }
    for (let i = 0; i < spec.candles.length; i += 1) {
      const c = spec.candles[i]!
      if (Math.hypot(nx - c.x, ny - c.y) < 0.065) {
        toggleCandle(state, i)
        vibrateLight()
        return
      }
    }
    if (hitTestNormRect(nx, ny, spec.window, 0.02)) {
      triggerWindowGust(state)
      vibrateLight()
      return
    }
  }
  stirFirebox(state, 0, -0.08, true)
  audio.triggerStoke()
  vibrateLight()
}

function toggleSound() {
  if (soundOn.value) {
    audio.stop()
    soundOn.value = false
    vibrateLight()
    return
  }
  const ok = audio.start()
  if (!ok) {
    void Taro.showToast({
      title: '当前环境暂不支持实时柴火声',
      icon: 'none',
      duration: 2000,
    })
    return
  }
  soundOn.value = true
  vibrateLight()
}

function toggleZoom() {
  zoomed.value = !zoomed.value
  if (zoomed.value) panOffset.value = 0.16
  vibrateLight()
}

function toggleImmerse() {
  immersed.value = !immersed.value
  vibrateLight()
}

const onWindowResizeHandler = () => {
  setTimeout(resizeCanvas, 80)
}

onMounted(() => {
  readSafeTop()
  if (typeof Taro.onWindowResize === 'function') {
    Taro.onWindowResize(onWindowResizeHandler)
  }
})

useReady(() => {
  initCanvas()
})

useDidShow(() => {
  setKeepScreen(true)
  if (ctx2d) startLoop()
})

useDidHide(() => {
  setKeepScreen(false)
  stopLoop()
  if (soundOn.value) {
    audio.stop()
    soundOn.value = false
  }
})

onUnmounted(() => {
  disposed = true
  setKeepScreen(false)
  stopLoop()
  audio.dispose()
  if (typeof Taro.offWindowResize === 'function') {
    Taro.offWindowResize(onWindowResizeHandler)
  }
})
</script>

<template>
  <view class="hearth-page">
    <canvas
      v-if="!canvasFailed"
      id="hearth-canvas"
      canvas-id="hearth-canvas"
      type="2d"
      class="hearth-canvas"
      :disable-scroll="true"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @tap="onTapCanvas"
    />

    <view v-else class="hearth-fallback">
      <text class="hearth-fallback-title">Gravity Hearth</text>
      <text class="hearth-fallback-desc">当前环境暂不支持 2D Canvas 实时渲染</text>
    </view>

    <!-- Row 1: capsule-aligned Back + single-line brand chip -->
    <view
      v-if="!immersed"
      class="hearth-top-hud"
      :style="{
        top: `${menuTop}px`,
        height: `${menuHeight}px`,
        right: `${controlsRightInset}px`,
      }"
    >
      <view class="hearth-top-left">
        <button class="hearth-icon-btn" aria-label="返回" @tap="goBack">
          <text class="hearth-icon-text">‹</text>
        </button>
        <view class="hearth-brand-chip">
          <text class="hearth-brand-title">{{ currentTheme.englishTitle }}</text>
          <text class="hearth-brand-sub">{{ twistText }} · {{ currentTheme.shortLabel }}</text>
        </view>
      </view>
    </view>

    <!-- Row 2: relaxed action pills below capsule so nothing wraps or crowds -->
    <view v-if="!immersed" class="hearth-sub-hud" :style="{ top: `${hudSubTop}px` }">
      <button v-if="isPortrait" class="hearth-action-pill" @tap="toggleZoom">
        <text class="hearth-mini-text">{{ zoomed ? '全览' : '放大' }}</text>
      </button>
      <button
        class="hearth-action-pill"
        :class="{ 'is-active': soundOn }"
        :aria-label="soundOn ? '静音' : '开启柴火声'"
        @tap="toggleSound"
      >
        <text class="hearth-mini-text">{{ soundOn ? '🔊 柴火声' : '🔇 静音' }}</text>
      </button>
      <button class="hearth-action-pill" @tap="toggleImmerse">
        <text class="hearth-mini-text">沉浸</text>
      </button>
    </view>

    <view
      v-else
      class="hearth-immerse-pill"
      :style="{ top: `${menuTop}px`, height: `${menuHeight}px` }"
      @tap="toggleImmerse"
    >
      <text class="hearth-immerse-text">显示控制</text>
    </view>

    <!-- Bottom sleek frosted Gravity Hearth dock -->
    <view v-if="!immersed" class="hearth-dock">
      <!-- 5 official themes compact switcher -->
      <scroll-view class="hearth-theme-scroll" :scroll-x="true" :show-scrollbar="false">
        <view class="hearth-theme-row">
          <button
            v-for="theme in HEARTH_THEMES"
            :key="theme.id"
            class="hearth-theme-pill"
            :class="{ 'is-active': themeId === theme.id }"
            @tap="selectTheme(theme.id)"
          >
            <text class="hearth-theme-label">{{ theme.shortLabel }}</text>
          </button>
        </view>
      </scroll-view>

      <!-- Active theme's 4 official presets -->
      <view class="hearth-preset-row">
        <button
          v-for="(preset, idx) in currentTheme.twist.presets"
          :key="preset.shortValue"
          class="hearth-preset-btn"
          :class="{ 'is-active': activePresetIdx === idx }"
          @tap="pickPreset(preset.value)"
        >
          <text class="hearth-preset-val">{{ preset.shortValue }}</text>
          <text class="hearth-preset-name">{{ preset.label }}</text>
        </button>
      </view>

      <!-- Gradient twist slider -->
      <view class="hearth-slider-row">
        <text class="hearth-slider-label">{{ currentTheme.twist.label }}</text>
        <slider
          class="hearth-slider"
          :min="sliderMin"
          :max="sliderMax"
          :step="1"
          :value="sliderValue"
          activeColor="#ff9442"
          backgroundColor="rgba(104, 156, 255, 0.36)"
          block-color="#fff4df"
          :block-size="18"
          @changing="onSliderChanging"
          @change="onSliderChange"
        />
        <text class="hearth-slider-val">{{ twistText }}</text>
      </view>

      <text class="hearth-hint">轻点猫、书、沙发、袜子、蜡烛或窗户 · 点炉膛搅动火星</text>
    </view>
  </view>
</template>
