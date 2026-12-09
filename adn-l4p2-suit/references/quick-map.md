# 源码与样式精准定位表

改页面前直接按本表定位到目标文件，避免在 `src/` 下盲目全量检索。搜索时一律跳过 `assets/map-data/`、`assets/library/`、`data/`、`src/business-config.js` 和 `index.page.html`。

## 1. 常用脚本（优先于直接读改 JSON）

| 任务 | 直接执行命令 |
| --- | --- |
| 查配置摘要 / 事件列表 / 能力与对象 | `node scripts/inspect-config.cjs [config.json]` |
| 只看单个事件配置、详情与关联任务 | `node scripts/inspect-config.cjs [config.json] --event <id>` |
| 只看单个顶层配置字段 | `node scripts/inspect-config.cjs [config.json] --section <key>` |
| 改主题、模式、首页卡、标题等常规字段 | `node scripts/patch-config.cjs --set appearance.theme=dark` |
| 新增或更新单个事件 Case（含校验） | `node scripts/upsert-case.cjs --case <case.json> [--target source\|demo]` |
| 构建与校验 | `node scripts/build.cjs` · `node scripts/validate-config.cjs` · `node scripts/ict-check.cjs` |

## 2. 首页与公共壳层定位（`assets/starter/`）

| 页面模块 | JSX / JS 源码 | CSS 样式 | 浅色 / 专项覆写 |
| --- | --- | --- | --- |
| 入口与页面切换壳 | `app.jsx` · `src/context.jsx` | `src/views/stage/index.css` · `desktop.css` · `typography.css` | `src/standalone.css` |
| 顶部导航栏 | `src/views/top-bar/index.jsx` | `src/views/top-bar/index.css` · `shell.css` | `src/views/cockpit/light-theme.css` |
| 左侧智慧边栏 | `src/views/left-rail/index.jsx` · `navigation-icons.js` | `src/views/left-rail/index.css` | `src/views/cockpit/light-theme.css` |
| 首页中台（摘要 / 任务卡 / 待关注） | `src/components/network-agent-dashboard/index.jsx` | `src/components/network-agent-dashboard/index.css` | `src/views/cockpit/light-theme.css` |
| 「更多」事件抽屉与表格 | `src/components/skill-execution-drawer/index.jsx` · `src/components/data-table/index.jsx` | `src/components/skill-execution-drawer/index.css` · `data-table/index.css` | — |
| 首页底部紧凑输入 / 原地展开 | `src/components/chat-composer/index.jsx` · `src/agent-panel.jsx` | `src/components/chat-composer/index.css` | `src/views/lui-panel/design.css` |
| 智慧沙盘（地图容器 / 缩放 / 空白取消） | `src/views/cockpit/index.jsx` · `use-map-navigation.js` · `use-home-blank-dismiss.js` | `src/views/cockpit/index.css` · `responsive.css` · `event-map-glow.css` | `src/views/cockpit/light-theme.css` |
| 地图站点、连线与气泡 | `src/components/map-network-overlay/index.jsx` · `map-vector-layers.js` · `tip-layout.js` | `src/components/map-network-overlay/index.css` · `site-task-tip/index.css` | 矢量源位于 `assets/map-data/`（只读） |
| 整体成效浮层与迷你图表 | `src/components/effectiveness-metrics/index.jsx` · `charts.jsx` · `chart-model.js` | `src/components/effectiveness-metrics/index.css` | — |

## 3. 事件详情、LUI 与画布定位

| 页面模块 | JSX / JS 源码 | CSS 样式 |
| --- | --- | --- |
| 事件详情 / 命令请求 / 作者演示路由 | `src/event-detail.jsx` · `src/request-detail.jsx` · `src/demo-event-detail.jsx` | `src/event-detail.css` · `src/command-detail.css` · `src/demo-event-detail.css` |
| 详情工作区与全景画布 | `src/event-framework/event-workspace.jsx` · `workspace.jsx` · `intent-process.jsx` | `src/event-framework/framework.css` · `intent-process.css` · `theme.css` · `tokens.css` |
| 左侧 LUI 面板、气泡、步骤与产物胶囊 | `src/event-framework/lui-panel.jsx` · `conversation.jsx` · `artifact-tags.jsx` · `result-card.jsx` | `src/views/lui-panel/index.css` · `design.css` · `src/event-framework/result-card.css` |
| 详情输入框与指令模板 | `src/event-framework/composer.jsx` · `command-templates.js` | `src/event-framework/command-templates.css` |
| Aico 引导页（欢迎页） | `src/event-framework/welcome.jsx` · `src/views/lui-panel/welcome.jsx` | `src/event-framework/welcome.css` · `src/views/lui-panel/welcome.css` |
| 数据口径与外部适配器 | `src/home-scope.js` · `src/model.js` · `src/event-experience.js` · `src/command-experience.js` · `src/adapters.js` | — |

## 4. Token 与主题文件

- **组件 Token 注册表**：`assets/style/adn-tokens.json`（构建时由 `scripts/ict-check.cjs` 自动同步进 `assets/style/theme.css`）
- **ICT 五层基础样式**：`assets/style/base.css` → `light.css` → `theme.css` → `dark.css` → `ant.css`

## 5. 双轨形态与常见样式避坑

- **目标态 vs 落地版**：默认目标态，URL 传 `?lui=landed` 切落地版（由 `src/lib/preview-search.js` 控制）。目标态输入框及指令状态栏覆写统一写在 `src/event-framework/theme.css` 的 `[data-composer-style="target"]` 下，严禁直接改 `framework.css` 公共 padding 误伤落地版。
- **`ant.css` 三层权重覆盖**：`assets/style/ant.css` 对 `.ant-dropdown .ant-dropdown-menu .ant-dropdown-menu-item` 使用三层选择器；定制下拉菜单需用 `.<custom-cls>.ant-dropdown .ant-dropdown-menu ...` 提权，选中文字绑定 `var(--color-text-on)`、底色绑定 `var(--color-select)`。
- **基础轨 `::before` 冲突**：`src/views/stage/index.css` 含 `.rail .active:before { width: 2px }`，调整 `src/views/left-rail/index.css` 选中块拉伸时必须保留 `width: auto; height: auto` 覆盖。
