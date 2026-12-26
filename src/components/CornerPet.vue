<script setup lang="ts">
import Taro from '@tarojs/taro'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import type { EasterEggConfig, PetKind, SkinId } from '../lib/home-config'
import type { ZodiacMeta } from '../lib/zodiac'
import { renderZodiacPet, type ZodiacCanvas2DLike } from '../lib/zodiac-pets'
import './CornerPet.scss'

const props = defineProps<{
  pet: PetKind
  zodiac: ZodiacMeta
  easterEgg: EasterEggConfig | null
  eggUnlocked: boolean
  skinId: SkinId
  active: boolean
}>()

const emit = defineEmits<{
  'unlock-egg': [egg: EasterEggConfig]
}>()

interface Canvas2DNodeLike {
  width: number
  height: number
  getContext: (type: '2d') => ZodiacCanvas2DLike | null
  requestAnimationFrame?: (cb: () => void) => number
  cancelAnimationFrame?: (id: number) => void
}

const CANVAS_W = 84
const CANVAS_H = 96

const talking = ref(false)
const speech = ref('')
const tapSeq = ref(0)
const jumping = ref(false)
const canvasFailed = ref(false)

let speechTimer: ReturnType<typeof setTimeout> | null = null
let jumpTimer: ReturnType<typeof setTimeout> | null = null
let hintTimer: ReturnType<typeof setTimeout> | null = null
let secretCount = 0
let lastTapAt = 0

let canvasNode: Canvas2DNodeLike | null = null
let ctx2d: ZodiacCanvas2DLike | null = null
let rafId: number | null = null
let fallbackTimer: ReturnType<typeof setTimeout> | null = null
let loopActive = false
let lastFrameAt = 0
let animElapsed = 0
let tapBounce = 0
let initSeq = 0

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

function scheduleNextFrame() {
  if (!loopActive || !canvasNode) return
  if (typeof canvasNode.requestAnimationFrame === 'function') {
    rafId = canvasNode.requestAnimationFrame(tick)
  } else {
    fallbackTimer = setTimeout(tick, 16)
  }
}

function tick() {
  if (!loopActive || !ctx2d || props.pet !== 'zodiac') return
  const now = Date.now()
  const dt = Math.min(0.05, Math.max(0, lastFrameAt ? (now - lastFrameAt) / 1000 : 0.016))
  lastFrameAt = now
  animElapsed += dt
  tapBounce = Math.max(0, tapBounce - dt * 1.65)
  renderZodiacPet(ctx2d, CANVAS_W, CANVAS_H, props.zodiac.id, {
    elapsed: animElapsed,
    tapBounce,
  })
  scheduleNextFrame()
}

function startLoop() {
  if (loopActive || !ctx2d || props.pet !== 'zodiac' || !props.active) return
  loopActive = true
  lastFrameAt = Date.now()
  scheduleNextFrame()
}

function initZodiacCanvas() {
  if (props.pet !== 'zodiac' || !props.active) return
  if (ctx2d && canvasNode) {
    startLoop()
    return
  }
  const token = ++initSeq
  canvasFailed.value = false
  Taro.createSelectorQuery()
    .select('#corner-zodiac-canvas')
    .fields({ node: true, size: true })
    .exec((res) => {
      if (token !== initSeq || props.pet !== 'zodiac' || !props.active) return
      const info = res?.[0] as { node?: Canvas2DNodeLike } | undefined
      if (!info?.node) {
        canvasFailed.value = true
        return
      }
      const dpr = getPixelRatio()
      info.node.width = Math.round(CANVAS_W * dpr)
      info.node.height = Math.round(CANVAS_H * dpr)
      const ctx = info.node.getContext('2d')
      if (!ctx) {
        canvasFailed.value = true
        return
      }
      ctx.scale(dpr, dpr)
      canvasNode = info.node
      ctx2d = ctx
      renderZodiacPet(ctx2d, CANVAS_W, CANVAS_H, props.zodiac.id, {
        elapsed: animElapsed,
        tapBounce,
      })
      startLoop()
    })
}

function showBubble(text: string, durationMs = 3200) {
  if (speechTimer !== null) clearTimeout(speechTimer)
  speech.value = text
  tapSeq.value += 1
  talking.value = true
  speechTimer = setTimeout(() => {
    talking.value = false
    speechTimer = null
  }, durationMs)
}

function scheduleHint() {
  if (hintTimer !== null) clearTimeout(hintTimer)
  hintTimer = null
  if (!props.easterEgg || props.eggUnlocked || !props.easterEgg.hintText) return
  const hint = props.easterEgg.hintText
  hintTimer = setTimeout(() => {
    hintTimer = null
    if (!props.easterEgg || props.eggUnlocked || talking.value) return
    showBubble(hint, 3800)
  }, 450)
}

function onTapPet() {
  if (hintTimer !== null) {
    clearTimeout(hintTimer)
    hintTimer = null
  }
  if (jumpTimer !== null) clearTimeout(jumpTimer)
  jumping.value = true
  tapBounce = 1.0
  if (typeof Taro.vibrateShort === 'function') {
    void Taro.vibrateShort({ type: 'light' }).catch(() => {})
  }

  const egg = props.easterEgg
  if (egg) {
    const now = Date.now()
    if (now - lastTapAt <= egg.windowMs) {
      secretCount += 1
    } else {
      secretCount = 1
    }
    lastTapAt = now
    if (secretCount >= egg.triggerTaps) {
      secretCount = 0
      if (!props.eggUnlocked) {
        emit('unlock-egg', egg)
        showBubble(egg.unlockText, 3400)
      } else {
        showBubble(egg.unlockedTapText, 3000)
      }
    } else {
      showBubble(egg.tapText, 2600)
    }
  } else {
    showBubble(props.zodiac.greeting, 3000)
  }

  jumpTimer = setTimeout(() => {
    jumping.value = false
    jumpTimer = null
  }, 720)
}

watch(
  () => [props.pet, props.active] as const,
  ([pet, active]) => {
    if (pet === 'zodiac' && active) {
      void nextTick(() => {
        // Re-query if switching from snowman back to zodiac
        if (!ctx2d || !canvasNode) initZodiacCanvas()
        else startLoop()
      })
    } else {
      stopLoop()
      if (pet !== 'zodiac') {
        initSeq++
        canvasNode = null
        ctx2d = null
      }
    }
  },
)

watch(
  () => props.zodiac.id,
  () => {
    if (ctx2d && props.pet === 'zodiac') {
      renderZodiacPet(ctx2d, CANVAS_W, CANVAS_H, props.zodiac.id, {
        elapsed: animElapsed,
        tapBounce,
      })
    }
  },
)

watch(
  () => props.easterEgg?.id,
  () => {
    secretCount = 0
    scheduleHint()
  },
)

onMounted(() => {
  scheduleHint()
  if (props.pet === 'zodiac' && props.active) {
    void nextTick(() => initZodiacCanvas())
  }
})

onUnmounted(() => {
  stopLoop()
  initSeq++
  if (hintTimer !== null) clearTimeout(hintTimer)
  if (speechTimer !== null) clearTimeout(speechTimer)
  if (jumpTimer !== null) clearTimeout(jumpTimer)
})
</script>

<template>
  <view
    class="corner-pet"
    :class="`pet-skin-${skinId}`"
    role="button"
    :aria-label="
      pet === 'snowman'
        ? '点击雪人'
        : pet === 'lantern'
          ? '点击守岁小灯笼'
          : `点击${zodiac.zh}年宠物`
    "
    @tap="onTapPet"
  >
    <view v-if="talking" :key="tapSeq" class="corner-pet-bubble" role="status">
      <text class="corner-pet-bubble-text">{{ speech }}</text>
      <view class="corner-pet-bubble-tail" aria-hidden="true" />
    </view>

    <!-- Snowman (winter-snow skin) -->
    <template v-if="pet === 'snowman'">
      <view class="snowman-shadow" />
      <view :key="tapSeq" class="snowman-tap-wrap" :class="{ 'is-jumping': jumping }">
        <view class="snowman-actor">
          <view class="snowman-arm snowman-arm-left" />
          <view class="snowman-arm snowman-arm-right" />
          <view class="snowman-body">
            <view class="snowman-btn snowman-btn-1" />
            <view class="snowman-btn snowman-btn-2" />
          </view>
          <view class="snowman-scarf">
            <view class="snowman-scarf-tail" />
          </view>
          <view class="snowman-head">
            <view class="snowman-eye snowman-eye-l" />
            <view class="snowman-eye snowman-eye-r" />
            <view class="snowman-cheek snowman-cheek-l" />
            <view class="snowman-cheek snowman-cheek-r" />
            <view class="snowman-nose" />
            <view class="snowman-santa-hat">
              <view class="cp-hat-tip" />
              <view class="cp-hat-cone" />
              <view class="cp-hat-pom" />
              <view class="cp-hat-brim" />
            </view>
          </view>
        </view>
      </view>
    </template>

    <!-- Lantern (new-year skin) -->
    <template v-else-if="pet === 'lantern'">
      <view class="lantern-shadow" />
      <view :key="tapSeq" class="lantern-tap-wrap" :class="{ 'is-jumping': jumping }">
        <view class="lantern-actor">
          <view class="lantern-halo" />
          <view class="lantern-cord" />
          <view class="lantern-cap lantern-cap-top" />
          <view class="lantern-body">
            <view class="lantern-rib rib-left" />
            <view class="lantern-rib rib-right" />
            <view class="lantern-core-glow" />
            <text class="lantern-mark">27</text>
          </view>
          <view class="lantern-cap lantern-cap-bottom" />
          <view class="lantern-tassel-knot" />
          <view class="lantern-tassel" />
        </view>
      </view>
    </template>

    <!-- Animated Chinese Zodiac (default skin) -->
    <template v-else>
      <canvas
        v-if="!canvasFailed"
        id="corner-zodiac-canvas"
        canvas-id="corner-zodiac-canvas"
        type="2d"
        class="corner-zodiac-canvas"
      />
      <view
        v-else
        class="corner-zodiac-fallback"
        :style="{ background: zodiac.primaryColor }"
        :class="{ 'is-jumping': jumping }"
      >
        <text class="corner-zodiac-fallback-text">{{ zodiac.zh }}</text>
      </view>
    </template>
  </view>
</template>
