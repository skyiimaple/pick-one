<script setup lang="ts">
export type ToastItem = {
  id: number
  kind: 'ok' | 'err'
  text: string
}

defineProps<{
  toasts: ToastItem[]
}>()
</script>

<template>
  <view class="toasts">
    <view
      v-for="toast in toasts"
      :key="toast.id"
      class="toast"
      :class="{ err: toast.kind === 'err' }"
      :role="toast.kind === 'err' ? 'alert' : 'status'"
    >
      {{ toast.text }}
    </view>
  </view>
</template>
