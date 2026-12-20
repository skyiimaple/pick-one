/** Match only user-mentioned places, never the search address by default. */
const REGIONS = [
  { place: /广西|桂林|柳州|南宁/, food: /螺蛳|桂林米粉|老友粉|南宁|广西/ },
  { place: /广东|广州|广府/, food: /粤菜|粤式|广式|肠粉|烧腊|叉烧|云吞|煲仔|茶餐|艇仔粥/ },
  { place: /潮汕|潮州|汕头|揭阳/, food: /潮汕|潮州|粿条|牛肉火锅|牛肉丸|卤鹅|蚝烙/ },
  { place: /顺德|佛山/, food: /顺德|双皮奶|煲仔|粤菜/ },
  { place: /四川|成都|川渝/, food: /川菜|四川|川味|担担面|钵钵鸡|串串|麻婆|回锅肉|冒菜/ },
  { place: /重庆|山城/, food: /重庆|小面|酸辣粉|火锅|烤鱼/ },
  { place: /湖南|长沙|湘西/, food: /湘菜|湖南|长沙|剁椒|小炒肉|臭豆腐|常德米粉/ },
  { place: /陕西|西安/, food: /陕西|西安|肉夹馍|凉皮|羊肉泡馍|油泼面|臊子面|biang/i },
  { place: /甘肃|兰州/, food: /兰州|牛肉面|甘肃/ },
  { place: /云南|昆明/, food: /云南|过桥米线|昆明|菌菇|汽锅鸡/ },
  { place: /贵州|贵阳/, food: /贵州|贵阳|酸汤|肠旺面|丝娃娃/ },
  { place: /福建|福州|厦门|泉州/, food: /福建|福州|沙茶面|面线糊|扁肉|沙县|海蛎煎/ },
  { place: /新疆|乌鲁木齐/, food: /新疆|大盘鸡|拉条子|馕|手抓饭|烤羊肉/ },
  { place: /东北|沈阳|哈尔滨|吉林/, food: /东北|锅包肉|铁锅炖|酸菜白肉|饺子|冷面/ },
  { place: /北京/, food: /北京|烤鸭|炸酱面|卤煮|涮羊肉/ },
  { place: /上海|江浙|苏州|杭州/, food: /本帮|上海|生煎|小笼|葱油拌面|苏帮|杭帮|浙菜/ },
  { place: /河南|郑州/, food: /河南|烩面|胡辣汤/ },
  { place: /湖北|武汉/, food: /湖北|武汉|热干面|豆皮|莲藕排骨/ },
  { place: /江西|南昌/, food: /江西|南昌|拌粉|瓦罐汤/ },
] as const

export function regionalScore(place: { name: string; type: string }, mood: string): number {
  const positive = mood.replace(/(?:不想吃|不吃|不要|别吃)[^，。,、；;\s]{1,12}/g, '')
  const regions = REGIONS.filter((region) => region.place.test(positive))
  return regions.some((region) => region.food.test(`${place.name}${place.type}`)) ? 2.2 : 0
}

/** A mild default reduction: exp(-0.55) is about 58% of equal candidates. */
export function chainAdjustment(name: string): number {
  return /沙县|肯德基|\bkfc\b/i.test(name) ? -0.55 : 0
}
