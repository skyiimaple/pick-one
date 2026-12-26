# 小程序远程皮肤与彩蛋配置接口规范（vork-server & admin 对接）

为方便后续接入多个小程序，统一增加 `miniapp` 命名空间：

- **小程序端只读接口**：`GET /api/v1/miniapp/:appKey/config`
  - PickOne 固定路径：**`GET /api/v1/miniapp/pick-one/config`**
- **Admin 管理端接口**（需要 `miniapp:manage` 权限）：
  - `GET /api/v1/admin/miniapp`（列出所有已注册小程序及当前生效皮肤摘要）
  - `GET /api/v1/admin/miniapp/:appKey/config`（读取配置、默认值与目录元数据）
  - `PUT /api/v1/admin/miniapp/:appKey/config`（保存配置，请求体与公开 `data` 结构一致）
  - `POST /api/v1/admin/miniapp/:appKey/config/reset`（恢复为内置默认配置）

### 数据库迁移（@vork-stack/api）

```bash
DATABASE_URL=... CONFIRM_MINIAPP_CONFIG_MIGRATION=yes pnpm --filter @vork-stack/api exec tsx src/database/miniapp-config-migrate.ts
```

返回结构沿用现有统一信封格式：

```json
{
  "success": true,
  "message": "ok",
  "data": { ... }
}
```

## 1. `data` 字段说明

| 字段 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| `defaultSkin` | `'default' \| 'winter-snow' \| 'new-year'` | 是 | 当没有任何皮肤命中定时规则时的默认皮肤 |
| `forceSkin` | `'default' \| 'winter-snow' \| 'new-year' \| null` | 否 | 强制覆盖皮肤（便于灰度测试或临时上线活动），为 `null` 时按定时规则生效 |
| `skins` | `SkinConfig[]` | 是 | 各皮肤配置列表 |

### `SkinConfig`

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `id` | `'default' \| 'winter-snow' \| 'new-year'` | 皮肤 ID |
| `schedule` | `SkinSchedule \| null` | 生效时间窗口；`null` 表示不参与定时触发 |
| `pet` | `'zodiac' \| 'snowman' \| 'lantern'` | 右下角宠物形象：`zodiac` 为按**公历年份**自动计算的 12 生肖动态萌宠，`snowman` 为圣诞帽小雪人，`lantern` 为暖金守岁小灯笼 |
| `petYearOverride` | `number \| null` | 可选，测试用年份覆盖（如 `2024` 显示龙），正常传 `null` |
| `cards` | `string[]` | 该皮肤下主页上架的卡片 ID 列表及排序 |
| `easterEgg` | `EasterEggConfig \| null` | 该皮肤下绑定的彩蛋配置（固定由**点击右下角宠物**触发）；`null` 表示无彩蛋 |

### `SkinSchedule`

- **每年循环**（支持跨年窗口，如 `12-20` 至 `01-05`）：
  ```json
  { "mode": "annual", "start": "12-12", "end": "12-27" }
  ```
- **固定日期区间**（闭区间，按 `Asia/Shanghai` 判断）：
  ```json
  { "mode": "range", "start": "2026-12-10", "end": "2026-12-30" }
  ```

### `EasterEggConfig`

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `id` | `string` | 彩蛋唯一标识（客户端按 `pickone_egg_unlocked_<id>` 记录解锁状态） |
| `unlockCard` | `string` | 解锁后在主页追加显示的卡片 ID（例如 `"redgreen"`） |
| `triggerTaps` | `number` | 连续点击宠物的触发次数（默认 `3`，范围 `1–20`） |
| `windowMs` | `number` | 连续点击有效间隔毫秒数（默认 `2200`，范围 `600–10000`） |
| `hintText` | `string` | 未解锁时进入主页自动弹出的引导气泡（留空则不弹出） |
| `tapText` | `string` | 未解锁时单次点击的回应气泡 |
| `unlockText` | `string` | 解锁瞬间的庆祝气泡 |
| `unlockedTapText` | `string` | 已解锁后再次连点触发的气泡 |

## 2. 皮肤生效优先级

1. `forceSkin` 非空且在 `skins` 中存在 → 使用 `forceSkin`
2. 按 `skins` 顺序查找第一个 `schedule` 命中当前上海日期（`Asia/Shanghai`）的皮肤
3. 回退到 `defaultSkin`
4. 若上述均异常，兜底使用客户端内置 `default` 皮肤

## 3. PickOne 当前已注册卡片 ID

| ID | 名称 | 说明 |
| :--- | :--- | :--- |
| `eat` | 今天吃啥 | 日常决策卡片 |
| `verdict` | 抛硬币 | 日常决策卡片 |
| `christmas` | 圣诞树 | 3D 冬夜极光粒子圣诞树 |
| `redgreen` | 红配绿树 | 复古东北大花 × 霓虹迪斯科土酷圣诞树（通常作为 `easterEgg.unlockCard` 隐藏解锁） |
| `countdown` | 跨年翻页钟 | 全屏 / 横屏 3D 翻页倒计时、最后 10 秒聚焦倒数、零点烟花与模拟演示入口 |
| `newyear-wish` | 年度第一签 | 长按火漆印章 / 摇一摇拆启年度关键字签卡并支持保存烫金签图 |
| `newyear-bingo` | 新年九宫格 | 3×3 心愿 Bingo（锁格重摇、打卡连线、保存海报） |
| `time-capsule` | 时光船票 | 2026→2027 跨年纪念船票与可封存时光胶囊（通常作为元旦皮肤 `easterEgg.unlockCard` 隐藏解锁） |

> 客户端会忽略未知卡片 ID 并自动去重，后续新增卡片只需前端注册后即可在后台直接上架。

## 4. 默认推荐响应示例

```json
{
  "success": true,
  "message": "ok",
  "data": {
    "defaultSkin": "default",
    "forceSkin": null,
    "skins": [
      {
        "id": "default",
        "schedule": null,
        "pet": "zodiac",
        "petYearOverride": null,
        "cards": ["eat", "verdict"],
        "easterEgg": null
      },
      {
        "id": "winter-snow",
        "schedule": {
          "mode": "annual",
          "start": "12-12",
          "end": "12-27"
        },
        "pet": "snowman",
        "petYearOverride": null,
        "cards": ["christmas", "eat", "verdict"],
        "easterEgg": {
          "id": "redgreen-winter",
          "unlockCard": "redgreen",
          "triggerTaps": 3,
          "windowMs": 2200,
          "hintText": "连续点击有彩蛋哦",
          "tapText": "圣诞节快乐呀！",
          "unlockText": "彩蛋解锁！新卡片已出现 🎄🔥",
          "unlockedTapText": "彩蛋卡片已经亮出来啦，快点进去嗨！🎄"
        }
      },
      {
        "id": "new-year",
        "schedule": {
          "mode": "annual",
          "start": "12-28",
          "end": "01-05"
        },
        "pet": "lantern",
        "petYearOverride": null,
        "cards": ["countdown", "newyear-wish", "newyear-bingo", "eat", "verdict"],
        "easterEgg": {
          "id": "time-capsule-2027",
          "unlockCard": "time-capsule",
          "triggerTaps": 3,
          "windowMs": 2200,
          "hintText": "轻点 3 下小灯笼有纪念彩蛋",
          "tapText": "元旦快乐！",
          "unlockText": "时光船票已启封！快去写给 2027 年底的自己",
          "unlockedTapText": "你的 2026→2027 时光船票已就绪，去盖章吧！"
        }
      }
    ]
  }
}
```

## 5. 客户端容错与缓存

- 客户端首次打开立即使用**本地缓存**或**内置默认配置**渲染，避免白屏闪烁。
- 后台静默请求 `GET /api/v1/miniapp/pick-one/config`，成功后清洗字段并更新本地缓存；接口未部署或断网时静默回退，不弹出错误提示。
- 历史彩蛋 key `pickone_egg_redgreen_v1` 与 `easterEgg.unlockCard === 'redgreen'` 保持兼容。
