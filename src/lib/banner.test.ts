import { describe, expect, it } from 'vitest'
import { bannerCopy } from './banner.ts'

describe('bannerCopy', () => {
  it('explains full demo, partial demo, and live mode', () => {
    expect(bannerCopy({ amap: 'demo', deepseek: 'demo', laya: 'demo' })).toContain('演示模式')
    expect(bannerCopy({ amap: 'live', deepseek: 'demo', laya: 'demo' })).toContain('DeepSeek、Laya')
    expect(bannerCopy({ amap: 'live', deepseek: 'live', laya: 'live' })).toBeNull()
    expect(bannerCopy({ amap: 'demo' })).toBeNull()
  })
})
