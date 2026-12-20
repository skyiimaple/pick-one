<script setup lang="ts">
import { computed } from 'vue'
import type { LayaResult, Restaurant, Voter } from '../shared/types'
import { formatDistance, probabilityPercent, trimNum } from '../shared/format'
import { voteRows } from '../lib/vote.ts'
import { openMap } from '../lib/platform'

const props = defineProps<{
  voter: Voter
  loading: boolean
  result: LayaResult | null
  places: Restaurant[]
  confirmedId: string
  confirmedName: string
  voterKey: string
}>()

const emit = defineEmits<{
  back: []
  retry: []
  select: [id: string]
  'update:voterKey': [value: string]
}>()

const name = computed(() => (props.voter === 'jev' ? 'Jev' : 'Laya'))
const rows = computed(() =>
  props.result && props.result.source !== 'error' ? voteRows(props.result.probabilities) : [],
)

function openPlace(id: string) {
  const place = props.places.find((item) => item.id === id)
  if (place) void openMap(place)
}

function placeMeta(id: string): string {
  const place = props.places.find((item) => item.id === id)
  if (!place) return ''
  return [
    place.type,
    place.distance != null ? formatDistance(place.distance) : '',
    place.cost != null ? `¥${trimNum(place.cost)}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

function chosen(id: string, label: string): boolean {
  if (props.confirmedId && props.confirmedId === id) return true
  return Boolean(props.confirmedName) && props.confirmedName === label
}

function onKey(event: unknown) {
  const value = (event as { detail: { value: string } }).detail.value
  emit('update:voterKey', value)
}
</script>

<template>
  <view class="vote-page">
    <button class="back vote-back" aria-label="返回今天吃啥" @tap="emit('back')">
      <text aria-hidden="true">←</text><text>返回今天吃啥</text>
    </button>
    <view class="vote-title">让 {{ name }} 决定</view>
    <view v-if="loading" class="note">正在请 {{ name }} 决定…</view>
    <template v-else-if="result?.source === 'error'">
      <view class="note err">{{ result.error }}</view>
      <label class="vote-key-label">换一把 {{ name }} Key</label>
      <input
        id="voter-key"
        class="field"
        password
        maxlength="300"
        :placeholder="`填 ${name} Key`"
        :value="voterKey"
        @input="onKey"
      />
      <button class="cta vote-retry" :disabled="!voterKey.trim()" @tap="emit('retry')">
        用这把 Key 再试
      </button>
    </template>
    <view v-else-if="rows.length === 0" class="note">这几家都没分出票。</view>
    <view v-else class="vote-list">
      <view v-for="item in rows" :key="item.id" class="vote-row">
        <view class="vote-copy">
          <button
            class="vote-shop"
            :disabled="!places.some((place) => place.id === item.id)"
            :aria-label="`在地图上查看${item.name}`"
            @tap="openPlace(item.id)"
          >
            <text>{{ item.name }}</text>
          </button>
          <text v-if="placeMeta(item.id)">{{ placeMeta(item.id) }}</text>
          <view class="bb"
            ><view :style="{ width: `${probabilityPercent(item.probability)}%` }"></view
          ></view>
        </view>
        <text class="vote-pct">{{ probabilityPercent(item.probability) }}%</text>
        <button
          class="vote-pick"
          :disabled="chosen(item.id, item.name)"
          @tap="emit('select', item.id)"
        >
          {{ chosen(item.id, item.name) ? '已选择' : '选择' }}
        </button>
      </view>
    </view>
  </view>
</template>
