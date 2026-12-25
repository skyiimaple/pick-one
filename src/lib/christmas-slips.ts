export type SlipCategory = '今晚仪式' | '冬日好运' | '暖心一句' | '圣诞盲盒'
export type SlipTone = 'gold' | 'crimson' | 'blue' | 'pine'

export interface ChristmasSlip {
  id: number
  code: string
  category: SlipCategory
  title: string
  body: string
  tone: SlipTone
}

export const CHRISTMAS_SLIPS: readonly ChristmasSlip[] = [
  {
    id: 1,
    code: 'NO.01',
    category: '今晚仪式',
    title: '热红酒或热可可',
    body: '给自己冲一杯烫手的甜饮，肉桂和橙皮的味道会把冬天压得软一点。',
    tone: 'crimson',
  },
  {
    id: 2,
    code: 'NO.02',
    category: '暖心一句',
    title: '把犹豫留给明年',
    body: '今天不需要把所有问题想通，过节这件事本身就值得全心对待。',
    tone: 'gold',
  },
  {
    id: 3,
    code: 'NO.03',
    category: '今晚仪式',
    title: '给挂念的人发条废话',
    body: '不用隆重地写长祝福，一句「今天冷，你吃晚饭了吗」就已经很暖。',
    tone: 'blue',
  },
  {
    id: 4,
    code: 'NO.04',
    category: '圣诞盲盒',
    title: '挑一颗红苹果给自己',
    body: '挑个又圆又亮的那颗，不用管寓意，单纯吃一口清脆的冬天。',
    tone: 'crimson',
  },
  {
    id: 5,
    code: 'NO.05',
    category: '暖心一句',
    title: '允许今晚不自律',
    body: '晚睡一小时、多吃一块蛋糕、少看一眼待办清单，今晚全都合规。',
    tone: 'pine',
  },
  {
    id: 6,
    code: 'NO.06',
    category: '今晚仪式',
    title: '早点回家听首歌',
    body: '挑一首老得刚刚好的圣诞爵士，把客厅的顶灯关掉，只留一盏小台灯。',
    tone: 'gold',
  },
  {
    id: 7,
    code: 'NO.07',
    category: '冬日好运',
    title: '明天会遇到暖太阳',
    body: '风也许还是凉的，但午后窗台会落下一小块刚好的晒背阳光。',
    tone: 'gold',
  },
  {
    id: 8,
    code: 'NO.08',
    category: '暖心一句',
    title: '你已经撑过一整年了',
    body: '那些当时觉得很难的日子，回头看都已经被你稳稳地走过来了。',
    tone: 'pine',
  },
  {
    id: 9,
    code: 'NO.09',
    category: '圣诞盲盒',
    title: '拍一张今晚的灯',
    body: '不管是路边小店的霓虹，还是窗边的暖黄灯泡，存进相册留个念想。',
    tone: 'blue',
  },
  {
    id: 10,
    code: 'NO.10',
    category: '冬日好运',
    title: '会有件小事顺到你',
    body: '也许是绿灯一路到底，也许是排队刚好剩最后一份你想吃的。',
    tone: 'pine',
  },
  {
    id: 11,
    code: 'NO.11',
    category: '今晚仪式',
    title: '把外套抖一抖',
    body: '抖掉今年的忙碌和一点点灰尘，明天轻装走进新的一页。',
    tone: 'blue',
  },
  {
    id: 12,
    code: 'NO.12',
    category: '暖心一句',
    title: '不必总做最懂事的人',
    body: '平安夜许愿可以自私一点，先祝自己睡得好、吃得香、心里亮堂。',
    tone: 'crimson',
  },
  {
    id: 13,
    code: 'NO.13',
    category: '圣诞盲盒',
    title: '重看一部老电影',
    body: '选那种早就知道结局的片子，安心窝在被子里不用动脑筋。',
    tone: 'blue',
  },
  {
    id: 14,
    code: 'NO.14',
    category: '冬日好运',
    title: '久未联系的好消息',
    body: '某条迟到的回复，或者某个惦记的安排，正在悄悄往你这边走。',
    tone: 'gold',
  },
  {
    id: 15,
    code: 'NO.15',
    category: '今晚仪式',
    title: '写下今年最满意的一件事',
    body: '哪怕只是坚持了一周早睡，或者学会了一道新菜，也值得写进纸里。',
    tone: 'pine',
  },
  {
    id: 16,
    code: 'NO.16',
    category: '暖心一句',
    title: '慢下来也不算掉队',
    body: '冬天本来就是松树蓄力的季节，安静生长同样很了不起。',
    tone: 'pine',
  },
  {
    id: 17,
    code: 'NO.17',
    category: '圣诞盲盒',
    title: '去吃一顿热乎乎的',
    body: '拉面、砂锅、寿喜烧都好，让冒着白气的那一口把胃填得踏实。',
    tone: 'crimson',
  },
  {
    id: 18,
    code: 'NO.18',
    category: '冬日好运',
    title: '灵感会在散步时出现',
    body: '绕着楼下慢慢走十五分钟，卡住的想法说不定会自己解开。',
    tone: 'blue',
  },
  {
    id: 19,
    code: 'NO.19',
    category: '今晚仪式',
    title: '换一套柔软的睡衣',
    body: '把所有勒紧的衣服和情绪都脱掉，钻进晒过的被窝里。',
    tone: 'gold',
  },
  {
    id: 20,
    code: 'NO.20',
    category: '暖心一句',
    title: '有人在默默欣赏你',
    body: '只是大多数人不擅长说出口，你认真生活的样子一直都有被看见。',
    tone: 'gold',
  },
  {
    id: 21,
    code: 'NO.21',
    category: '圣诞盲盒',
    title: '给手机充好电放远点',
    body: '留三十分钟给自己，不刷信息流，只听窗外的风和自己的呼吸。',
    tone: 'blue',
  },
  {
    id: 22,
    code: 'NO.22',
    category: '冬日好运',
    title: '钱包和心情都会回暖',
    body: '年底那点紧绷正在慢慢松开，新的机会会在开春前露个头。',
    tone: 'crimson',
  },
  {
    id: 23,
    code: 'NO.23',
    category: '今晚仪式',
    title: '泡个滚烫的热水脚',
    body: '从脚底一路暖到眉心，今晚的梦都会变得特别安稳。',
    tone: 'crimson',
  },
  {
    id: 24,
    code: 'NO.24',
    category: '暖心一句',
    title: '别苛责今天的自己',
    body: '即使什么都没做完也没关系，能在年末保住好胃口就是胜利。',
    tone: 'pine',
  },
  {
    id: 25,
    code: 'NO.25',
    category: '圣诞盲盒',
    title: '给自己买份小礼物',
    body: '一支好写的笔、一双厚袜子，价格不用贵，重点是「我想疼一下自己」。',
    tone: 'gold',
  },
  {
    id: 26,
    code: 'NO.26',
    category: '冬日好运',
    title: '会睡一个完整的好觉',
    body: '没有半夜惊醒，也没有乱七八糟的梦，一睁眼就是清醒的早晨。',
    tone: 'blue',
  },
  {
    id: 27,
    code: 'NO.27',
    category: '今晚仪式',
    title: '清掉三张没用的截图',
    body: '给相册和脑袋都腾出一点小空位，好装下接下来的新风景。',
    tone: 'pine',
  },
  {
    id: 28,
    code: 'NO.28',
    category: '暖心一句',
    title: '遗憾也有温柔的边角',
    body: '没能实现的打算，说不定是在替更合适你的那一件事留位置。',
    tone: 'blue',
  },
  {
    id: 29,
    code: 'NO.29',
    category: '圣诞盲盒',
    title: '听三首没听过的新歌',
    body: '点开随机推荐，给今晚的冬夜配一段属于你自己的背景音乐。',
    tone: 'crimson',
  },
  {
    id: 30,
    code: 'NO.30',
    category: '冬日好运',
    title: '意外的一句夸奖',
    body: '最近会有人真诚地谢谢你，或者注意到你一直做得很好的一处细节。',
    tone: 'gold',
  },
  {
    id: 31,
    code: 'NO.31',
    category: '今晚仪式',
    title: '对着星星眨一下眼',
    body: '把愿望压成最简单的一句话，剩下的交给时间和一点点运气。',
    tone: 'gold',
  },
  {
    id: 32,
    code: 'NO.32',
    category: '暖心一句',
    title: '明年的风会更好吹',
    body: '所有熬过的夜和攒下的力气，都会在合适的时候亮起来。',
    tone: 'pine',
  },
] as const

export function drawChristmasSlip(
  previousId: number | null,
  rng: () => number = Math.random,
): ChristmasSlip {
  const pool =
    previousId !== null && CHRISTMAS_SLIPS.length > 1
      ? CHRISTMAS_SLIPS.filter((slip) => slip.id !== previousId)
      : CHRISTMAS_SLIPS
  const raw = rng()
  const clamped = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0
  return pool[Math.floor(clamped * pool.length)]!
}
