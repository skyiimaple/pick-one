/** Return current date in Asia/Shanghai (UTC+8) as YYYY-MM-DD. */
export function shanghaiDate(now = new Date()): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/** Shift a YYYY-MM-DD date string by the given number of days. */
export function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const next = new Date(Date.UTC(year, (month || 1) - 1, day || 1))
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}
