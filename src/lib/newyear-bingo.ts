export interface BingoPoolItem {
  id: string
  text: string
  category: string
}

export interface BingoCell extends BingoPoolItem {
  locked: boolean
  done: boolean
}

export interface BingoBoard {
  year: number
  cells: BingoCell[]
  updatedAt: string
}

export interface BingoProgress {
  doneCount: number
  lineCount: number
  winningIndices: number[]
  isFullHouse: boolean
}

export interface BingoStorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const NEWYEAR_BINGO_STORAGE_KEY = 'pickone_newyear_bingo_2027_v1'

export const BINGO_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export const BINGO_WISH_POOL: readonly BingoPoolItem[] = [
  { id: 'sunrise', text: '看一次完整的日出', category: '风景' },
  { id: 'solo-movie', text: '独自看一场电影', category: '独处' },
  { id: 'cook-dish', text: '学会一道拿手新菜', category: '烟火' },
  { id: 'read-books', text: '完整读完 6 本书', category: '成长' },
  { id: 'new-city', text: '去一座没去过的城市', category: '远行' },
  { id: 'sleep-early', text: '连续一周早睡早起', category: '健康' },
  { id: 'old-friend', text: '约见一位老朋友', category: '相遇' },
  { id: 'save-fund', text: '攒下一笔开心基金', category: '财务' },
  { id: 'declutter', text: '断舍离 20 件旧物', category: '生活' },
  { id: 'run-5k', text: '轻松跑完一次 5 公里', category: '健康' },
  { id: 'sunset-walk', text: '追一场晚霞并拍照', category: '风景' },
  { id: 'family-photo', text: '和家人拍一张新合影', category: '温暖' },
  { id: 'try-sport', text: '体验一项新运动', category: '探索' },
  { id: 'digital-detox', text: '关机放空一整个周末', category: '松弛' },
  { id: 'handwritten', text: '写一封手写信寄出', category: '仪式' },
  { id: 'concert', text: '看一场喜欢的现场', category: '热爱' },
  { id: 'breakfast', text: '认真做 10 顿早餐', category: '烟火' },
  { id: 'learn-skill', text: '入门一项一直想学的技能', category: '成长' },
  { id: 'picnic', text: '去公园草坪野餐一次', category: '松弛' },
  { id: 'plant', text: '养活一盆绿植或花', category: '生活' },
  { id: 'museum', text: '逛一次博物馆或展览', category: '灵感' },
  { id: 'no-sugar', text: '坚持 14 天少糖饮食', category: '健康' },
  { id: 'gratitude', text: '记满 30 条开心小事', category: '心情' },
  { id: 'cafe-corner', text: '找到一家宝藏小店', category: '烟火' },
  { id: 'gift-self', text: '送自己一件心仪礼物', category: '悦己' },
  { id: 'learn-brew', text: '自己冲一杯满意的饮品', category: '生活' },
  { id: 'star-gaze', text: '抬头看一次满天繁星', category: '风景' },
  { id: 'volunteer', text: '做一件不求回报的好事', category: '温暖' },
  { id: 'say-no', text: '大方拒绝一次不想去局', category: '自在' },
  { id: 'finish-proj', text: '完成一个个人小作品', category: '热爱' },
]

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)) % (i + 1)
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

export function createBingoBoard(
  year = 2027,
  rng: () => number = Math.random,
): BingoBoard {
  const picked = shuffle(BINGO_WISH_POOL, rng).slice(0, 9)
  return {
    year,
    cells: picked.map((item) => ({
      ...item,
      locked: false,
      done: false,
    })),
    updatedAt: new Date().toISOString().slice(0, 10),
  }
}

export function rerollUnlockedCells(
  board: BingoBoard,
  rng: () => number = Math.random,
): BingoBoard {
  const keptIds = new Set(
    board.cells.filter((cell) => cell.locked || cell.done).map((cell) => cell.id),
  )
  const freshPool = shuffle(
    BINGO_WISH_POOL.filter((item) => !keptIds.has(item.id)),
    rng,
  )
  let cursor = 0
  const nextCells = board.cells.map((cell) => {
    if (cell.locked || cell.done) return cell
    const next = freshPool[cursor++] ?? BINGO_WISH_POOL[0]!
    return {
      ...next,
      locked: false,
      done: false,
    }
  })
  return {
    ...board,
    cells: nextCells,
    updatedAt: new Date().toISOString().slice(0, 10),
  }
}

export function toggleBingoLock(board: BingoBoard, index: number): BingoBoard {
  if (index < 0 || index >= board.cells.length) return board
  return {
    ...board,
    cells: board.cells.map((cell, i) => (i === index ? { ...cell, locked: !cell.locked } : cell)),
    updatedAt: new Date().toISOString().slice(0, 10),
  }
}

export function toggleBingoDone(board: BingoBoard, index: number): BingoBoard {
  if (index < 0 || index >= board.cells.length) return board
  return {
    ...board,
    cells: board.cells.map((cell, i) => (i === index ? { ...cell, done: !cell.done } : cell)),
    updatedAt: new Date().toISOString().slice(0, 10),
  }
}

export function resetBingoProgress(board: BingoBoard): BingoBoard {
  return {
    ...board,
    cells: board.cells.map((cell) => ({ ...cell, done: false })),
    updatedAt: new Date().toISOString().slice(0, 10),
  }
}

export function evaluateBingoProgress(cells: readonly BingoCell[]): BingoProgress {
  const doneCount = cells.filter((c) => c.done).length
  const winningSet = new Set<number>()
  let lineCount = 0

  for (const [a, b, c] of BINGO_LINES) {
    if (cells[a]?.done && cells[b]?.done && cells[c]?.done) {
      lineCount += 1
      winningSet.add(a)
      winningSet.add(b)
      winningSet.add(c)
    }
  }

  return {
    doneCount,
    lineCount,
    winningIndices: [...winningSet].sort((x, y) => x - y),
    isFullHouse: doneCount === 9,
  }
}

function isValidBoard(raw: unknown): raw is BingoBoard {
  if (!raw || typeof raw !== 'object') return false
  const b = raw as Partial<BingoBoard>
  if (typeof b.year !== 'number' || !Array.isArray(b.cells) || b.cells.length !== 9) return false
  return b.cells.every(
    (cell) =>
      cell &&
      typeof cell.id === 'string' &&
      typeof cell.text === 'string' &&
      typeof cell.category === 'string' &&
      typeof cell.locked === 'boolean' &&
      typeof cell.done === 'boolean',
  )
}

export function loadBingoBoard(
  storage: Pick<BingoStorageLike, 'getItem'>,
  year = 2027,
  rng: () => number = Math.random,
): BingoBoard {
  try {
    const raw = storage.getItem(NEWYEAR_BINGO_STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isValidBoard(parsed)) return parsed
    }
  } catch {
    /* Fall through to generating a fresh board. */
  }
  return createBingoBoard(year, rng)
}

export function saveBingoBoard(
  storage: Pick<BingoStorageLike, 'setItem'>,
  board: BingoBoard,
): void {
  try {
    storage.setItem(NEWYEAR_BINGO_STORAGE_KEY, JSON.stringify(board))
  } catch {
    /* Best-effort persistence. */
  }
}
