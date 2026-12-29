declare const ASSETS_BASE_URL: string | undefined

export function normalizeAssetsBaseUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '')
  if (!trimmed || trimmed === 'off') return ''
  return trimmed
}

export function readDefaultAssetsBaseUrl(): string {
  if (typeof ASSETS_BASE_URL === 'string') {
    return normalizeAssetsBaseUrl(ASSETS_BASE_URL)
  }
  const envValue =
    typeof process !== 'undefined' ? process.env?.TARO_APP_ASSETS_BASE_URL : undefined
  return normalizeAssetsBaseUrl(envValue)
}

export function resolveHearthAssetCandidates(localPath: string, assetsBaseUrl?: string): string[] {
  const relPath = localPath.replace(/^\/+/, '')
  const base = normalizeAssetsBaseUrl(assetsBaseUrl)
  if (!base) {
    return [relPath, localPath]
  }
  const filename = relPath.split('/').pop() ?? ''
  if (!filename) {
    return [relPath, localPath]
  }
  return [`${base}/miniapp/pick-one/hearth/${filename}`, relPath, localPath]
}
