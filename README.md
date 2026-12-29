<div align="center">

# PickOne · 选一个就好

基于 Taro 4.3 + Vue 3 的微信小程序 · 今天吃啥 &amp; 快速决策

[快速上手](#快速上手) · [功能模块与验收](#功能模块与验收清单) · [定位说明](./LOCATION.md)

<br />

<img alt="PickOne 架构图" src="./docs/architecture.svg" width="100%" />

<sub>单 AppID 集成 Eat What 与 Verdict 双原生底栏 · 后端对接 `https://api.vorkweb.cn`</sub>

</div>

<br />

## 核心特性

- **Eat What（今天吃啥）**：固定首 Tab，结合真机定位与餐馆推荐能力，详细定位配置见 [`LOCATION.md`](./LOCATION.md)。
- **Verdict（抛硬币 / 转盘做决定）**：支持硬币（正/反）与四扇区转盘模式，动画防重点击、切后台自动取消，问题与结果不持久化。
- **Jev 温和解读**：填写问题并在结果落定后异步请求 `/api/v1/jev/evaluate` 匹配温和解读，不阻塞动画也不影响随机结果。
- **本地彩蛋统计**：可选开启本地小程序存储记录各页签成功决策次数（不上传），下次冷启动自动优先展示使用更多的页签。

## 快速上手

```bash
pnpm install
pnpm dev
```

> 微信开发者工具直接导入本仓库根目录，编译目录为 `dist/`，域名校验保持开启。如需重新生成底栏图标，可执行 `python3 scripts/generate-pick-one-icons.py`。

## 功能模块与验收清单

<details>
<summary>常用脚本与上线前真机验收清单</summary>

<br />

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 启动小程序开发模式（编译产物输出至 `dist/`） |
| `pnpm test` | 运行单元测试 |
| `pnpm typecheck` | 运行 TypeScript 类型检查 |
| `pnpm build:weapp:release` | 构建微信小程序发布包（注入 `api.vorkweb.cn` 与 `image.vorkweb.cn`） |
| `pnpm assets:upload` | 将 `src/assets/hearth/` 下 13 张壁炉素材上传至 `vork-assets` `miniapp/pick-one/hearth/` |

### 壁炉分包静态资源（`vork-assets`）

- 壁炉页面默认优先从 `https://image.vorkweb.cn/miniapp/pick-one/hearth/<filename>` 加载，失败自动回退到本地分包 `/subpackages/hearth/assets/<filename>`（底栏图标始终保留本地）。
- 可通过环境变量覆盖或控制：
  - `TARO_APP_ASSETS_BASE_URL`：图床基地址（默认 `https://image.vorkweb.cn`，设为 `off` 或空字符串禁用远端拉取）；
  - `TARO_APP_HEARTH_REMOTE_ONLY=1`：构建时跳过本地壁炉图片拷贝以缩小分包体积（需确保已完成远端上传）。
- 一键上传（需要具备 `miniapp/` 或 `*` 写入权限的令牌）：
  ```bash
  VORK_ASSETS_TOKEN=<你的令牌> pnpm assets:upload
  ```
- **微信公众平台 & CDN 提醒**：
  - 将 `https://image.vorkweb.cn` 加入小程序后台 **`downloadFile` 合法域名**；
  - 若开启 EdgeOne 防盗链，请在 `/miniapp/*` 路径单独放行 `https://servicewechat.com/` Referer。

上线前真机验收核对：

1. 两个原生底部 Tab 切换与安全区适配正常；
2. 硬币正反终态与转盘指针落点一致；
3. 连续点击防重与动画中切后台取消逻辑正常；
4. Eat What 真机定位授权、餐馆推荐与 Jev 真实网络接口调用正常。

</details>

## 关联项目

- `vork-server` · `vork-assets`
