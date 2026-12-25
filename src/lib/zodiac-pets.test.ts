import { describe, expect, it, vi } from 'vitest'
import { ZODIAC_ORDER } from './zodiac'
import { renderZodiacPet, type ZodiacCanvas2DLike } from './zodiac-pets'

function createMockCtx() {
  const fill = vi.fn()
  const stroke = vi.fn()
  const ctx: ZodiacCanvas2DLike = {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    fill,
    stroke,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    globalAlpha: 1,
  }
  return { ctx, fill, stroke }
}

describe('zodiac-pets', () => {
  it.each(ZODIAC_ORDER)('renders %s across calm, 10s-idle, and tapped states', (id) => {
    const { ctx, fill } = createMockCtx()
    expect(() => renderZodiacPet(ctx, 84, 96, id, { elapsed: 1.5, tapBounce: 0 })).not.toThrow()
    expect(() => renderZodiacPet(ctx, 84, 96, id, { elapsed: 9.0, tapBounce: 0 })).not.toThrow()
    expect(() => renderZodiacPet(ctx, 84, 96, id, { elapsed: 2.0, tapBounce: 0.85 })).not.toThrow()
    expect(fill.mock.calls.length).toBeGreaterThan(10)
  })
})
