import Taro from '@tarojs/taro'

export interface PosterCanvasNodeLike {
  width: number
  height: number
  getContext: (type: '2d') => CanvasRenderingContext2D | null
  requestAnimationFrame?: (cb: () => void) => number
  toDataURL?: (type?: string, encoderOptions?: number) => string
}

export type SavePosterResult = 'saved' | 'cancelled' | 'denied' | 'error'

export interface PosterSaveDeps {
  getSetting: () => Promise<{ authSetting?: { 'scope.writePhotosAlbum'?: boolean } }>
  authorize: (opts: { scope: string }) => Promise<unknown>
  showModal: (opts: {
    title: string
    content: string
    confirmText: string
    cancelText: string
  }) => Promise<{ confirm?: boolean }>
  openSetting: () => Promise<{ authSetting?: { 'scope.writePhotosAlbum'?: boolean } }>
  saveImageToPhotosAlbum: (opts: { filePath: string }) => Promise<unknown>
  showToast: (opts: { title: string; icon: 'success' | 'none' }) => unknown
}

const WRITE_ALBUM_SCOPE = 'scope.writePhotosAlbum'

function defaultSaveDeps(): PosterSaveDeps {
  return {
    getSetting: () => Taro.getSetting(),
    authorize: (opts) => Taro.authorize(opts),
    showModal: (opts) => Taro.showModal(opts),
    openSetting: () => Taro.openSetting(),
    saveImageToPhotosAlbum: (opts) => Taro.saveImageToPhotosAlbum(opts),
    showToast: (opts) => Taro.showToast(opts),
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function waitNextFrame(canvas: PosterCanvasNodeLike): Promise<void> {
  if (typeof canvas.requestAnimationFrame === 'function') {
    return new Promise((resolve) => {
      canvas.requestAnimationFrame!(() => resolve())
    })
  }
  return sleep(60)
}

export async function queryCanvas2DNode(
  selector: string,
  maxAttempts = 4,
  delayMs = 60,
): Promise<PosterCanvasNodeLike | null> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const info = await new Promise<{ node?: PosterCanvasNodeLike } | null>((resolve) => {
      Taro.createSelectorQuery()
        .select(selector)
        .fields({ node: true, size: true })
        .exec((res) => resolve((res?.[0] as { node?: PosterCanvasNodeLike } | undefined) ?? null))
    })
    if (info?.node) return info.node
    if (attempt < maxAttempts - 1) await sleep(delayMs)
  }
  return null
}

function writeDataUrlToTempFile(dataUrl: string, fileType: 'png' | 'jpg'): Promise<string> {
  const base64 = dataUrl.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
  const ext = fileType === 'jpg' ? 'jpg' : 'png'
  const userDataPath = Taro.env?.USER_DATA_PATH || ''
  if (!userDataPath || typeof Taro.getFileSystemManager !== 'function') {
    return Promise.reject(new Error('filesystem unavailable'))
  }
  const filePath = `${userDataPath}/pickone_poster_${Date.now()}.${ext}`
  const fs = Taro.getFileSystemManager()
  return new Promise((resolve, reject) => {
    fs.writeFile({
      filePath,
      data: base64,
      encoding: 'base64',
      success: () => resolve(filePath),
      fail: reject,
    })
  })
}

export async function exportCanvasToTempFile(
  canvas: PosterCanvasNodeLike,
  options?: { fileType?: 'png' | 'jpg' },
): Promise<string> {
  const fileType = options?.fileType ?? 'png'
  await waitNextFrame(canvas)
  try {
    const temp = await Taro.canvasToTempFilePath({
      canvas: canvas as unknown as Parameters<typeof Taro.canvasToTempFilePath>[0]['canvas'],
      fileType,
    })
    if (temp?.tempFilePath) return temp.tempFilePath
    throw new Error('empty tempFilePath')
  } catch (err) {
    if (typeof canvas.toDataURL === 'function') {
      const mime = fileType === 'jpg' ? 'image/jpeg' : 'image/png'
      const dataUrl = canvas.toDataURL(mime)
      if (dataUrl && dataUrl.startsWith('data:image/')) {
        return writeDataUrlToTempFile(dataUrl, fileType)
      }
    }
    throw err
  }
}

async function promptOpenAlbumSetting(deps: PosterSaveDeps): Promise<boolean> {
  const modal = await deps.showModal({
    title: '需要相册保存权限',
    content: '开启“添加到相册”权限后即可保存图片到手机相册。',
    confirmText: '去设置',
    cancelText: '暂不',
  })
  if (!modal?.confirm) return false
  const setting = await deps.openSetting()
  return setting?.authSetting?.[WRITE_ALBUM_SCOPE] === true
}

export async function saveImageWithPermission(
  filePath: string,
  customDeps?: Partial<PosterSaveDeps>,
): Promise<SavePosterResult> {
  const deps: PosterSaveDeps = { ...defaultSaveDeps(), ...customDeps }
  try {
    let current: boolean | undefined
    try {
      const setting = await deps.getSetting()
      current = setting?.authSetting?.[WRITE_ALBUM_SCOPE]
    } catch {
      current = undefined
    }

    if (current === undefined) {
      try {
        await deps.authorize({ scope: WRITE_ALBUM_SCOPE })
      } catch {
        const granted = await promptOpenAlbumSetting(deps)
        if (!granted) return 'denied'
      }
    } else if (current === false) {
      const granted = await promptOpenAlbumSetting(deps)
      if (!granted) return 'denied'
    }

    try {
      await deps.saveImageToPhotosAlbum({ filePath })
    } catch (saveErr) {
      const saveMsg = String((saveErr as { errMsg?: string })?.errMsg || '')
      if (/auth|deny|authorize/i.test(saveMsg) && !/cancel/i.test(saveMsg)) {
        const granted = await promptOpenAlbumSetting(deps)
        if (!granted) return 'denied'
        await deps.saveImageToPhotosAlbum({ filePath })
      } else {
        throw saveErr
      }
    }

    void deps.showToast({ title: '已保存到相册', icon: 'success' })
    return 'saved'
  } catch (err) {
    const msg = String((err as { errMsg?: string })?.errMsg || '')
    if (/cancel/i.test(msg)) {
      return 'cancelled'
    }
    if (/auth|deny|authorize|privacy/i.test(msg)) {
      void deps.showToast({ title: '请先允许相册保存权限', icon: 'none' })
      return 'denied'
    }
    void deps.showToast({ title: '保存失败，请稍后重试', icon: 'none' })
    return 'error'
  }
}
