export function tasteAdjustment(place: { name: string; type: string }, taste: string): number {
  const kind = `${place.name}${place.type}`
  let score = 0
  for (const raw of taste.split(/\n+/)) {
    const line = raw.replace(/^[-*#>\d.\s]+/, '').trim()
    if (!line) continue
    const avoid = line.match(/^(?:不吃|不要|忌口|忌|讨厌|避开|不喜欢|别推)[:：\s]*(.+)$/)
    const like = line.match(/^(?:喜欢|偏好|想吃|爱吃|优先)[:：\s]*(.+)$/)
    if (avoid && mentions(kind, avoid[1])) score -= 2.4
    else if (like && mentions(kind, like[1])) score += 1.4
  }
  return score
}

function mentions(kind: string, clause: string): boolean {
  return clause
    .split(/[、,，/|；;和与\s]+/)
    .map((part) => part.trim())
    .filter((part) => part.length >= 1 && part.length <= 12)
    .some((part) => kind.includes(part))
}
