import { describe, expect, it, vi } from 'vitest'
vi.mock('@tarojs/taro', () => ({ default: {} }))
import { saveImageWithPermission, type PosterSaveDeps } from './poster-save'

function createDeps(overrides?: Partial<PosterSaveDeps>): PosterSaveDeps {
  return {
    getSetting: vi.fn(async () => ({ authSetting: { 'scope.writePhotosAlbum': true } })),
    authorize: vi.fn(async () => ({})),
    showModal: vi.fn(async () => ({ confirm: true })),
    openSetting: vi.fn(async () => ({ authSetting: { 'scope.writePhotosAlbum': true } })),
    saveImageToPhotosAlbum: vi.fn(async () => ({})),
    showToast: vi.fn(),
    ...overrides,
  }
}

describe('saveImageWithPermission', () => {
  it('saves directly when album permission is already granted', async () => {
    const deps = createDeps()
    const result = await saveImageWithPermission('/tmp/a.png', deps)
    expect(result).toBe('saved')
    expect(deps.authorize).not.toHaveBeenCalled()
    expect(deps.showModal).not.toHaveBeenCalled()
    expect(deps.saveImageToPhotosAlbum).toHaveBeenCalledWith({ filePath: '/tmp/a.png' })
    expect(deps.showToast).toHaveBeenCalledWith({ title: '已保存到相册', icon: 'success' })
  })

  it('requests authorize when permission is undecided and saves on grant', async () => {
    const deps = createDeps({
      getSetting: vi.fn(async () => ({ authSetting: {} })),
    })
    const result = await saveImageWithPermission('/tmp/b.png', deps)
    expect(result).toBe('saved')
    expect(deps.authorize).toHaveBeenCalledWith({ scope: 'scope.writePhotosAlbum' })
    expect(deps.openSetting).not.toHaveBeenCalled()
    expect(deps.saveImageToPhotosAlbum).toHaveBeenCalledWith({ filePath: '/tmp/b.png' })
  })

  it('prompts openSetting after authorize denial and saves once enabled', async () => {
    const deps = createDeps({
      getSetting: vi.fn(async () => ({ authSetting: {} })),
      authorize: vi.fn(async () => {
        throw { errMsg: 'authorize:fail auth deny' }
      }),
      showModal: vi.fn(async () => ({ confirm: true })),
      openSetting: vi.fn(async () => ({ authSetting: { 'scope.writePhotosAlbum': true } })),
    })
    const result = await saveImageWithPermission('/tmp/c.png', deps)
    expect(result).toBe('saved')
    expect(deps.showModal).toHaveBeenCalledTimes(1)
    expect(deps.openSetting).toHaveBeenCalledTimes(1)
    expect(deps.saveImageToPhotosAlbum).toHaveBeenCalledWith({ filePath: '/tmp/c.png' })
  })

  it('skips authorize and returns denied when previously denied and user declines modal', async () => {
    const deps = createDeps({
      getSetting: vi.fn(async () => ({ authSetting: { 'scope.writePhotosAlbum': false } })),
      showModal: vi.fn(async () => ({ confirm: false })),
    })
    const result = await saveImageWithPermission('/tmp/d.png', deps)
    expect(result).toBe('denied')
    expect(deps.authorize).not.toHaveBeenCalled()
    expect(deps.openSetting).not.toHaveBeenCalled()
    expect(deps.saveImageToPhotosAlbum).not.toHaveBeenCalled()
  })

  it('returns cancelled without error toast when user cancels saving', async () => {
    const deps = createDeps({
      saveImageToPhotosAlbum: vi.fn(async () => {
        throw { errMsg: 'saveImageToPhotosAlbum:fail cancel' }
      }),
    })
    const result = await saveImageWithPermission('/tmp/e.png', deps)
    expect(result).toBe('cancelled')
    expect(deps.showToast).not.toHaveBeenCalled()
  })

  it('prompts openSetting and retries when saveImageToPhotosAlbum fails with auth deny', async () => {
    const saveMock = vi
      .fn<PosterSaveDeps['saveImageToPhotosAlbum']>()
      .mockRejectedValueOnce({ errMsg: 'saveImageToPhotosAlbum:fail auth deny' })
      .mockResolvedValueOnce({})
    const deps = createDeps({
      saveImageToPhotosAlbum: saveMock,
      showModal: vi.fn(async () => ({ confirm: true })),
      openSetting: vi.fn(async () => ({ authSetting: { 'scope.writePhotosAlbum': true } })),
    })
    const result = await saveImageWithPermission('/tmp/g.png', deps)
    expect(result).toBe('saved')
    expect(deps.showModal).toHaveBeenCalledTimes(1)
    expect(deps.openSetting).toHaveBeenCalledTimes(1)
    expect(saveMock).toHaveBeenCalledTimes(2)
  })

  it('returns error with retry toast on unknown save failure', async () => {
    const deps = createDeps({
      saveImageToPhotosAlbum: vi.fn(async () => {
        throw { errMsg: 'saveImageToPhotosAlbum:fail system error' }
      }),
    })
    const result = await saveImageWithPermission('/tmp/f.png', deps)
    expect(result).toBe('error')
    expect(deps.showToast).toHaveBeenCalledWith({ title: '保存失败，请稍后重试', icon: 'none' })
  })
})
