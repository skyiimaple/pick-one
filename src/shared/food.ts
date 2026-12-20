import { regionalScore, chainAdjustment } from './regional'
import { tasteAdjustment } from './taste'
import type { Budget, Restaurant } from './types'

export const PLACE_LIMIT = 50

const DRINK_PATTERN =
  /咖啡|奶茶|茶饮|饮品|冷饮|茶艺|甜品|糖水|凉茶|双皮奶|烧仙草|杨枝甘露|龟苓膏|姜撞奶|果汁|果茶|鲜榨|柠檬茶|冰沙|奶昔|奶盖|酸奶|星巴克|瑞幸|库迪|幸运咖|喜茶|奈雪|蜜雪|茶百道|一点点|古茗|书亦|霸王茶姬|益禾堂|沪上阿姨|茶颜悦色|乐乐茶|悸动|代数学家|贡茶|鹿角巷|答案茶|茶话弄|茉莉奶白|爷爷不泡茶|丘大叔|林香柠|7分甜|茶理宜世|百分茶|都可|城也|coco|cityever|breaker|starbucks|luckin|heytea|nayuki|costa|manner/i
const MEAL_SHOP = /茶餐厅|茶饭店|茶点/

export type DayBuff = {
  id: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday'
  label: string
  detail: string
}

export type RankContext = {
  date: string
  avoidNames: string[]
  budget: Budget
  taste?: string
  mood?: string
}

const BUFFS: DayBuff[] = [
  { id: 'sunday', label: '周日家常', detail: '饺子、汤面和家常馆加权。' },
  { id: 'monday', label: '周一热汤', detail: '面、粉、米线和饺子加权。' },
  { id: 'tuesday', label: '周二盖饭', detail: '盖浇饭、黄焖鸡和小炒加权。' },
  { id: 'wednesday', label: '周三地方菜', detail: '川湘粤和各地风味馆加权。' },
  { id: 'thursday', label: '疯狂星期四', detail: '肯德基、麦当劳推荐值提高。' },
  { id: 'friday', label: '快乐周五', detail: '火锅、烧烤和正餐大餐加权。' },
  { id: 'saturday', label: '周六夜宵', detail: '烧烤、小龙虾和大排档加权。' },
]

export function normalizePlaceName(name: string): string {
  return name
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[·•・]/g, '')
    .replace(/\s+/g, '')
    .replace(/(总店|分店|总店面|旗舰店)$/g, '')
    .toLowerCase()
}

export function isDrinkPlace(name: string, type = ''): boolean {
  const text = `${name}${type}`
  if (MEAL_SHOP.test(text) && !DRINK_PATTERN.test(name)) return false
  return DRINK_PATTERN.test(text)
}

export function withoutDrinks<T extends { name: string; type: string }>(places: T[]): T[] {
  return places.filter((place) => !isDrinkPlace(place.name, place.type))
}

export function shanghaiDate(now = new Date()): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const next = new Date(Date.UTC(year, (month || 1) - 1, day || 1))
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

export function dayBuff(date: string): DayBuff {
  const [year, month, day] = date.split('-').map(Number)
  const weekday = new Date(Date.UTC(year, (month || 1) - 1, day || 1)).getUTCDay()
  return BUFFS[weekday] ?? BUFFS[1]
}

export function matchesBuff(
  place: Pick<Restaurant, 'name' | 'type' | 'cost'>,
  date: string,
): boolean {
  const text = `${place.name}${place.type}`
  const buff = dayBuff(date)
  if (buff.id === 'thursday') return /肯德基|麦当劳|金拱门|kfc|mcdonald/i.test(text)
  if (buff.id === 'friday') {
    return (
      /火锅|烧烤|烤肉|日料|寿司|西餐|牛排|海鲜|自助|小龙虾|烤鱼/.test(text) ||
      (place.cost != null && place.cost >= 60)
    )
  }
  if (buff.id === 'saturday') return /烧烤|小龙虾|大排档|夜宵|烤肉/.test(text)
  if (buff.id === 'sunday') return /家常|饺子|馄饨|汤|面|食堂/.test(text)
  if (buff.id === 'monday') return /面|粉|米线|拉面|饺子|馄饨|汤/.test(text)
  if (buff.id === 'tuesday') return /盖浇|盖饭|黄焖|小炒|炒饭|炒面|盒饭/.test(text)
  return /川|湘|粤|东北|西北|云南|新疆|本帮|私房/.test(text)
}

export function isAvoided(place: Pick<Restaurant, 'id' | 'name'>, avoidNames: string[]): boolean {
  const key = normalizePlaceName(place.name)
  return avoidNames.some((name) => name === place.id || normalizePlaceName(name) === key)
}

export function buffNote(date: string, avoidNames: string[]): string {
  const buff = dayBuff(date)
  const avoid =
    avoidNames.length > 0 ? `昨天吃过${avoidNames.join('、')}，今天降低这些店的权重。` : ''
  return `今天是${buff.label}。${buff.detail}${avoid}`
}

export const CRAVINGS: Array<{ needle: string; hit: RegExp }> = [
  { needle: '肯德基', hit: /肯德基|kfc/i },
  { needle: 'KFC', hit: /肯德基|kfc/i },
  { needle: 'kfc', hit: /肯德基|kfc/i },
  { needle: '沙县', hit: /沙县/ },
  { needle: '螺蛳粉', hit: /螺蛳/ },
  { needle: '螺蛳', hit: /螺蛳/ },
  { needle: '肠粉', hit: /肠粉/ },
  { needle: '河粉', hit: /河粉/ },
  { needle: '米线', hit: /米线/ },
  { needle: '拉面', hit: /拉面/ },
  { needle: '牛肉面', hit: /牛肉面/ },
  { needle: '饺子', hit: /饺/ },
  { needle: '云吞', hit: /云吞|馄饨/ },
  { needle: '馄饨', hit: /馄饨|云吞/ },
  { needle: '烧腊', hit: /烧腊|叉烧|烧味/ },
  { needle: '叉烧', hit: /叉烧|烧腊/ },
  { needle: '煲仔', hit: /煲仔/ },
  { needle: '黄焖', hit: /黄焖/ },
  { needle: '麻辣烫', hit: /麻辣烫/ },
  { needle: '火锅', hit: /火锅/ },
  { needle: '烧烤', hit: /烧烤|烤串/ },
  { needle: '盖饭', hit: /盖饭|盖浇/ },
  { needle: '粤菜', hit: /粤|茶餐|肠粉|烧腊|叉烧|云吞|虾饺|点心|煲仔|及第|白切/ },
  { needle: '粤式', hit: /粤|茶餐|肠粉|烧腊|叉烧|云吞|虾饺|点心|煲仔|及第/ },
  { needle: '广式', hit: /粤|茶餐|肠粉|烧腊|叉烧|云吞|虾饺|点心|煲仔/ },
  { needle: '川菜', hit: /川|麻辣/ },
  { needle: '湘菜', hit: /湘/ },
  { needle: '东北', hit: /东北/ },
  { needle: '茶餐厅', hit: /茶餐/ },
]

export function statusScore(
  place: { name: string; type: string; distance?: number | null },
  mood: string,
): number {
  const text = mood.trim()
  if (!text) return 0
  const kind = `${place.name}${place.type}`
  let score = regionalScore(place, text)
  const cravings = CRAVINGS.filter((item) => text.includes(item.needle))
  if (cravings.length > 0) score += cravings.some((item) => item.hit.test(kind)) ? 5.5 : -2.4
  if (/暖|热汤|热乎|想吃热/.test(text) && /面|粉|米线|饺|汤|馄饨|螺蛳/.test(kind)) score += 1.4
  if (/清淡/.test(text)) {
    if (/麻辣|烧烤|火锅|香锅/.test(kind)) score -= 2
    if (/面|米线|粥|汤|盖饭|茶餐/.test(kind)) score += 0.8
  }
  if (/重口|想吃辣|辣的/.test(text) && /麻辣|烧烤|川|湘|香锅/.test(kind)) score += 1.6
  if (/赶时间/.test(text) && place.distance != null) score += place.distance < 300 ? 1.2 : -0.6
  if (/可多走|愿意走/.test(text) && place.distance != null && place.distance > 400) score += 0.6
  for (const match of text.matchAll(/(?:不吃|不要|别吃|不想吃)([^，。,、\s]{1,8})/g)) {
    if (kind.includes(match[1])) score -= 4
  }
  return score
}

export function diceScore(place: Restaurant, context: { budget: Budget; mood?: string }): number {
  let score = 1 + chainAdjustment(place.name)
  const { budget } = context
  if (budget.min == null && budget.max == null) score += 0.4
  else if (place.cost == null) score += 0.2
  else score += inBudget(place.cost, budget) ? 1.4 : -0.6
  if (context.mood) score += statusScore(place, context.mood)
  return score
}

export function recommendationScore(place: Restaurant, context: RankContext): number {
  let score = 1 + chainAdjustment(place.name)
  const { budget } = context
  if (budget.min == null && budget.max == null) score += 0.4
  else if (place.cost == null) score += 0.2
  else score += inBudget(place.cost, budget) ? 1.4 : -0.6
  if (place.distance != null) score += Math.max(0, 1.2 - place.distance / 1200)
  if (matchesBuff(place, context.date)) score += 3.2
  if (isAvoided(place, context.avoidNames)) score -= 3.6
  if (context.taste) score += Math.max(-4, Math.min(4, tasteAdjustment(place, context.taste)))
  if (context.mood) score += 100 * statusScore(place, context.mood)
  return score
}

const DISTANCE_AMOUNT = '(\\d+(?:\\.\\d+)?)'
const DISTANCE_UNIT = '(公里|千米|km|米|m)'

/** Explicit phrases such as “200米内” or “不超过1公里”. A bare distance is not a limit. */
export function walkLimitMeters(text: string): number | null {
  const caps: number[] = []
  const collect = (amount: string, unit: string) => {
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) return
    const meters = /公里|千米|km/i.test(unit) ? value * 1000 : value
    if (meters >= 1 && meters <= 20000) caps.push(meters)
  }
  for (const match of text.matchAll(
    new RegExp(`${DISTANCE_AMOUNT}\\s*${DISTANCE_UNIT}\\s*(?:范围)?(?:以内|之内|内)`, 'gi'),
  )) {
    collect(match[1]!, match[2]!)
  }
  for (const match of text.matchAll(
    new RegExp(`(?:不超过|不要超过|别超过|最多)\\s*${DISTANCE_AMOUNT}\\s*${DISTANCE_UNIT}`, 'gi'),
  )) {
    collect(match[1]!, match[2]!)
  }
  if (caps.length === 0) return null
  return Math.min(...caps)
}

export function withinWalkLimit<T extends { distance: number | null }>(
  places: T[],
  text: string,
): T[] {
  const limit = walkLimitMeters(text)
  if (limit == null) return places
  return places.filter((place) => place.distance != null && place.distance <= limit)
}

export function rankPlaces(places: Restaurant[], context: RankContext): Restaurant[] {
  const limited = withinWalkLimit(places, context.mood ?? '')
  return [...limited].sort((left, right) => {
    const delta = recommendationScore(right, context) - recommendationScore(left, context)
    if (delta !== 0) return delta
    return (
      (left.distance ?? Number.POSITIVE_INFINITY) - (right.distance ?? Number.POSITIVE_INFINITY)
    )
  })
}

export function scoreWeights(scores: number[]): number[] {
  if (scores.length === 0) return []
  const peak = Math.max(...scores)
  return scores.map((score) => Math.exp(score - peak))
}

export function pickWeightedIndex(
  weights: number[],
  avoid = -1,
  random: () => number = Math.random,
): number {
  if (weights.length <= 1) return 0
  const adjusted = weights.map((weight, index) => (index === avoid ? weight * 0.15 : weight))
  const safe = adjusted.map((weight) => (weight > 0 ? weight : 0.05))
  const total = safe.reduce((sum, weight) => sum + weight, 0)
  let ticket = random() * total
  for (let index = 0; index < safe.length; index += 1) {
    ticket -= safe[index]
    if (ticket <= 0) return index
  }
  return safe.length - 1
}

function inBudget(cost: number, budget: Budget): boolean {
  const low = budget.min == null ? 0 : budget.min * 0.8
  const high = budget.max == null ? Number.POSITIVE_INFINITY : budget.max * 1.2
  return cost >= low && cost <= high
}

export function placeMarks(place: Restaurant, context: RankContext): string[] {
  if (isAvoided(place, context.avoidNames)) return ['昨天吃过']
  if (matchesBuff(place, context.date)) return ['加权']
  return []
}
