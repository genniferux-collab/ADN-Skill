---
name: adn-l4p2-suit
description: "生成、修改或评审智慧运维智能驾驶舱首页、事件详情及其联动。用于数据中心、园区等运维场景的任务卡、关注事件、LUI 对话栏与产物画布。"
metadata:
  version: "2.0.36"
---

# ADN L4P2 suit

## 选择入口

已有项目沿用其模式、配置与构建入口。新项目默认 `linked`，首页点击事件进入详情，返回恢复筛选、位置和焦点。数据中心默认浅色、一张故障任务卡、初始未选中。独立首页用 `home`，独立详情用 `detail`，可用 `--event <event-id>` 指定首屏事件。

## 框架与实例

详情框架按来源提供的步骤顺序、可选历史记录和产物引用渲染。步数、标题、证据归属、阶段结论和最终产物由业务配置定义。当前数据中心示例见[示例字段与快照](references/data-center-fields.md#事件详情)，切换业务时按[详情数据契约](references/page-linking.md#真实详情配置)接入。

## 从事件新增 Case

用户只给事件名称、现象或事件记录，并要求生成或接入详情时，按新增业务实例处理。使用本地配置、详情数据契约和已有组件即可完成，不需要通过 MCP 读取设计稿。

1. **确定写入位置。** 已有项目沿用自己的数据来源。配置驱动项目修改项目的 `business.config.json`，真实详情写入 `eventDetails[eventId]` 或由现有业务适配器提供。演示写入项目的 `exampleEventDetails[eventId]`，使用项目演示模式。新建项目时，将随包配置复制到项目工作区，按需补数据，再通过 `--config` 生成。
2. **按模块填数据。** 在 `attentionEvents[]` 登记或复用事件入口，详情键和 `event.id` 使用同一个事件 ID。事件摘要与意图填入 `event`，执行过程填入 `steps[]` 和可选的 `step.history`，画布证据填入 `artifacts[]` 并由对应步骤引用。按来源填阶段结论 `event.processConclusion` 和最终产物 `finalArtifactId`。首页任务、对象及指令只在用户需要相应入口或联动时配置；具体字段见[业务配置](references/business-config.md)和[详情数据契约](references/page-linking.md#真实详情配置)。
3. **保持公共框架。** 新 Case 的文案、步骤、产物和素材放进项目配置、业务适配器或项目资产。复用现有导航、LUI、生成卡片、画布、交互和主题；禁止为单个 Case 改公共组件、样式、Token、路由或构建逻辑，也不要把事件 ID、业务文案或执行分支硬编码进公共渲染器。现有产物类型无法表达的内容先说明缺口，公共扩展须另行确认。
4. **核对来源并验收。** 演示补充的数据明确标为演示。真实事件缺少步骤、证据或结论时，按[记录态规则](references/detail-guide.md#先选择来源)展示已有信息。构建后从实际入口打开新增事件，核对步骤标签与画布产物、最终卡与产物引用，再检查本次改动是否仅涉及项目业务数据及所需素材。

## 按模块修改

| 要改什么 | 从哪里读 |
| --- | --- |
| 首页侧栏、任务卡、成效、关注事件、地图 | [首页模块索引](references/home-guide.md#首页模块索引)。按本次改动选对应模块。 |
| 事件分析、加载过程、辅助胶囊、最终结果卡 | [详情模块索引](references/detail-guide.md#按改动读取)。先确定当前展示的是业务记录、事件示例还是作者演示。 |
| 任务、事件与成效的数据口径，点击、提交与返回 | [页面联动](references/page-linking.md)。新增业务字段查[配置契约](references/business-config.md)，复用数据中心案例查[示例字段](references/data-center-fields.md)。 |
| 导航、欢迎页、输入框、字体与主题 | [默认导航套件](references/shared-spec.md#默认导航套件)与[公共规范](references/shared-spec.md)。改组件色值或字重时查[设计 Token](references/design-tokens.md)。 |
| 多人合并、离线依赖与分发 | [协作与分发](references/runtime-and-distribution.md)。规则写在所属模块，其他入口引用。 |

## 生成、预览与验收

使用 Node.js 18+，输出到 Skill 外的新目录或空目录。园区、算力等配置见[首页指南](references/home-guide.md)。

```bash
node "<skill-dir>/scripts/create-project.cjs" --out ./cockpit-demo
```

默认示例可从「待您关注 → 处置中」点开[外高桥 DC 出口 BGP 邻居中断](references/detail-guide.md#故障治理事件)，观察首次点击到恢复报告的全过程。

按需传入 `--config` 和 `--assets`。真实业务详情用 `--detail-preview source`，原作者示例用 `--detail-preview demo --detail-case original`。

交付项目源码、配置及唯一预览 `index.page.html`。更新生成项目后运行 `node ./cockpit-demo/scripts/build.cjs`。按[验收清单](references/acceptance.md)选受影响的操作；视觉改动从实际入口进入，在 1920×1080 对照确认稿并保存截图。
