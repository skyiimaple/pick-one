<script setup lang="ts">
import type { Restaurant } from '../shared/types'
import { formatDistance, trimNum } from '../shared/format'
import { openMap } from '../lib/platform'

const props = defineProps<{
  loading: boolean
  rolling: boolean
  face: string
  pick: Restaurant | null
  confirmed: boolean
}>()

const emit = defineEmits<{
  confirm: []
}>()

function meta(place: Restaurant): string {
  return [
    place.type,
    place.distance != null ? formatDistance(place.distance) : '',
    place.cost != null ? `¥${trimNum(place.cost)}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
</script>

<template>
  <view class="roll-slot">
    <view v-if="loading" class="hint">正在找附近的店…</view>
    <view v-else-if="rolling" class="dice-stage live">
      <view class="dice rolling">{{ face }}</view>
    </view>
    <view v-else-if="pick" :key="pick.id" class="cctv">
      <view class="cctv-bar">
        <text>央视新闻</text>
        <text>突发</text>
      </view>
      <view class="cctv-kicker">今天吃啥</view>
      <view class="cctv-title">{{ pick.name }}</view>
      <view v-if="meta(pick)" class="cctv-meta">{{ meta(pick) }}</view>
      <button class="confirm" :disabled="confirmed" @tap="emit('confirm')">
        {{ confirmed ? '已确定' : '确定就吃这家' }}
      </button>
      <button class="map-link" @tap="openMap(pick)">在地图上查看</button>
    </view>
  </view>
</template>
