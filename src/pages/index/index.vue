<script setup lang="ts">
import { usePageShare } from '../../composables/use-page-share'
import Taro, { useDidShow, useDidHide } from '@tarojs/taro'
import { createShakeDetector } from '../../lib/shake'
import { createPageMotion, listenWhenReady } from '../../lib/motion'
import { storage, currentLocation } from '../../lib/platform'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import type {
  DeepseekResult,
  LayaResult,
  PlacesResponse,
  Restaurant,
  Voter,
} from '../../shared/types'
import DiceBoard from '../../components/DiceBoard.vue'
import DecisionEgg from '../../components/DecisionEgg.vue'
import { recordDecision } from '../../lib/decision-stats'
import ToastStack from '../../components/ToastStack.vue'
import VoteBoard from '../../components/VoteBoard.vue'
import { ApiError, fetchDecide, fetchPlaces } from '../../lib/api.ts'
import { dicePool } from '../../lib/dice-pool'
import { DICE_FACES } from '../../lib/dice.ts'
import {
  MEALS_KEY,
  mealOn,
  parseMeals,
  rememberMeal,
  yesterdayNames,
  type Meal,
} from '../../lib/meals.ts'
import {
  dayBuff,
  diceScore,
  pickWeightedIndex,
  rankPlaces,
  scoreWeights,
  shanghaiDate,
  walkLimitMeters,
  withoutDrinks,
} from '../../shared/food'
import {
  DEFAULT_ADDRESS,
  DEFAULT_PREFS,
  PREFS_KEY,
  STATUS_TAGS,
  parsePrefs,
  serializePrefs,
  todayLine,
  type Prefs,
  type StatusTag,
} from '../../lib/prefs.ts'
import { TASTE_KEY, loadTaste, parseTasteSkill, type TasteSkill } from '../../lib/taste.ts'
import './index.scss'

usePageShare('今天吃啥 · 摇一摇，决定这顿吃什么', '/pages/index/index')

const prefs = ref<Prefs>({ ...DEFAULT_PREFS, tags: [] })
const budgetOpen = ref(false)
const locating = ref(false)
const coordinates = ref<{ longitude: number; latitude: number } | undefined>()
const places = ref<PlacesResponse | null>(null)
const catalog = ref<PlacesResponse | null>(null)
const phase = ref<'idle' | 'places'>('idle')
const hydrated = ref(false)
const fetchedKey = ref('')
const toasts = ref<{ id: number; kind: 'ok' | 'err'; text: string }[]>([])
const diceFace = ref<string>(DICE_FACES[4])
const diceRolling = ref(false)
const dicePick = ref<Restaurant | null>(null)
const drawNote = ref('')

const meals = ref<Meal[]>([])
const taste = ref<TasteSkill | null>(null)

const talk = ref<DeepseekResult | null>(null)
const talking = ref(false)
const vote = ref<{ voter: Voter; loading: boolean; result: LayaResult | null } | null>(null)
const voteKey = ref('')
let toastSeq = 0
let diceTimer: ReturnType<typeof setTimeout> | undefined
let rollPending = false
let shakeActive = false
let detectShake = createShakeDetector()
let talkSeq = 0
let voteSeq = 0

const busy = computed(() => phase.value !== 'idle' || diceRolling.value || locating.value)
const moodLine = computed(() => todayLine(prefs.value))
const banner = computed(() =>
  places.value?.source === 'demo' ? '当前为演示餐馆，供体验操作流程。' : null,
)
const today = computed(() => shanghaiDate())
const avoidNames = computed(() => yesterdayNames(meals.value, today.value))
const todayMeal = computed(() => mealOn(meals.value, today.value))
const buff = computed(() => dayBuff(today.value))
const ticker = computed(() => {
  const weather = moodLine.value ? `今日气象：${moodLine.value}` : '今日气象：写下状态再掷骰'
  return `${weather} · ${buff.value.label} · 默认预算 15–30 　　`
})
const diceButtonLabel = computed(() => {
  if (phase.value === 'places') return '采编中…'
  if (diceRolling.value) return '色子还在转…'
  if (dicePick.value) return '容我再想想'
  return '容我想想'
})
const talkLabel = computed(() =>
  talk.value?.source === 'demo' && !talking.value ? 'DeepSeek 讨论 · 本地演示' : 'DeepSeek 讨论',
)
onMounted(() => {
  const saved = parsePrefs(storage.getItem(PREFS_KEY))
  if (saved) prefs.value = saved
  meals.value = parseMeals(storage.getItem(MEALS_KEY))
  taste.value = loadTaste(storage.getItem(TASTE_KEY))
  hydrated.value = true
  startShake()
})

onUnmounted(() => {
  stopShake()
  clearTimeout(diceTimer)
})

watch(
  prefs,
  () => {
    if (!hydrated.value) return
    remember()
  },
  { deep: true },
)

watch(places, (value) => {
  if (dicePick.value && !value?.places.some((place) => place.id === dicePick.value?.id)) {
    dicePick.value = null
  }
})

const onAcceleration = (sample: { x: number; y: number; z: number }) => {
  if (!shakeActive || busy.value || rollPending || vote.value) {
    detectShake = createShakeDetector()
    return
  }
  if (detectShake(sample)) void onRoll()
}

const pageMotion = createPageMotion()
let shakeGeneration = 0

function stopShake() {
  shakeGeneration++
  shakeActive = false
  void pageMotion.stop().catch(() => {})
}

function startShake(silent = false) {
  if (shakeActive) return
  const token = ++shakeGeneration
  detectShake = createShakeDetector()
  shakeActive = true
  void listenWhenReady(pageMotion, onAcceleration, () => token === shakeGeneration).catch((err) => {
    if (token === shakeGeneration) {
      console.warn('[eat] startAccelerometer failed:', err)
      stopShake()
      if (!silent) {
        notify('err', '当前设备无法启用摇一摇，请点击底部按钮做决定。')
      }
    }
  })
}

useDidShow(() => {
  startShake()
})
useDidHide(() => {
  stopShake()
  clearTimeout(diceTimer)
  diceTimer = undefined
  diceRolling.value = false
  voteSeq++
  if (vote.value?.loading) vote.value = null
})

function notify(kind: 'ok' | 'err', text: string) {
  const id = toastSeq + 1
  toastSeq = id
  toasts.value = [...toasts.value, { id, kind, text }]
  setTimeout(() => {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }, 4500)
}

function remember() {
  storage.setItem(PREFS_KEY, serializePrefs(prefs.value))
}

function updatePref(key: 'mood' | 'address' | 'min' | 'max', event: unknown) {
  if (key === 'address') coordinates.value = undefined
  prefs.value[key] = (event as { detail: { value: string } }).detail.value
}

function toggleTag(tag: StatusTag) {
  const tags = prefs.value.tags
  prefs.value.tags = tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag]
}

function readMoney(value: string): number | null | 'bad' {
  const trimmed = value.trim()
  if (!trimmed) return null
  const amount = Number(trimmed)
  if (!Number.isFinite(amount) || amount < 0) return 'bad'
  return amount
}

function queryKey(): string {
  return JSON.stringify({
    address: prefs.value.address.trim(),
    coordinates: coordinates.value,
    min: prefs.value.min.trim(),
    max: prefs.value.max.trim(),
  })
}

function readForm(): {
  address: string
  coordinates?: { longitude: number; latitude: number }
  budgetMin: number | null
  budgetMax: number | null
} | null {
  const address = prefs.value.address.trim()
  if (!address) {
    notify('err', '先填一个地址')
    return null
  }
  const budgetMin = readMoney(prefs.value.min)
  const budgetMax = readMoney(prefs.value.max)
  if (budgetMin === 'bad' || budgetMax === 'bad') {
    budgetOpen.value = true
    notify('err', '价格区间要填大于或等于 0 的有效数字，也可以留空')
    return null
  }
  return { address, coordinates: coordinates.value, budgetMin, budgetMax }
}

async function locateAddress() {
  if (busy.value) return
  locating.value = true
  try {
    const position = await currentLocation()
    const min = readMoney(prefs.value.min)
    const max = readMoney(prefs.value.max)
    if (min === 'bad' || max === 'bad') {
      notify('err', '请先修正价格区间，再获取位置')
      return
    }
    const found = await fetchPlaces({
      address: '当前位置',
      coordinates: position,
      budgetMin: min,
      budgetMax: max,
    })
    if (found.source === 'demo') throw new ApiError('当前服务为演示模式，请手动填写地址')
    coordinates.value = position
    prefs.value.address = found.resolvedAddress
    catalog.value = found
    places.value = presentPlaces(found)
    fetchedKey.value = queryKey()
    notify('ok', '已获取当前位置')
  } catch (error) {
    notify('err', error instanceof ApiError ? error.message : '定位失败，请手动填写地址')
  } finally {
    locating.value = false
  }
}

function showCatalog(): PlacesResponse | null {
  if (!catalog.value) return null
  const view = presentPlaces(catalog.value)
  places.value = view
  return view
}

async function ensurePlaces(refresh: boolean): Promise<PlacesResponse | null> {
  if (!refresh && catalog.value && fetchedKey.value === queryKey()) return showCatalog()
  const form = readForm()
  if (!form) return null
  phase.value = 'places'
  await nextTick()
  focusRoll()
  try {
    catalog.value = await fetchPlaces(form)
    fetchedKey.value = queryKey()
    return showCatalog()
  } catch (error) {
    notify('err', error instanceof ApiError ? error.message : '请求失败')
    return null
  } finally {
    if (phase.value === 'places') phase.value = 'idle'
  }
}

function focusRoll() {
  void Taro.createSelectorQuery()
    .select('#roll-slot')
    .boundingClientRect()
    .exec((result) => {
      const rect = result[0] as { top: number } | null
      if (rect)
        Taro.createSelectorQuery()
          .selectViewport()
          .scrollOffset()
          .exec((offset) => {
            void Taro.pageScrollTo({
              scrollTop: Math.max(0, rect.top + (offset[0]?.scrollTop || 0) - 20),
              duration: 250,
            })
          })
    })
}

function presentPlaces(found: PlacesResponse): PlacesResponse {
  return {
    ...found,
    places: rankPlaces(withoutDrinks(found.places), {
      date: today.value,
      avoidNames: avoidNames.value,
      budget: found.budget,
      taste: taste.value?.body,
      mood: moodLine.value,
    }),
  }
}

async function pickSkill() {
  let text = ''
  try {
    const selected = await Taro.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['md', 'markdown', 'txt'],
    })
    const file = selected.tempFiles[0]
    if (!file) return
    if (file.size > 1024 * 1024) {
      notify('err', '请选择小于 1MB 的文本文件')
      return
    }
    text = await new Promise<string>((resolve, reject) => {
      Taro.getFileSystemManager().readFile({
        filePath: file.path,
        encoding: 'utf8',
        success: (res) => resolve(String(res.data)),
        fail: reject,
      })
    })
  } catch (error) {
    if (!String((error as { errMsg?: string }).errMsg || '').includes('cancel'))
      notify('err', '这份喜好文件读不出来')
    return
  }
  const parsed = parseTasteSkill(text)
  if (!parsed) {
    notify('err', '这份 skill 里没有可读的喜好')
    return
  }
  taste.value = parsed
  storage.setItem(TASTE_KEY, JSON.stringify(parsed))
  showCatalog()
  notify('ok', `已导入喜好「${parsed.name}」`)
}

function clearTaste() {
  taste.value = null
  storage.removeItem(TASTE_KEY)
  showCatalog()
}

watch(moodLine, () => {
  showCatalog()
})

function isConfirmed(place: { id: string; name: string } | null): boolean {
  const meal = todayMeal.value
  if (!meal || !place) return false
  return meal.id === place.id || meal.name === place.name
}

function confirmChoice(place: { id: string; name: string }) {
  meals.value = rememberMeal(meals.value, { date: today.value, id: place.id, name: place.name })
  storage.setItem(MEALS_KEY, JSON.stringify(meals.value))
  notify('ok', `已确定今晚吃「${place.name}」，明天这家会靠后`)
}

function prefersStill(): boolean {
  return false
}

async function onRoll() {
  if (!shakeActive) startShake(true)
  if (busy.value || rollPending) return
  rollPending = true
  try {
    await rollOnce()
  } finally {
    rollPending = false
  }
}

async function rollOnce() {
  const found = await ensurePlaces(false)
  if (!found) return
  const mood = moodLine.value
  const selection = dicePool(found.places, mood)
  const limit = walkLimitMeters(mood)
  if (limit != null && selection.places.length === 0 && selection.fallback.length === 0) {
    drawNote.value = `附近没有 ${limit} 米以内的餐馆，把范围放宽一点再试。`
    dicePick.value = null
    talkSeq += 1
    talk.value = null
    talking.value = false
    return
  }
  let pool = selection.places
  let note = ''
  if (selection.missing) {
    dicePick.value = null
    talkSeq += 1
    talk.value = null
    talking.value = false
    note = `这次附近的候选中没有找到「${selection.missing}」，尚未选出餐馆。`
    drawNote.value = note
    const answer = await Taro.showModal({
      title: '没有找到想吃的品类',
      content: `${note}要按预算和其他状态，从其余餐馆中选一家吗？`,
      confirmText: '换其他餐馆',
      cancelText: '先不选了',
    })
    if (!answer.confirm) return
    pool = selection.fallback
    note = `附近候选中未找到「${selection.missing}」，你已选择从其他餐馆中抽取。`
  }
  if (pool.length === 0) {
    drawNote.value = '附近候选中没有符合今天状态的餐馆，请调整状态或地址后再试。'
    dicePick.value = null
    talkSeq += 1
    talk.value = null
    talking.value = false
    return
  }
  drawNote.value = note || (mood ? `本次按「${mood}」筛选并加权抽取。` : '')
  const avoid = pool.findIndex((place) => place.id === dicePick.value?.id)
  const weights = scoreWeights(
    pool.map((place) =>
      diceScore(place, {
        budget: found?.budget ?? { min: null, max: null },
        mood: moodLine.value,
      }),
    ),
  )
  const index = pickWeightedIndex(weights, avoid)
  const choice = pool[index]
  if (!choice || !found) return
  void loadTalk(found, choice, mood, drawNote.value)
  if (prefersStill()) {
    diceFace.value = DICE_FACES[index % DICE_FACES.length]
    dicePick.value = choice
    recordDecision(storage, 'eat')
    await nextTick()
    focusRoll()
    return
  }
  dicePick.value = null
  diceRolling.value = true
  await nextTick()
  focusRoll()
  const started = Date.now()
  const tick = () => {
    const step = Math.floor((Date.now() - started) / 80)
    diceFace.value = DICE_FACES[step % DICE_FACES.length]
    if (Date.now() - started < 900) {
      diceTimer = setTimeout(tick, 80)
      return
    }
    diceFace.value = DICE_FACES[index % DICE_FACES.length]
    dicePick.value = choice
    recordDecision(storage, 'eat')
    diceRolling.value = false
    focusRoll()
  }
  tick()
}

function startVote(voter: Voter) {
  if (vote.value?.voter !== voter) voteKey.value = ''
  void openVote(voter)
}

function retryVote() {
  if (!vote.value) return
  void openVote(vote.value.voter)
}

function closeVote() {
  voteSeq += 1
  vote.value = null
}

function selectVote(id: string) {
  const result = vote.value?.result
  if (!result || result.source === 'error') return
  const bar = result.probabilities.find((item) => item.id === id)
  const place = places.value?.places.find((item) => item.id === id)
  const name = place?.name ?? bar?.name
  if (!name) return
  confirmChoice({ id, name })
}

async function openVote(voter: Voter) {
  const found = places.value
  if (!found) return
  const seq = voteSeq + 1
  voteSeq = seq
  const key = voteKey.value.trim()
  vote.value = { voter, loading: true, result: null }
  try {
    const decision = await fetchDecide({
      address: found.address,
      budget: found.budget,
      places: found.places,
      mood: moodLine.value.slice(0, 200),
      date: today.value,
      avoidNames: avoidNames.value,
      taste: decisionTaste(),
      voter,
      vote: true,
      voterKey: key || undefined,
    })
    if (seq !== voteSeq) return
    vote.value = { voter, loading: false, result: decision.laya }
    if (decision.laya && decision.laya.source !== 'error') recordDecision(storage, 'eat')
  } catch (error) {
    if (seq !== voteSeq) return
    vote.value = {
      voter,
      loading: false,
      result: { source: 'error', error: error instanceof ApiError ? error.message : '请求失败' },
    }
  }
}

function decisionTaste(note = ''): string {
  return `决策顺序：今天状态优先于长期口味；明确忌口仍需遵守。状态提到地方时优先当地特色美食。沙县小吃和肯德基默认稍降权，明确想吃时尊重今天状态。${note}\n个人喜好：\n${taste.value?.body || '未设置'}`.slice(
    0,
    2000,
  )
}

async function loadTalk(found: PlacesResponse, selected: Restaurant, mood: string, note: string) {
  const seq = talkSeq + 1
  talkSeq = seq
  talking.value = true
  talk.value = null
  try {
    const decision = await fetchDecide({
      address: found.address,
      budget: found.budget,
      places: [selected],
      mood: mood.slice(0, 200),
      date: today.value,
      avoidNames: avoidNames.value,
      taste: decisionTaste(
        `只解释当前候选「${selected.name}」与状态的匹配或不匹配，不推荐其他店。${note}`,
      ),
      discuss: true,
    })
    if (seq !== talkSeq) return
    talk.value = decision.deepseek
  } catch (error) {
    if (seq !== talkSeq) return
    talk.value = {
      source: 'error',
      error: error instanceof ApiError ? error.message : 'DeepSeek 请求失败',
    }
  } finally {
    if (seq === talkSeq) talking.value = false
  }
}
</script>

<template>
  <view class="screen" :class="{ 'has-footer': !vote, 'has-voters': !vote && talk && !talking }">
    <DecisionEgg />
    <ToastStack :toasts="toasts" />
    <view class="sheet">
      <view class="ink-splash"></view>
      <view class="ink-dots">
        <text style="left: 70%"></text>
        <text style="left: 82%; animation-delay: 0.7s"></text>
        <text style="left: 76%; animation-delay: 1.3s"></text>
      </view>
      <view class="mast">
        <view class="vol">EAT WHAT · EXTRA · VOL.19</view>
        <view class="name">今天吃啥</view>
        <view class="deck">摇一摇 · 按状态和价格 · 吃啥有着落</view>
      </view>
      <view class="ticker"
        ><text>{{ ticker }}{{ ticker }}</text></view
      >
      <view v-if="banner" class="banner">{{ banner }}</view>

      <view v-if="vote" class="inner">
        <VoteBoard
          :voter="vote.voter"
          :loading="vote.loading"
          :result="vote.result"
          :places="places?.places ?? []"
          :confirmed-id="todayMeal?.id ?? ''"
          :confirmed-name="todayMeal?.name ?? ''"
          :voter-key="voteKey"
          @update:voter-key="voteKey = $event"
          @back="closeVote"
          @retry="retryVote"
          @select="selectVote"
        />
      </view>
      <view v-else class="inner">
        <view>
          <view class="form">
            <label>今天状态</label>
            <textarea
              id="mood"
              :value="prefs.mood"
              @input="updatePref('mood', $event)"
              class="field"
              maxlength="160"
              placeholder="有点累，想吃点暖的，别太贵，走路别太远。"
              :disabled="busy"
            ></textarea>
            <view class="chips">
              <button
                v-for="tag in STATUS_TAGS"
                :key="tag"
                class="chip"
                :class="{ on: prefs.tags.includes(tag) }"
                :disabled="busy"
                @tap="toggleTag(tag)"
              >
                {{ tag }}
              </button>
            </view>

            <view class="kicker" style="margin-top: 14px">个人喜好</view>
            <view class="chips">
              <button class="chip" :disabled="busy" @tap="pickSkill">导入 skill</button>
              <button v-if="taste" class="chip" :disabled="busy" @tap="clearTaste">清除</button>
            </view>

            <view v-if="taste" class="hint"
              >已导入「{{ taste.name }}」。摇色子按今天状态和价格。</view
            >
            <view v-if="taste" class="skill-preview">{{ taste.body }}</view>

            <label>地址</label>
            <input
              id="address"
              :value="prefs.address"
              @input="updatePref('address', $event)"
              class="field"
              maxlength="80"
              :placeholder="DEFAULT_ADDRESS"
              :disabled="busy"
            />

            <view class="chips">
              <button class="chip" :disabled="busy" @tap="locateAddress">
                {{ locating ? '定位中…' : '获取当前位置' }}
              </button>
            </view>

            <button class="linkish" :disabled="busy" @tap="budgetOpen = !budgetOpen">
              {{ budgetOpen ? '收起价格区间 ▴' : '展开价格区间 ▾' }}
            </button>
            <view v-show="budgetOpen" class="mt-3 border-0 p-0">
              <view class="text-[11px] font-extrabold tracking-wider">价格区间</view>
              <view class="row mt-2">
                <input
                  :value="prefs.min"
                  @input="updatePref('min', $event)"
                  class="field"
                  maxlength="8"
                  placeholder="15"
                  :disabled="busy"
                />
                <text class="text-xs text-mute">到</text>
                <input
                  :value="prefs.max"
                  @input="updatePref('max', $event)"
                  class="field"
                  maxlength="8"
                  placeholder="30"
                  :disabled="busy"
                />
                <text class="text-xs text-mute">元</text>
              </view>
            </view>

            <view id="roll-slot">
              <view v-if="drawNote" class="hint">{{ drawNote }}</view>
              <DiceBoard
                v-if="phase === 'places' || diceRolling || dicePick"
                :loading="phase === 'places'"
                :rolling="diceRolling"
                :face="diceFace"
                :pick="dicePick"
                :confirmed="isConfirmed(dicePick)"
                @confirm="dicePick && confirmChoice(dicePick)"
              />
              <view v-if="talking || talk" class="talk">
                <view class="lab">{{ talkLabel }}</view>
                <view v-if="talking" class="note">正在写…</view>
                <view v-else-if="talk?.source === 'error'" class="note err">{{ talk.error }}</view>
                <view v-else class="note">{{ talk?.text }}</view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
    <view v-if="!vote" class="cta-bar pick-action-dock">
      <view v-if="talk && !talking" class="vote-actions">
        <button :disabled="busy" @tap="startVote('laya')">让 Laya 决定</button>
        <button :disabled="busy" @tap="startVote('jev')">让 Jev 决定</button>
      </view>
      <button class="cta" @tap="onRoll" :disabled="busy">
        {{ diceButtonLabel }}
      </button>
      <view class="fine">推荐仅供参考。营业、口味和价格以到店为准。</view>
    </view>
  </view>
</template>
