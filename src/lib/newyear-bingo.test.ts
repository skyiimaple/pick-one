import { describe, expect, it } from 'vitest'
import {
  BINGO_WISH_POOL,
  createBingoBoard,
  evaluateBingoProgress,
  loadBingoBoard,
  rerollUnlockedCells,
  resetBingoProgress,
  saveBingoBoard,
  toggleBingoDone,
  toggleBingoLock,
} from './newyear-bingo'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
  }
}

describe('newyear-bingo', () => {
  it('creates a board with 9 unique wishes from the pool', () => {
    expect(BINGO_WISH_POOL.length).toBeGreaterThanOrEqual(30)
    const board = createBingoBoard(2027, () => 0.37)
    expect(board.year).toBe(2027)
    expect(board.cells).toHaveLength(9)
    expect(new Set(board.cells.map((c) => c.id)).size).toBe(9)
  })

  it('keeps locked and done cells intact when rerolling', () => {
    let board = createBingoBoard(2027, () => 0.2)
    board = toggleBingoLock(board, 0)
    board = toggleBingoDone(board, 4)
    const lockedId = board.cells[0]!.id
    const doneId = board.cells[4]!.id

    const rerolled = rerollUnlockedCells(board, () => 0.7)
    expect(rerolled.cells[0]!.id).toBe(lockedId)
    expect(rerolled.cells[0]!.locked).toBe(true)
    expect(rerolled.cells[4]!.id).toBe(doneId)
    expect(rerolled.cells[4]!.done).toBe(true)
    expect(new Set(rerolled.cells.map((c) => c.id)).size).toBe(9)
  })

  it('detects rows, diagonals, and full house Bingo progress accurately', () => {
    let board = createBingoBoard(2027, () => 0.1)
    board = toggleBingoDone(board, 0)
    board = toggleBingoDone(board, 1)
    board = toggleBingoDone(board, 2)
    const rowProgress = evaluateBingoProgress(board.cells)
    expect(rowProgress.doneCount).toBe(3)
    expect(rowProgress.lineCount).toBe(1)
    expect(rowProgress.winningIndices).toEqual([0, 1, 2])
    expect(rowProgress.isFullHouse).toBe(false)

    board = toggleBingoDone(board, 4)
    board = toggleBingoDone(board, 8)
    const diagProgress = evaluateBingoProgress(board.cells)
    expect(diagProgress.lineCount).toBe(2)
    expect(diagProgress.winningIndices).toEqual([0, 1, 2, 4, 8])

    const cleared = resetBingoProgress(board)
    expect(evaluateBingoProgress(cleared.cells).doneCount).toBe(0)
  })

  it('saves and loads board state with safe fallback on malformed data', () => {
    const store = memoryStorage()
    const created = createBingoBoard(2027, () => 0.5)
    saveBingoBoard(store, created)
    expect(loadBingoBoard(store, 2027)).toEqual(created)

    store.setItem('pickone_newyear_bingo_2027_v1', '{broken')
    expect(loadBingoBoard(store, 2027).cells).toHaveLength(9)
  })
})
