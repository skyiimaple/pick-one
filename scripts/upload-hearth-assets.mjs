import { readdirSync, readFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)))
const assetsDir = join(rootDir, 'src', 'assets', 'hearth')
const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp'])
const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
}

const baseUrl = (process.env.VORK_ASSETS_BASE_URL || 'https://image.vorkweb.cn')
  .trim()
  .replace(/\/+$/, '')
const token = (process.env.VORK_ASSETS_TOKEN || '').trim()

if (!token) {
  console.error('缺少环境变量 VORK_ASSETS_TOKEN（需具备 miniapp/ 或 * 前缀写入权限）。')
  process.exit(1)
}

const files = readdirSync(assetsDir)
  .filter((name) => ALLOWED_EXTS.has(extname(name).toLowerCase()))
  .sort()

if (files.length === 0) {
  console.log('未在 src/assets/hearth/ 找到可上传图片。')
  process.exit(0)
}

let uploaded = 0
for (const filename of files) {
  const filePath = join(assetsDir, filename)
  const ext = extname(filename).toLowerCase()
  const bytes = readFileSync(filePath)
  const key = `miniapp/pick-one/hearth/${filename}`

  const form = new FormData()
  form.set('file', new Blob([bytes], { type: MIME_BY_EXT[ext] || 'application/octet-stream' }), filename)
  form.set('key', key)
  form.set('visibility', 'public')
  form.set('bizType', 'miniapp_hearth')
  form.set('bizId', 'pick-one')

  const response = await fetch(`${baseUrl}/api/upload`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'X-Vork-Assets-Token': token,
    },
    body: form,
  })

  const text = await response.text()
  if (!response.ok) {
    console.error(`上传失败 [${filename}] HTTP ${response.status}: ${text}`)
    process.exit(1)
  }

  let publicUrl = `${baseUrl}/${key}`
  try {
    const data = JSON.parse(text)
    if (typeof data?.url === 'string' && data.url) {
      publicUrl = data.url
    }
  } catch {
    // Fallback to deterministic public URL
  }
  uploaded += 1
  console.log(`[${uploaded}/${files.length}] ${publicUrl}`)
}

console.log(`完成：共上传 ${uploaded} 个壁炉静态资源至 ${baseUrl}/miniapp/pick-one/hearth/`)
