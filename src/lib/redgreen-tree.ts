export const RED_GREEN_EGG_KEY = 'pickone_egg_redgreen_v1'

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const RED_GREEN_EGG_CARD = {
  key: 'redgreen' as const,
  title: '红配绿树',
  subtitle: '赛狗屁限定 · 土酷狂欢',
  badge: 'EGG',
  tag: '彩蛋',
  accent: 'redgreen' as const,
  url: '/pages/redgreen-tree/index',
}

export function isRedGreenEggUnlocked(storage: Pick<StorageLike, 'getItem'>): boolean {
  try {
    return storage.getItem(RED_GREEN_EGG_KEY) === '1'
  } catch {
    return false
  }
}

export function unlockRedGreenEgg(storage: Pick<StorageLike, 'setItem'>): void {
  try {
    storage.setItem(RED_GREEN_EGG_KEY, '1')
  } catch {
    /* Non-fatal if local storage is unavailable. */
  }
}

export interface RedGreenSlip {
  id: number
  code: string
  badge: string
  title: string
  body: string
  tone: 'red' | 'green' | 'gold'
}

export const RED_GREEN_SLIPS: readonly RedGreenSlip[] = [
  {
    id: 1,
    code: 'TU-01',
    badge: '头彩',
    title: '红配绿赛狗屁 · 越土越吉利',
    body: '别管什么高级感了，今晚大红大绿护体，财神爷一眼就能在人群里锁定你。',
    tone: 'red',
  },
  {
    id: 2,
    code: 'TU-02',
    badge: '暴富',
    title: '东北大花护体 · 好运挡不住',
    body: '明天起床打开手机，十有八九会收到一条让你嘴角上扬的好消息或小红包。',
    tone: 'green',
  },
  {
    id: 3,
    code: 'TU-03',
    badge: '潮爆',
    title: '土到极致就是潮',
    body: '今年圣诞拒绝内耗，像村口迪厅的霓虹灯一样，该闪就闪，该嗨就嗨。',
    tone: 'gold',
  },
  {
    id: 4,
    code: 'TU-04',
    badge: '打钱',
    title: '圣诞老人已切换微信转账',
    body: '烟囱太堵不钻了，好运正在顺着 WiFi 信号往你兜里飞，记得保持微笑接收。',
    tone: 'red',
  },
  {
    id: 5,
    code: 'TU-05',
    badge: '吃香',
    title: '大口吃肉不长胖',
    body: '今天热量归圣诞树吸收，红配绿负责吸睛，你只管开心干饭、大步向前。',
    tone: 'green',
  },
  {
    id: 6,
    code: 'TU-06',
    badge: '蹦迪',
    title: '烦恼一键震飞',
    body: '刚才树晃那一下，已经顺手把你这一周的小纠结全甩进迪斯科舞池里了。',
    tone: 'gold',
  },
  {
    id: 7,
    code: 'TU-07',
    badge: '旺财',
    title: '大红配大绿 · 万事都顺意',
    body: '俗话说得好，红绿撞色，气场全开；接下来一个月做事比别人快半拍。',
    tone: 'red',
  },
  {
    id: 8,
    code: 'TU-08',
    badge: '桃花',
    title: '贵人正披着花棉袄赶来',
    body: '你以为只是随便点进一个彩蛋？其实好运最爱眷顾爱折腾、有幽默感的人。',
    tone: 'green',
  },
  {
    id: 9,
    code: 'TU-09',
    badge: '翻身',
    title: '年底 KPI 自己长腿跑',
    body: '大绿荧光给你充电，正红灯串给你加血，年尾收官漂亮得像大牡丹。',
    tone: 'gold',
  },
  {
    id: 10,
    code: 'TU-10',
    badge: '稳赢',
    title: '今晚睡个香甜大觉',
    body: '蹦完迪别熬太晚，梦里可能会有一棵会扭秧歌的荧光圣诞树给你发糖。',
    tone: 'red',
  },
  {
    id: 11,
    code: 'TU-11',
    badge: '锦鲤',
    title: '隐藏彩蛋幸运儿认证',
    body: '连点三下雪人把这棵树都挖出来了，你的洞察力和手速绝对走在朋友圈前列。',
    tone: 'green',
  },
  {
    id: 12,
    code: 'TU-12',
    badge: '发财',
    title: '红灯停绿灯行 · 一路畅通',
    body: '新年倒计时开启，所有卡壳的事情都会在响亮的跑马灯里一一绿灯放行。',
    tone: 'gold',
  },
]

export function drawRedGreenSlip(
  lastId: number | null,
  rng: () => number = Math.random,
): RedGreenSlip {
  const pool =
    lastId === null ? RED_GREEN_SLIPS : RED_GREEN_SLIPS.filter((slip) => slip.id !== lastId)
  const list = pool.length > 0 ? pool : RED_GREEN_SLIPS
  const idx = Math.floor(rng() * list.length) % list.length
  return list[idx]!
}

export const BARRAGE_LINES: readonly string[] = [
  '红配绿赛狗屁！',
  '土到极致就是潮！',
  '东北大花护体！',
  '圣诞暴富发大财！',
  '村口迪厅今晚不打烊！',
  '大红大绿最吉利！',
  '圣诞老人打钱中...',
  '越土越开心！',
  '蹦起来！Merry Xmas!',
  '这棵树会扭秧歌！',
]

export interface RgConfetti {
  x: number
  y: number
  vy: number
  vx: number
  size: number
  rot: number
  vRot: number
  kind: 'envelope' | 'coin' | 'flake'
  color: string
}

export interface RgSpark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

export interface RgBarrage {
  text: string
  x: number
  y: number
  speed: number
  color: string
  stroke: string
  size: number
}

export interface RedGreenTreeState {
  elapsed: number
  turbo: boolean
  beatPhase: number
  bounceEnergy: number
  confetti: RgConfetti[]
  bursts: RgSpark[]
  barrages: RgBarrage[]
  barrageCursor: number
}

const CONFETTI_COLORS = ['#ff0028', '#39ff14', '#ffe600', '#ff2d6d', '#00ff66'] as const
const BARRAGE_STYLES: readonly [string, string][] = [
  ['#39ff14', '#a80018'],
  ['#ffe600', '#b8001c'],
  ['#ffffff', '#ff0028'],
  ['#ff2e55', '#0b4f18'],
]

function makeConfettiItem(
  width: number,
  height: number,
  randomY: boolean,
  rng: () => number,
): RgConfetti {
  const roll = rng()
  const kind: RgConfetti['kind'] = roll < 0.28 ? 'envelope' : roll < 0.62 ? 'coin' : 'flake'
  return {
    x: rng() * Math.max(200, width),
    y: randomY ? rng() * Math.max(300, height) : -24 - rng() * 60,
    vy: kind === 'envelope' ? 58 + rng() * 52 : kind === 'coin' ? 76 + rng() * 66 : 44 + rng() * 44,
    vx: (rng() - 0.5) * 28,
    size: kind === 'envelope' ? 14 + rng() * 8 : kind === 'coin' ? 6 + rng() * 5 : 4 + rng() * 5,
    rot: rng() * Math.PI * 2,
    vRot: (rng() - 0.5) * 3.4,
    kind,
    color: CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)]!,
  }
}

export function createRedGreenState(
  width = 375,
  height = 667,
  rng: () => number = Math.random,
): RedGreenTreeState {
  const confetti = Array.from({ length: 34 }, () => makeConfettiItem(width, height, true, rng))
  return {
    elapsed: 0,
    turbo: false,
    beatPhase: 0,
    bounceEnergy: 0,
    confetti,
    bursts: [],
    barrages: [
      {
        text: '红配绿赛狗屁！',
        x: width * 0.62,
        y: height * 0.2,
        speed: 78,
        color: '#ffe600',
        stroke: '#b80018',
        size: 18,
      },
      {
        text: '土到极致就是潮！',
        x: width * 0.92,
        y: height * 0.32,
        speed: 92,
        color: '#39ff14',
        stroke: '#990018',
        size: 16,
      },
    ],
    barrageCursor: 2,
  }
}

export function toggleRedGreenTurbo(state: RedGreenTreeState): boolean {
  state.turbo = !state.turbo
  state.bounceEnergy = Math.max(state.bounceEnergy, 0.8)
  return state.turbo
}

export function spawnRedGreenBarrages(
  state: RedGreenTreeState,
  count: number,
  width: number,
  height: number,
  rng: () => number = Math.random,
): void {
  const w = Math.max(240, width)
  const h = Math.max(360, height)
  for (let i = 0; i < count; i++) {
    const text = BARRAGE_LINES[state.barrageCursor % BARRAGE_LINES.length]!
    const style = BARRAGE_STYLES[state.barrageCursor % BARRAGE_STYLES.length]!
    state.barrageCursor += 1
    state.barrages.push({
      text,
      x: w + 24 + i * 75,
      y: h * (0.14 + rng() * 0.44),
      speed: 88 + rng() * 64 + (state.turbo ? 42 : 0),
      color: style[0],
      stroke: style[1],
      size: 15 + Math.floor(rng() * 6),
    })
  }
  if (state.barrages.length > 14) {
    state.barrages.splice(0, state.barrages.length - 14)
  }
}

export function triggerRedGreenParty(
  state: RedGreenTreeState,
  width: number,
  height: number,
  rng: () => number = Math.random,
): void {
  state.bounceEnergy = 1.0
  const cx = width * (0.28 + rng() * 0.44)
  const cy = height * (0.22 + rng() * 0.34)
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + (rng() - 0.5) * 0.25
    const spd = 85 + rng() * 195
    state.bursts.push({
      x: cx,
      y: cy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 35,
      life: 0.75 + rng() * 0.45,
      maxLife: 1.2,
      size: 3 + rng() * 4.5,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
    })
  }
  if (state.bursts.length > 140) {
    state.bursts.splice(0, state.bursts.length - 140)
  }
  spawnRedGreenBarrages(state, 2, width, height, rng)
}

export function stepRedGreenState(
  state: RedGreenTreeState,
  dtSec: number,
  width: number,
  height: number,
  rng: () => number = Math.random,
): void {
  const dt = Number.isFinite(dtSec) ? Math.min(0.05, Math.max(0, dtSec)) : 0
  if (dt <= 0) return

  const speedMul = state.turbo ? 1.85 : 1.0
  state.elapsed += dt * speedMul
  state.beatPhase += dt * (state.turbo ? 9.6 : 4.8)
  state.bounceEnergy = Math.max(0, state.bounceEnergy - dt * 1.8)

  const w = Math.max(200, width)
  const h = Math.max(300, height)

  for (let i = 0; i < state.confetti.length; i++) {
    const c = state.confetti[i]!
    c.y += c.vy * dt * speedMul
    c.x += (c.vx + Math.sin(state.elapsed * 2.1 + i) * 18) * dt
    c.rot += c.vRot * dt * speedMul
    if (c.y > h + 30) {
      state.confetti[i] = makeConfettiItem(w, h, false, rng)
    } else if (c.x < -30) {
      c.x = w + 20
    } else if (c.x > w + 30) {
      c.x = -20
    }
  }

  for (let i = state.bursts.length - 1; i >= 0; i--) {
    const b = state.bursts[i]!
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.vy += 260 * dt
    b.life -= dt
    if (b.life <= 0) state.bursts.splice(i, 1)
  }

  for (let i = state.barrages.length - 1; i >= 0; i--) {
    const bar = state.barrages[i]!
    bar.x -= bar.speed * dt * (state.turbo ? 1.3 : 1.0)
    if (bar.x < -280) {
      state.barrages.splice(i, 1)
    }
  }

  // Keep a trickle of lively barrages floating across the sky.
  if (state.barrages.length < 2 && rng() < dt * 0.85) {
    spawnRedGreenBarrages(state, 1, w, h, rng)
  }
}
