export type DecisionTab = 'eat' | 'verdict'
export interface DecisionStats {
  enabled: boolean
  eat: number
  verdict: number
}
export interface StatsStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
const KEY = 'pick-one:decision-stats'
export function readStats(storage: StatsStorage): DecisionStats {
  try {
    const value = JSON.parse(storage.getItem(KEY) || '{}')
    const count = (n: unknown) =>
      typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : 0
    return {
      enabled: value?.enabled === true,
      eat: count(value?.eat),
      verdict: count(value?.verdict),
    }
  } catch {
    return { enabled: false, eat: 0, verdict: 0 }
  }
}
export function updateStats(storage: StatsStorage, patch: Partial<DecisionStats>) {
  const value = { ...readStats(storage), ...patch }
  storage.setItem(KEY, JSON.stringify(value))
  return value
}
export function recordDecision(storage: StatsStorage, tab: DecisionTab) {
  const value = readStats(storage)
  if (value.enabled)
    updateStats(storage, { [tab]: Math.min(value[tab] + 1, Number.MAX_SAFE_INTEGER) })
}
export function preferredTab(value: DecisionStats): DecisionTab {
  return value.enabled && value.verdict > value.eat ? 'verdict' : 'eat'
}
let launchHandled = false
export function takeLaunchTab(storage: StatsStorage): DecisionTab | null {
  if (launchHandled) return null
  launchHandled = true
  return preferredTab(readStats(storage))
}
