export type SnowLevel = 'heavy' | 'medium' | 'sparse' | 'wisp'

export interface TitleLetterSnow {
  ch: string
  top: string
  left: string
  width: string
  height: string
  radius: string
  opacity: number
  delay: string
  visible: boolean
}

export interface SnowMound {
  left: string
  width: string
  height: string
  radius: string
  opacity: number
}

export interface SnowIcicle {
  left: string
  width: string
  height: string
}

export interface CardSnowDrift {
  mounds: SnowMound[]
  icicles: SnowIcicle[]
  delay: string
  duration: string
  level: SnowLevel
}

export interface HomeSnowLayout {
  letters: TitleLetterSnow[]
  cards: CardSnowDrift[]
  note: CardSnowDrift
}

const TITLE_GLYPHS: readonly { ch: string; baseTop: number; maxWidth: number; isDot?: boolean; isStem?: boolean }[] = [
  { ch: 'P', baseTop: -4, maxWidth: 24 },
  { ch: 'i', baseTop: -2, maxWidth: 10, isDot: true },
  { ch: 'c', baseTop: 6, maxWidth: 18 },
  { ch: 'k', baseTop: -4, maxWidth: 12, isStem: true },
  { ch: 'O', baseTop: -5, maxWidth: 28 },
  { ch: 'n', baseTop: 7, maxWidth: 20 },
  { ch: 'e', baseTop: 6, maxWidth: 19 },
]

function between(rand: () => number, min: number, max: number): number {
  return min + rand() * (max - min)
}

function shuffle<T>(items: T[], rand: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  return arr
}

function makeRadius(rand: () => number, maxTop = 18): string {
  const tl = Math.round(between(rand, 8, maxTop))
  const tr = Math.round(between(rand, 8, maxTop))
  const br = Math.round(between(rand, 3, 7))
  const bl = Math.round(between(rand, 3, 7))
  return `${tl}px ${tr}px ${br}px ${bl}px`
}

function buildCardDrift(level: SnowLevel, rand: () => number): CardSnowDrift {
  const mounds: SnowMound[] = []
  const icicles: SnowIcicle[] = []

  if (level === 'heavy') {
    const leanRight = rand() > 0.5
    const hCenter = between(rand, 12, 16)
    const hSideA = between(rand, 8.5, 12.5)
    const hSideB = between(rand, 9.5, 13.5)
    mounds.push(
      {
        left: `${between(rand, -2, 6).toFixed(1)}%`,
        width: `${between(rand, 30, 42).toFixed(1)}%`,
        height: `${(leanRight ? hSideA : hSideB).toFixed(1)}px`,
        radius: makeRadius(rand, 18),
        opacity: Number(between(rand, 0.94, 1).toFixed(2)),
      },
      {
        left: `${between(rand, 18, 30).toFixed(1)}%`,
        width: `${between(rand, 40, 52).toFixed(1)}%`,
        height: `${hCenter.toFixed(1)}px`,
        radius: makeRadius(rand, 22),
        opacity: 1,
      },
      {
        left: `${between(rand, 54, 66).toFixed(1)}%`,
        width: `${between(rand, 30, 40).toFixed(1)}%`,
        height: `${(leanRight ? hSideB : hSideA).toFixed(1)}px`,
        radius: makeRadius(rand, 18),
        opacity: Number(between(rand, 0.92, 1).toFixed(2)),
      },
    )
    const icCount = rand() > 0.35 ? 2 : 1
    const firstLeft = between(rand, 16, 40)
    icicles.push({
      left: `${firstLeft.toFixed(1)}%`,
      width: `${between(rand, 3, 4.5).toFixed(1)}px`,
      height: `${between(rand, 7.5, 13).toFixed(1)}px`,
    })
    if (icCount === 2) {
      icicles.push({
        left: `${between(rand, 52, 80).toFixed(1)}%`,
        width: `${between(rand, 2.5, 3.8).toFixed(1)}px`,
        height: `${between(rand, 6, 10.5).toFixed(1)}px`,
      })
    }
    return {
      mounds,
      icicles,
      delay: `${between(rand, 0.08, 0.55).toFixed(2)}s`,
      duration: `${between(rand, 8.5, 10.5).toFixed(2)}s`,
      level,
    }
  }

  if (level === 'medium') {
    const startLeft = between(rand, 2, 24)
    const w1 = between(rand, 36, 48)
    mounds.push({
      left: `${startLeft.toFixed(1)}%`,
      width: `${w1.toFixed(1)}%`,
      height: `${between(rand, 7.5, 11).toFixed(1)}px`,
      radius: makeRadius(rand, 16),
      opacity: Number(between(rand, 0.88, 0.98).toFixed(2)),
    })
    const moundCount = rand() > 0.35 ? 2 : 3
    const m2Left = rand() > 0.5 ? between(rand, 36, 56) : between(rand, 4, 22)
    mounds.push({
      left: `${m2Left.toFixed(1)}%`,
      width: `${between(rand, 24, 36).toFixed(1)}%`,
      height: `${between(rand, 6, 9).toFixed(1)}px`,
      radius: makeRadius(rand, 14),
      opacity: Number(between(rand, 0.84, 0.96).toFixed(2)),
    })
    if (moundCount === 3) {
      mounds.push({
        left: `${between(rand, 60, 76).toFixed(1)}%`,
        width: `${between(rand, 16, 26).toFixed(1)}%`,
        height: `${between(rand, 5.5, 8).toFixed(1)}px`,
        radius: makeRadius(rand, 12),
        opacity: Number(between(rand, 0.8, 0.94).toFixed(2)),
      })
    }
    if (rand() > 0.3) {
      icicles.push({
        left: `${between(rand, 20, 74).toFixed(1)}%`,
        width: '3px',
        height: `${between(rand, 5, 8.5).toFixed(1)}px`,
      })
    }
    return {
      mounds,
      icicles,
      delay: `${between(rand, 0.45, 1.05).toFixed(2)}s`,
      duration: `${between(rand, 9.5, 11.5).toFixed(2)}s`,
      level,
    }
  }

  if (level === 'sparse') {
    const firstLeft = between(rand, 4, 22)
    mounds.push({
      left: `${firstLeft.toFixed(1)}%`,
      width: `${between(rand, 18, 28).toFixed(1)}%`,
      height: `${between(rand, 4.5, 7).toFixed(1)}px`,
      radius: makeRadius(rand, 10),
      opacity: Number(between(rand, 0.78, 0.92).toFixed(2)),
    })
    if (rand() > 0.2) {
      mounds.push({
        left: `${between(rand, 56, 74).toFixed(1)}%`,
        width: `${between(rand, 14, 24).toFixed(1)}%`,
        height: `${between(rand, 4, 6.2).toFixed(1)}px`,
        radius: makeRadius(rand, 10),
        opacity: Number(between(rand, 0.72, 0.88).toFixed(2)),
      })
    }
    return {
      mounds,
      icicles,
      delay: `${between(rand, 0.95, 1.65).toFixed(2)}s`,
      duration: `${between(rand, 10, 12).toFixed(2)}s`,
      level,
    }
  }

  // wisp (MORE SOON card)
  mounds.push({
    left: `${between(rand, 8, 52).toFixed(1)}%`,
    width: `${between(rand, 20, 34).toFixed(1)}%`,
    height: `${between(rand, 4, 6.8).toFixed(1)}px`,
    radius: makeRadius(rand, 10),
    opacity: Number(between(rand, 0.74, 0.9).toFixed(2)),
  })
  if (rand() > 0.45) {
    mounds.push({
      left: `${between(rand, 56, 76).toFixed(1)}%`,
      width: `${between(rand, 12, 22).toFixed(1)}%`,
      height: `${between(rand, 3.5, 5.5).toFixed(1)}px`,
      radius: makeRadius(rand, 9),
      opacity: Number(between(rand, 0.68, 0.84).toFixed(2)),
    })
  }
  return {
    mounds,
    icicles,
    delay: `${between(rand, 1.1, 1.8).toFixed(2)}s`,
    duration: `${between(rand, 10.5, 12.5).toFixed(2)}s`,
    level: 'wisp',
  }
}

/** Generate a fresh, organic random snow accumulation layout for the home page. */
export function generateHomeSnowLayout(
  cardCount: number,
  rand: () => number = Math.random,
): HomeSnowLayout {
  // Ensure at least 5 of the 7 letters receive snow while up to 2 may stay bare.
  const visibilityIndices = shuffle(
    TITLE_GLYPHS.map((_, i) => i),
    rand,
  )
  const bareCount = Math.floor(rand() * 3) // 0, 1, or 2 bare letters
  const bareSet = new Set(visibilityIndices.slice(0, bareCount))

  const letters: TitleLetterSnow[] = TITLE_GLYPHS.map((glyph, idx) => {
    const visible = !bareSet.has(idx)
    const widthRatio = glyph.isDot ? between(rand, 0.7, 0.92) : between(rand, 0.56, 1.02)
    const widthPx = glyph.maxWidth * widthRatio
    const maxOffset = Math.max(0, glyph.maxWidth - widthPx)
    const leftPx = glyph.isStem
      ? between(rand, -1, 2)
      : glyph.isDot
        ? (glyph.maxWidth - widthPx) * 0.5
        : between(rand, -1, maxOffset)
    const heightPx = glyph.isDot ? between(rand, 4, 6.2) : between(rand, 3.2, 10)
    const topPx = glyph.baseTop + between(rand, -1.2, 1.2)
    return {
      ch: glyph.ch,
      top: `${topPx.toFixed(1)}px`,
      left: `${leftPx.toFixed(1)}px`,
      width: `${widthPx.toFixed(1)}px`,
      height: `${heightPx.toFixed(1)}px`,
      radius: makeRadius(rand, 12),
      opacity: Number(between(rand, 0.72, 1).toFixed(2)),
      delay: `${between(rand, 0.1, 1.8).toFixed(2)}s`,
      visible,
    }
  })

  const baseLevels: SnowLevel[] = ['heavy', 'medium', 'sparse']
  const pool = shuffle(baseLevels, rand)
  const cards: CardSnowDrift[] = Array.from({ length: cardCount }, (_, idx) => {
    const level = idx < pool.length ? pool[idx]! : baseLevels[Math.floor(rand() * baseLevels.length)]!
    return buildCardDrift(level, rand)
  })

  return {
    letters,
    cards,
    note: buildCardDrift('wisp', rand),
  }
}
