# PickOne · 选一个就好

基于 **Taro 4.3 + Vue 3** 构建的微信小程序，同一个 AppID 下包含「今天吃啥（Eat What）」与「Verdict（硬币/转盘决定）」两个原生底部菜单，后端接口复用 **`vork-server`**（`https://api.vorkweb.cn`）。

- **AppID**：`wx3569cf7291deb33f`（见 [`project.config.json`](./project.config.json)）
- **运行要求**：微信开发者工具 + pnpm `10.33.3`

## 核心功能

- **今天吃啥（Eat What）**：固定为首个 Tab，保留定位与餐馆推荐逻辑；位置配置与真机检查详见 [`LOCATION.md`](./LOCATION.md)。
- **Verdict（硬币 / 转盘）**：输入问题并选择硬币或转盘模式。硬币正面为 `1`、反面为 `0`（「我选」仅表达期待，不影响随机结果）；转盘为固定双色四扇区、指针旋转减速落定。动画中防重复抽取，切后台取消未完成结果（已移除重力感应，仅按钮触发）。
- **Jev 结构化解读**：填写问题且结果落定后，异步调用 `/api/v1/jev/evaluate`（复用服务端 Key，前端不保存 Key）从四句本地文案中选择一句温和解读，不改变随机结果、不阻塞动画；再次抽取、改写问题、切换模式/支持面或隐藏页面会忽略旧响应。
- **本地彩蛋统计**：两页彩蛋图标可开启本地统计设置（默认关闭），仅记录成功的决定/抽取次数到本地存储，不上传；下次冷启动优先展示次数更多的页签，平局或关闭时展示「今天吃啥」。

## 架构与目录结构

![PickOne 架构图](./docs/architecture.svg)

```text
pick-one/
├── config/                 # Taro 构建配置
├── docs/architecture.svg   # 项目架构图
├── scripts/                # 辅助脚本（如底栏图标生成 generate-pick-one-icons.py）
├── src/
│   ├── assets/             # 静态资源与图标
│   ├── components/         # 通用组件
│   ├── composables/        # 组合式函数
│   ├── lib/api.ts          # 后端请求封装（对接 api.vorkweb.cn）
│   ├── pages/              # Eat What 与 Verdict 页面
│   ├── shared/             # 内联的通用类型与纯函数
│   ├── app.config.ts       # 小程序页面与 TabBar 配置
│   └── app.ts              # 应用入口
├── LOCATION.md             # 定位权限与真机检查说明
└── project.config.json     # 微信开发者工具配置（miniprogramRoot: dist/）
```

> 底栏本地图标可用 `python3 scripts/generate-pick-one-icons.py` 重新生成。

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置接口地址

- 正式构建通过脚本内置 `TARO_APP_API_BASE_URL=https://api.vorkweb.cn`，前端不存储任何服务端 API Key。

### 3. 启动开发编译

```bash
pnpm dev
```

### 4. 导入微信开发者工具

打开微信开发者工具，导入本仓库根目录（`miniprogramRoot` 已配置为 `dist/`），保持域名校验开启（`urlCheck: true`）。

## 常用脚本与测试

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` / `pnpm dev:weapp` | 以开发模式监听编译微信小程序（输出 `dist/`） |
| `pnpm build` / `pnpm build:weapp` | 生产模式编译微信小程序 |
| `pnpm build:weapp:release` | 指定 `TARO_APP_API_BASE_URL=https://api.vorkweb.cn` 执行正式发布编译 |
| `pnpm typecheck` | 运行 `vue-tsc --noEmit` 类型检查 |
| `pnpm test` | 运行 Vitest 单元测试 |

## 构建与提审发布

1. 运行 `pnpm test && pnpm typecheck && pnpm build:weapp:release`。
2. 编译与模拟测试不代表微信真机验收，上传提审前需在真机确认：
   - 两个 Tab 切换、硬币正反终态、转盘指针与结果一致性；
   - 重复点击防护、动画中切后台取消逻辑、安全区适配；
   - Eat What 定位授权与推荐接口、Verdict 在填写问题时的 Jev 真实网络解读。

## 关联项目

- `vork-server`：承载 `eat-what` 后端模块与 `/api/v1/jev/evaluate` 代理接口
