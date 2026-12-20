import { describe, expect, it } from 'vitest'
import { tasteAdjustment } from '../shared/taste'
import { loadTaste, parseTasteSkill } from './taste.ts'

const skill = `---
name: maple-taste
description: 晚饭喜好
---
# 晚饭喜好

不吃香菜、羊肉
喜欢面、饺子
`

describe('taste skill', () => {
  it('reads a skill file and keeps the name plus the body', () => {
    expect(parseTasteSkill(skill)).toEqual({
      name: 'maple-taste',
      body: '# 晚饭喜好\n\n不吃香菜、羊肉\n喜欢面、饺子',
    })
    expect(parseTasteSkill('# 我的口味\n清淡')).toMatchObject({ name: '我的口味' })
    expect(parseTasteSkill('   ')).toBeNull()
    expect(loadTaste(JSON.stringify({ name: 'maple-taste', body: '不吃香菜' }))?.name).toBe(
      'maple-taste',
    )
  })

  it('lowers avoided foods and raises liked ones', () => {
    const body = '不吃香菜、羊肉\n喜欢面'
    expect(tasteAdjustment({ name: '香菜牛肉面', type: '面馆' }, body)).toBeLessThan(0)
    expect(tasteAdjustment({ name: '清汤面', type: '面馆' }, body)).toBeGreaterThan(0)
    expect(tasteAdjustment({ name: '沙县小吃', type: '小吃' }, body)).toBe(0)
  })
})
