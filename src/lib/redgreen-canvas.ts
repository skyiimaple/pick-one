import type { RedGreenTreeState } from './redgreen-tree'

export interface Canvas2DContextLike {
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
  rect: (x: number, y: number, w: number, h: number) => void
  fillRect: (x: number, y: number, w: number, h: number) => void
  strokeRect: (x: number, y: number, w: number, h: number) => void
  fill: () => void
  stroke: () => void
  fillText: (text: string, x: number, y: number) => void
  strokeText: (text: string, x: number, y: number) => void
  createLinearGradient: (x0: number, y0: number, x1: number, y1: number) => {
    addColorStop: (offset: number, color: string) => void
  }
  createRadialGradient: (
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ) => {
    addColorStop: (offset: number, color: string) => void
  }
  fillStyle: unknown
  strokeStyle: unknown
  lineWidth: number
  globalAlpha: number
  font: string
  textAlign: string
  textBaseline: string
  lineJoin: string
  lineCap: string
}

function drawPeony(
  ctx: Canvas2DContextLike,
  x: number,
  y: number,
  radius: number,
  angle: number,
  pulse: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  const sc = 0.94 + pulse * 0.1
  ctx.scale(sc, sc)

  // Lush fluorescent green leaves (东北大花底叶)
  ctx.fillStyle = '#00d936'
  ctx.strokeStyle = '#045719'
  ctx.lineWidth = 2
  for (let i = 0; i < 6; i++) {
    ctx.save()
    ctx.rotate((i / 6) * Math.PI * 2 + 0.25)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(radius * 0.9, -radius * 0.48, radius * 1.48, 0)
    ctx.quadraticCurveTo(radius * 0.9, radius * 0.48, 0, 0)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Outer blazing crimson peony petals
  for (let i = 0; i < 8; i++) {
    ctx.save()
    ctx.rotate((i / 8) * Math.PI * 2)
    ctx.fillStyle = i % 2 === 0 ? '#ff0028' : '#d60024'
    ctx.strokeStyle = '#ffdf4d'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(radius * 0.48, 0, radius * 0.42, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Inner bright pink/red petals
  for (let i = 0; i < 6; i++) {
    ctx.save()
    ctx.rotate((i / 6) * Math.PI * 2 + 0.4)
    ctx.fillStyle = '#ff3864'
    ctx.beginPath()
    ctx.arc(radius * 0.26, 0, radius * 0.25, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Golden stamen heart
  ctx.fillStyle = '#ffe600'
  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawStar(
  ctx: Canvas2DContextLike,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rot: number,
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(rot)
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const a = (i * Math.PI) / 5 - Math.PI / 2
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  ctx.closePath()
  ctx.fillStyle = '#ffe600'
  ctx.strokeStyle = '#ff0024'
  ctx.lineWidth = 3.5
  ctx.fill()
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, innerR * 0.52, 0, Math.PI * 2)
  ctx.fillStyle = '#ff0028'
  ctx.fill()
  ctx.restore()
}

function drawLantern(ctx: Canvas2DContextLike, x: number, y: number, r: number, sway: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(sway)

  // Hanging cord
  ctx.strokeStyle = '#ffe600'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.45)
  ctx.lineTo(0, -r * 0.85)
  ctx.stroke()

  // Red lantern body
  ctx.fillStyle = '#ff0024'
  ctx.strokeStyle = '#ffe600'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Gold caps & tassel
  ctx.fillStyle = '#ffe600'
  ctx.fillRect(-r * 0.42, -r * 1.05, r * 0.84, r * 0.24)
  ctx.fillRect(-r * 0.42, r * 0.82, r * 0.84, r * 0.22)
  ctx.fillRect(-r * 0.14, r * 1.04, r * 0.28, r * 0.72)

  // Tiny "福" glyph
  ctx.fillStyle = '#ffe600'
  ctx.font = `bold ${Math.max(9, Math.round(r * 1.1))}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('福', 0, 1)
  ctx.restore()
}

function drawGiftBox(
  ctx: Canvas2DContextLike,
  x: number,
  y: number,
  size: number,
  isRedBox: boolean,
  hop: number,
) {
  ctx.save()
  ctx.translate(x, y - hop)
  ctx.rotate(isRedBox ? -0.05 : 0.05)

  const boxCol = isRedBox ? '#ff0028' : '#00e639'
  const ribCol = isRedBox ? '#39ff14' : '#ff0028'
  const half = size * 0.5

  // Box body
  ctx.fillStyle = boxCol
  ctx.strokeStyle = '#ffe600'
  ctx.lineWidth = 2.5
  ctx.fillRect(-half, -size * 0.82, size, size * 0.82)
  ctx.strokeRect(-half, -size * 0.82, size, size * 0.82)

  // Ribbons
  ctx.fillStyle = ribCol
  ctx.fillRect(-size * 0.12, -size * 0.82, size * 0.24, size * 0.82)
  ctx.fillRect(-half, -size * 0.5, size, size * 0.22)

  // Lid
  ctx.fillStyle = boxCol
  ctx.fillRect(-half - 3, -size * 0.98, size + 6, size * 0.2)
  ctx.strokeRect(-half - 3, -size * 0.98, size + 6, size * 0.2)

  // Chunky bow loops
  ctx.fillStyle = ribCol
  ctx.strokeStyle = '#ffe600'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(-size * 0.18, -size * 1.06, size * 0.16, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(size * 0.18, -size * 1.06, size * 0.16, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

export function renderRedGreenTree(
  ctx: Canvas2DContextLike,
  width: number,
  height: number,
  state: RedGreenTreeState,
): void {
  const t = state.elapsed
  const beat = Math.abs(Math.sin(state.beatPhase))
  const bounce = beat * 0.04 + state.bounceEnergy * 0.09
  const flashIdx = Math.floor(t * (state.turbo ? 10 : 5))

  // 1. Loud crimson-emerald retro radial background
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    width * 0.06,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.85,
  )
  bg.addColorStop(0, flashIdx % 2 === 0 ? '#7a0014' : '#055e1e')
  bg.addColorStop(0.52, '#2d0610')
  bg.addColorStop(1, '#091f0d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  // 2. Rotating KTV neon red & fluorescent green spotlights
  for (let i = 0; i < 4; i++) {
    ctx.save()
    const ox = i % 2 === 0 ? width * 0.05 : width * 0.95
    const oy = height * 0.06
    const ang =
      (i % 2 === 0 ? 0.55 : Math.PI - 0.55) +
      Math.sin(t * (1.2 + i * 0.25) + i * 1.5) * 0.42
    ctx.translate(ox, oy)
    ctx.rotate(ang)
    const beamGrad = ctx.createLinearGradient(0, 0, height * 0.95, 0)
    const beamCol = i % 2 === 0 ? 'rgba(255, 0, 44, 0.24)' : 'rgba(57, 255, 20, 0.22)'
    beamGrad.addColorStop(0, beamCol)
    beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = beamGrad
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(height * 0.95, -92)
    ctx.lineTo(height * 0.95, 92)
    ctx.lineTo(0, 10)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  // 3. Corner 东北大花牡丹 rosettes
  drawPeony(ctx, 26, height * 0.14, 32, t * 0.25, beat)
  drawPeony(ctx, width - 22, height * 0.19, 28, -t * 0.22, beat)
  drawPeony(ctx, 18, height * 0.66, 36, -t * 0.18, beat)
  drawPeony(ctx, width - 24, height * 0.62, 34, t * 0.2, beat)

  // 4. Perspective red-green checkerboard disco floor
  const floorTop = height * 0.72
  const rows = 6
  const cols = 8
  for (let r = 0; r < rows; r++) {
    const f0 = r / rows
    const f1 = (r + 1) / rows
    const y0 = floorTop + (height - floorTop) * Math.pow(f0, 1.35)
    const y1 = floorTop + (height - floorTop) * Math.pow(f1, 1.35)
    const spread0 = width * (0.44 + f0 * 0.72)
    const spread1 = width * (0.44 + f1 * 0.72)
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols - 0.5
      const u1 = (c + 1) / cols - 0.5
      const isRed = (r + c + flashIdx) % 2 === 0
      ctx.fillStyle = isRed ? '#c70022' : '#00b82e'
      ctx.strokeStyle = '#ffe600'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(width * 0.5 + u0 * spread0 * 2, y0)
      ctx.lineTo(width * 0.5 + u1 * spread0 * 2, y0)
      ctx.lineTo(width * 0.5 + u1 * spread1 * 2, y1)
      ctx.lineTo(width * 0.5 + u0 * spread1 * 2, y1)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
  }

  // 5. Giant rotating retro starburst rays behind tree top star
  const cx = width * 0.5
  const treeBaseY = height * 0.77
  const treeH = Math.min(height * 0.56, 390)
  const treeTopY = treeBaseY - treeH
  ctx.save()
  ctx.translate(cx, treeTopY - 10)
  ctx.rotate(t * 0.6)
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6)
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 230, 0, 0.24)' : 'rgba(255, 0, 44, 0.2)'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(18, -110)
    ctx.lineTo(-18, -110)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // 6. Dancing 5-tier fluorescent-green Christmas tree with blazing red outlines
  ctx.save()
  ctx.translate(cx, treeBaseY)
  ctx.scale(1 + bounce * 0.6, 1 - bounce * 0.35 + bounce * 0.45)
  ctx.rotate(Math.sin(state.beatPhase * 0.5) * (0.025 + state.bounceEnergy * 0.055))

  // Trunk
  ctx.fillStyle = '#ff0028'
  ctx.strokeStyle = '#ffe600'
  ctx.lineWidth = 3
  ctx.fillRect(-20, -28, 40, 32)
  ctx.strokeRect(-20, -28, 40, 32)

  const maxW = Math.min(width * 0.68, 260)
  const tiers = 5
  const tierLights: { x: number; y: number }[] = []

  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1)
    const wBottom = maxW * (1 - f * 0.58)
    const yBottom = -24 - i * (treeH * 0.165)
    const tierH = treeH * (0.34 - f * 0.04)
    const yTop = yBottom - tierH

    const g = ctx.createLinearGradient(-wBottom * 0.5, yTop, wBottom * 0.5, yBottom)
    g.addColorStop(0, '#39ff14')
    g.addColorStop(0.55, '#00d936')
    g.addColorStop(1, '#00a828')

    ctx.beginPath()
    ctx.moveTo(0, yTop)
    ctx.lineTo(wBottom * 0.54, yBottom)
    ctx.quadraticCurveTo(wBottom * 0.28, yBottom + 18, 0, yBottom + 8)
    ctx.quadraticCurveTo(-wBottom * 0.28, yBottom + 18, -wBottom * 0.54, yBottom)
    ctx.closePath()
    ctx.fillStyle = g
    ctx.lineWidth = 4.5
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#ff0024'
    ctx.fill()
    ctx.stroke()

    // Drooping golden-crimson garland across each tier
    ctx.strokeStyle = i % 2 === 0 ? '#ffe600' : '#ff2e63'
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.moveTo(-wBottom * 0.38, yBottom - tierH * 0.26)
    ctx.quadraticCurveTo(0, yBottom + 2, wBottom * 0.38, yBottom - tierH * 0.26)
    ctx.stroke()

    // Collect chasing KTV bulb positions
    const bulbs = 5 + (tiers - i)
    for (let b = 0; b < bulbs; b++) {
      const u = (b + 0.5) / bulbs
      const bx = (u - 0.5) * wBottom * 0.84
      const sag = Math.sin(u * Math.PI) * 16
      const by = yBottom - tierH * 0.22 + sag
      tierLights.push({ x: bx, y: by })
    }
  }

  // Render chasing neon bulbs
  for (let i = 0; i < tierLights.length; i++) {
    const pt = tierLights[i]!
    const idx = (i + flashIdx) % 3
    ctx.fillStyle = idx === 0 ? '#ff0028' : idx === 1 ? '#ffe600' : '#39ff14'
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, idx === 0 ? 6.5 : 5.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(pt.x - 1.5, pt.y - 1.5, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }

  // Hanging red-gold 福 lanterns on side branches
  const sway = Math.sin(t * 2.8) * 0.14
  drawLantern(ctx, -maxW * 0.42, -treeH * 0.18, 12, sway)
  drawLantern(ctx, maxW * 0.42, -treeH * 0.22, 12, -sway)
  drawLantern(ctx, -maxW * 0.29, -treeH * 0.5, 10.5, -sway * 1.1)
  drawLantern(ctx, maxW * 0.29, -treeH * 0.54, 10.5, sway * 1.1)

  // Giant spinning top star
  drawStar(ctx, 0, -treeH - 12, 34, 15, Math.sin(t * 2.2) * 0.22 + state.bounceEnergy * 0.5)
  ctx.restore()

  // 7. Chunky bouncing red-green gifts around the base
  const hopBase = beat * 8 + state.bounceEnergy * 16
  drawGiftBox(ctx, cx - maxW * 0.36, treeBaseY + 18, 38, true, hopBase * 0.9)
  drawGiftBox(ctx, cx - maxW * 0.17, treeBaseY + 26, 32, false, Math.abs(Math.cos(state.beatPhase)) * 9)
  drawGiftBox(ctx, cx + maxW * 0.16, treeBaseY + 26, 34, true, Math.abs(Math.cos(state.beatPhase)) * 11)
  drawGiftBox(ctx, cx + maxW * 0.36, treeBaseY + 18, 40, false, hopBase)

  // 8. Raining red envelopes (红包), gold coins & neon flakes
  for (const c of state.confetti) {
    ctx.save()
    ctx.translate(c.x, c.y)
    ctx.rotate(c.rot)
    if (c.kind === 'envelope') {
      ctx.fillStyle = '#ff0028'
      ctx.strokeStyle = '#ffe600'
      ctx.lineWidth = 1.4
      ctx.fillRect(-c.size * 0.38, -c.size * 0.52, c.size * 0.76, c.size * 1.04)
      ctx.strokeRect(-c.size * 0.38, -c.size * 0.52, c.size * 0.76, c.size * 1.04)
      ctx.fillStyle = '#ffe600'
      ctx.beginPath()
      ctx.arc(0, -c.size * 0.08, c.size * 0.17, 0, Math.PI * 2)
      ctx.fill()
    } else if (c.kind === 'coin') {
      ctx.fillStyle = '#ffe600'
      ctx.strokeStyle = '#ff0028'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.arc(0, 0, c.size, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    } else {
      ctx.fillStyle = c.color
      ctx.fillRect(-c.size * 0.5, -c.size * 0.5, c.size, c.size)
    }
    ctx.restore()
  }

  // 9. Party burst sparks
  for (const b of state.bursts) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, b.life / b.maxLife)
    ctx.fillStyle = b.color
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 10. Retro flashing marquee bulb border around canvas perimeter
  const step = 28
  let bi = 0
  const drawBulb = (bx: number, by: number) => {
    const m = (bi + flashIdx) % 3
    bi++
    ctx.fillStyle = m === 0 ? '#ff0028' : m === 1 ? '#39ff14' : '#ffe600'
    ctx.beginPath()
    ctx.arc(bx, by, m === 0 ? 4.5 : 3.6, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let x = 14; x < width - 10; x += step) drawBulb(x, 10)
  for (let y = 24; y < height - 10; y += step) drawBulb(width - 10, y)
  for (let x = width - 14; x > 10; x -= step) drawBulb(x, height - 10)
  for (let y = height - 24; y > 10; y -= step) drawBulb(10, y)

  // 11. Scrolling 土味弹幕
  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  for (const bar of state.barrages) {
    ctx.font = `900 ${bar.size}px sans-serif`
    ctx.strokeStyle = bar.stroke
    ctx.lineWidth = 4
    ctx.strokeText(bar.text, bar.x, bar.y)
    ctx.fillStyle = bar.color
    ctx.fillText(bar.text, bar.x, bar.y)
  }
  ctx.restore()
}
