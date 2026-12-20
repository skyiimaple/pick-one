export type ModeFlag = 'live' | 'demo'

export function bannerCopy(providers: {
  amap?: ModeFlag
  deepseek?: ModeFlag
  laya?: ModeFlag
  voteName?: string
}): string | null {
  const labels = [
    ['附近餐馆', providers.amap],
    ['DeepSeek', providers.deepseek],
    [providers.voteName || 'Laya', providers.laya],
  ] as const
  if (labels.some(([, mode]) => mode == null)) return null
  const demoOnes = labels.filter(([, mode]) => mode === 'demo').map(([name]) => name)
  if (demoOnes.length === 0) return null
  if (demoOnes.length === 3) {
    return '演示模式：还没有可用的密钥，附近餐馆和两位参谋都是示例数据。在 .env 填好密钥后会改走真实接口。'
  }
  return `部分演示：${demoOnes.join('、')} 仍在使用示例结果，其余已连接真实接口。`
}
