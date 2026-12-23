# 进阶使用与开发约束

新增业务场景时，优先通过配置和业务内容渲染接口接入。步骤结构、收展、滚动跟随、产物标签、画布联动及通用动效复用公共框架。设计稿主要用于补充业务内容和特征组件。接入多轮任务前读[详情接口](detail/integration.md#多轮执行)。

零外部依赖（仅需 Node.js 18+，无需 `npm install`），交付唯一 HTML 入口 `index.page.html`（Node 预编译 JSX + ICT Design Token + Ant Design 5.29.3）及同级资源目录，默认含完整源码。常规生成、配置修改、加 Case 与构建验证先走主入口，无需预先跳转其他文档。

## 快速入口的边界

- 新建用 `node scripts/run.cjs --out ../demo`，自动构建一次。支持六个原有 preset 名称，也支持“数通控制器合规检查”和“数通分析器故障定界”。分析器默认打开嘉定会话详情，外高桥 BGP 自动处置用 fault-management。光领域没有专用预置，请用自定义配置。
- `--serve` 在本机环回地址提供页面，30 分钟无请求后退出。已有服务时只构建并刷新。平台不支持后台服务时，在开发项目单独运行 `node scripts/preview.cjs` 并保持终端打开。
- 模板支持 compliance、fault-isolation、fault-management、configuration-create、baseline-mining。默认沿用同类任务的对象及项目最新时间，使用全新 ID，不复制处理结论。可用 `--object` 和 `--title` 明确对象和标题。模板仅供演示草稿，提交前核对状态、时间、范围和证据。模板文件已存在时换新文件名。
- 老项目缺少模板命令时使用 `node scripts/upsert-case.cjs --config ../demo/business.config.json --template compliance --out ../case.json`。按模块选择[业务配置](business-config.md)、[交互](interactions.md)、[公共规范](shared-spec.md)或[设计 Token](design-tokens.md)。

## 一、常用命令速查

```bash
# 1. 生成项目（必须输出到 Skill 目录外的新目录或空目录）
node "<skill-dir>/scripts/create-project.cjs" --out ./cockpit-demo
# 可选：--mode home|detail|linked（默认 linked）  --event <event-id>
#       --config "<skill-dir>/assets/examples/data-center-four-cards.config.json"（四卡/园区/算力）
#       --detail-preview source|demo  --detail-case original  --assets <custom-assets-dir>

# 预置场景与精简交付，可单独使用。--preset 与 --config 互斥
node "<skill-dir>/scripts/create-project.cjs" --out ./check-preview --preset configuration-check --delivery preview
# 数据中心：fault-management / configuration-check / configuration-create / baseline-mining / data-center-four
# 园区：experience-optimize。--mode detail 可直接进入单场景代表事件

# 2. 低 Token 查询配置（严禁全文读取 business.config.json 或 data/*.json）
node ./cockpit-demo/scripts/inspect-config.cjs                         # 紧凑摘要（~600 tok）
node ./cockpit-demo/scripts/inspect-config.cjs --event <event-id>      # 只看单个事件与详情
node ./cockpit-demo/scripts/inspect-config.cjs --section <key>         # 只看单个顶层字段

# 3. 常规字段修改与增量新增/更新 Case（自动合并静态分片并运行校验）
node ./cockpit-demo/scripts/patch-config.cjs --set appearance.theme=dark --set 'homeCardIds=["fault","inspection"]'
node ./cockpit-demo/scripts/upsert-case.cjs --case ./new-case.json [--target source|demo]

# 4. 构建 + ICT 规范校验 + 模拟 DOM 入口检查（一步输出 RESULT: OK）
node ./cockpit-demo/scripts/build.cjs

# 5. 本地预览与环境体检
node ./cockpit-demo/scripts/preview.cjs
node "<skill-dir>/scripts/doctor.cjs"
# 提示：老项目若尚未内置 inspect-config / patch-config / upsert-case / verify-build，可直接调用
#       "<skill-dir>/scripts/<脚本>.cjs" 并传入目标项目或配置文件路径；若 node 不在 PATH，使用本机 node 绝对路径。
```

保留同级 assets/，通过本地 HTTP 服务打开，避免 `file://` 下相对路径的 SVG 遮罩图标无法加载。

## 二、低 Token 与修改红线（MANDATORY）

1. **禁止全文通读配置或静态分片**：查看/修改配置一律优先使用 `inspect-config.cjs`、`patch-config.cjs`、`upsert-case.cjs`；`business.config.json` 支持静态分片字段 `tasksFile`、`homeScopeProfilesFile`、`exampleEventDetailsFile`（内联同名字段按 ID 覆盖合并，100% 兼容老单文件配置）。
2. **禁止搜索或读取静态大数据目录**：检索源码时跳过 `assets/map-data/`、`assets/library/`、`data/`、`src/business-config.js` 和 `index.page.html`。
3. **改源码先查定位表**：修改组件或 CSS 前先读[源码与样式精准定位表](quick-map.md)一跳直达目标文件，不盲扫 `src/`。
4. **单跳按需读文档**：每次任务最多只读主入口索引对应的 **1–2 篇直接目标文档**（重型文档按顶部行段速查跳读），禁止顺链接递归预读。`asset-sources.md`、`ops-experience.md`、`network-ops-basics.md`、`examples.md`、`config-check-implementation.md` 仅在明确涉及对应专题时读取。
5. **保持公共框架纯净**：新增业务 Case 只改项目配置（`attentionEvents[]`、`eventDetails[id]`/`exampleEventDetails[id]`、可选 `tasks[]`）与项目素材，严禁为单个 Case 改动公共组件、Token、路由或把事件 ID 硬编码进渲染器。
6. **ICT 底层约束**：中文单语言、默认浅色、仅靠 `<html>` `.dark` 单轨切换主题；禁止 `antd` 布局/表单组件（`Layout`/`Row`/`Col`/`Flex`/`Space`/`Card`/`Form` 等）、禁止 `@ant-design/icons`、禁止 `addonAfter`/`prefix`/`optionType`/`Radio.Button`；组件 CSS 禁止裸写 `:root`/`.dark`。

## 三、常见场景入口

- **新建项目**：默认 `linked`、浅色、单故障卡、初始未选中（对应 `data-center-ops.config.json`）。四卡选 `data-center-four-cards.config.json`；园区选 `campus-ops.config.json`；算力选 `compute-ops.config.json`；旧网络面板选 `network-operations.config.json`。
- **从事件新增 Case**：用 `inspect-config.cjs` 查现有 `capabilities`/`objects`/事件结构 → 准备只含 `{ "event", "detail", "tasks" }` 的增量 JSON → 执行 `upsert-case.cjs` → 运行 `build.cjs`。真实详情写 `eventDetails`（`--target source`），演示写 `exampleEventDetails`（`--target demo`）并标明演示。
- **局部修改已有项目**：绝不重跑 `create-project.cjs` 或手改 `index.page.html`，只改配置或 `src/` 源码后重新执行 `node ./cockpit-demo/scripts/build.cjs`。

## 维护者验收

1. `node scripts/build.cjs` 输出 `RESULT: OK | index.page.html verified (<App/>, antd 5.29.3)`（自动涵盖配置校验、ICT Lint 与模拟 DOM 入口检查）。
2. `node scripts/validate-config.cjs` 通过，未将业务文案或事件 ID 硬编码进公共渲染器。
3. 视觉或交互改动已在 1920×1080 浏览器实测浅/深色切换与首页 ↔ 详情联动（默认示例可点开「外高桥 DC 出口 BGP 邻居中断」验证完整流程），控制台 0 报错。
4. 默认交付开发项目。明确只需预览时使用 `--delivery preview`，交付 `index.page.html` 与 `assets/`。维护者在仓库运行 `node tests/quality.cjs` 完成真实浏览器回归，构建成功不能代替视觉验收。
