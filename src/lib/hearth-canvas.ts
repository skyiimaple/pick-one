import {
  computeFireIntensity,
  getThemeSpec,
  type HearthState,
  type NormRect,
} from './hearth-engine'

interface GradientLike {
  addColorStop: (offset: number, color: string) => void
}

export interface HearthImageLike {
  width: number
  height: number
  src: string
  onload: (() => void) | null
  onerror: (() => void) | null
}

export interface HearthCanvas2DContextLike {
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
  bezierCurveTo: (
    cp1x: number,
    cp1y: number,
    cp2x: number,
    cp2y: number,
    x: number,
    y: number,
  ) => void
  arc: (x: number, y: number, r: number, s: number, e: number) => void
  rect: (x: number, y: number, w: number, h: number) => void
  clip: () => void
  drawImage: (...args: unknown[]) => void
  fillRect: (x: number, y: number, w: number, h: number) => void
  fill: () => void
  stroke: () => void
  createLinearGradient: (x0: number, y0: number, x1: number, y1: number) => GradientLike
  createRadialGradient: (
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ) => GradientLike
  fillStyle: unknown
  strokeStyle: unknown
  lineWidth: number
  globalAlpha: number
  globalCompositeOperation: string
}

export interface RoomViewport {
  x: number
  y: number
  width: number
  height: number
}

const ROOM_ASPECT = 16 / 9

export interface ViewportOptions {
  zoom?: boolean
  /** Normalized pan offset in [0..1], where 0 shows left/fireplace, 0.5 centers, 1 shows right/window. */
  pan?: number
}

/** Smart viewport fitting: keeps full 16:9 room visible in overview, or zoomed close-up on portrait phones. */
export function computeRoomViewport(
  screenW: number,
  screenH: number,
  opts?: ViewportOptions,
): RoomViewport {
  const safeW = Math.max(240, screenW)
  const safeH = Math.max(320, screenH)
  const screenRatio = safeW / safeH

  if (screenRatio >= 1.1) {
    if (screenRatio > ROOM_ASPECT) {
      const w = safeW
      const h = w / ROOM_ASPECT
      return { x: 0, y: (safeH - h) / 2, width: w, height: h }
    }
    const h = safeH
    const w = h * ROOM_ASPECT
    return { x: (safeW - w) / 2, y: 0, width: w, height: h }
  }

  // Portrait phone: support zoomed close-up view with horizontal pan, or full 16:9 overview.
  const zoomFactor = opts?.zoom ? 1.62 : 1.0
  const w = safeW * zoomFactor
  const h = w / ROOM_ASPECT
  const maxOverflow = Math.max(0, w - safeW)
  const pan = Math.max(0, Math.min(1, opts?.pan ?? 0.16))
  const x = -maxOverflow * pan
  const y = Math.round(Math.max(108, (safeH - h) * (opts?.zoom ? 0.34 : 0.38)))
  return { x, y, width: w, height: h }
}

export function hitTestNormRect(nx: number, ny: number, rect: NormRect, pad = 0.03): boolean {
  return (
    nx >= rect.x - pad &&
    nx <= rect.x + rect.w + pad &&
    ny >= rect.y - pad &&
    ny <= rect.y + rect.h + pad
  )
}

export interface HearthImageCache {
  get: (key: string) => HearthImageLike | null
}

function drawFlames(
  ctx: HearthCanvas2DContextLike,
  ix: number,
  iy: number,
  iw: number,
  ih: number,
  state: HearthState,
  intensity: number,
  scaleFactor: number,
) {
  const spec = getThemeSpec(state.themeId)
  const baseY = iy + ih * 0.92
  const power = Math.min(1.8, (intensity + state.burstBoost * 0.55) * scaleFactor)

  for (let pass = 0; pass < 3; pass += 1) {
    ctx.fillStyle = pass === 0 ? spec.flameOuter : pass === 1 ? spec.flameMid : spec.flameCore
    const hMul = pass === 0 ? 1.0 : pass === 1 ? 0.74 : 0.46
    const wMul = pass === 0 ? 1.0 : pass === 1 ? 0.68 : 0.4

    for (const f of state.flames) {
      const wave =
        0.84 +
        0.2 * Math.sin(state.timeSec * f.speed + f.phase) +
        0.1 * Math.cos(state.timeSec * f.speed * 1.9 + f.phase * 2)
      const sway = Math.sin(state.timeSec * f.speed * 0.65 + f.phase) * iw * 0.055 * power
      const fx = ix + iw * f.xRatio
      const h = ih * 0.68 * f.heightScale * hMul * wave * power
      const w = iw * 0.14 * f.widthScale * wMul

      ctx.beginPath()
      ctx.moveTo(fx - w, baseY)
      ctx.bezierCurveTo(
        fx - w * 1.08,
        baseY - h * 0.42,
        fx + sway - w * 0.28,
        baseY - h * 0.85,
        fx + sway,
        baseY - h,
      )
      ctx.bezierCurveTo(
        fx + sway + w * 0.28,
        baseY - h * 0.85,
        fx + w * 1.08,
        baseY - h * 0.42,
        fx + w,
        baseY,
      )
      ctx.closePath()
      ctx.fill()
    }
  }
}

export function renderHearthScene(
  ctx: HearthCanvas2DContextLike,
  screenW: number,
  screenH: number,
  state: HearthState,
  images: HearthImageCache,
  opts?: ViewportOptions,
): RoomViewport {
  const spec = getThemeSpec(state.themeId)
  const vp = computeRoomViewport(screenW, screenH, opts)
  const intensity = computeFireIntensity(state)
  const flicker =
    0.88 +
    0.1 * Math.sin(state.timeSec * 6.8) +
    0.06 * Math.cos(state.timeSec * 12.1) +
    state.burstBoost * 0.25

  // 0. Seamless ambient backdrop above/below 16:9 room on portrait phones
  ctx.fillStyle = spec.ambientBg
  ctx.fillRect(0, 0, screenW, screenH)

  // Soft warm glow ambient behind room
  const ambGlow = ctx.createRadialGradient(
    vp.x + vp.width * 0.35,
    vp.y + vp.height * 0.6,
    12,
    vp.x + vp.width * 0.35,
    vp.y + vp.height * 0.6,
    Math.max(screenW, screenH) * 0.65,
  )
  ambGlow.addColorStop(0, `rgba(${spec.spillRgb}, 0.2)`)
  ambGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = ambGlow
  ctx.fillRect(0, 0, screenW, screenH)

  // 1. Behind window cutout
  const wPad = 0.015
  const wx = vp.x + (spec.window.x - wPad) * vp.width
  const wy = vp.y + (spec.window.y - wPad) * vp.height
  const ww = (spec.window.w + wPad * 2) * vp.width
  const wh = (spec.window.h + wPad * 2) * vp.height

  ctx.save()
  ctx.beginPath()
  ctx.rect(wx, wy, ww, wh)
  ctx.clip()

  const bgImg = images.get(`bg-${spec.id}`)
  if (bgImg) {
    ctx.drawImage(bgImg, wx, wy, ww, wh)
  } else {
    const grad = ctx.createLinearGradient(0, wy, 0, wy + wh)
    grad.addColorStop(0, spec.skyTop)
    grad.addColorStop(1, spec.skyBottom)
    ctx.fillStyle = grad
    ctx.fillRect(wx, wy, ww, wh)
  }

  if (spec.id === 'cabin' || spec.id === 'bakery') {
    const moonX = wx + ww * 0.72
    const moonY = wy + wh * 0.24
    const halo = ctx.createRadialGradient(moonX, moonY, 2, moonX, moonY, ww * 0.36)
    halo.addColorStop(0, 'rgba(240, 248, 255, 0.52)')
    halo.addColorStop(1, 'rgba(130, 178, 232, 0)')
    ctx.fillStyle = halo
    ctx.fillRect(wx, wy, ww, wh)
  }

  if (spec.id === 'chalet') {
    const aStrength = 0.24 + state.twistValue * 0.42
    for (let band = 0; band < 3; band += 1) {
      const yBase = wy + wh * (0.2 + band * 0.14)
      const shift = Math.sin(state.timeSec * (0.45 + band * 0.12) + band * 1.9) * ww * 0.08
      const grad = ctx.createLinearGradient(0, yBase - wh * 0.16, 0, yBase + wh * 0.18)
      grad.addColorStop(0, 'rgba(46, 242, 184, 0)')
      grad.addColorStop(
        0.5,
        band === 1
          ? `rgba(116, 232, 255, ${(aStrength * 0.85).toFixed(3)})`
          : `rgba(52, 246, 178, ${aStrength.toFixed(3)})`,
      )
      grad.addColorStop(1, 'rgba(46, 242, 184, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(wx - 12, yBase + wh * 0.12)
      ctx.bezierCurveTo(
        wx + ww * 0.3,
        yBase - wh * 0.15 + shift,
        wx + ww * 0.66,
        yBase + wh * 0.16 - shift,
        wx + ww + 12,
        yBase - wh * 0.08 + shift * 0.6,
      )
      ctx.lineTo(wx + ww + 12, yBase + wh * 0.24)
      ctx.lineTo(wx - 12, yBase + wh * 0.24)
      ctx.closePath()
      ctx.fill()
    }
  }

  if (spec.id === 'starship') {
    for (const a of state.asteroids) {
      ctx.save()
      ctx.translate(wx + a.x * ww, wy + a.y * wh)
      ctx.rotate(a.angle)
      ctx.fillStyle = '#38364a'
      ctx.beginPath()
      ctx.arc(0, 0, a.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  if (spec.id === 'library' && state.lightningAlpha > 0.02) {
    ctx.fillStyle = `rgba(218, 232, 255, ${(state.lightningAlpha * 0.65).toFixed(3)})`
    ctx.fillRect(wx, wy, ww, wh)
  }

  for (const p of state.windowParticles) {
    const px = wx + p.x * ww
    const py = wy + p.y * wh
    ctx.globalAlpha = p.alpha
    if (spec.id === 'starship') {
      const trailLen = 2 + state.twistValue * 28 * p.depth
      ctx.strokeStyle = state.twistValue > 0.6 ? '#c8e8ff' : '#f2f6ff'
      ctx.lineWidth = Math.max(0.8, p.size * 0.6)
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px + trailLen, py)
      ctx.stroke()
    } else if (spec.id === 'library') {
      ctx.strokeStyle = 'rgba(188, 218, 255, 0.85)'
      ctx.lineWidth = 1.0
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px - 2.5 - state.windGust * 5, py + p.size)
      ctx.stroke()
    } else {
      ctx.fillStyle = spec.id === 'chalet' ? '#dffcf5' : '#f4f8ff'
      ctx.beginPath()
      ctx.arc(px, py, p.size, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  ctx.restore()

  // 2. Behind firebox cutout
  const fPad = 0.03
  const fx = vp.x + (spec.firebox.x - fPad) * vp.width
  const fy = vp.y + (spec.firebox.y - fPad) * vp.height
  const fw = (spec.firebox.w + fPad * 2) * vp.width
  const fh = (spec.firebox.h + fPad * 2) * vp.height
  const ix = vp.x + spec.firebox.x * vp.width
  const iy = vp.y + spec.firebox.y * vp.height
  const iw = spec.firebox.w * vp.width
  const ih = spec.firebox.h * vp.height

  ctx.save()
  ctx.beginPath()
  ctx.rect(fx, fy, fw, fh)
  ctx.clip()

  ctx.fillStyle = spec.id === 'starship' ? '#070916' : '#120704'
  ctx.fillRect(fx, fy, fw, fh)

  const bedGlow = ctx.createRadialGradient(
    ix + iw * 0.5,
    iy + ih * 0.86,
    3,
    ix + iw * 0.5,
    iy + ih * 0.86,
    iw * 0.62,
  )
  bedGlow.addColorStop(0, spec.flameCore)
  bedGlow.addColorStop(0.45, spec.flameOuter)
  bedGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.globalAlpha = Math.min(0.95, 0.58 * intensity * flicker + state.plasmaPulse * 0.35)
  ctx.fillStyle = bedGlow
  ctx.fillRect(fx, fy, fw, fh)
  ctx.globalAlpha = 1

  if (spec.id === 'starship') {
    const cx = ix + iw * 0.5
    const cy = iy + ih * 0.54
    const pulseR = iw * (0.28 + state.twistValue * 0.14 + state.plasmaPulse * 0.18) * flicker
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const core = ctx.createRadialGradient(cx, cy, 3, cx, cy, pulseR * 1.4)
    core.addColorStop(0, 'rgba(240, 250, 255, 0.98)')
    core.addColorStop(0.3, 'rgba(92, 206, 255, 0.86)')
    core.addColorStop(0.62, 'rgba(138, 72, 255, 0.48)')
    core.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = core
    ctx.fillRect(ix, iy, iw, ih)
    for (let i = 0; i < 3; i += 1) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(state.timeSec * (1.1 + i * 0.35 + state.twistValue * 1.2) + i)
      ctx.scale(1, 0.48 + (i % 2) * 0.18)
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(116, 232, 255, 0.72)' : 'rgba(196, 118, 255, 0.68)'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.arc(0, 0, iw * (0.22 + i * 0.06), 0, Math.PI * 1.35)
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  } else {
    drawFlames(ctx, ix, iy, iw, ih, state, intensity * 0.92, 0.88)
    for (const log of state.logs) {
      const sprite = images.get(log.sprite)
      const lx = vp.x + log.nx * vp.width
      const ly = vp.y + log.ny * vp.height
      const drawW = iw * log.widthRatio
      ctx.save()
      ctx.translate(lx, ly)
      ctx.rotate(log.angle)
      if (sprite && sprite.width > 0) {
        const drawH = drawW * (sprite.height / sprite.width)
        ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH)
      } else {
        ctx.fillStyle = '#3d2214'
        ctx.fillRect(-drawW / 2, -6, drawW, 12)
      }
      ctx.restore()
    }
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 0.72
    drawFlames(ctx, ix, iy, iw, ih, state, intensity * 0.82, 1.0)
    ctx.restore()
  }

  for (const e of state.embers) {
    if (e.foreground) continue
    ctx.globalAlpha = Math.max(0, Math.min(1, e.life / e.maxLife)) * 0.95
    ctx.fillStyle = spec.emberColor
    ctx.beginPath()
    ctx.arc(vp.x + e.nx * vp.width, vp.y + e.ny * vp.height, e.size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.restore()

  // 3. Hand-painted cutout room WebP framing the live fire & snow!
  const roomImg = images.get(`room-${spec.id}`)
  if (roomImg && roomImg.width > 0) {
    ctx.drawImage(roomImg, vp.x, vp.y, vp.width, vp.height)
  }

  // 4. Foreground effects: additive warm spill, candles, bakery steam, foreground sparks
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const cx = vp.x + (spec.firebox.x + spec.firebox.w * 0.5) * vp.width
  const cy = vp.y + (spec.firebox.y + spec.firebox.h * 0.72) * vp.height
  const spillR = vp.width * 0.36
  const spill = ctx.createRadialGradient(cx, cy, 4, cx, cy, spillR)
  const spillA = Math.min(0.28, 0.13 * intensity * flicker + state.plasmaPulse * 0.14)
  spill.addColorStop(0, `rgba(${spec.spillRgb}, ${spillA.toFixed(3)})`)
  spill.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = spill
  ctx.fillRect(vp.x, vp.y, vp.width, vp.height)

  for (let i = 0; i < spec.candles.length; i += 1) {
    if (!state.candlesLit[i]) continue
    const pt = spec.candles[i]!
    const kx = vp.x + pt.x * vp.width
    const ky = vp.y + pt.y * vp.height
    const cf = 0.85 + 0.15 * Math.sin(state.timeSec * 8.2 + i * 2.1)
    const ch = ctx.createRadialGradient(kx, ky, 1, kx, ky, 18 * cf)
    ch.addColorStop(0, 'rgba(255, 240, 184, 0.78)')
    ch.addColorStop(0.4, 'rgba(255, 168, 56, 0.28)')
    ch.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = ch
    ctx.beginPath()
    ctx.arc(kx, ky, 18 * cf, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  if (spec.id === 'bakery') {
    for (const s of state.steam) {
      const t = s.life / s.maxLife
      ctx.save()
      ctx.globalAlpha = Math.sin(t * Math.PI) * (0.14 + state.twistValue * 0.12)
      const sg = ctx.createRadialGradient(
        vp.x + s.nx * vp.width,
        vp.y + s.ny * vp.height,
        1,
        vp.x + s.nx * vp.width,
        vp.y + s.ny * vp.height,
        s.size,
      )
      sg.addColorStop(0, 'rgba(255, 248, 232, 0.9)')
      sg.addColorStop(1, 'rgba(255, 248, 232, 0)')
      ctx.fillStyle = sg
      ctx.beginPath()
      ctx.arc(vp.x + s.nx * vp.width, vp.y + s.ny * vp.height, s.size, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  for (const e of state.embers) {
    if (!e.foreground) continue
    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, e.life / e.maxLife)) * 0.92
    ctx.fillStyle = spec.emberColor
    ctx.beginPath()
    ctx.arc(vp.x + e.nx * vp.width, vp.y + e.ny * vp.height, e.size, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 5. Floating cabin props (stockings on mantel hooks, wingback chair, sleeping cat, open book)
  for (const s of state.stockings) {
    const sprite = images.get(s.sprite)
    if (!sprite || sprite.width <= 0) continue
    const drawW = s.widthRatio * vp.width
    const drawH = drawW * (sprite.height / sprite.width)
    const hx = vp.x + s.hookX * vp.width
    const hy = vp.y + s.hookY * vp.height
    ctx.save()
    ctx.translate(hx, hy)
    ctx.rotate(s.angle)
    ctx.drawImage(sprite, -drawW * s.pivotOffsetX, -drawH * s.pivotOffsetY, drawW, drawH)
    ctx.restore()
  }

  for (const prop of state.props) {
    const sprite = images.get(prop.sprite)
    if (!sprite || sprite.width <= 0) continue
    const drawW = prop.widthRatio * vp.width
    const drawH = drawW * (sprite.height / sprite.width)
    const lift = Math.max(0, prop.restY - prop.ny)
    const shadowScale = Math.max(0.35, 1 - lift * 3.4)
    const shadowAlpha = Math.max(0.08, 0.42 - lift * 2.2)

    // Compat ellipse shadow via save/scale/arc (no ctx.ellipse dependency!)
    const sx = vp.x + prop.restX * vp.width
    const sy = vp.y + prop.restY * vp.height + drawH * (prop.id === 'chair' ? 0.44 : 0.36)
    ctx.save()
    ctx.globalAlpha = shadowAlpha
    ctx.fillStyle = '#080503'
    ctx.translate(sx, sy)
    ctx.scale(Math.max(0.1, drawW * 0.4 * shadowScale), Math.max(0.1, drawH * 0.1 * shadowScale))
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    const px = vp.x + prop.nx * vp.width
    const py = vp.y + prop.ny * vp.height
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(prop.angle)
    ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH)
    ctx.restore()
  }

  return vp
}
