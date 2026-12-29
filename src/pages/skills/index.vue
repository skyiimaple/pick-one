<script setup lang="ts">
import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import { computed, onMounted, ref, watch } from 'vue'
import CornerPet from '../../components/CornerPet.vue'
import { usePageShare } from '../../composables/use-page-share'
import { fetchHomeConfig } from '../../lib/api'
import type { HomeCardItem } from '../../lib/card-registry'
import {
  DEFAULT_HOME_CONFIG,
  getHomeCardById,
  isEasterEggUnlocked,
  loadDevSkinOverride,
  resolveSkinWithLocalOverride,
  sanitizeHomeConfig,
  saveDevSkinOverride,
  unlockEasterEgg,
  type EasterEggConfig,
  type HomeRemoteConfig,
  type SkinId,
} from '../../lib/home-config'
import { storage } from '../../lib/platform'
import { generateHomeSnowLayout } from '../../lib/snow-layout'
import { shanghaiDate } from '../../shared/date'
import './index.scss'

usePageShare('PickOne · 选一个就好', '/pages/skills/index')

interface SnowflakeSpec {
  id: number
  left: string
  size: string
  duration: string
  delay: string
  opacity: number
  layer: 'back' | 'front'
  driftClass: 'drift-a' | 'drift-b' | 'drift-c'
}

const TITLE_LETTERS = ['P', 'i', 'c', 'k', 'O', 'n', 'e'] as const

// Deterministic 28-flake dual-layer snowfall (used only when winter-snow skin is active).
const SNOWFLAKES: readonly SnowflakeSpec[] = Array.from({ length: 28 }, (_, i) => {
  const seed = (i * 37 + 13) % 100
  const isFront = i % 3 === 0
  const sizePx = isFront ? 4 + (i % 4) * 1.4 : 2.2 + (i % 3) * 0.9
  const durSec = isFront ? 6.5 + (i % 5) * 1.1 : 10.5 + (i % 5) * 1.6
  const delaySec = -((i * 1.37) % durSec)
  const driftModes = ['drift-a', 'drift-b', 'drift-c'] as const
  return {
    id: i,
    left: `${(seed * 0.98 + 1).toFixed(1)}%`,
    size: `${sizePx.toFixed(1)}px`,
    duration: `${durSec.toFixed(2)}s`,
    delay: `${delaySec.toFixed(2)}s`,
    opacity: isFront ? 0.88 - (i % 3) * 0.1 : 0.48 + (i % 3) * 0.1,
    layer: isFront ? 'front' : 'back',
    driftClass: driftModes[i % 3]!,
  }
})

const BACK_FLAKES = SNOWFLAKES.filter((f) => f.layer === 'back')
const FRONT_FLAKES = SNOWFLAKES.filter((f) => f.layer === 'front')

interface EmberSpec {
  id: number
  left: string
  bottom: string
  size: string
  duration: string
  delay: string
  opacity: number
}

const NY_EMBERS: readonly EmberSpec[] = Array.from({ length: 22 }, (_, i) => {
  const leftPct = ((i * 43 + 11) % 94) + 3
  const bottomPct = (i * 19) % 45
  const sizePx = 2.4 + (i % 4) * 1.1
  const durSec = 6.2 + (i % 5) * 1.3
  const delaySec = -((i * 1.13) % durSec)
  return {
    id: i,
    left: `${leftPct}%`,
    bottom: `${bottomPct}%`,
    size: `${sizePx.toFixed(1)}px`,
    duration: `${durSec.toFixed(2)}s`,
    delay: `${delaySec.toFixed(2)}s`,
    opacity: 0.38 + (i % 4) * 0.14,
  }
})

interface SkinOption {
  id: SkinId | null
  label: string
  shortLabel: string
}

const DEV_SKIN_OPTIONS: readonly SkinOption[] = [
  { id: null, label: '跟随 Admin 配置', shortLabel: 'Admin' },
  { id: 'default', label: '默认', shortLabel: '默认' },
  { id: 'winter-snow', label: '圣诞雪夜', shortLabel: '圣诞雪夜' },
  { id: 'new-year', label: '2027 元旦', shortLabel: '2027元旦' },
]

function isLocalDevEnv(): boolean {
  try {
    return Taro.getAccountInfoSync?.()?.miniProgram?.envVersion === 'develop'
  } catch {
    return false
  }
}

const showDevSkinSwitcher = isLocalDevEnv()
const localSkinOverride = ref<SkinId | null>(
  showDevSkinSwitcher ? loadDevSkinOverride(storage) : null,
)
const skinMenuOpen = ref(false)

const currentSkinLabel = computed(
  () =>
    DEV_SKIN_OPTIONS.find((opt) => opt.id === localSkinOverride.value)?.shortLabel ?? 'Admin',
)

const remoteConfig = ref<HomeRemoteConfig>(DEFAULT_HOME_CONFIG)
const today = ref(shanghaiDate())
const pageActive = ref(true)
const justUnlockedCardId = ref<string | null>(null)
const unlockTick = ref(0)

const activeTheme = computed(() =>
  resolveSkinWithLocalOverride(remoteConfig.value, today.value, localSkinOverride.value),
)
const isSnowSkin = computed(() => activeTheme.value.skinId === 'winter-snow')
const isNewYearSkin = computed(() => activeTheme.value.skinId === 'new-year')
const eggUnlocked = computed(() => {
  void unlockTick.value
  return isEasterEggUnlocked(storage, activeTheme.value.easterEgg)
})

const visibleCards = computed<HomeCardItem[]>(() => {
  const list = [...activeTheme.value.cards]
  if (!list.some((c) => c.key === 'hearth')) {
    const hearthCard = getHomeCardById('hearth')
    if (hearthCard) {
      list.push(hearthCard)
    }
  }
  const egg = activeTheme.value.easterEgg
  if (egg && eggUnlocked.value) {
    const eggCard = getHomeCardById(egg.unlockCard)
    if (eggCard && !list.some((c) => c.key === eggCard.key)) {
      list.push(eggCard)
    }
  }
  return list
})

const snowLayout = ref(generateHomeSnowLayout(Math.max(3, visibleCards.value.length)))
const snowVisitSeq = ref(0)
let hasShownOnce = false
let fetchingConfig = false

function syncNavigationBar(skinId: SkinId) {
  if (typeof Taro.setNavigationBarColor !== 'function') return
  const colors =
    skinId === 'winter-snow'
      ? { frontColor: '#ffffff', backgroundColor: '#071529' }
      : skinId === 'new-year'
        ? { frontColor: '#ffffff', backgroundColor: '#14070d' }
        : { frontColor: '#000000', backgroundColor: '#f7f6f1' }
  void Taro.setNavigationBarColor(colors).catch(() => {})
  if (typeof Taro.setBackgroundColor === 'function') {
    const bg =
      skinId === 'winter-snow'
        ? '#061121'
        : skinId === 'new-year'
          ? '#12050a'
          : '#efeee9'
    void Taro.setBackgroundColor({ backgroundColor: bg }).catch(() => {})
  }
}

watch(
  () => activeTheme.value.skinId,
  (skinId) => {
    syncNavigationBar(skinId)
  },
  { immediate: true },
)

async function refreshRemoteConfig() {
  if (fetchingConfig) return
  fetchingConfig = true
  try {
    const raw = await fetchHomeConfig()
    remoteConfig.value = sanitizeHomeConfig(raw)
  } catch {
    // Fall back to default skin whenever remote config cannot be fetched.
    remoteConfig.value = DEFAULT_HOME_CONFIG
  } finally {
    fetchingConfig = false
  }
}

function openSkill(skill: HomeCardItem) {
  skinMenuOpen.value = false
  void Taro.navigateTo({ url: skill.url })
}

function toggleSkinMenu() {
  skinMenuOpen.value = !skinMenuOpen.value
}

function selectDevSkin(skinId: SkinId | null) {
  localSkinOverride.value = skinId
  saveDevSkinOverride(storage, skinId)
  skinMenuOpen.value = false
  if (typeof Taro.vibrateShort === 'function') {
    void Taro.vibrateShort({ type: 'light' }).catch(() => {})
  }
  if (activeTheme.value.skinId === 'winter-snow') {
    snowLayout.value = generateHomeSnowLayout(Math.max(3, visibleCards.value.length))
    snowVisitSeq.value += 1
  }
}

function onUnlockEgg(egg: EasterEggConfig) {
  unlockEasterEgg(storage, egg)
  unlockTick.value += 1
  justUnlockedCardId.value = egg.unlockCard
  if (isSnowSkin.value) {
    snowLayout.value = generateHomeSnowLayout(Math.max(3, visibleCards.value.length))
  }
  const unlockedCard = getHomeCardById(egg.unlockCard)
  void Taro.showToast({
    title: unlockedCard ? `解锁隐藏卡片：${unlockedCard.title}！` : '彩蛋解锁成功！',
    icon: 'none',
    duration: 2200,
  })
}

onMounted(() => {
  void refreshRemoteConfig()
})

useDidShow(() => {
  pageActive.value = true
  today.value = shanghaiDate()
  unlockTick.value += 1
  syncNavigationBar(activeTheme.value.skinId)
  if (hasShownOnce) {
    if (isSnowSkin.value) {
      snowLayout.value = generateHomeSnowLayout(Math.max(3, visibleCards.value.length))
      snowVisitSeq.value += 1
    }
    void refreshRemoteConfig()
  }
  hasShownOnce = true
})

useDidHide(() => {
  pageActive.value = false
})
</script>

<template>
  <view class="skills-page" :class="`skin-${activeTheme.skinId}`">
    <template v-if="isSnowSkin">
      <view class="snow-aurora" aria-hidden="true" />
      <view class="snow-stars" aria-hidden="true" />

      <view class="snowfall-layer snowfall-back" aria-hidden="true">
        <view
          v-for="flake in BACK_FLAKES"
          :key="flake.id"
          class="snowflake"
          :class="flake.driftClass"
          :style="{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }"
        />
      </view>
    </template>

    <template v-if="isNewYearSkin">
      <view class="ny-aurora" aria-hidden="true" />
      <view class="ny-firework-glow ny-glow-left" aria-hidden="true" />
      <view class="ny-firework-glow ny-glow-right" aria-hidden="true" />
      <view class="ny-ember-layer" aria-hidden="true">
        <view
          v-for="ember in NY_EMBERS"
          :key="ember.id"
          class="ny-ember"
          :style="{
            left: ember.left,
            bottom: ember.bottom,
            width: ember.size,
            height: ember.size,
            opacity: ember.opacity,
            animationDuration: ember.duration,
            animationDelay: ember.delay,
          }"
        />
      </view>
    </template>

    <view class="skills-content">
      <view class="skills-mast">
        <view v-if="isSnowSkin" class="snow-title-wrap" aria-label="PickOne">
          <view
            v-for="(letter, idx) in snowLayout.letters"
            :key="`${snowVisitSeq}-${idx}`"
            class="snow-char"
          >
            <text class="snow-char-glyph">{{ letter.ch }}</text>
            <view v-if="idx === 0" class="title-santa-hat" aria-hidden="true">
              <view class="santa-hat-tip" />
              <view class="santa-hat-cone" />
              <view class="santa-hat-pom" />
              <view class="santa-hat-brim" />
            </view>
            <view
              v-else-if="letter.visible"
              class="char-snow-cap"
              :style="{
                top: letter.top,
                left: letter.left,
                width: letter.width,
                height: letter.height,
                borderRadius: letter.radius,
                opacity: letter.opacity,
                animationDelay: letter.delay,
              }"
              aria-hidden="true"
            />
          </view>
        </view>
        <view v-else-if="isNewYearSkin" class="ny-title-wrap" aria-label="PickOne 2027">
          <text v-for="(ch, idx) in TITLE_LETTERS" :key="idx" class="ny-title-char">{{ ch }}</text>
          <view class="ny-year-charm" aria-hidden="true">
            <view class="ny-charm-cord" />
            <view class="ny-charm-tag">
              <text class="ny-charm-text">2027</text>
            </view>
          </view>
        </view>
        <view v-else class="default-title-wrap" aria-label="PickOne">
          <text v-for="(ch, idx) in TITLE_LETTERS" :key="idx" class="default-title-char">{{
            ch
          }}</text>
        </view>
      </view>

      <view class="skills-scroll-host">
        <scroll-view
          class="skills-scroll"
          :scroll-y="true"
          :enhanced="true"
          :show-scrollbar="false"
          :bounces="false"
        >
          <view class="skills-inner">
        <view class="skills-grid">
          <view
            v-for="(skill, idx) in visibleCards"
            :key="skill.key"
            class="skill-tile"
            :class="[
              `accent-${skill.accent}`,
              { 'is-egg-reveal': skill.key === justUnlockedCardId },
            ]"
            hover-class="is-pressed"
            :hover-stay-time="100"
            role="button"
            @tap="openSkill(skill)"
          >
            <template v-if="isSnowSkin">
              <view
                v-if="snowLayout.cards[idx]"
                :key="`${snowVisitSeq}-${skill.key}`"
                class="card-snowdrift"
                :class="`drift-${snowLayout.cards[idx]!.level}`"
                :style="{
                  animationDelay: snowLayout.cards[idx]!.delay,
                  animationDuration: snowLayout.cards[idx]!.duration,
                }"
                aria-hidden="true"
              >
                <view
                  v-for="(mound, mIdx) in snowLayout.cards[idx]!.mounds"
                  :key="mIdx"
                  class="snow-mound"
                  :style="{
                    left: mound.left,
                    width: mound.width,
                    height: mound.height,
                    borderRadius: mound.radius,
                    opacity: mound.opacity,
                  }"
                />
                <view
                  v-for="(icicle, iIdx) in snowLayout.cards[idx]!.icicles"
                  :key="iIdx"
                  class="snow-icicle"
                  :style="{
                    left: icicle.left,
                    width: icicle.width,
                    height: icicle.height,
                  }"
                />
              </view>

              <view v-if="skill.key === 'christmas'" class="card-santa-hat" aria-hidden="true">
                <view class="santa-hat-tip" />
                <view class="santa-hat-cone" />
                <view class="santa-hat-pom" />
                <view class="santa-hat-brim" />
              </view>
            </template>

            <view class="skill-tile-top">
              <text class="skill-code">{{ skill.badge }}</text>
              <text v-if="skill.tag" class="skill-tag">{{ skill.tag }}</text>
            </view>

            <view class="skill-emblem" :class="`emblem-${skill.key}`" aria-hidden="true">
              <template v-if="skill.key === 'christmas'">
                <view class="xmas-star" />
                <view class="xmas-top" />
                <view class="xmas-mid" />
                <view class="xmas-trunk" />
              </template>
              <template v-else-if="skill.key === 'hearth'">
                <view class="hearth-flame-outer" />
                <view class="hearth-flame-inner" />
                <view class="hearth-log log-a" />
                <view class="hearth-log log-b" />
              </template>
              <template v-else-if="skill.key === 'countdown'">
                <view class="flip-emblem-card">
                  <view class="flip-emblem-hinge" />
                  <text class="flip-emblem-text">27</text>
                </view>
              </template>
              <template v-else-if="skill.key === 'newyear-wish'">
                <view class="wax-emblem-disc">
                  <text class="wax-emblem-text">签</text>
                </view>
              </template>
              <template v-else-if="skill.key === 'newyear-bingo'">
                <view class="bingo-emblem-grid">
                  <view v-for="n in 9" :key="n" class="bingo-emblem-dot" :class="{ 'is-lit': n === 1 || n === 5 || n === 9 }" />
                </view>
              </template>
              <template v-else-if="skill.key === 'time-capsule'">
                <view class="ticket-emblem">
                  <view class="ticket-emblem-notch notch-l" />
                  <view class="ticket-emblem-notch notch-r" />
                  <text class="ticket-emblem-star">✦</text>
                </view>
              </template>
              <template v-else-if="skill.key === 'eat'">
                <view class="eat-steam" />
                <view class="eat-bowl" />
                <view class="eat-base" />
              </template>
              <template v-else-if="skill.key === 'redgreen'">
                <view class="rg-star" />
                <view class="rg-top" />
                <view class="rg-mid" />
                <view class="rg-trunk" />
              </template>
              <template v-else>
                <view class="coin-disc">
                  <text class="coin-mark">1</text>
                </view>
              </template>
            </view>

            <text class="skill-title">{{ skill.title }}</text>
            <text class="skill-subtitle">{{ skill.subtitle }}</text>
          </view>
        </view>

        <view class="skills-note">
          <view
            v-if="isSnowSkin"
            :key="`${snowVisitSeq}-note`"
            class="card-snowdrift drift-wisp"
            :style="{
              animationDelay: snowLayout.note.delay,
              animationDuration: snowLayout.note.duration,
            }"
            aria-hidden="true"
          >
            <view
              v-for="(mound, mIdx) in snowLayout.note.mounds"
              :key="mIdx"
              class="snow-mound"
              :style="{
                left: mound.left,
                width: mound.width,
                height: mound.height,
                borderRadius: mound.radius,
                opacity: mound.opacity,
              }"
            />
          </view>
          <text class="skills-note-kicker">MORE SOON</text>
        </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <template v-if="isSnowSkin">
      <view class="snowfall-layer snowfall-front" aria-hidden="true">
        <view
          v-for="flake in FRONT_FLAKES"
          :key="flake.id"
          class="snowflake is-front"
          :class="flake.driftClass"
          :style="{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }"
        />
      </view>

      <view class="snow-ground" aria-hidden="true" />
    </template>

    <CornerPet
      :pet="activeTheme.pet"
      :zodiac="activeTheme.zodiac"
      :easter-egg="activeTheme.easterEgg"
      :egg-unlocked="eggUnlocked"
      :skin-id="activeTheme.skinId"
      :active="pageActive"
      @unlock-egg="onUnlockEgg"
    />

    <view v-if="showDevSkinSwitcher" class="dev-skin-switcher">
      <view v-if="skinMenuOpen" class="dev-skin-popover" role="menu">
        <view
          v-for="opt in DEV_SKIN_OPTIONS"
          :key="opt.id ?? 'auto'"
          class="dev-skin-option"
          :class="{ 'is-active': localSkinOverride === opt.id }"
          role="menuitem"
          @tap="selectDevSkin(opt.id)"
        >
          <text class="dev-skin-option-text">{{ opt.label }}</text>
        </view>
      </view>
      <view
        class="dev-skin-trigger"
        role="button"
        aria-label="切换本地预览主题"
        @tap="toggleSkinMenu"
      >
        <text class="dev-skin-trigger-text">主题: {{ currentSkinLabel }}</text>
      </view>
    </view>
  </view>
</template>
