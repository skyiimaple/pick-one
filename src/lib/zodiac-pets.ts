import { ZODIAC_MAP, type ZodiacId } from './zodiac'

export interface ZodiacCanvas2DLike {
  clearRect: (x: number, y: number, w: number, h: number) => void
  save: () => void
  restore: () => void
  translate: (x: number, y: number) => void
  rotate: (angle: number) => void
  scale: (x: number, y: number) => void
  beginPath: () => void
  closePath: () => void
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => void
  arc: (x: number, y: number, r: number, s: number, e: number) => void
  ellipse?: (
    x: number,
    y: number,
    rx: number,
    ry: number,
    rot: number,
    s: number,
    e: number,
  ) => void
  fill: () => void
  stroke: () => void
  fillStyle: unknown
  strokeStyle: unknown
  lineWidth: number
  lineCap: string
  lineJoin: string
  globalAlpha: number
}

export interface PetAnimState {
  elapsed: number
  tapBounce: number
}

const INK = '#18212f'

function oval(
  ctx: ZodiacCanvas2DLike,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot = 0,
) {
  ctx.beginPath()
  if (typeof ctx.ellipse === 'function') {
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
  } else {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rot)
    ctx.scale(1, ry / Math.max(0.01, rx))
    ctx.arc(0, 0, rx, 0, Math.PI * 2)
    ctx.restore()
  }
}

function drawFillStroke(
  ctx: ZodiacCanvas2DLike,
  fill: string,
  stroke = INK,
  lw = 2.1,
) {
  ctx.fillStyle = fill
  ctx.fill()
  if (lw > 0) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = lw
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.stroke()
  }
}

function drawEyesAndCheeks(
  ctx: ZodiacCanvas2DLike,
  blink: boolean,
  cheekColor: string,
  eyeY = -2,
  eyeSpread = 7.5,
  cheekY = 3.5,
  cheekSpread = 12,
) {
  // Rosy cheeks
  ctx.fillStyle = cheekColor
  ctx.globalAlpha = 0.65
  oval(ctx, -cheekSpread, cheekY, 4.2, 2.5)
  ctx.fill()
  oval(ctx, cheekSpread, cheekY, 4.2, 2.5)
  ctx.fill()
  ctx.globalAlpha = 1

  if (blink) {
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(s * eyeSpread - 2.6, eyeY)
      ctx.quadraticCurveTo(s * eyeSpread, eyeY + 2.2, s * eyeSpread + 2.6, eyeY)
      ctx.stroke()
    }
    return
  }

  for (const s of [-1, 1]) {
    ctx.fillStyle = INK
    ctx.beginPath()
    ctx.arc(s * eyeSpread, eyeY, 2.7, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(s * eyeSpread - 0.8, eyeY - 0.9, 1.0, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawTinySmile(ctx: ZodiacCanvas2DLike, y = 4.5) {
  ctx.strokeStyle = INK
  ctx.lineWidth = 1.6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-3.2, y)
  ctx.quadraticCurveTo(0, y + 3.2, 3.2, y)
  ctx.stroke()
}

function drawSparkle(ctx: ZodiacCanvas2DLike, x: number, y: number, r: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.quadraticCurveTo(r * 0.25, -r * 0.25, r, 0)
  ctx.quadraticCurveTo(r * 0.25, r * 0.25, 0, r)
  ctx.quadraticCurveTo(-r * 0.25, r * 0.25, -r, 0)
  ctx.quadraticCurveTo(-r * 0.25, -r * 0.25, 0, -r)
  ctx.fill()
  ctx.restore()
}

function drawChubbyBody(
  ctx: ZodiacCanvas2DLike,
  color: string,
  bellyColor = '#fffaf0',
  y = 18,
  rx = 16,
  ry = 14,
) {
  oval(ctx, 0, y, rx, ry)
  drawFillStroke(ctx, color)
  oval(ctx, 0, y + 2, rx * 0.62, ry * 0.66)
  drawFillStroke(ctx, bellyColor, INK, 0)
  // Little paws
  oval(ctx, -9, y + ry - 2, 4.8, 3.6)
  drawFillStroke(ctx, color)
  oval(ctx, 9, y + ry - 2, 4.8, 3.6)
  drawFillStroke(ctx, color)
}

function drawTailWag(
  ctx: ZodiacCanvas2DLike,
  x: number,
  y: number,
  wag: number,
  drawFn: () => void,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(wag)
  drawFn()
  ctx.restore()
}

/** Draw one of the 12 cute animated Chinese zodiac pets centered in the 84x96 corner canvas. */
export function renderZodiacPet(
  ctx: ZodiacCanvas2DLike,
  width: number,
  height: number,
  zodiacId: ZodiacId,
  state: PetAnimState,
): void {
  const t = Number.isFinite(state.elapsed) ? state.elapsed : 0
  const tap = Math.max(0, Math.min(1, Number.isFinite(state.tapBounce) ? state.tapBounce : 0))
  const meta = ZODIAC_MAP[zodiacId]

  ctx.clearRect(0, 0, width, height)

  // Every-10-seconds lively signature move window: 8.4s -> 10.0s
  const cycle = ((t % 10) + 10) % 10
  const activeIdle = cycle >= 8.4 ? Math.sin(((cycle - 8.4) / 1.6) * Math.PI) : 0
  const blinkPhase = ((t + 0.7) % 3.8 + 3.8) % 3.8
  const blink = blinkPhase > 3.64
  const breath = Math.sin(t * 2.6)
  const wiggle =
    activeIdle * Math.sin(t * 14) * 0.14 + (tap > 0 ? Math.sin(t * 28) * tap * 0.16 : 0)
  const hopY = Math.abs(Math.sin(t * 10)) * activeIdle * 9 + tap * 12

  const cx = width * 0.5
  const baseY = height * 0.87
  const scale = Math.min(width / 84, height / 96)

  // Ground shadow
  ctx.save()
  ctx.fillStyle = 'rgba(18, 28, 44, 0.2)'
  const shadowScale = 1 - Math.min(0.32, (hopY / 24) * 0.32)
  oval(ctx, cx, baseY, 21 * scale * shadowScale, 5.5 * scale * shadowScale)
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.translate(cx, baseY - 34 * scale - hopY * scale)
  ctx.scale(scale * (1 + breath * 0.015), scale * (1 - breath * 0.018))
  ctx.rotate(wiggle)

  const wag = Math.sin(t * (activeIdle > 0.05 || tap > 0.05 ? 16 : 3.2)) * (0.28 + activeIdle * 0.35 + tap * 0.35)
  const earTwitch = Math.sin(t * 9) * (activeIdle * 0.18 + tap * 0.2)

  switch (zodiacId) {
    case 'rat': {
      drawTailWag(ctx, 13, 21, wag * 0.8, () => {
        ctx.strokeStyle = '#e5a4aa'
        ctx.lineWidth = 3.2
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(16, -2, 18, -14)
        ctx.quadraticCurveTo(19, -20, 13, -18)
        ctx.stroke()
      })
      drawChubbyBody(ctx, meta.primaryColor, '#f4f6f9')
      // Big round ears
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.translate(s * 14, -14)
        ctx.rotate(s * earTwitch)
        ctx.beginPath()
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2)
        drawFillStroke(ctx, meta.primaryColor)
        ctx.beginPath()
        ctx.arc(0, 0, 5.6, 0, Math.PI * 2)
        drawFillStroke(ctx, meta.accentColor, INK, 0)
        ctx.restore()
      }
      oval(ctx, 0, -2, 18, 15.5)
      drawFillStroke(ctx, meta.primaryColor)
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -3, 7.2, 2.8, 11.5)
      // Pink nose + whiskers
      oval(ctx, 0, 1.8, 3, 2.2)
      drawFillStroke(ctx, '#f28c98', INK, 1.2)
      ctx.strokeStyle = INK
      ctx.lineWidth = 1.2
      for (const s of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(s * 6, 2); ctx.lineTo(s * 16, 0.2)
        ctx.moveTo(s * 6, 4.2); ctx.lineTo(s * 16, 5.4)
        ctx.stroke()
      }
      drawTinySmile(ctx, 4.2)
      break
    }

    case 'ox': {
      drawTailWag(ctx, 14, 21, wag * 0.7, () => {
        ctx.strokeStyle = meta.primaryColor
        ctx.lineWidth = 2.8
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(10, 4, 12, -8)
        ctx.stroke()
        ctx.fillStyle = '#4e3322'
        ctx.beginPath()
        ctx.arc(12, -9, 3, 0, Math.PI * 2)
        ctx.fill()
      })
      drawChubbyBody(ctx, meta.primaryColor, '#e8d0ba')
      // Curved golden horns
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.translate(s * 11, -13)
        ctx.rotate(s * earTwitch * 0.5)
        ctx.beginPath()
        ctx.moveTo(0, 3)
        ctx.quadraticCurveTo(s * 10, -2, s * 6, -13)
        ctx.quadraticCurveTo(s * 1, -5, -s * 4, 1)
        ctx.closePath()
        drawFillStroke(ctx, '#f6dfb0')
        ctx.restore()
        oval(ctx, s * 16, -6, 6, 3.6, s * 0.3)
        drawFillStroke(ctx, meta.primaryColor)
      }
      oval(ctx, 0, -2, 19.5, 16)
      drawFillStroke(ctx, meta.primaryColor)
      // Cute muzzle + gold nose ring
      oval(ctx, 0, 5.5, 11.5, 7)
      drawFillStroke(ctx, '#f4dcc7')
      ctx.strokeStyle = meta.accentColor
      ctx.lineWidth = 2.1
      ctx.beginPath()
      ctx.arc(0, 9.2, 3.4, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = INK
      ctx.beginPath(); ctx.arc(-4.2, 5.2, 1.4, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(4.2, 5.2, 1.4, 0, Math.PI * 2); ctx.fill()
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -4.5, 8.2, 0.5, 13.5)
      break
    }

    case 'tiger': {
      drawTailWag(ctx, 13, 22, wag, () => {
        ctx.strokeStyle = meta.primaryColor
        ctx.lineWidth = 5.5
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(14, -1, 14, -15)
        ctx.stroke()
        ctx.strokeStyle = meta.accentColor
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.moveTo(8, -2); ctx.lineTo(10, -5)
        ctx.moveTo(12, -8); ctx.lineTo(15, -9)
        ctx.stroke()
      })
      drawChubbyBody(ctx, meta.primaryColor, '#fff6e4')
      for (const s of [-1, 1]) {
        ctx.beginPath()
        ctx.arc(s * 13, -13, 6.8, 0, Math.PI * 2)
        drawFillStroke(ctx, meta.primaryColor)
        ctx.beginPath()
        ctx.arc(s * 13, -13, 3.4, 0, Math.PI * 2)
        drawFillStroke(ctx, '#ffd8c2', INK, 0)
      }
      oval(ctx, 0, -2, 19.5, 16)
      drawFillStroke(ctx, meta.primaryColor)
      // Forehead 王 stripes
      ctx.strokeStyle = meta.accentColor
      ctx.lineWidth = 2.1
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-6, -12.5); ctx.lineTo(6, -12.5)
      ctx.moveTo(-5, -9.2); ctx.lineTo(5, -9.2)
      ctx.moveTo(0, -14.2); ctx.lineTo(0, -7.2)
      ctx.stroke()
      // Side cheek stripes
      for (const s of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(s * 18, -3); ctx.lineTo(s * 12, -2)
        ctx.moveTo(s * 17, 2); ctx.lineTo(s * 12, 2.5)
        ctx.stroke()
      }
      oval(ctx, 0, 5.2, 8.5, 5.8)
      drawFillStroke(ctx, '#fff6e4', INK, 1.3)
      oval(ctx, 0, 2.6, 3.2, 2.2)
      drawFillStroke(ctx, '#2d2520', INK, 0)
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -2.5, 7.6, 2.4, 12.2)
      drawTinySmile(ctx, 5.2)
      break
    }

    case 'rabbit': {
      // Fluffy cotton tail
      ctx.beginPath()
      ctx.arc(13, 24, 5.5, 0, Math.PI * 2)
      drawFillStroke(ctx, '#ffffff')
      drawChubbyBody(ctx, meta.primaryColor, '#ffffff')
      // Tall cute bunny ears
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.translate(s * 8, -14)
        ctx.rotate(s * (0.14 + earTwitch))
        oval(ctx, 0, -12, 5.8, 13.5)
        drawFillStroke(ctx, meta.primaryColor)
        oval(ctx, 0, -11.5, 3, 8.8)
        drawFillStroke(ctx, meta.accentColor, INK, 0)
        ctx.restore()
      }
      oval(ctx, 0, -2, 18.5, 15.5)
      drawFillStroke(ctx, meta.primaryColor)
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -3, 7.2, 2.6, 11.8)
      oval(ctx, 0, 1.5, 2.6, 1.9)
      drawFillStroke(ctx, '#f299ab', INK, 0)
      drawTinySmile(ctx, 3.8)
      break
    }

    case 'dragon': {
      drawTailWag(ctx, 13, 22, wag * 0.9, () => {
        ctx.strokeStyle = meta.primaryColor
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(15, 2, 17, -14)
        ctx.stroke()
        drawSparkle(ctx, 17, -16, 4.5, meta.accentColor)
      })
      drawChubbyBody(ctx, meta.primaryColor, '#fff1b5')
      // Golden antler horns & ears
      for (const s of [-1, 1]) {
        ctx.strokeStyle = meta.accentColor
        ctx.lineWidth = 3.2
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(s * 8, -14)
        ctx.quadraticCurveTo(s * 12, -23, s * 17, -25)
        ctx.moveTo(s * 12, -20)
        ctx.lineTo(s * 8, -26)
        ctx.stroke()
        oval(ctx, s * 16, -6, 5.2, 3, s * 0.4)
        drawFillStroke(ctx, meta.primaryColor)
      }
      oval(ctx, 0, -2, 19, 15.5)
      drawFillStroke(ctx, meta.primaryColor)
      // Golden dragon whiskers
      ctx.strokeStyle = meta.accentColor
      ctx.lineWidth = 2
      for (const s of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(s * 8, 3)
        ctx.quadraticCurveTo(s * 18, 0 + Math.sin(t * 5) * 2.5, s * 23, 6)
        ctx.stroke()
      }
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -3, 7.6, 2.5, 12.2)
      drawTinySmile(ctx, 4.2)
      // Floating glowing golden pearl
      const pearlY = -23 + Math.sin(t * 3.8) * 2.2
      ctx.beginPath()
      ctx.arc(0, pearlY, 4.6, 0, Math.PI * 2)
      drawFillStroke(ctx, '#ffe45e', '#d68910', 1.5)
      break
    }

    case 'snake': {
      // Cute coiled emerald body
      oval(ctx, 0, 24, 20, 9.5)
      drawFillStroke(ctx, meta.primaryColor)
      oval(ctx, 0, 17, 15, 9)
      drawFillStroke(ctx, '#68d380')
      oval(ctx, 0, 19, 9.5, 5.5)
      drawFillStroke(ctx, '#e9fbd8', INK, 0)
      // Tiny red festive bow
      ctx.save()
      ctx.translate(10, -14)
      ctx.rotate(0.25 + earTwitch * 0.5)
      oval(ctx, -4.5, 0, 4.2, 2.8, -0.3)
      drawFillStroke(ctx, meta.accentColor, INK, 1.3)
      oval(ctx, 4.5, 0, 4.2, 2.8, 0.3)
      drawFillStroke(ctx, meta.accentColor, INK, 1.3)
      ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); drawFillStroke(ctx, '#ffe066', INK, 1)
      ctx.restore()
      // Round head
      oval(ctx, 0, -2, 18.5, 15)
      drawFillStroke(ctx, meta.primaryColor)
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -3, 7.4, 2.6, 11.8)
      drawTinySmile(ctx, 3.8)
      // Cute forked tongue flicks during idle move or tap
      if (activeIdle > 0.1 || tap > 0.1 || Math.sin(t * 2.1) > 0.72) {
        ctx.strokeStyle = '#ff3b5c'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.moveTo(0, 6.2); ctx.lineTo(0, 11.2)
        ctx.lineTo(-2.4, 13.6)
        ctx.moveTo(0, 11.2); ctx.lineTo(2.4, 13.6)
        ctx.stroke()
      }
      break
    }

    case 'horse': {
      // Swishing dark chestnut tail (2026 zodiac star!)
      drawTailWag(ctx, 13, 22, wag, () => {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(13, -1, 16, 10)
        ctx.quadraticCurveTo(9, 13, 4, 5)
        ctx.closePath()
        drawFillStroke(ctx, meta.accentColor)
      })
      drawChubbyBody(ctx, meta.primaryColor, '#f7e5cf')
      // Pointed chestnut ears
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.translate(s * 10, -14)
        ctx.rotate(s * (0.2 + earTwitch * 0.8))
        ctx.beginPath()
        ctx.moveTo(-4, 4); ctx.lineTo(0, -10); ctx.lineTo(5, 3)
        ctx.closePath()
        drawFillStroke(ctx, meta.primaryColor)
        ctx.beginPath()
        ctx.moveTo(-1.8, 2); ctx.lineTo(0, -5.5); ctx.lineTo(2.4, 1.5)
        ctx.closePath()
        drawFillStroke(ctx, '#f2b8b5', INK, 0)
        ctx.restore()
      }
      // Fluffy forelock mane
      ctx.beginPath()
      ctx.arc(0, -16, 6.5, 0, Math.PI * 2)
      ctx.arc(-5, -13, 5, 0, Math.PI * 2)
      ctx.arc(5, -13, 4.8, 0, Math.PI * 2)
      drawFillStroke(ctx, meta.accentColor)
      // Head + cream muzzle blaze
      oval(ctx, 0, -2, 17.5, 16)
      drawFillStroke(ctx, meta.primaryColor)
      oval(ctx, 0, 5.5, 10.5, 7)
      drawFillStroke(ctx, '#fff3e2')
      oval(ctx, 0, -6.5, 3.2, 6.5)
      drawFillStroke(ctx, '#fff3e2', INK, 0)
      ctx.fillStyle = meta.accentColor
      ctx.beginPath(); ctx.arc(-3.6, 5.2, 1.3, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(3.6, 5.2, 1.3, 0, Math.PI * 2); ctx.fill()
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -3.5, 7.6, 1.2, 12.2)
      drawTinySmile(ctx, 7.2)
      // Festive little golden bell collar
      ctx.fillStyle = '#e03131'
      oval(ctx, 0, 12.8, 11, 2.8)
      drawFillStroke(ctx, '#e03131', INK, 1.4)
      ctx.beginPath()
      ctx.arc(0, 15.8, 3.4, 0, Math.PI * 2)
      drawFillStroke(ctx, '#ffd43b', INK, 1.4)
      break
    }

    case 'goat': {
      drawChubbyBody(ctx, meta.primaryColor, '#ffffff')
      // Spiral golden horns & drooping ears
      for (const s of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(s * 7, -14)
        ctx.quadraticCurveTo(s * 14, -22, s * 17, -13)
        ctx.quadraticCurveTo(s * 13, -10, s * 11, -13)
        drawFillStroke(ctx, meta.accentColor)
        oval(ctx, s * 17, -3, 5.8, 3.2, s * 0.45)
        drawFillStroke(ctx, meta.primaryColor)
      }
      // Fluffy cloud wool head
      for (const [ox, oy, r] of [
        [-11, -9, 7], [0, -13, 8], [11, -9, 7],
      ] as const) {
        ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); drawFillStroke(ctx, '#fffcf5')
      }
      oval(ctx, 0, -1, 17, 14)
      drawFillStroke(ctx, meta.primaryColor)
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -2.5, 7, 2.8, 11.2)
      drawTinySmile(ctx, 4.2)
      // Tiny golden neck bell
      ctx.beginPath(); ctx.arc(0, 13.5, 3.2, 0, Math.PI * 2); drawFillStroke(ctx, '#ffd43b', INK, 1.4)
      break
    }

    case 'monkey': {
      drawTailWag(ctx, 13, 22, wag, () => {
        ctx.strokeStyle = meta.primaryColor
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(16, -2, 16, -15)
        ctx.quadraticCurveTo(16, -22, 9, -19)
        ctx.stroke()
      })
      drawChubbyBody(ctx, meta.primaryColor, meta.accentColor)
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.arc(s * 18, -3, 6.8, 0, Math.PI * 2); drawFillStroke(ctx, meta.primaryColor)
        ctx.beginPath(); ctx.arc(s * 18, -3, 3.8, 0, Math.PI * 2); drawFillStroke(ctx, meta.accentColor, INK, 0)
      }
      oval(ctx, 0, -2, 17.5, 15.5)
      drawFillStroke(ctx, meta.primaryColor)
      // Heart-shaped peach face
      ctx.beginPath()
      ctx.arc(-5.5, -2.5, 7.6, 0, Math.PI * 2)
      ctx.arc(5.5, -2.5, 7.6, 0, Math.PI * 2)
      ctx.arc(0, 3.2, 8.8, 0, Math.PI * 2)
      ctx.fillStyle = meta.accentColor
      ctx.fill()
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -2.5, 6.8, 2.8, 10.6)
      drawTinySmile(ctx, 4.5)
      break
    }

    case 'rooster': {
      drawChubbyBody(ctx, meta.primaryColor, '#ffffff')
      // Flapping little wings
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.translate(s * 15, 14)
        ctx.rotate(s * (0.2 + activeIdle * 0.55 + tap * 0.6))
        oval(ctx, s * 3, 2, 5.2, 8.5, s * 0.35)
        drawFillStroke(ctx, '#f2dfa8')
        ctx.restore()
      }
      // Red scalloped comb
      for (const [ox, oy, r] of [[-5, -16, 4.6], [0, -19, 5.4], [5, -16, 4.4]] as const) {
        ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); drawFillStroke(ctx, meta.accentColor, INK, 1.5)
      }
      oval(ctx, 0, -2, 17.5, 15)
      drawFillStroke(ctx, meta.primaryColor)
      // Cute orange beak + red wattle
      ctx.beginPath(); ctx.arc(0, 6.8, 3.1, 0, Math.PI * 2); drawFillStroke(ctx, meta.accentColor, INK, 1.2)
      ctx.beginPath()
      ctx.moveTo(-4, 2); ctx.lineTo(4, 2); ctx.lineTo(0, 6.8)
      ctx.closePath()
      drawFillStroke(ctx, '#f59f00', INK, 1.3)
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -3, 7.2, 2.4, 11.4)
      break
    }

    case 'dog': {
      drawTailWag(ctx, 13, 22, wag * 1.15, () => {
        ctx.strokeStyle = meta.primaryColor
        ctx.lineWidth = 5.5
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(14, -4, 11, -15)
        ctx.stroke()
      })
      drawChubbyBody(ctx, meta.primaryColor, meta.accentColor)
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.translate(s * 12, -13)
        ctx.rotate(s * (0.28 + earTwitch))
        ctx.beginPath()
        ctx.moveTo(-5, 5); ctx.lineTo(0, -8); ctx.lineTo(6, 5)
        ctx.closePath()
        drawFillStroke(ctx, meta.primaryColor)
        ctx.restore()
      }
      oval(ctx, 0, -2, 19, 15.5)
      drawFillStroke(ctx, meta.primaryColor)
      // Cream shiba cheeks/muzzle
      oval(ctx, 0, 4.5, 13, 8.2)
      drawFillStroke(ctx, meta.accentColor, INK, 0)
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -3.2, 7.5, 2.5, 12.2)
      oval(ctx, 0, 1.4, 3, 2.1)
      drawFillStroke(ctx, INK, INK, 0)
      drawTinySmile(ctx, 4.5)
      // Tiny happy pink tongue on tap/idle
      if (activeIdle > 0.1 || tap > 0.1) {
        oval(ctx, 0, 7.6, 2.5, 3.2)
        drawFillStroke(ctx, '#ff6b81', INK, 1)
      }
      break
    }

    case 'pig': {
      drawTailWag(ctx, 14, 22, wag * 0.9, () => {
        ctx.strokeStyle = meta.accentColor
        ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(9, -6, 11, -1)
        ctx.quadraticCurveTo(8, 3, 6, -3)
        ctx.stroke()
      })
      drawChubbyBody(ctx, meta.primaryColor, '#ffe1e8')
      for (const s of [-1, 1]) {
        ctx.save()
        ctx.translate(s * 12, -13)
        ctx.rotate(s * (0.25 + earTwitch))
        ctx.beginPath()
        ctx.moveTo(-5, 5); ctx.lineTo(s * 2, -8); ctx.lineTo(6, 5)
        ctx.closePath()
        drawFillStroke(ctx, meta.primaryColor)
        ctx.restore()
      }
      oval(ctx, 0, -2, 20, 15.5)
      drawFillStroke(ctx, meta.primaryColor)
      // Big oval snout
      oval(ctx, 0, 3.6, 7.8, 5.4)
      drawFillStroke(ctx, '#ffa3b8', INK, 1.6)
      ctx.fillStyle = '#a64d63'
      oval(ctx, -2.8, 3.6, 1.4, 2.1)
      ctx.fill()
      oval(ctx, 2.8, 3.6, 1.4, 2.1)
      ctx.fill()
      drawEyesAndCheeks(ctx, blink, meta.cheekColor, -3.6, 8.5, 2.5, 13.5)
      break
    }
  }

  // Cheerful golden sparkles on tap!
  if (tap > 0.12) {
    drawSparkle(ctx, -22, -18 - tap * 8, 4.5 * tap + 1.5, '#ffd43b')
    drawSparkle(ctx, 22, -16 - tap * 6, 4 * tap + 1.5, '#ff6b6b')
    drawSparkle(ctx, 0, -32 - tap * 10, 5 * tap + 1.5, '#ffe066')
  }

  ctx.restore()
}
