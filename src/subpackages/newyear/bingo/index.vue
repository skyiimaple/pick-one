<script setup lang="ts">
import Taro from '@tarojs/taro'
import { computed, nextTick, ref } from 'vue'
import PosterPreviewModal from '../../../components/PosterPreviewModal.vue'
import { usePageShare } from '../../../composables/use-page-share'
import {
  evaluateBingoProgress,
  loadBingoBoard,
  rerollUnlockedCells,
  resetBingoProgress,
  saveBingoBoard,
  toggleBingoDone,
  toggleBingoLock,
  type BingoBoard,
} from '../../../lib/newyear-bingo'
import { storage } from '../../../lib/platform'
import { exportCanvasToTempFile, queryCanvas2DNode } from '../../../lib/poster-save'
import './index.scss'

usePageShare('2027 新年九宫格 · 来签收你的心愿 Bingo', '/subpackages/newyear/bingo/index')

const board = ref<BingoBoard>(loadBingoBoard(storage, 2027))
const savingPoster = ref(false)
const canvasActive = ref(false)
const previewVisible = ref(false)
const previewImagePath = ref('')

const progress = computed(() => evaluateBingoProgress(board.value.cells))
const winningSet = computed(() => new Set(progress.value.winningIndices))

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

function commit(next: BingoBoard) {
  board.value = next
  saveBingoBoard(storage, next)
}

function onTapCell(index: number) {
  const prevLines = progress.value.lineCount
  const next = toggleBingoDone(board.value, index)
  commit(next)
  const after = evaluateBingoProgress(next.cells)
  if (after.isFullHouse) {
    vibrate('medium')
    void Taro.showToast({ title: '满格达成！2027 太棒啦', icon: 'none' })
  } else if (after.lineCount > prevLines) {
    vibrate('medium')
    void Taro.showToast({ title: `Bingo！已连成 ${after.lineCount} 条线`, icon: 'none' })
  } else {
    vibrate('light')
  }
}

function onTapLock(index: number) {
  commit(toggleBingoLock(board.value, index))
  vibrate('light')
}

function onReroll() {
  const allFixed = board.value.cells.every((c) => c.locked || c.done)
  if (allFixed) {
    void Taro.showToast({ title: '所有格子都已锁定或完成啦', icon: 'none' })
    return
  }
  commit(rerollUnlockedCells(board.value))
  vibrate('light')
}

function onResetProgress() {
  void Taro.showModal({
    title: '重置打卡进度',
    content: '只清空已完成标记，保留当前心愿内容与锁定状态。',
    confirmColor: '#c92638',
    success: (res) => {
      if (res.confirm) {
        commit(resetBingoProgress(board.value))
        vibrate('light')
      }
    },
  })
}

async function savePoster() {
  if (savingPoster.value) return
  savingPoster.value = true
  canvasActive.value = true
  try {
    await nextTick()
    const canvas = await queryCanvas2DNode('#bingo-poster-canvas')
    if (!canvas) throw new Error('no canvas')
    const W = 640
    const H = 820
    const dpr = 2
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no ctx')
    ctx.scale(dpr, dpr)

    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#1c0810')
    bg.addColorStop(0.55, '#34101c')
    bg.addColorStop(1, '#14050a')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    ctx.strokeStyle = '#e8c479'
    ctx.lineWidth = 3
    ctx.strokeRect(24, 24, W - 48, H - 48)

    ctx.textAlign = 'center'
    ctx.fillStyle = '#e8c479'
    ctx.font = 'bold 18px sans-serif'
    ctx.fillText('2027 · NEW YEAR BINGO', W / 2, 76)

    ctx.fillStyle = '#fff5e0'
    ctx.font = 'bold 34px serif'
    ctx.fillText('我的新年九宫格', W / 2, 122)

    ctx.fillStyle = 'rgba(246, 211, 139, 0.8)'
    ctx.font = '18px sans-serif'
    ctx.fillText(
      `已完成 ${progress.value.doneCount} / 9  ·  Bingo ${progress.value.lineCount} 条线`,
      W / 2,
      158,
    )

    // 3x3 cells
    const startX = 56
    const startY = 196
    const gap = 16
    const cellW = (W - startX * 2 - gap * 2) / 3
    const cellH = 158
    const winSet = winningSet.value

    board.value.cells.forEach((cell, i) => {
      const col = i % 3
      const row = Math.floor(i / 3)
      const x = startX + col * (cellW + gap)
      const y = startY + row * (cellH + gap)
      const isWin = winSet.has(i)

      ctx.fillStyle = cell.done
        ? isWin
          ? 'rgba(235, 186, 86, 0.3)'
          : 'rgba(182, 42, 58, 0.45)'
        : 'rgba(255, 240, 210, 0.08)'
      ctx.fillRect(x, y, cellW, cellH)

      ctx.strokeStyle = isWin
        ? '#ffe092'
        : cell.done
          ? '#f0b868'
          : 'rgba(246, 211, 139, 0.32)'
      ctx.lineWidth = isWin ? 3 : 1.5
      ctx.strokeRect(x, y, cellW, cellH)

      ctx.fillStyle = 'rgba(246, 211, 139, 0.72)'
      ctx.font = '14px sans-serif'
      ctx.fillText(cell.category, x + cellW / 2, y + 34)

      ctx.fillStyle = '#fff5e0'
      ctx.font = 'bold 20px sans-serif'
      // Simple 2-line wrap for 6-12 Chinese characters
      if (cell.text.length > 6) {
        const mid = Math.ceil(cell.text.length / 2)
        ctx.fillText(cell.text.slice(0, mid), x + cellW / 2, y + 78)
        ctx.fillText(cell.text.slice(mid), x + cellW / 2, y + 108)
      } else {
        ctx.fillText(cell.text, x + cellW / 2, y + 92)
      }

      if (cell.done) {
        ctx.fillStyle = '#ffe298'
        ctx.font = 'bold 16px sans-serif'
        ctx.fillText('✓ 已达成', x + cellW / 2, y + 138)
      }
    })

    ctx.fillStyle = 'rgba(246, 211, 139, 0.65)'
    ctx.font = '16px sans-serif'
    ctx.fillText('PickOne · 选一个就好 · 慢慢完成就好', W / 2, 760)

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
</script>

<template>
  <view class="bingo-page">
    <view class="bingo-glow" aria-hidden="true" />

    <view class="bingo-inner">
      <view class="bingo-header">
        <text class="bingo-kicker">2027 · SMALL WISHES</text>
        <text class="bingo-title">新年九宫格 Bingo</text>
        <text class="bingo-sub">轻点格子打卡 · 右上角锁住喜欢的格子再重摇</text>
      </view>

      <view class="bingo-stats">
        <view class="bingo-stat-pill">
          <text class="bingo-stat-label">已完成</text>
          <text class="bingo-stat-value">{{ progress.doneCount }} / 9</text>
        </view>
        <view class="bingo-stat-pill" :class="{ 'is-lit': progress.lineCount > 0 }">
          <text class="bingo-stat-label">连成线</text>
          <text class="bingo-stat-value">{{ progress.lineCount }} 条</text>
        </view>
      </view>

      <view class="bingo-grid">
        <view
          v-for="(cell, idx) in board.cells"
          :key="`${cell.id}-${idx}`"
          class="bingo-cell"
          :class="{
            'is-done': cell.done,
            'is-winning': winningSet.has(idx),
            'is-locked': cell.locked,
          }"
          role="button"
          @tap="onTapCell(idx)"
        >
          <view class="bingo-cell-top">
            <text class="bingo-cell-cat">{{ cell.category }}</text>
            <view
              class="bingo-lock-btn"
              :class="{ 'is-active': cell.locked }"
              role="button"
              :aria-label="cell.locked ? '取消锁定' : '锁定此格'"
              @tap.stop="onTapLock(idx)"
            >
              <text class="bingo-lock-text">{{ cell.locked ? '锁' : '选' }}</text>
            </view>
          </view>

          <text class="bingo-cell-text">{{ cell.text }}</text>

          <view v-if="cell.done" class="bingo-done-stamp">
            <text class="bingo-done-mark">✓</text>
          </view>
        </view>
      </view>

      <view class="bingo-actions">
        <view class="bingo-action-row">
          <button class="bingo-btn" @tap="onReroll">重摇未锁定</button>
          <button class="bingo-btn is-muted" @tap="onResetProgress">重置打卡</button>
        </view>
        <button class="bingo-btn is-primary" :disabled="savingPoster" @tap="savePoster">
          {{ savingPoster ? '正在生成预览图...' : '生成并预览 Bingo 卡片' }}
        </button>
      </view>
    </view>

    <canvas
      v-if="canvasActive"
      id="bingo-poster-canvas"
      canvas-id="bingo-poster-canvas"
      type="2d"
      class="bingo-render-canvas"
    />

    <PosterPreviewModal
      :visible="previewVisible"
      :image-path="previewImagePath"
      title="2027 新年九宫格"
      @close="previewVisible = false"
    />
  </view>
</template>
