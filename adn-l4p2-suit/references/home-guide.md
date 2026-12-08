# ADN L4P2 suit · 智慧运维智能驾驶舱首页

## 快速使用

新建用[主入口的生成命令](../SKILL.md)，默认 `linked`、浅色、单张故障卡，无卡选中。纯首页传 `--mode home`。在 Skill 外的新目录或空目录生成，打开唯一的 `index.page.html`。内置 [ICT 构建层](ict-coder.md)，环境要求与本地预览见[运行与分发](runtime-and-distribution.md)。

## 先确定输入与工作位置

已有项目沿用其配置、技术栈和构建命令。数据中心用[已确认字段](data-center-fields.md)。园区、运营商首版可按场景补充示例，在交付说明标明演示数据。已有文案、设计稿或业务接口时沿用对应来源。重新定义用户任务与指标时，再查[运维体验](ops-experience.md)。

## 视觉基线

公共字体、顶栏、主题和 H／C 编号见[首页公共基线](component-spec.md)。按本次改动选读模块。

### 首页模块索引

| 一级模块 | 调整对象 | 模块指南 |
| --- | --- | --- |
| 智慧边栏 | 左导航、展开入口、浅色线性图标 | [智慧边栏](home-modules/intelligent-sidebar.md) |
| 智慧中台 | 左业务侧栏布局、标题、时间范围 | [智慧中台](home-modules/intelligent-middle.md) |
| 智慧中台 | 守护语、摘要、插画、关键数据流光 | [智慧工作摘要模块](home-modules/work-summary.md) |
| 智慧中台 | 主次卡、四卡、分布条、选择与收起 | [智慧任务统计模块](home-modules/task-statistics.md) |
| 智慧中台 | 关注页签、两行事件卡、更多抽屉 | [用户待关注模块](home-modules/attention.md) |
| 智慧沙盘 | 地图、对象、右上整体成效 | [智慧沙盘](home-modules/intelligent-sandbox.md) |

底部紧凑输入与欢迎页完整输入沿用[公共规范](shared-spec.md)。规则变更记录来源、适用范围、状态及验收，沿用已有 H01–H15／C01–C04 编号。[修改范本](component-spec.md#人工修改和应用)

## 映射业务并生成

示例均位于 `assets/examples/`，用 `--config` 选择。默认模板与 `data-center-ops.config.json` 对应。明确要求数据中心四卡时选 `data-center-four-cards.config.json`，其中黄金基线挖掘由已有任务单列。园区选 `campus-ops.config.json`，算力选 `compute-ops.config.json`。仅复刻旧网络面板时选 `network-operations.config.json`。

更换业务时，在生成项目配置中调整品牌、欢迎语、对象、能力、场景和提示词。额外素材用 `--assets` 提供，路径写为 `./assets/custom/文件名`。原网络地图可启用 `map.useSourceArtwork`；变更内嵌站点名称或坐标时切换为可编辑对象。[业务配置](business-config.md)

## 首页业务关联与口径

- **新增卡片**。按可见能力集合配置 `homeScopeProfiles`，为独立事件提供 `taskIds`、`capabilityIds` 与 `objectId`。任务、关注事件与成效分别取自台账、事件记录和已确认观测。[H15 配置契约](business-config.md#新增卡片与业务切换的配置契约)
- **筛选与统计**。业务范围与时间窗口分别应用于各自来源。缺少成果或历史数据时使用约定空态。仅故障范围的三项设计快照及综合范围字段见[数据中心字段](data-center-fields.md#整体成效)。[H10／H13 联动契约](page-linking.md#h10-业务关联与独立口径)
- **扩展运维数据**。新增业务能力、状态、指标时，先核对对象层级、来源、分母、单位和观测窗口。[网络运维基础](network-ops-basics.md)

## 交互与业务边界

点击事件进入对应详情。首页底部入口和 Aico 引导页按[公共输入规则](shared-spec.md#首页紧凑入口与统一完整输入)交互，发送后才产生请求。已有任务按真实状态计数。命令、事件和任务的入口区分及返回见[页面联动](page-linking.md)，引导页视觉见[Aico 引导页](detail/components.md#6-aico引导页)，后端接入见[适配器](interactions.md#可选后端适配)。

## 验证与交付

从生成项目打开 1920×1080 首页。新增或切换能力时，实际点选每张卡，再点同卡或空白恢复综合态，核对摘要、事件、成效和地图。布局变更同时看较小视口。按本次范围交付源码、配置、预览和实拍，说明已测交互及接口状态。[验收清单](acceptance.md) · [素材来源](asset-sources.md) · [调用示例](examples.md)
