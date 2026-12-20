<script setup lang="ts">
import { ref } from 'vue'
import Taro from '@tarojs/taro'
import { storage } from '../lib/platform'
import { readStats, updateStats } from '../lib/decision-stats'
const open = ref(false)
const stats = ref(readStats(storage))
function show() {
  stats.value = readStats(storage)
  open.value = true
}
function toggle(event: unknown) {
  const enabled = (event as { detail?: { value?: boolean } }).detail?.value === true
  stats.value = updateStats(storage, { enabled })
}
async function clear() {
  const answer = await Taro.showModal({
    title: '清空统计？',
    content: '两个页签的决定次数都会归零，开关状态保持不变。',
    confirmText: '清空',
  })
  if (answer.confirm) stats.value = updateStats(storage, { eat: 0, verdict: 0 })
}
</script>
<template>
  <button class="decision-egg" aria-label="彩蛋：本地决定统计" @tap="show">
    <view class="egg-shell"><view /><view /></view>
  </button>
  <view v-if="open" class="egg-overlay" @tap="open = false" @touchmove.stop.prevent>
    <view class="egg-dialog" role="dialog" aria-label="一点小默契" @tap.stop>
      <text class="egg-title">一点小默契</text>
      <text class="egg-copy"
        >开启后，会统计你在两个页签成功做决定的次数。数据只保存在当前微信的小程序本地，不上传服务器。</text
      >
      <text class="egg-copy"
        >下次重新打开时，会先展示决定次数更多的页签；次数相同或关闭时，先展示今天吃啥。底部顺序保持不变。</text
      >
      <view class="egg-toggle"
        ><text>开启本地统计</text><switch :checked="stats.enabled" color="#f5a257" @change="toggle"
      /></view>
      <view v-if="stats.enabled" class="egg-counts"
        ><text>今天吃啥：{{ stats.eat }} 次</text><text>PickOne：{{ stats.verdict }} 次</text
        ><button @tap="clear">清空统计</button></view
      >
      <text class="egg-small">关闭后停止计数，已有次数保留。清除小程序数据后，统计也会重置。</text>
      <button class="egg-close" @tap="open = false">知道啦</button>
    </view>
  </view>
</template>
<style lang="scss">
.decision-egg {
  position: fixed;
  right: 16px;
  top: 12px;
  z-index: 40;
  width: 32px;
  height: 32px;
  padding: 5px;
  background: #f7f6f1;
  border: 1px solid #111;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.egg-shell {
  width: 15px;
  height: 20px;
  border: 1.5px solid #111;
  border-radius: 50% 50% 45% 45%;
  background: #f5a257;
  transform: rotate(15deg);
  position: relative;
  view {
    position: absolute;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #f7f6f1;
    left: 3px;
    top: 5px;
  }
  view + view {
    left: 7px;
    top: 11px;
  }
}
.egg-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: #0007;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.egg-dialog {
  width: 100%;
  max-width: 360px;
  max-height: 80vh;
  overflow-y: auto;
  padding: 22px;
  box-sizing: border-box;
  background: #f7f6f1;
  color: #111;
  border: 2px solid #111;
  box-shadow: 5px 5px 0 #111;
}
.egg-title {
  display: block;
  font-size: 20px;
  font-weight: 800;
  margin-bottom: 14px;
}
.egg-copy {
  display: block;
  font-size: 13px;
  line-height: 1.8;
  margin-bottom: 10px;
}
.egg-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 14px 0;
  font-size: 14px;
}
.egg-counts {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid #bdb9af;
  font-size: 14px;
  button {
    padding: 8px;
    background: transparent;
    border: 1px solid #111;
    font-size: 13px;
  }
}
.egg-small {
  display: block;
  font-size: 11px;
  line-height: 1.7;
  color: #777;
  margin-top: 12px;
}
.egg-close {
  width: 100%;
  margin-top: 18px;
  padding: 10px;
  background: #111;
  color: #f7f6f1;
  font-size: 14px;
}
.verdict-page .v-intro {
  padding-right: 32px;
}
</style>
