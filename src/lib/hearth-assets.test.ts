import { describe, expect, it } from 'vitest'
import { normalizeAssetsBaseUrl, resolveHearthAssetCandidates } from './hearth-assets'

describe('hearth-assets', () => {
  it('normalizes assets base url and disables on empty or off', () => {
    expect(normalizeAssetsBaseUrl('https://image.vorkweb.cn/')).toBe('https://image.vorkweb.cn')
    expect(normalizeAssetsBaseUrl('  off  ')).toBe('')
    expect(normalizeAssetsBaseUrl('')).toBe('')
  })

  it('uses local package paths when assets base url is disabled', () => {
    expect(resolveHearthAssetCandidates('/subpackages/hearth/assets/cabin-room.png', '')).toEqual([
      'subpackages/hearth/assets/cabin-room.png',
      '/subpackages/hearth/assets/cabin-room.png',
    ])
    expect(
      resolveHearthAssetCandidates('/subpackages/hearth/assets/cabin-room.png', 'off'),
    ).toEqual([
      'subpackages/hearth/assets/cabin-room.png',
      '/subpackages/hearth/assets/cabin-room.png',
    ])
  })

  it('prepends vork-assets miniapp url before local fallback paths when configured', () => {
    expect(
      resolveHearthAssetCandidates(
        '/subpackages/hearth/assets/cabin-room.png',
        'https://image.vorkweb.cn/',
      ),
    ).toEqual([
      'https://image.vorkweb.cn/miniapp/pick-one/hearth/cabin-room.png',
      'subpackages/hearth/assets/cabin-room.png',
      '/subpackages/hearth/assets/cabin-room.png',
    ])
  })
})
