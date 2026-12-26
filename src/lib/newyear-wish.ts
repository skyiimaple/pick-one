export type WishDirection = 'all' | 'wealth' | 'freedom' | 'passion' | 'encounter'

export interface WishDirectionOption {
  key: WishDirection
  label: string
}

export interface NewYearWishSlip {
  id: number
  code: string
  keyword: string
  pinyin: string
  title: string
  motto: string
  microAction: string
  luckyColor: string
  luckyColorHex: string
  direction: Exclude<WishDirection, 'all'>
  tone: 'gold' | 'crimson' | 'jade'
}

export interface SavedNewYearWish {
  slipId: number
  personalNote: string
  updatedAt: string
}

export interface WishStorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const NEWYEAR_WISH_STORAGE_KEY = 'pickone_newyear_wish_2027_v1'

export const WISH_DIRECTIONS: readonly WishDirectionOption[] = [
  { key: 'all', label: '交给命运' },
  { key: 'wealth', label: '搞钱进财' },
  { key: 'freedom', label: '松弛自在' },
  { key: 'passion', label: '热爱发光' },
  { key: 'encounter', label: '温柔相遇' },
]

export const NEWYEAR_WISH_SLIPS: readonly NewYearWishSlip[] = [
  // wealth (5)
  {
    id: 1,
    code: 'NY27-01',
    keyword: '丰',
    pinyin: 'FĒNG',
    title: '仓廪充盈，收支从容',
    motto: '好机会常常长在长期打磨的手艺里，今年每一次认真投入都会算数。',
    microAction: '一月整理一次固定开支，把最值的一笔留给自己。',
    luckyColor: '流金',
    luckyColorHex: '#f0c76e',
    direction: 'wealth',
    tone: 'gold',
  },
  {
    id: 2,
    code: 'NY27-02',
    keyword: '旺',
    pinyin: 'WÀNG',
    title: '正偏皆稳，财路渐宽',
    motto: '不必急着押注一夜爆发，复利会温柔地偏爱守住节奏的人。',
    microAction: '写下 3 件能持续带来回报的小技能，挑 1 件深耕一季度。',
    luckyColor: '绯红',
    luckyColorHex: '#d94b57',
    direction: 'wealth',
    tone: 'crimson',
  },
  {
    id: 3,
    code: 'NY27-03',
    keyword: '稳',
    pinyin: 'WĚN',
    title: '心有余粮，遇事不慌',
    motto: '真正的底气不是数字有多惊人，而是想说“不”的时候可以轻松说出口。',
    microAction: '新建一个“安心储蓄袋”，每月先存一小笔再花。',
    luckyColor: '松石绿',
    luckyColorHex: '#3fa796',
    direction: 'wealth',
    tone: 'jade',
  },
  {
    id: 4,
    code: 'NY27-04',
    keyword: '盈',
    pinyin: 'YÍNG',
    title: '价值被看见，报价更自信',
    motto: '别再顺手打折自己的时间，认真做好事的人理应获得体面的回响。',
    microAction: '记录本周完成的一件亮眼小事，留作年底复盘筹码。',
    luckyColor: '琥珀金',
    luckyColorHex: '#e3a857',
    direction: 'wealth',
    tone: 'gold',
  },
  {
    id: 5,
    code: 'NY27-05',
    keyword: '达',
    pinyin: 'DÁ',
    title: '思路通透，事半功倍',
    motto: '少纠结无意义的比较，把精力投向离结果最近的那一步。',
    microAction: '删掉一个消耗你注意力的购物或信息流订阅。',
    luckyColor: '赤金',
    luckyColorHex: '#c8553d',
    direction: 'wealth',
    tone: 'crimson',
  },
  // freedom (5)
  {
    id: 6,
    code: 'NY27-06',
    keyword: '旷',
    pinyin: 'KUÀNG',
    title: '心有山海，不被琐事困住',
    motto: '允许计划有一点留白，最舒服的风景往往不在严丝合缝的日程表上。',
    microAction: '这周末留出半天不看工作消息，去晒晒太阳发发呆。',
    luckyColor: '天青',
    luckyColorHex: '#5ea8a7',
    direction: 'freedom',
    tone: 'jade',
  },
  {
    id: 7,
    code: 'NY27-07',
    keyword: '松',
    pinyin: 'SŌNG',
    title: '放下紧绷，轻装前行',
    motto: '不必每件事都考 100 分，先完成、睡个好觉，明天的你会感谢今天。',
    microAction: '今晚提前 30 分钟放下手机，好好洗个热水澡。',
    luckyColor: '香槟金',
    luckyColorHex: '#e8cfa0',
    direction: 'freedom',
    tone: 'gold',
  },
  {
    id: 8,
    code: 'NY27-08',
    keyword: '澄',
    pinyin: 'CHÉNG',
    title: '杂念散去，耳目一新',
    motto: '很多焦虑只是信息太挤，关掉噪音后答案会自己浮上来。',
    microAction: '清理相册或桌面，腾出一块让人心情变好的空白。',
    luckyColor: '青釉',
    luckyColorHex: '#4f9d92',
    direction: 'freedom',
    tone: 'jade',
  },
  {
    id: 9,
    code: 'NY27-09',
    keyword: '安',
    pinyin: 'ĀN',
    title: '三餐温热，睡得踏实',
    motto: '平安喜乐听起来很普通，却是成年人最顶级的奢侈品。',
    microAction: '明天给自己认真吃一顿热乎乎的早饭。',
    luckyColor: '暖朱',
    luckyColorHex: '#d46a6a',
    direction: 'freedom',
    tone: 'crimson',
  },
  {
    id: 10,
    code: 'NY27-10',
    keyword: '野',
    pinyin: 'YĚ',
    title: '打破惯性，长出新的自由',
    motto: '偶尔走一条没走过的下班路，生活就会给你一点意外的回礼。',
    microAction: '选一个附近没去过的公园或街区，独自散步 40 分钟。',
    luckyColor: '苍金',
    luckyColorHex: '#d8b467',
    direction: 'freedom',
    tone: 'gold',
  },
  // passion (5)
  {
    id: 11,
    code: 'NY27-11',
    keyword: '燃',
    pinyin: 'RÁN',
    title: '重拾好奇，眼里有光',
    motto: '你不需要一下子改变世界，只需要把那件一直想做的事开个头。',
    microAction: '把“等有空再做”的事拆成今天 15 分钟能开始的一小步。',
    luckyColor: '丹红',
    luckyColorHex: '#df3f4e',
    direction: 'passion',
    tone: 'crimson',
  },
  {
    id: 12,
    code: 'NY27-12',
    keyword: '明',
    pinyin: 'MÍNG',
    title: '方向清晰，落子无悔',
    motto: '灵感最爱拜访正在动手的人，先跑起来再调整航向。',
    microAction: '写下今年最想完成的一个作品或里程碑，贴在显眼处。',
    luckyColor: '耀金',
    luckyColorHex: '#f4ce72',
    direction: 'passion',
    tone: 'gold',
  },
  {
    id: 13,
    code: 'NY27-13',
    keyword: '跃',
    pinyin: 'YUÈ',
    title: '跨出半步，别有洞天',
    motto: '以前觉得很难的门槛，回过头看往往只是还没习惯的第一周。',
    microAction: '主动报名或预约一个你一直观望的新体验。',
    luckyColor: '翡翠',
    luckyColorHex: '#3ba17f',
    direction: 'passion',
    tone: 'jade',
  },
  {
    id: 14,
    code: 'NY27-14',
    keyword: '启',
    pinyin: 'QǏ',
    title: '序章翻开，万象更新',
    motto: '过去走过的弯路都没有白费，它们正默默托起你今年的新开始。',
    microAction: '新建一份“2027 灵感备忘录”，记下第一条闪光的想法。',
    luckyColor: '绛红',
    luckyColorHex: '#b9384a',
    direction: 'passion',
    tone: 'crimson',
  },
  {
    id: 15,
    code: 'NY27-15',
    keyword: '笃',
    pinyin: 'DǓ',
    title: '沉下心气，自有回响',
    motto: '与其同时追十只兔子，不如耐心守住你最喜欢的那一棵树。',
    microAction: '给自己设定一个连续 7 天、每天 20 分钟的小坚持。',
    luckyColor: '鎏金',
    luckyColorHex: '#e2b85f',
    direction: 'passion',
    tone: 'gold',
  },
  // encounter (5)
  {
    id: 16,
    code: 'NY27-16',
    keyword: '逢',
    pinyin: 'FÉNG',
    title: '久别重逢，新知如故',
    motto: '同频的人不用刻意讨好，只要你好好站在自己的光里，彼此就能认出。',
    microAction: '给一位很久没联系的老朋友发一句真诚的“新年快乐”。',
    luckyColor: '胭脂',
    luckyColorHex: '#dc6073',
    direction: 'encounter',
    tone: 'crimson',
  },
  {
    id: 17,
    code: 'NY27-17',
    keyword: '暖',
    pinyin: 'NUǍN',
    title: '被稳稳偏爱，也温柔待人',
    motto: '一句具体的夸奖和及时的拥抱，足以抵消冬天里一半的冷风。',
    microAction: '今天认真夸一次身边的人，或给自己点一份热饮。',
    luckyColor: '暖金',
    luckyColorHex: '#f1c97a',
    direction: 'encounter',
    tone: 'gold',
  },
  {
    id: 18,
    code: 'NY27-18',
    keyword: '晴',
    pinyin: 'QÍNG',
    title: '云散风轻，笑意常在',
    motto: '好的关系像晴天的窗台，待在一起不用费力也能感到舒服。',
    microAction: '约一次不赶时间的散步、咖啡或晚饭。',
    luckyColor: '碧玉',
    luckyColorHex: '#4da697',
    direction: 'encounter',
    tone: 'jade',
  },
  {
    id: 19,
    code: 'NY27-19',
    keyword: '和',
    pinyin: 'HÉ',
    title: '与己和解，与世界温柔相处',
    motto: '不必和过去较劲，这一年先成为自己最可靠的朋友。',
    microAction: '原谅自己去年一件没做好的小事，正式翻篇。',
    luckyColor: '米金',
    luckyColorHex: '#e6cfa3',
    direction: 'encounter',
    tone: 'gold',
  },
  {
    id: 20,
    code: 'NY27-20',
    keyword: '悦',
    pinyin: 'YUÈ',
    title: '常有小欢喜，常遇有心人',
    motto: '保持对日常的敏感，快乐就会在转角、晚风和一顿好饭里等你。',
    microAction: '今晚睡前记下一件今天让你嘴角上扬的小事。',
    luckyColor: '海棠红',
    luckyColorHex: '#d8576b',
    direction: 'encounter',
    tone: 'crimson',
  },
]

export function getNewYearWishById(id: number): NewYearWishSlip | null {
  return NEWYEAR_WISH_SLIPS.find((item) => item.id === id) ?? null
}

export function drawNewYearWish(
  direction: WishDirection,
  lastId: number | null,
  rng: () => number = Math.random,
): NewYearWishSlip {
  const scoped =
    direction === 'all'
      ? NEWYEAR_WISH_SLIPS
      : NEWYEAR_WISH_SLIPS.filter((item) => item.direction === direction)
  const pool = lastId === null ? scoped : scoped.filter((item) => item.id !== lastId)
  const candidates = pool.length > 0 ? pool : scoped.length > 0 ? scoped : NEWYEAR_WISH_SLIPS
  const idx = Math.floor(rng() * candidates.length) % candidates.length
  return candidates[idx]!
}

export function loadSavedNewYearWish(storage: Pick<WishStorageLike, 'getItem'>): SavedNewYearWish | null {
  try {
    const raw = storage.getItem(NEWYEAR_WISH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SavedNewYearWish>
    if (typeof parsed.slipId !== 'number' || !getNewYearWishById(parsed.slipId)) return null
    return {
      slipId: parsed.slipId,
      personalNote: typeof parsed.personalNote === 'string' ? parsed.personalNote.slice(0, 60) : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    }
  } catch {
    return null
  }
}

export function saveNewYearWish(
  storage: Pick<WishStorageLike, 'setItem'>,
  data: SavedNewYearWish,
): void {
  try {
    storage.setItem(
      NEWYEAR_WISH_STORAGE_KEY,
      JSON.stringify({
        slipId: data.slipId,
        personalNote: data.personalNote.trim().slice(0, 60),
        updatedAt: data.updatedAt,
      }),
    )
  } catch {
    /* Best-effort persistence. */
  }
}
