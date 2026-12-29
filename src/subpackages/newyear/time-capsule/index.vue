<script setup lang="ts">
import Taro, { useDidShow } from '@tarojs/taro'
import { computed, nextTick, ref } from 'vue'
import PosterPreviewModal from '../../../components/PosterPreviewModal.vue'
import { usePageShare } from '../../../composables/use-page-share'
import { storage } from '../../../lib/platform'
import { exportCanvasToTempFile, queryCanvas2DNode } from '../../../lib/poster-save'
import {
  CAPSULE_MEMORY_TAGS,
  daysUntilCapsuleOpen,
  ensureTimeCapsule,
  sealTimeCapsule,
  unsealTimeCapsule,
  type TimeCapsuleRecord,
} from '../../../lib/time-capsule'
import './index.scss'

usePageShare('2026→2027 跨年时光船票 · 封存给明年自己的信', '/subpackages/newyear/time-capsule/index')

const record = ref<TimeCapsuleRecord>(ensureTimeCapsule(storage))
const selectedTags = ref<string[]>([...record.value.keywords])
const letterDraft = ref(record.value.letter)
const savingTicket = ref(false)
const canvasActive = ref(false)
const previewVisible = ref(false)
const previewImagePath = ref('')

const openCountdownDays = computed(() => daysUntilCapsuleOpen(Date.now(), record.value.toYear))
const effectiveLetter = computed(() =>
  (record.value.sealed ? record.value.letter : letterDraft.value).trim(),
)
const effectiveKeywords = computed(() =>
  record.value.sealed ? record.value.keywords : selectedTags.value,
)
const hasBlessing = computed(() => effectiveLetter.value.length > 0)

function refreshRecord() {
  const next = ensureTimeCapsule(storage)
  record.value = next
  selectedTags.value = [...next.keywords]
  letterDraft.value = next.letter
}

function vibrate(type: 'light' | 'medium' = 'light') {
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

function toggleTag(tag: string) {
  if (selectedTags.value.includes(tag)) {
    selectedTags.value = selectedTags.value.filter((t) => t !== tag)
    return
  }
  if (selectedTags.value.length >= 3) {
    void Taro.showToast({ title: '最多选择 3 个回忆关键词', icon: 'none' })
    return
  }
  selectedTags.value = [...selectedTags.value, tag]
  vibrate('light')
}

function onLetterInput(e: Event) {
  const detail = (e as unknown as { detail?: { value?: string }; target?: { value?: string } })
  letterDraft.value = String(detail?.detail?.value ?? detail?.target?.value ?? '').slice(0, 160)
}

function onSealCapsule() {
  if (!letterDraft.value.trim()) {
    void Taro.showToast({ title: '请先写下祝福再封存', icon: 'none' })
    return
  }
  const updated = sealTimeCapsule(storage, record.value, {
    keywords: selectedTags.value,
    letter: letterDraft.value,
  })
  record.value = updated
  vibrate('medium')
  void Taro.showToast({ title: '时光胶囊已盖章封存', icon: 'success' })
}

function onUnsealCapsule() {
  const updated = unsealTimeCapsule(storage, record.value)
  record.value = updated
  selectedTags.value = [...updated.keywords]
  letterDraft.value = updated.letter
  vibrate('light')
}

function goCountdown() {
  void Taro.navigateTo({ url: '/subpackages/newyear/countdown/index' })
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4,
): number {
  let line = ''
  let curY = y
  let count = 0
  for (const ch of text) {
    const test = line + ch
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY)
      count += 1
      if (count >= maxLines) return curY + lineHeight
      line = ch
      curY += lineHeight
    } else {
      line = test
    }
  }
  if (line && count < maxLines) ctx.fillText(line, x, curY)
  return curY + lineHeight
}

async function saveTicketPoster() {
  if (savingTicket.value) return
  if (!hasBlessing.value) {
    void Taro.showToast({ title: '请先写下祝福再生成预览图', icon: 'none' })
    return
  }
  savingTicket.value = true
  canvasActive.value = true
  const r = record.value
  const activeKeywords = effectiveKeywords.value
  const activeLetter = effectiveLetter.value
  try {
    await nextTick()
    const canvas = await queryCanvas2DNode('#ticket-poster-canvas')
    if (!canvas) throw new Error('no canvas')
    const W = 640
    const H = 900
    const dpr = 2
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no ctx')
    ctx.scale(dpr, dpr)

    // Outer background
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#18060c')
    bg.addColorStop(1, '#2b0d17')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // Boarding ticket parchment card
    const cardX = 46
    const cardY = 64
    const cardW = W - 92
    const cardH = H - 128
    const ticketGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH)
    ticketGrad.addColorStop(0, '#fff7e6')
    ticketGrad.addColorStop(1, '#efd8ab')
    ctx.fillStyle = ticketGrad
    ctx.fillRect(cardX, cardY, cardW, cardH)

    ctx.strokeStyle = '#9a6b28'
    ctx.lineWidth = 3
    ctx.strokeRect(cardX + 12, cardY + 12, cardW - 24, cardH - 24)

    // Top band
    ctx.fillStyle = '#6f1422'
    ctx.fillRect(cardX, cardY, cardW, 74)
    ctx.fillStyle = '#ffe8b6'
    ctx.font = 'bold 20px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('TIME VOYAGE · 跨年登船票', cardX + 28, cardY + 46)
    ctx.textAlign = 'right'
    ctx.font = 'bold 17px serif'
    ctx.fillText(r.ticketNo, cardX + cardW - 28, cardY + 46)

    // Years route
    ctx.textAlign = 'center'
    ctx.fillStyle = '#5e131e'
    ctx.font = 'bold 64px serif'
    ctx.fillText('2026  →  2027', W / 2, cardY + 170)

    ctx.fillStyle = '#8b5e2a'
    ctx.font = '18px sans-serif'
    ctx.fillText('丙午马年  ·  驶向  ·  丁未羊年', W / 2, cardY + 210)

    // Perforated divider
    ctx.strokeStyle = 'rgba(111, 20, 34, 0.35)'
    ctx.lineWidth = 2
    ctx.setLineDash([8, 8])
    ctx.beginPath()
    ctx.moveTo(cardX + 24, cardY + 246)
    ctx.lineTo(cardX + cardW - 24, cardY + 246)
    ctx.stroke()
    ctx.setLineDash([])

    // Memory stat
    ctx.fillStyle = '#4a1720'
    ctx.font = 'bold 21px sans-serif'
    const memoryLine =
      r.decisionCountSnapshot !== null
        ? `这一年，PickOne 陪你做过 ${r.decisionCountSnapshot} 次小决定`
        : '愿你在 2027 年，每一个选择都更从容笃定'
    ctx.fillText(memoryLine, W / 2, cardY + 306)

    // Keywords
    if (activeKeywords.length > 0) {
      ctx.fillStyle = '#8a5920'
      ctx.font = 'bold 16px sans-serif'
      ctx.fillText('2026 回忆关键词', W / 2, cardY + 362)
      ctx.fillStyle = '#6f1422'
      ctx.font = 'bold 22px serif'
      ctx.fillText(activeKeywords.map((k) => `# ${k}`).join('   '), W / 2, cardY + 402)
    }

    // Letter
    ctx.textAlign = 'left'
    ctx.fillStyle = '#8a5920'
    ctx.font = 'bold 16px sans-serif'
    ctx.fillText('写给 2027 年底自己的信：', cardX + 44, cardY + 474)

    ctx.fillStyle = '#3b151c'
    ctx.font = '21px serif'
    drawWrappedText(ctx, activeLetter, cardX + 44, cardY + 516, cardW - 88, 36, 4)

    // Midnight witness stamp
    if (r.midnightWitnessed) {
      ctx.save()
      ctx.translate(cardX + cardW - 118, cardY + cardH - 134)
      ctx.rotate(-0.18)
      ctx.strokeStyle = '#b41f32'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(0, 0, 62, 0, Math.PI * 2)
      ctx.stroke()
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(0, 0, 52, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#b41f32'
      ctx.textAlign = 'center'
      ctx.font = 'bold 18px serif'
      ctx.fillText('零点见证', 0, -4)
      ctx.font = 'bold 13px sans-serif'
      ctx.fillText('2027.01.01', 0, 18)
      ctx.restore()
    }

    // Bottom info
    ctx.textAlign = 'left'
    ctx.fillStyle = '#7e5a38'
    ctx.font = '15px sans-serif'
    ctx.fillText(`签发时间：${r.issuedAt || '2026'}`, cardX + 44, cardY + cardH - 46)
    ctx.fillText('PickOne · 元旦限定彩蛋纪念票', cardX + 44, cardY + cardH - 22)

    const tempFilePath = await exportCanvasToTempFile(canvas, { fileType: 'png' })
    previewImagePath.value = tempFilePath
    previewVisible.value = true
  } catch {
    void Taro.showToast({ title: '生成预览图失败，请稍后重试', icon: 'none' })
  } finally {
    canvasActive.value = false
    savingTicket.value = false
  }
}

useDidShow(() => {
  refreshRecord()
})
</script>

<template>
  <view class="cap-page">
    <view class="cap-glow" aria-hidden="true" />

    <view class="cap-inner">
      <view class="cap-header">
        <text class="cap-kicker">HIDDEN KEEPSAKE · 2026→2027</text>
        <text class="cap-title">跨年时光船票</text>
        <text class="cap-sub">恭喜你点亮守岁小灯笼，收下这张只属于你的纪念船票</text>
      </view>

      <!-- Commemorative Boarding Pass -->
      <view class="ticket-card">
        <view class="ticket-band">
          <text class="ticket-band-title">TIME VOYAGE · 登船票</text>
          <text class="ticket-no">{{ record.ticketNo }}</text>
        </view>

        <view class="ticket-body">
          <view class="ticket-route">
            <view class="ticket-year-block">
              <text class="ticket-year">2026</text>
              <text class="ticket-zodiac">丙午马年</text>
            </view>
            <text class="ticket-arrow">→</text>
            <view class="ticket-year-block">
              <text class="ticket-year">2027</text>
              <text class="ticket-zodiac">丁未羊年</text>
            </view>
          </view>

          <view class="ticket-divider">
            <view class="ticket-notch notch-l" />
            <view class="ticket-dash" />
            <view class="ticket-notch notch-r" />
          </view>

          <view class="ticket-memory">
            <text v-if="record.decisionCountSnapshot !== null" class="ticket-memory-text">
              这一年，PickOne 陪你做过
              <text class="ticket-memory-num">{{ record.decisionCountSnapshot }}</text>
              次小决定
            </text>
            <text v-else class="ticket-memory-text">
              新的一年，愿每一个小决定都带你走向喜欢的生活
            </text>
          </view>

          <view class="ticket-meta-row">
            <view>
              <text class="ticket-meta-label">签发时间</text>
              <text class="ticket-meta-value">{{ record.issuedAt }}</text>
            </view>
            <view v-if="record.midnightWitnessed" class="witness-stamp">
              <text class="witness-stamp-title">零点见证</text>
              <text class="witness-stamp-date">{{ record.midnightWitnessedAt?.slice(0, 10) }}</text>
            </view>
            <view v-else class="witness-pending" @tap="goCountdown">
              <text class="witness-pending-text">去翻页钟盖章 ›</text>
            </view>
          </view>
        </view>
      </view>

      <!-- Time Capsule Sealed View -->
      <view v-if="record.sealed" class="capsule-panel is-sealed">
        <view class="capsule-seal-badge">
          <text class="capsule-seal-badge-text">已封存</text>
        </view>
        <text class="capsule-panel-title">寄往 2027 年底的时光胶囊</text>
        <text class="capsule-panel-desc">
          距离 2027 年 12 月 31 日还有 {{ openCountdownDays }} 天，封存于 {{ record.sealedAt }}
        </text>

        <view v-if="record.keywords.length > 0" class="capsule-saved-tags">
          <text v-for="tag in record.keywords" :key="tag" class="capsule-saved-tag">
            # {{ tag }}
          </text>
        </view>

        <view v-if="record.letter" class="capsule-saved-letter">
          <text class="capsule-saved-letter-text">{{ record.letter }}</text>
        </view>

        <button class="cap-btn is-muted" @tap="onUnsealCapsule">拆封重温 / 修改内容</button>
      </view>

      <!-- Time Capsule Edit View -->
      <view v-else class="capsule-panel">
        <text class="capsule-panel-title">封存一段 2026 的记忆</text>
        <text class="capsule-panel-desc">选最多 3 个关键词，再给一年后的自己写句话（仅存本地）</text>

        <view class="capsule-tags">
          <view
            v-for="tag in CAPSULE_MEMORY_TAGS"
            :key="tag"
            class="capsule-tag"
            :class="{ 'is-active': selectedTags.includes(tag) }"
            role="button"
            @tap="toggleTag(tag)"
          >
            <text class="capsule-tag-text">{{ tag }}</text>
          </view>
        </view>

        <textarea
          class="capsule-textarea"
          :value="letterDraft"
          maxlength="160"
          placeholder="写给 2027 年底的自己：希望那时候的你..."
          placeholder-class="capsule-placeholder"
          @input="onLetterInput"
        />
        <text class="capsule-counter">{{ letterDraft.length }} / 160</text>

        <button class="cap-btn is-crimson" :disabled="!letterDraft.trim()" @tap="onSealCapsule">
          盖上 2027 邮戳封存
        </button>
      </view>

      <!-- Save Poster -->
      <button
        class="cap-btn is-primary"
        :disabled="savingTicket || !hasBlessing"
        @tap="saveTicketPoster"
      >
        {{ savingTicket ? '正在生成预览图...' : '生成并预览纪念船票' }}
      </button>
    </view>

    <canvas
      v-if="canvasActive"
      id="ticket-poster-canvas"
      canvas-id="ticket-poster-canvas"
      type="2d"
      class="cap-render-canvas"
    />

    <PosterPreviewModal
      :visible="previewVisible"
      :image-path="previewImagePath"
      title="2026→2027 时光船票"
      @close="previewVisible = false"
    />
  </view>
</template>
