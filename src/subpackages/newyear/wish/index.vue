<script setup lang="ts">
import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import PosterPreviewModal from '../../../components/PosterPreviewModal.vue'
import { usePageShare } from '../../../composables/use-page-share'
import { createPageMotion, listenWhenReady } from '../../../lib/motion'
import {
  NEWYEAR_WISH_SLIPS,
  drawNewYearWish,
  getNewYearWishById,
  loadSavedNewYearWish,
  saveNewYearWish,
  type NewYearWishSlip,
} from '../../../lib/newyear-wish'
import { storage } from '../../../lib/platform'
import { exportCanvasToTempFile, queryCanvas2DNode } from '../../../lib/poster-save'
import { createShakeDetector } from '../../../lib/shake'
import { shanghaiDate } from '../../../shared/date'
import './index.scss'

usePageShare('2027 年度第一签 · 揭封属于你的新年关键字', '/subpackages/newyear/wish/index')

const savedInit = loadSavedNewYearWish(storage)
const currentSlip = ref<NewYearWishSlip | null>(
  savedInit ? getNewYearWishById(savedInit.slipId) : null,
)
const revealSeq = ref(0)
const holding = ref(false)
const isDrawing = ref(false)
const justRevealed = ref(false)
const rollingKeyword = ref('')
const drawSource = ref<'tap' | 'shake'>('tap')
const savingPoster = ref(false)
const canvasActive = ref(false)
const previewVisible = ref(false)
const previewImagePath = ref('')

let holdTimer: ReturnType<typeof setTimeout> | null = null
let holdCompleted = false
let drawRollTimer: ReturnType<typeof setInterval> | null = null
let drawFinishTimer: ReturnType<typeof setTimeout> | null = null
let revealResetTimer: ReturnType<typeof setTimeout> | null = null
let hapticTimers: ReturnType<typeof setTimeout>[] = []

const KEYWORDS = NEWYEAR_WISH_SLIPS.map((s) => s.keyword)

function clearDrawTimers() {
  if (drawRollTimer) {
    clearInterval(drawRollTimer)
    drawRollTimer = null
  }
  if (drawFinishTimer) {
    clearTimeout(drawFinishTimer)
    drawFinishTimer = null
  }
  if (revealResetTimer) {
    clearTimeout(revealResetTimer)
    revealResetTimer = null
  }
  for (const timer of hapticTimers) clearTimeout(timer)
  hapticTimers = []
  isDrawing.value = false
}

function pickRandomKeyword(exclude: string): string {
  const pool = KEYWORDS.filter((k) => k !== exclude)
  const list = pool.length > 0 ? pool : KEYWORDS
  return list[Math.floor(Math.random() * list.length)] ?? '启'
}

// Shake-to-draw support
const pageMotion = createPageMotion()
let detectShake = createShakeDetector()
let shakeGeneration = 0
let shakeActive = false

function vibrate(type: 'light' | 'medium' | 'heavy' = 'light') {
  if (typeof Taro.vibrateShort !== 'function') return
  try {
    const maybePromise = Taro.vibrateShort({ type }) as Promise<unknown> | undefined
    if (maybePromise && typeof maybePromise.catch === 'function') {
      void maybePromise.catch(() => {})
    }
  } catch {
    // Ignore unsupported vibration errors
  }
}

function drawSlip(source: 'tap' | 'shake' = 'tap') {
  if (isDrawing.value) return
  clearDrawTimers()
  holding.value = false
  isDrawing.value = true
  justRevealed.value = false
  drawSource.value = source
  rollingKeyword.value = pickRandomKeyword(currentSlip.value?.keyword ?? '')
  vibrate('light')
  hapticTimers = [
    setTimeout(() => vibrate('light'), 220),
    setTimeout(() => vibrate('light'), 440),
  ]

  drawRollTimer = setInterval(() => {
    rollingKeyword.value = pickRandomKeyword(rollingKeyword.value)
  }, 75)

  drawFinishTimer = setTimeout(() => {
    drawFinishTimer = null
    if (drawRollTimer) {
      clearInterval(drawRollTimer)
      drawRollTimer = null
    }
    for (const timer of hapticTimers) clearTimeout(timer)
    hapticTimers = []

    try {
      const next = drawNewYearWish('all', currentSlip.value?.id ?? null)
      currentSlip.value = next
      revealSeq.value += 1
      justRevealed.value = true
      saveNewYearWish(storage, {
        slipId: next.id,
        personalNote: '',
        updatedAt: shanghaiDate(),
      })
      vibrate('medium')
    } finally {
      isDrawing.value = false
    }

    revealResetTimer = setTimeout(() => {
      revealResetTimer = null
      justRevealed.value = false
    }, 900)
  }, 720)
}

function onHoldStart() {
  if (isDrawing.value) return
  holdCompleted = false
  holding.value = true
  vibrate('light')
  if (holdTimer) clearTimeout(holdTimer)
  holdTimer = setTimeout(() => {
    holdTimer = null
    holding.value = false
    holdCompleted = true
    drawSlip('tap')
  }, 560)
}

function onHoldEnd() {
  if (holdTimer) {
    clearTimeout(holdTimer)
    holdTimer = null
  }
  if (!holding.value) {
    holdCompleted = false
    return
  }
  holding.value = false
  // Allow quick tap to draw as well for accessibility / impatient users
  if (!holdCompleted && !isDrawing.value) {
    drawSlip('tap')
  }
  holdCompleted = false
}

function onHoldCancel() {
  if (holdTimer) {
    clearTimeout(holdTimer)
    holdTimer = null
  }
  holding.value = false
  holdCompleted = false
}

const onAcceleration = (sample: { x: number; y: number; z: number }) => {
  if (!shakeActive || isDrawing.value) {
    detectShake = createShakeDetector()
    return
  }
  if (detectShake(sample)) {
    drawSlip('shake')
  }
}

function startShake() {
  if (shakeActive) return
  const token = ++shakeGeneration
  detectShake = createShakeDetector()
  shakeActive = true
  void listenWhenReady(pageMotion, onAcceleration, () => token === shakeGeneration).catch(() => {
    if (token === shakeGeneration) shakeActive = false
  })
}

function stopShake() {
  shakeGeneration++
  shakeActive = false
  void pageMotion.stop().catch(() => {})
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  let line = ''
  let curY = y
  for (const ch of text) {
    const test = line + ch
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY)
      line = ch
      curY += lineHeight
    } else {
      line = test
    }
  }
  if (line) ctx.fillText(line, x, curY)
  return curY + lineHeight
}

async function openPosterPreview() {
  const slip = currentSlip.value
  if (!slip || savingPoster.value) return
  savingPoster.value = true
  canvasActive.value = true
  try {
    await nextTick()
    const canvas = await queryCanvas2DNode('#wish-poster-canvas')
    if (!canvas) throw new Error('no canvas')
    const W = 600
    const H = 760
    const dpr = 2
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no ctx')
    ctx.scale(dpr, dpr)

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#1e0810')
    bg.addColorStop(0.5, '#35101b')
    bg.addColorStop(1, '#14060b')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Gold border frame
    ctx.strokeStyle = '#e8c479'
    ctx.lineWidth = 3
    ctx.strokeRect(26, 26, W - 52, H - 52)
    ctx.strokeStyle = 'rgba(232, 196, 121, 0.35)'
    ctx.lineWidth = 1
    ctx.strokeRect(36, 36, W - 72, H - 72)

    // Header
    ctx.textAlign = 'center'
    ctx.fillStyle = '#e8c479'
    ctx.font = 'bold 18px sans-serif'
    ctx.fillText(`2027 年度第一签 · ${slip.code}`, W / 2, 88)

    // Giant keyword disc
    ctx.beginPath()
    ctx.arc(W / 2, 232, 88, 0, Math.PI * 2)
    ctx.fillStyle = '#7e1422'
    ctx.fill()
    ctx.strokeStyle = '#f6d38b'
    ctx.lineWidth = 3
    ctx.stroke()

    ctx.fillStyle = '#ffeab8'
    ctx.font = 'bold 96px serif'
    ctx.textBaseline = 'middle'
    ctx.fillText(slip.keyword, W / 2, 232)

    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = 'rgba(246, 211, 139, 0.8)'
    ctx.font = 'bold 20px serif'
    ctx.fillText(slip.pinyin, W / 2, 360)

    ctx.fillStyle = '#fff5e0'
    ctx.font = 'bold 30px serif'
    ctx.fillText(slip.title, W / 2, 416)

    // Motto
    ctx.fillStyle = 'rgba(245, 224, 190, 0.88)'
    ctx.font = '22px sans-serif'
    let nextY = drawWrappedText(ctx, slip.motto, W / 2, 476, 440, 36)

    // Micro action box
    nextY += 20
    ctx.fillStyle = 'rgba(246, 211, 139, 0.1)'
    ctx.fillRect(68, nextY, W - 136, 98)
    ctx.strokeStyle = 'rgba(246, 211, 139, 0.35)'
    ctx.strokeRect(68, nextY, W - 136, 98)
    ctx.fillStyle = '#f6d38b'
    ctx.font = 'bold 16px sans-serif'
    ctx.fillText('新年第一件小事', W / 2, nextY + 30)
    ctx.fillStyle = '#fff3dc'
    ctx.font = '19px sans-serif'
    drawWrappedText(ctx, slip.microAction, W / 2, nextY + 62, 410, 28)

    // Footer
    ctx.fillStyle = 'rgba(246, 211, 139, 0.6)'
    ctx.font = '16px sans-serif'
    ctx.fillText(`年度幸运色：${slip.luckyColor}  ·  PickOne 选一个就好`, W / 2, 704)

    const tempFilePath = await exportCanvasToTempFile(canvas, { fileType: 'png' })
    previewImagePath.value = tempFilePath
    previewVisible.value = true
  } catch {
    void Taro.showToast({ title: '生成预览图失败，请稍后重试', icon: 'none' })
  } finally {
    canvasActive.value = false
    savingPoster.value = false
  }
}

onMounted(() => startShake())
useDidShow(() => startShake())
useDidHide(() => {
  stopShake()
  clearDrawTimers()
})
onUnmounted(() => {
  stopShake()
  clearDrawTimers()
  if (holdTimer) clearTimeout(holdTimer)
})
</script>

<template>
  <view class="wish-page">
    <view class="wish-glow" aria-hidden="true" />

    <view class="wish-inner">
      <view class="wish-header">
        <text class="wish-kicker">2027 · ANNUAL FORTUNE</text>
        <text class="wish-title">拆启你的年度第一签</text>
        <text class="wish-sub">长按火漆印章或摇一摇揭封你的年度关键字</text>
      </view>

      <!-- Revealed slip card -->
      <view
        v-if="currentSlip"
        class="wish-card"
        :class="[
          `tone-${currentSlip.tone}`,
          {
            'is-drawing': isDrawing,
            'is-shake-draw': isDrawing && drawSource === 'shake',
            'is-revealed': justRevealed,
          },
        ]"
      >
        <view class="wish-card-sheen" aria-hidden="true" />
        <view class="wish-card-meta">
          <text class="wish-card-code">{{ currentSlip.code }}</text>
          <view class="wish-color-chip">
            <view
              class="wish-color-dot"
              :style="{ background: currentSlip.luckyColorHex }"
            />
            <text class="wish-color-name">{{ currentSlip.luckyColor }}</text>
          </view>
        </view>

        <view class="wish-disc-stage">
          <view v-if="isDrawing" class="wish-disc-halo" aria-hidden="true" />
          <view
            v-if="justRevealed"
            :key="`burst-${revealSeq}`"
            class="wish-spark-burst"
            aria-hidden="true"
          >
            <view v-for="n in 8" :key="n" class="wish-spark" :class="`spark-${n}`" />
          </view>
          <view class="wish-keyword-disc">
            <text class="wish-keyword">{{ isDrawing ? rollingKeyword : currentSlip.keyword }}</text>
          </view>
        </view>
        <text class="wish-pinyin" :class="{ 'is-dimmed': isDrawing }">{{ currentSlip.pinyin }}</text>
        <text class="wish-card-title" :class="{ 'is-dimmed': isDrawing }">{{ currentSlip.title }}</text>
        <text class="wish-card-motto" :class="{ 'is-dimmed': isDrawing }">{{ currentSlip.motto }}</text>

        <view class="wish-action-box" :class="{ 'is-dimmed': isDrawing }">
          <text class="wish-action-kicker">新年第一件小事</text>
          <text class="wish-action-text">{{ currentSlip.microAction }}</text>
        </view>
      </view>

      <!-- Unopened wax-seal envelope -->
      <view v-else class="wish-envelope" :class="{ 'is-drawing': isDrawing }">
        <view class="wish-env-flap" />
        <view v-if="isDrawing" class="wish-env-glow" aria-hidden="true" />
        <text class="wish-env-label" :class="{ 'is-rolling': isDrawing }">
          {{ isDrawing ? rollingKeyword || '启' : '2027 封缄签函' }}
        </text>
      </view>

      <!-- Hold-to-unseal wax seal button -->
      <view class="wish-seal-area">
        <view
          class="wish-seal-btn"
          :class="{ 'is-holding': holding, 'is-drawing': isDrawing }"
          role="button"
          aria-label="长按火漆印章拆签"
          @touchstart="onHoldStart"
          @touchend="onHoldEnd"
          @touchcancel="onHoldCancel"
        >
          <view class="wish-seal-ring" />
          <view v-if="isDrawing" class="wish-seal-ripple" aria-hidden="true" />
          <text class="wish-seal-text">{{ currentSlip ? '再启' : '启封' }}</text>
        </view>
        <text class="wish-seal-hint">
          {{
            isDrawing
              ? drawSource === 'shake'
                ? '摇签启封中...'
                : '正在揭封新签...'
              : holding
                ? '火漆正在融化...'
                : '长按或轻点印章 · 也可摇一摇手机'
          }}
        </text>
      </view>

      <!-- Actions -->
      <view v-if="currentSlip" class="wish-footer-actions">
        <button class="wish-save-btn" :disabled="savingPoster || isDrawing" @tap="openPosterPreview">
          {{ savingPoster ? '正在生成预览图...' : '生成并预览烫金签图' }}
        </button>
      </view>
    </view>

    <!-- On-demand Canvas 2D for poster export -->
    <canvas
      v-if="canvasActive"
      id="wish-poster-canvas"
      canvas-id="wish-poster-canvas"
      type="2d"
      class="wish-render-canvas"
    />

    <PosterPreviewModal
      :visible="previewVisible"
      :image-path="previewImagePath"
      title="2027 年度第一签"
      @close="previewVisible = false"
    />
  </view>
</template>
