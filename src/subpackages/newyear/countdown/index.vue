<script setup lang="ts">
import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { usePageShare } from '../../../composables/use-page-share'
import {
  computeCountdownSnapshot,
  createDemoCountdownTarget,
  createFireworkState,
  getNextNewYearTarget,
  launchFirework,
  msUntilNextSecondTick,
  stepFireworkState,
  type CountdownSnapshot,
  type FireworkState,
} from '../../../lib/countdown'
import { storage } from '../../../lib/platform'
import { stampMidnightWitness } from '../../../lib/time-capsule'
import './index.scss'

usePageShare('2027 跨年翻页钟 · 一起倒数迎接新年', '/subpackages/newyear/countdown/index')

interface FlipSlot {
  curr: string
  prev: string
  seq: number
  flipping: boolean
}

interface Canvas2DNodeLike {
  width: number
  height: number
  getContext: (type: '2d') => CanvasRenderingContext2D | null
  requestAnimationFrame?: (cb: () => void) => number
  cancelAnimationFrame?: (id: number) => void
}

const initNow = Date.now()
const initTarget = getNextNewYearTarget(initNow)

const targetYear = ref(initTarget.targetYear)
const targetMs = ref(initTarget.targetMs)
const isDemoMode = ref(false)
const isFullscreen = ref(false)
const isLandscape = ref(false)
const hudVisible = ref(true)
const demoPanelOpen = ref(false)
const welcomeModalOpen = ref(false)
const snapshot = ref<CountdownSnapshot>(
  computeCountdownSnapshot(initNow, initTarget.targetMs, initTarget.targetYear),
)

const statusBarTop = ref(24)
const menuTop = ref(30)
const menuHeight = ref(32)
const hudSubTop = ref(72)
let tickTimer: ReturnType<typeof setTimeout> | null = null
let hasCelebratedTarget = false
let lastVibratedSecond = -1

// Flip digit states keyed by group ('d0','d1','d2','h0','h1','m0','m1','s0','s1')
const digitSlots = reactive<Record<string, FlipSlot>>({})
const flipClearTimers = new Map<string, ReturnType<typeof setTimeout>>()

function syncSlot(key: string, nextChar: string, animate: boolean) {
  const existing = digitSlots[key]
  if (!existing) {
    digitSlots[key] = { curr: nextChar, prev: nextChar, seq: 0, flipping: false }
    return
  }
  if (existing.curr === nextChar) return
  existing.prev = existing.curr
  existing.curr = nextChar
  existing.seq += 1
  if (animate) {
    existing.flipping = true
    const oldTimer = flipClearTimers.get(key)
    if (oldTimer) clearTimeout(oldTimer)
    const timer = setTimeout(() => {
      if (digitSlots[key]) digitSlots[key].flipping = false
      flipClearTimers.delete(key)
    }, 620)
    flipClearTimers.set(key, timer)
  } else {
    existing.flipping = false
  }
}

function syncAllSlots(snap: CountdownSnapshot, animate: boolean) {
  const d = snap.digits.d
  const h = snap.digits.h
  const m = snap.digits.m
  const s = snap.digits.s
  for (let i = 0; i < d.length; i++) syncSlot(`d${i}`, d[i]!, animate)
  syncSlot('h0', h[0]!, animate)
  syncSlot('h1', h[1]!, animate)
  syncSlot('m0', m[0]!, animate)
  syncSlot('m1', m[1]!, animate)
  syncSlot('s0', s[0]!, animate)
  syncSlot('s1', s[1]!, animate)
}

syncAllSlots(snapshot.value, false)

const dayDigitKeys = computed(() =>
  Array.from({ length: snapshot.value.digits.d.length }, (_, i) => `d${i}`),
)
const isFinalTen = computed(() => snapshot.value.phase === 'final-ten')
const isArrived = computed(() => snapshot.value.phase === 'arrived')
const showDayGroup = computed(() => snapshot.value.days > 0)
const showTopAndBottomHud = computed(() => !isFullscreen.value || hudVisible.value)

/* ------------------------------- Fireworks ------------------------------- */
let fwCanvas: Canvas2DNodeLike | null = null
let fwCtx: CanvasRenderingContext2D | null = null
let fwWidth = 375
let fwHeight = 667
let fwRafId: number | null = null
let fwTimer: ReturnType<typeof setTimeout> | null = null
let fwLoopActive = false
let fwLastAt = 0
let fwState: FireworkState = createFireworkState()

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
  try {
    if (typeof Taro.getWindowInfo === 'function') {
      const info = Taro.getWindowInfo()
      sbTop = Math.max(12, info.statusBarHeight || 24)
    } else {
      const sys = Taro.getSystemInfoSync()
      sbTop = Math.max(12, sys.statusBarHeight || 24)
    }
  } catch {
    sbTop = 24
  }
  statusBarTop.value = sbTop
  menuTop.value = sbTop + 6
  menuHeight.value = 32
  hudSubTop.value = sbTop + 48
  try {
    if (typeof Taro.getMenuButtonBoundingClientRect === 'function') {
      const rect = Taro.getMenuButtonBoundingClientRect()
      if (rect && rect.height > 0 && rect.bottom > 0) {
        menuTop.value = rect.top
        menuHeight.value = rect.height
        hudSubTop.value = rect.bottom + 10
      }
    }
  } catch {
    // Keep statusBar-based fallbacks when capsule metrics are unavailable.
  }
}

function stopFireworks() {
  fwLoopActive = false
  if (fwRafId !== null && fwCanvas && typeof fwCanvas.cancelAnimationFrame === 'function') {
    fwCanvas.cancelAnimationFrame(fwRafId)
  }
  fwRafId = null
  if (fwTimer !== null) {
    clearTimeout(fwTimer)
    fwTimer = null
  }
}

function drawFireworksFrame() {
  if (!fwCtx) return
  const ctx = fwCtx
  ctx.clearRect(0, 0, fwWidth, fwHeight)

  for (const r of fwState.rockets) {
    ctx.beginPath()
    ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2)
    ctx.fillStyle = '#fff3d1'
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(r.x, r.y)
    ctx.lineTo(r.x - r.vx * 0.05, r.y + 18)
    ctx.strokeStyle = 'rgba(246, 211, 139, 0.5)'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  for (const p of fwState.particles) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = p.color
    if (p.kind === 'spark') {
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
    }
    ctx.restore()
  }
}

function scheduleNextFwFrame() {
  if (!fwLoopActive || !fwCanvas) return
  if (typeof fwCanvas.requestAnimationFrame === 'function') {
    fwRafId = fwCanvas.requestAnimationFrame(tickFireworks)
  } else {
    fwTimer = setTimeout(tickFireworks, 16)
  }
}

function tickFireworks() {
  if (!fwLoopActive || !fwCtx) return
  const now = Date.now()
  const dt = Math.min(0.05, Math.max(0, fwLastAt ? (now - fwLastAt) / 1000 : 0.016))
  fwLastAt = now
  stepFireworkState(fwState, dt, fwWidth, fwHeight)
  drawFireworksFrame()
  scheduleNextFwFrame()
}

function initAndStartFireworks() {
  void nextTick(() => {
    if (fwCtx && fwCanvas) {
      if (!fwLoopActive) {
        fwLoopActive = true
        fwLastAt = Date.now()
        launchFirework(fwState, fwWidth, fwHeight, fwWidth * 0.3, fwHeight * 0.24)
        launchFirework(fwState, fwWidth, fwHeight, fwWidth * 0.7, fwHeight * 0.28)
        scheduleNextFwFrame()
      }
      return
    }
    Taro.createSelectorQuery()
      .select('#ny-fireworks-canvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const info = res?.[0] as
          | { node?: Canvas2DNodeLike; width?: number; height?: number }
          | undefined
        if (!info?.node) return
        const dpr = getPixelRatio()
        fwWidth = Math.max(240, Math.round(info.width || 375))
        fwHeight = Math.max(360, Math.round(info.height || 667))
        info.node.width = Math.round(fwWidth * dpr)
        info.node.height = Math.round(fwHeight * dpr)
        const ctx = info.node.getContext('2d')
        if (!ctx) return
        ctx.scale(dpr, dpr)
        fwCanvas = info.node
        fwCtx = ctx
        fwState = createFireworkState()
        launchFirework(fwState, fwWidth, fwHeight, fwWidth * 0.28, fwHeight * 0.24)
        launchFirework(fwState, fwWidth, fwHeight, fwWidth * 0.72, fwHeight * 0.22)
        launchFirework(fwState, fwWidth, fwHeight, fwWidth * 0.5, fwHeight * 0.18)
        fwLoopActive = true
        fwLastAt = Date.now()
        scheduleNextFwFrame()
      })
  })
}

/* ----------------------------- Timer & Modes ----------------------------- */
function clearTickTimer() {
  if (tickTimer !== null) {
    clearTimeout(tickTimer)
    tickTimer = null
  }
}

function vibrate(type: 'light' | 'medium' | 'heavy' | 'long') {
  if (type === 'long') {
    if (typeof Taro.vibrateLong === 'function') {
      void Taro.vibrateLong().catch(() => {})
    }
    return
  }
  if (typeof Taro.vibrateShort === 'function') {
    void Taro.vibrateShort({ type }).catch(() => {})
  }
}

function setKeepScreen(on: boolean) {
  if (typeof Taro.setKeepScreenOn === 'function') {
    void Taro.setKeepScreenOn({ keepScreenOn: on }).catch(() => {})
  }
}

function onArrivedCelebration() {
  if (hasCelebratedTarget) return
  hasCelebratedTarget = true
  welcomeModalOpen.value = true
  vibrate('long')
  initAndStartFireworks()
}

function updateTick(animateFlip: boolean) {
  const now = Date.now()
  const snap = computeCountdownSnapshot(now, targetMs.value, targetYear.value)
  snapshot.value = snap
  syncAllSlots(snap, animateFlip)

  if (snap.phase === 'final-ten' && snap.totalSeconds !== lastVibratedSecond) {
    lastVibratedSecond = snap.totalSeconds
    vibrate(snap.totalSeconds <= 3 ? 'heavy' : 'light')
  }

  if (snap.phase === 'arrived') {
    onArrivedCelebration()
    clearTickTimer()
    return
  }

  clearTickTimer()
  tickTimer = setTimeout(() => updateTick(true), msUntilNextSecondTick(now, targetMs.value))
}

function startDemo(seconds: number) {
  demoPanelOpen.value = false
  hasCelebratedTarget = false
  lastVibratedSecond = -1
  welcomeModalOpen.value = false
  stopFireworks()
  fwCanvas = null
  fwCtx = null

  const now = Date.now()
  const realTarget = getNextNewYearTarget(now)
  const demo = createDemoCountdownTarget(now, seconds, realTarget.targetYear)
  isDemoMode.value = true
  targetYear.value = demo.targetYear
  targetMs.value = demo.targetMs
  vibrate('light')
  updateTick(false)
}

function exitDemo() {
  demoPanelOpen.value = false
  hasCelebratedTarget = false
  lastVibratedSecond = -1
  welcomeModalOpen.value = false
  stopFireworks()
  fwCanvas = null
  fwCtx = null

  const now = Date.now()
  const realTarget = getNextNewYearTarget(now)
  isDemoMode.value = false
  targetYear.value = realTarget.targetYear
  targetMs.value = realTarget.targetMs
  vibrate('light')
  updateTick(false)
}

function toggleFullscreen() {
  isFullscreen.value = !isFullscreen.value
  hudVisible.value = !isFullscreen.value
  demoPanelOpen.value = false
  vibrate('light')
}

function toggleLandscape() {
  isLandscape.value = !isLandscape.value
  demoPanelOpen.value = false
  vibrate('light')
}

function onStageTap() {
  if (isArrived.value && fwCtx) {
    launchFirework(fwState, fwWidth, fwHeight)
    vibrate('light')
  }
  if (isFullscreen.value) {
    hudVisible.value = !hudVisible.value
  }
}

function goBack() {
  const pages = Taro.getCurrentPages()
  if (pages.length > 1) {
    void Taro.navigateBack()
  } else {
    void Taro.reLaunch({ url: '/pages/skills/index' })
  }
}

function stampAndOpenCapsule() {
  stampMidnightWitness(storage)
  welcomeModalOpen.value = false
  void Taro.navigateTo({ url: '/subpackages/newyear/time-capsule/index' })
}

function keepWatchingFireworks() {
  welcomeModalOpen.value = false
  if (fwCtx) {
    launchFirework(fwState, fwWidth, fwHeight, fwWidth * 0.25, fwHeight * 0.25)
    launchFirework(fwState, fwWidth, fwHeight, fwWidth * 0.75, fwHeight * 0.24)
  }
}

onMounted(() => {
  readSafeTop()
})

useDidShow(() => {
  setKeepScreen(true)
  updateTick(false)
  if (snapshot.value.phase === 'arrived') {
    initAndStartFireworks()
  }
})

useDidHide(() => {
  setKeepScreen(false)
  clearTickTimer()
  stopFireworks()
})

onUnmounted(() => {
  setKeepScreen(false)
  clearTickTimer()
  stopFireworks()
  for (const timer of flipClearTimers.values()) clearTimeout(timer)
  flipClearTimers.clear()
})
</script>

<template>
  <view class="cd-page" :class="{ 'is-final-ten': isFinalTen, 'is-arrived': isArrived }">
    <view class="cd-bg-glow" aria-hidden="true" />

    <!-- Fireworks canvas (active on arrival) -->
    <canvas
      v-if="isArrived"
      id="ny-fireworks-canvas"
      canvas-id="ny-fireworks-canvas"
      type="2d"
      class="cd-fireworks-canvas"
    />

    <!-- Top navigation HUD (left side aligned with capsule) -->
    <view
      v-show="showTopAndBottomHud"
      class="cd-top-hud"
      :style="{ top: `${menuTop}px`, height: `${menuHeight}px` }"
    >
      <view class="cd-hud-left">
        <view
          class="cd-icon-btn"
          hover-class="is-pressed"
          :hover-stay-time="100"
          role="button"
          aria-label="返回"
          @tap.stop="goBack"
        >
          <view class="cd-back-chevron" aria-hidden="true" />
        </view>
        <view v-if="isDemoMode" class="cd-demo-badge">
          <text class="cd-demo-badge-text">演示模式</text>
        </view>
      </view>
    </view>

    <!-- Mode toggles placed safely below WeChat capsule button -->
    <view
      v-show="showTopAndBottomHud"
      class="cd-mode-hud"
      :style="{ top: `${hudSubTop}px` }"
    >
      <button
        class="cd-pill-btn"
        :class="{ 'is-active': isLandscape }"
        @tap.stop="toggleLandscape"
      >
        {{ isLandscape ? '竖屏' : '横屏' }}
      </button>
      <button
        class="cd-pill-btn"
        :class="{ 'is-active': isFullscreen }"
        @tap.stop="toggleFullscreen"
      >
        {{ isFullscreen ? '退出全屏' : '全屏' }}
      </button>
    </view>

    <!-- Main clock stage (rotates 90deg in desk landscape mode) -->
    <view
      class="cd-stage"
      :class="{ 'is-landscape': isLandscape }"
      @tap="onStageTap"
    >
      <!-- Arrived background state -->
      <view v-if="isArrived" class="cd-arrived-banner">
        <text class="cd-arrived-kicker">HAPPY NEW YEAR · {{ targetYear }}</text>
        <text class="cd-arrived-title">欢迎来到 {{ targetYear }} 年</text>
      </view>

      <!-- Final 10-second dramatic climax -->
      <view v-else-if="isFinalTen" class="cd-climax-wrap">
        <text class="cd-climax-kicker">距离 {{ targetYear }} 年还有</text>
        <view class="cd-climax-ring-wrap">
          <view :key="`ring-${snapshot.totalSeconds}`" class="cd-climax-ring" />
          <view
            :key="`num-${snapshot.totalSeconds}`"
            class="cd-climax-num-wrap"
            :class="{ 'is-urgent': snapshot.totalSeconds <= 3 }"
          >
            <text class="cd-climax-num">{{ snapshot.totalSeconds }}</text>
          </view>
        </view>
        <text class="cd-climax-foot">准备迎接崭新的一年</text>
      </view>

      <!-- Mechanical 3D Flip Clock -->
      <view v-else class="cd-clock-wrap">
        <text class="cd-clock-kicker">
          {{ isDemoMode ? `模拟演示 · 即将迈入 ${targetYear}` : `距离 ${targetYear} 年元旦` }}
        </text>
        <text class="cd-clock-sub">
          {{ showDayGroup ? '北京时间 00:00:00' : '跨年最后时刻 · 北京时间' }}
        </text>

        <view class="cd-flip-groups" :class="{ 'is-compact': !showDayGroup }">
          <!-- Days (shown only when > 0) -->
          <template v-if="showDayGroup">
            <view class="cd-unit-group">
              <view class="cd-unit-digits">
                <view v-for="k in dayDigitKeys" :key="k" class="flip-digit">
                  <view class="flip-half flip-static-top">
                    <text class="flip-glyph">{{ digitSlots[k]?.curr }}</text>
                  </view>
                  <view class="flip-half flip-static-bottom">
                    <text class="flip-glyph">{{
                      digitSlots[k]?.flipping ? digitSlots[k]?.prev : digitSlots[k]?.curr
                    }}</text>
                  </view>
                  <template v-if="digitSlots[k]?.flipping">
                    <view :key="`ft-${digitSlots[k]!.seq}`" class="flip-half flip-flap-top">
                      <text class="flip-glyph">{{ digitSlots[k]?.prev }}</text>
                    </view>
                    <view :key="`fb-${digitSlots[k]!.seq}`" class="flip-half flip-flap-bottom">
                      <text class="flip-glyph">{{ digitSlots[k]?.curr }}</text>
                    </view>
                  </template>
                  <view class="flip-hinge" />
                </view>
              </view>
              <text class="cd-unit-label">天</text>
            </view>
            <text class="cd-colon">:</text>
          </template>

          <!-- Hours -->
          <view class="cd-unit-group">
            <view class="cd-unit-digits">
              <view v-for="k in ['h0', 'h1']" :key="k" class="flip-digit">
                <view class="flip-half flip-static-top">
                  <text class="flip-glyph">{{ digitSlots[k]?.curr }}</text>
                </view>
                <view class="flip-half flip-static-bottom">
                  <text class="flip-glyph">{{
                    digitSlots[k]?.flipping ? digitSlots[k]?.prev : digitSlots[k]?.curr
                  }}</text>
                </view>
                <template v-if="digitSlots[k]?.flipping">
                  <view :key="`ft-${digitSlots[k]!.seq}`" class="flip-half flip-flap-top">
                    <text class="flip-glyph">{{ digitSlots[k]?.prev }}</text>
                  </view>
                  <view :key="`fb-${digitSlots[k]!.seq}`" class="flip-half flip-flap-bottom">
                    <text class="flip-glyph">{{ digitSlots[k]?.curr }}</text>
                  </view>
                </template>
                <view class="flip-hinge" />
              </view>
            </view>
            <text class="cd-unit-label">时</text>
          </view>

          <text class="cd-colon">:</text>

          <!-- Minutes -->
          <view class="cd-unit-group">
            <view class="cd-unit-digits">
              <view v-for="k in ['m0', 'm1']" :key="k" class="flip-digit">
                <view class="flip-half flip-static-top">
                  <text class="flip-glyph">{{ digitSlots[k]?.curr }}</text>
                </view>
                <view class="flip-half flip-static-bottom">
                  <text class="flip-glyph">{{
                    digitSlots[k]?.flipping ? digitSlots[k]?.prev : digitSlots[k]?.curr
                  }}</text>
                </view>
                <template v-if="digitSlots[k]?.flipping">
                  <view :key="`ft-${digitSlots[k]!.seq}`" class="flip-half flip-flap-top">
                    <text class="flip-glyph">{{ digitSlots[k]?.prev }}</text>
                  </view>
                  <view :key="`fb-${digitSlots[k]!.seq}`" class="flip-half flip-flap-bottom">
                    <text class="flip-glyph">{{ digitSlots[k]?.curr }}</text>
                  </view>
                </template>
                <view class="flip-hinge" />
              </view>
            </view>
            <text class="cd-unit-label">分</text>
          </view>

          <text class="cd-colon">:</text>

          <!-- Seconds -->
          <view class="cd-unit-group">
            <view class="cd-unit-digits">
              <view v-for="k in ['s0', 's1']" :key="k" class="flip-digit is-seconds">
                <view class="flip-half flip-static-top">
                  <text class="flip-glyph">{{ digitSlots[k]?.curr }}</text>
                </view>
                <view class="flip-half flip-static-bottom">
                  <text class="flip-glyph">{{
                    digitSlots[k]?.flipping ? digitSlots[k]?.prev : digitSlots[k]?.curr
                  }}</text>
                </view>
                <template v-if="digitSlots[k]?.flipping">
                  <view :key="`ft-${digitSlots[k]!.seq}`" class="flip-half flip-flap-top">
                    <text class="flip-glyph">{{ digitSlots[k]?.prev }}</text>
                  </view>
                  <view :key="`fb-${digitSlots[k]!.seq}`" class="flip-half flip-flap-bottom">
                    <text class="flip-glyph">{{ digitSlots[k]?.curr }}</text>
                  </view>
                </template>
                <view class="flip-hinge" />
              </view>
            </view>
            <text class="cd-unit-label">秒</text>
          </view>
        </view>
      </view>
    </view>

    <!-- Bottom control capsule & Demo entry -->
    <view v-show="showTopAndBottomHud" class="cd-bottom-hud">
      <view v-if="demoPanelOpen" class="cd-demo-sheet" @tap.stop>
        <text class="cd-demo-sheet-title">模拟跨年演示</text>
        <text class="cd-demo-sheet-desc">提前体验 10 秒倒计时与零点烟花盛典，不影响真实时间。</text>
        <button class="cd-demo-action is-primary" @tap="startDemo(15)">
          模拟最后 15 秒跨年
        </button>
        <button class="cd-demo-action" @tap="startDemo(2)">
          直接预览零点盛典
        </button>
        <button v-if="isDemoMode" class="cd-demo-action is-exit" @tap="exitDemo">
          退出模拟 · 回到真实时间
        </button>
      </view>

      <view class="cd-bottom-bar">
        <button
          class="cd-bottom-btn"
          :class="{ 'is-active': demoPanelOpen || isDemoMode }"
          @tap.stop="demoPanelOpen = !demoPanelOpen"
        >
          {{ isDemoMode ? '演示中 · 切换' : '模拟演示' }}
        </button>
        <button v-if="isDemoMode" class="cd-bottom-btn is-exit" @tap.stop="exitDemo">
          回到真实时间
        </button>
        <text v-else class="cd-bottom-tip">守岁时已自动保持屏幕常亮</text>
      </view>
    </view>

    <!-- Midnight Welcome Modal -->
    <view v-if="welcomeModalOpen" class="cd-modal-mask" @tap.stop>
      <view class="cd-modal-card" role="dialog" :aria-label="`欢迎来到 ${targetYear} 年`">
        <text class="cd-modal-kicker">NEW YEAR ARRIVED</text>
        <text class="cd-modal-year">{{ targetYear }}</text>
        <text class="cd-modal-title">欢迎来到 {{ targetYear }} 年</text>
        <text class="cd-modal-desc">
          旧岁的星光已经收好，愿你在新的一年里所念皆如愿，三餐温热，自由自在。
        </text>

        <button class="cd-modal-btn is-primary" @tap="stampAndOpenCapsule">
          为时光船票盖零点印章
        </button>
        <button class="cd-modal-btn" @tap="keepWatchingFireworks">
          继续看烟花
        </button>
        <button v-if="isDemoMode" class="cd-modal-link" @tap="exitDemo">
          退出模拟 · 回到真实时间
        </button>
      </view>
    </view>
  </view>
</template>
