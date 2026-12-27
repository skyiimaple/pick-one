<script setup lang="ts">
import Taro from '@tarojs/taro'
import { ref } from 'vue'
import { saveImageWithPermission } from '../lib/poster-save'
import './PosterPreviewModal.scss'

const props = withDefaults(
  defineProps<{
    visible: boolean
    imagePath: string
    title?: string
    saveLabel?: string
  }>(),
  {
    title: '海报预览',
    saveLabel: '保存到相册',
  },
)

const emit = defineEmits<{
  close: []
}>()

const saving = ref(false)

async function onSave() {
  if (!props.imagePath || saving.value) return
  saving.value = true
  if (typeof Taro.vibrateShort === 'function') {
    void Taro.vibrateShort({ type: 'light' }).catch(() => {})
  }
  try {
    await saveImageWithPermission(props.imagePath)
  } finally {
    saving.value = false
  }
}

function onClose() {
  emit('close')
}
</script>

<template>
  <view
    v-if="visible && imagePath"
    class="poster-modal-mask"
    role="dialog"
    :aria-label="title"
    @tap="onClose"
    @touchmove.stop.prevent
  >
    <view class="poster-modal-card" @tap.stop>
      <view class="poster-modal-header">
        <text class="poster-modal-title">{{ title }}</text>
        <button class="poster-modal-close" aria-label="关闭预览" @tap="onClose">
          <view class="poster-modal-close-icon" aria-hidden="true" />
        </button>
      </view>

      <view class="poster-preview-frame">
        <image
          class="poster-preview-image"
          :src="imagePath"
          mode="aspectFit"
          @longpress="onSave"
        />
      </view>

      <text class="poster-modal-hint">长按预览图或点击下方按钮保存到相册</text>

      <view class="poster-modal-actions">
        <button class="poster-modal-btn is-secondary" @tap="onClose">关闭</button>
        <button class="poster-modal-btn is-primary" :disabled="saving" @tap="onSave">
          {{ saving ? '保存中...' : saveLabel }}
        </button>
      </view>
    </view>
  </view>
</template>
