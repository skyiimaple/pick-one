export const TASTE_KEY = 'eat-what:taste'
export const TASTE_LIMIT = 2000

export type TasteSkill = {
  name: string
  body: string
}

export function parseTasteSkill(raw: string): TasteSkill | null {
  const text = raw.replace(/^\uFEFF/, '').trim()
  if (!text) return null
  let name = ''
  let body = text
  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (front) {
    const nameLine = front[1].match(/^name:\s*(.+)$/m)
    if (nameLine) name = unwrap(nameLine[1])
    body = front[2].trim()
  }
  if (!name) {
    const heading = body.match(/^#\s+(.+)$/m)
    name = heading ? heading[1].trim() : '个人喜好'
  }
  body = body.slice(0, TASTE_LIMIT).trim()
  if (!body) return null
  return { name: name.slice(0, 40), body }
}

export function loadTaste(raw: string | null): TasteSkill | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as { name?: unknown; body?: unknown }
    if (typeof data.body !== 'string' || !data.body.trim()) return null
    return parseTasteSkill(
      `---\nname: ${typeof data.name === 'string' ? data.name : '个人喜好'}\n---\n${data.body}`,
    )
  } catch {
    return parseTasteSkill(raw)
  }
}

function unwrap(value: string): string {
  const trimmed = value.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}
