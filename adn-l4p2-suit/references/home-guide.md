# ADN L4P2 suit · 智慧运维智能驾驶舱首页

新建项目用 [SKILL.md](../SKILL.md) 命令，默认 `linked`、浅色、单故障卡、初始未选中（纯首页传 `--mode home`）。数据中心字段见[数据中心字段](data-center-fields.md)。

## 首页模块索引

| 一级模块 | 调整对象 | 模块指南（只读受影响模块） |
| --- | --- | --- |
| 智慧边栏 | 左导航、展开入口、浅色线性图标 | [智慧边栏](home-modules/intelligent-sidebar.md) |
| 智慧中台 | 左业务侧栏布局、标题、时间范围 | [智慧中台](home-modules/intelligent-middle.md) |
| 智慧中台 | 守护语、摘要、插画、关键数据流光 | [智慧工作摘要模块](home-modules/work-summary.md) |
| 智慧中台 | 主次卡、四卡、分布条、选择与收起 | [智慧任务统计模块](home-modules/task-statistics.md) |
| 智慧中台 | 关注页签、两行事件卡、更多抽屉 | [用户待关注模块](home-modules/attention.md) |
| 智慧沙盘 | 地图、对象、右上整体成效 | [智慧沙盘](home-modules/intelligent-sandbox.md) |

## 示例配置与业务切换

示例均在 `assets/examples/`，用 `--config` 选择：默认单卡 `data-center-ops.config.json`；四卡 `data-center-four-cards.config.json`（含单列黄金基线挖掘）；园区 `campus-ops.config.json`；算力 `compute-ops.config.json`；旧网络面板 `network-operations.config.json`。

- 新增卡片/切换业务按 `homeScopeProfiles`（或外置 `homeScopeProfilesFile`）配置范围，独立事件提供 `taskIds`、`capabilityIds` 与 `objectId`。
- 改品牌/对象/提示词优先用 `scripts/patch-config.cjs`；加自定义素材用 `--assets`（路径写 `./assets/custom/文件名`）；换底图或站点坐标时关闭 `map.useSourceArtwork` 并移除 `topologyArtwork`。

## 交互边界与验收

- 点击事件进入详情，底部输入与欢迎页按[公共规范](shared-spec.md#首页紧凑入口与统一完整输入)交互，发送后才产生请求；任务、事件、成效按各自来源独立筛选与统计。
- 1920×1080 实测点选每张卡再点同卡/空白恢复综合态，核对摘要、事件、成效与地图。
