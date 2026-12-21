# SorutoNET

基于 [PRiSMKit](https://github.com/HakuroInc/PRiSMKit) 的 **Prismbox Catalog V3** 读取逻辑精简而来的舞萌 DX（maimai DX）收藏品、物品与乐曲查询网站。

- 框架：Next.js 16（App Router + Route Handlers）+ TypeScript + Tailwind CSS 4 + shadcn/ui
- 部署目标：Vercel（项目名 **SorutoNET**，包名 `sorutonet`）
- 数据源：`https://prism-catalog.naominet.cv/v3/`（可通过 `CATALOG_V3_BASE_URL` 覆盖）
- 分区：`sdgb`（国服）、`sdga`（国际服），页面右上角一键切换

## 功能

- **收藏品图鉴**：姓名框、称号、头像、旅行伙伴、搭档、背景六个 `collections.*` 模块；支持关键词搜索、分类筛选、排序与分页；称号按 `rareType` / `genre` 解析稀有度。
- **乐曲查询**：`music` + `aliases` + `charts` 三模块合并。支持曲名 / 社区别名 / 曲师 / musicId / songId 搜索（按 PRiSMKit 的相关度排序），按类型、难度、等级、定数区间、版本（谱面新增版本 / 乐曲首次版本）、分类筛选，并支持多种排序。
- **乐曲详情**：曲绘、试听音频、版本 / 分类 / 解锁信息、社区别名、各难度谱面的等级、定数、谱师、物量统计（TAP/HOLD/SLIDE/TOUCH/BREAK/TOTAL，含 Buddy 双人合计物量）、BPM 区间、时长与 `.ma2` 文件路径 / 内容哈希。
- **物品与资料**：地图（区域、跑图奖励、Bonus 曲、课题曲）、功能票、KALEIDXSCOPE（门 / 钥匙条件 / 组曲）、签到奖励、亲密度奖励、阶级表。
- **开放 API**：所有页面数据来自同一套 `/api/v1/*` Route Handler，统一 `{ ok, data }` 信封，带 CORS 与 CDN 缓存头，文档见 `/docs` 或 `/api/v1`。

## 从 PRiSMKit 精简出的 V3 查询逻辑

1. **清单与校验**：读取 `/v3/manifest.json` → 按分区取 `manifestPath` + `sha256` → 校验分区清单 → 读取模块（`path` + `sha256`）。所有路径限制为上游同源相对路径（拒绝绝对 URL、`//`、`..`、反斜杠）。模块路径为内容哈希地址，可在内存与 Next 数据缓存中长期复用；根清单 30s 内存 TTL + 60s 重新验证。
2. **收藏品（`collections.<folder>`）**：
   - 保持 `items` 原顺序，重复 id 只保留第一次出现；
   - 无 `detail` 的条目仍保留（仅无详情）；`extraDetails` 只给缺失 detail 的 id 补齐；
   - id 为 2 或 3 且名称含「随机」的条目是菜单项，列表默认过滤，`includePseudo=1` 可包含；
   - 图片按 `collectionPattern` 展开（缺省回退 `v3/media/<folder>/UI_<Class>_<id6>.webp`），称号无图；
   - 稀有度：把 `rareType` 与 `genre` 拼接大写后依次查找 `RAINBOW` / `GOLD` / `SILVER` / `BRONZE`。
3. **乐曲**：
   - `splitMusicId`：`>=100000` 为宴（songId = musicId），`10000–99999` 为 DX（songId = musicId - 10000），其余为标准；
   - 别名键按 songId 折叠（DX 的 10199 → 199），去重后挂到对应歌曲；
   - `charts` 模块为每首歌补充 `files` / `filesSha256` / `bpmMin` / `bpmMax` / `durationSec` / `combinedNotes` / `isBuddy`；
   - 搜索相关度：ID 精确(0) → 曲名/别名精确(1) → 曲名前缀(2) → 曲名包含(3) → 别名包含(4) → 曲师包含(5) → ID 前缀(6)；
   - 结构化筛选：类型 / 分类 / 乐曲版本为歌曲级条件；难度 / 等级 / 定数 / 谱面版本必须由**同一张谱面**同时满足；宴谱面不参与定数区间筛选；等级会规范化（`12+`、`12?` 等）。
4. **版本表**：按 `versions[].version` 升序，歌曲版本归入 `version <= song.version` 的最近一档。
5. **物品**：`maps` / `tickets` / `kaleidx` / `ref.loginBonus` / `ref.closeness` / `ref.class` 直接读取对应模块，图片路径统一解析为同源媒体池地址；地图详情用乐曲模块把 Bonus 曲 / 课题曲 / 奖励曲 id 解析成曲名。

更详细说明见站内 `/docs`。

## API 速览

| 端点 | 说明 |
| --- | --- |
| `GET /api/v1` | API 索引 |
| `GET /api/v1/regions` | 两区摘要与模块计数 |
| `GET /api/v1/manifest?region=sdgb` | V3 分区 manifest |
| `GET /api/v1/collections?region=sdgb&kind=plate&q=&genre=&sort=&page=1&pageSize=48` | 收藏品查询（也可用 `/api/v1/collections/{kind}`） |
| `GET /api/v1/collections/{kind}/{id}?region=sdgb` | 单个收藏品详情 |
| `GET /api/v1/music?region=sdgb&q=&type=&difficulty=&level=&minConstant=&maxConstant=&version=&versionScope=&genre=&sort=&page=&pageSize=` | 乐曲搜索 / 筛选 |
| `GET /api/v1/music/{musicId}?region=sdgb` | 乐曲详情 |
| `GET /api/v1/items?region=sdgb` | 物品计数汇总 |
| `GET /api/v1/items/maps` / `/api/v1/items/maps/{id}` | 地图列表 / 详情 |
| `GET /api/v1/items/tickets` | 功能票 |
| `GET /api/v1/items/kaleidx` / `/api/v1/items/kaleidx/{id}` | KALEIDXSCOPE 列表 / 单个门 |
| `GET /api/v1/items/ref/{loginBonus\|closeness\|class}` | 参考表 |

返回格式：

```json
{ "ok": true, "data": {}, "meta": {} }
```

```json
{ "ok": false, "error": { "code": "INVALID_KIND", "message": "未知的收藏品类型：nope" } }
```

## 本地开发

```bash
npm ci
npm run dev
# http://localhost:3000
```

```bash
npm run typecheck
npm run lint
npm run build
npm start
```

可选环境变量：

```bash
CATALOG_V3_BASE_URL=https://prism-catalog.naominet.cv
```

## 部署到 Vercel

1. 将仓库导入 Vercel，或使用 CLI：

```bash
npm i -g vercel
vercel link --project sorutonet
vercel --prod
```

2. 项目名 / 域名建议使用 **SorutoNET**（Vercel 项目标识为 `sorutonet`）。无需数据库、无需额外环境变量；Vercel 会自动识别 Next.js。
3. 所有数据页面均为动态渲染（`force-dynamic`），上游 V3 模块在函数实例内按内容哈希缓存，API 响应带 `s-maxage=300, stale-while-revalidate=600` 供 Vercel CDN 缓存。

## 目录结构

```
app/
  page.tsx                         首页
  collections/[kind]/page.tsx      收藏品列表
  collections/[kind]/[id]/page.tsx 收藏品详情
  music/page.tsx                   乐曲查询
  music/[id]/page.tsx              乐曲详情
  items/...                        地图 / 功能票 / KALEIDXSCOPE / 参考表
  docs/page.tsx                    API 文档
  api/v1/...                       Route Handlers
components/                        shadcn/ui 组件与站点组件
lib/catalog/                       V3 读取、解析、合并与查询逻辑
  upstream.ts                      清单 / 校验 / 缓存 / 媒体 URL
  collections.ts                   收藏品解析与查询
  music.ts                         乐曲合并、搜索与筛选
  items.ts                         地图 / 功能票 / KALEIDXSCOPE / 参考表
```

## 致谢

- 目录数据与生成器：[HakuroInc/prismbox-catalog](https://github.com/HakuroInc/prismbox-catalog)
- 查询逻辑来源：[HakuroInc/PRiSMKit](https://github.com/HakuroInc/PRiSMKit)

本项目为非官方粉丝项目，与 SEGA / maimai DX 官方无关。
