# 业务配置

从完整的[数据中心默认配置](../assets/starter/business.config.json)或[算力运维配置](../assets/examples/compute-ops.config.json)开始。下文的 JSON 仅示范单个字段或对象。

## 配置表

| 字段 | 作用与约束 |
| --- | --- |
| `version / id` | 当前格式为 1。项目和各实体使用稳定 ID。 |
| `experience / eventDetails / exampleEventDetails / exampleEventDetailsFile` | 指定模式、初始事件、详情来源。大批量示例详情可通过 `exampleEventDetailsFile`（如 `"./data/example-event-details.json"`）静态外置，内联 `exampleEventDetails` 按事件 ID 覆盖合并。字段与优先级见[页面联动](page-linking.md#演示与真实来源)。 |
| `brand` | 必填 `name`；可选 `logo` 和账号 `account`，省略 Logo 时显示文字品牌。 |
| `agent` | 首页 `title / greeting`；欢迎页 `welcomeDescription / sceneLabel`。默认 Aico 字标随主题切换，自有标识用 `welcomeLogo`，替代文本用 `welcomeName`。 |
| `agent.summary / summaryPrefix / summaryHighlights[]` | `summary` 为整体范围原文，`summaryPrefix` 是派生摘要前缀。强调项为 `{text,tone}`，`gradient / strong` 对应流光／加粗。同一片段配一次，匹配原文所有位置，重叠优先长片段，使用纯文本。 |
| `labels` | `object / objectView / allObjects / resource / objectDevices / taskNoun` 统一业务称呼；可选 `alarm` 和含观测周期的 `summaryTitle`，总览标题默认「数据总览」。 |
| `capabilities[] / homeCardIds[] / homeScopeProfiles[] / homeScopeProfilesFile` | 能力含 `id / label / glyph`（`inspection / generation / fault` 选择内置图标；也可提供 `iconSrc` 指向 `./assets/` 内自定义 SVG），业务使用自己的 ID。多组合范围配置可通过 `homeScopeProfilesFile` 静态外置并支持内联按 `id` 覆盖。可见卡与范围配置见[业务切换](#新增卡片与业务切换的配置契约)。 |
| `periods[] / defaultPeriod` | 每项含 `label`、正数 `hours`，默认值须引用已有 label。滚动时间窗口见[H13](page-linking.md#h13-时间范围与独立窗口)。 |
| `stateGroups / statusLabels / groupLabels / tasks[] / tasksFile` | 任务台账允许为空。大台账（如 300+ 条）可通过 `tasksFile`（如 `"./data/tasks.json"`）静态分片外置；同时保留 `tasks[]` 时会在构建期按 `id` 增量覆盖并追加，兼容老单文件配置。查询或写入优先用 `scripts/inspect-config.cjs` 与 `scripts/upsert-case.cjs`。 |
| `attentionEvents[] / attentionTabs[]` | 独立事件、页签和两行描述见[关注事件](#独立关注事件与数据中心四卡)。 |
| `map / objects[]` | 必填底图尺寸和文件。对象含 `id / name / x / y / alarms / resources[]`。资源含 `id / label / count`，数量非负。不可直接相加的资源用 `resourceTotal: null` 隐藏合计。 |
| `summaryMetrics[]` | 指标、数据来源、图位和素材见[总览配置](#四项总览)。 |
| `intentArea.homeEntry` | 目标态默认 `inline`（首页原地展开），落地版（`?lui=landed`）默认 `panel`（打开 LUI）；显式配置时按配置值生效。见[公共输入规则](shared-spec.md#首页紧凑入口与统一完整输入)。 |
| `commands[]` | 至少一项，含 `id / kind / label / prompt`。可选 `capabilityId` 指定请求分类；启用了 `capabilityId` 绑定时，须至少有一项匹配当前 `homeCardIds`。预置场景由 `scripts/commands.cjs` 与 `assets/scenarios/commands.json` 按场景/能力自动同步指令与模板（含合规检查、故障定界、光领域及综合场景组合）。 |
| `scenarios[]` | 至少一项，推荐 3–4 项。含 `icon / title / description / prompt / commandId`；可用 `exampleEventId` 引用示例，可选 `keywords[]` 按关键词命中同一示例并在 LUI 历史会话回放（不计入驾舱任务/事件）。图标取 `scenario-query / scenario-mining / scenario-rule / scenario-check`。 |
| `templates[]` | 含 `id / icon / label / category / prompt`（可选 `commandId` 绑定具体指令及 `segments[]` 参数化模板），空数组显示空态。图标取 `template-rule / template-device / template-change / template-query / template-set`；自有图标需提供对应素材。 |
| `runtime` | `demo` 标识示例来源，是本地样例执行的准入条件之一；`now` 可冻结快照，`autoAdvance` 保持 false，`animateNumbers: false` 关闭数值过渡。`timezone` 可选，如 `Asia/Shanghai`。 |
| `appearance` | `theme: light / dark` 默认浅色，手动切换仅在本次会话有效。`beam` 控制光效，`tokens` 覆盖已登记的[设计 Token](design-tokens.md)。 |

## 状态与任务

```json
{
  "stateGroups": {
    "review": ["needs-review"],
    "processing": ["running", "paused", "queued"],
    "completed": ["done"]
  },
  "statusLabels": {
    "needs-review": "待复核", "running": "执行中",
    "paused": "已暂停", "queued": "待执行", "done": "已完成"
  },
  "groupLabels": {"review": "待复核", "processing": "处理中", "completed": "已完成"}
}
```

每种业务状态归入唯一分组。`processing` 汇总已登记待启动的 `queued`、已暂停的 `paused` 及实际执行中的其他状态；只有实际执行才计入「处置中」与站点执行动效。新请求使用 `queued`。排队与暂停由业务来源推进。待复核即使进度达到 100% 仍归 review；`cancelled` 排除在统计、地图与列表之外。

单条任务形状：

```json
{
  "id": "audit-001", "category": "capacity-audit", "objectId": "north-cloud",
  "title": "资源池容量风险复核", "type": "capacity", "typeLabel": "资源巡检",
  "eventTitle": "资源池容量风险需要复核", "detail": "已生成报告，请复核容量风险。",
  "scope": "华北资源池 · GPU集群", "status": "needs-review", "progress": 100,
  "phase": "等待人工复核", "prompt": "检查GPU集群的容量风险",
  "updatedAt": 1793577600000, "result": {"检查资源": 24, "风险项": 2}
}
```

`updatedAt` 为毫秒时间戳，窗口含两端 `[now - hours, now]`。`category / objectId` 引用已有实体，任务 ID 唯一；`objectId: null` 为全域任务，纳入统计但没有地图定位。`progress` 为 0–100，状态以源字段为准。演示可冻结 `runtime.now` 并注明来源；生产接入适配器并使用真实时钟。

## 数据中心首页范围与数据

默认仅显示 `homeCardIds: ["fault"]`。故障卡和摘要读取周期内的故障明细，任务中心保留全量台账。故障成效按原稿三项独立快照展示；数字、原图和分类差额在[数据中心字段](data-center-fields.md#整体成效)维护。增加配置检查、配置生成等卡片时按下节扩展。

`homeMetric` 兼容有来源的独立卡片快照，`taskCardReference` 记录历史来源，`designReference.url` 记录设计出处。四卡使用配对数字，按 `pairMetric.primary / secondary / note` 或明确的 `homeMetric` 呈现；默认配对为 `analyzing / total`（进行中／总任务）。`analyzing` 只含正在执行，`processing` 包含排队及暂停；两个配对字段均可取 `total`。四卡布局见[任务统计 C04](home-modules/task-statistics.md#c04-四卡简洁布局)。

## 新增卡片与业务切换的配置契约

1. 增加能力与有来源的任务，将已有能力 ID 加入非空且不重复的 `homeCardIds`。省略时显示第一项。
2. 接入该能力的关注事件，通过 `capabilityIds / taskIds / objectId` 关联；暂无需关注事件可留空。
3. 在 `homeScopeProfiles` 中为可见能力的组合及每张单卡配置成效。按集合精确匹配，与顺序无关。构建和浏览器共用解析器，返回 `activeHomeScopeProfileId`；匹配失败显示具体范围。配置了 profiles 时修改匹配项；旧配置无 profiles 时读取顶层 `summaryMetrics`，已有 `homeScopeCapabilityIds` 绑定时须匹配。

| Profile 字段 | 约定 |
| --- | --- |
| `id / capabilityIds` | ID 唯一，能力 ID 已登记，一组能力只定义一次。 |
| `summaryMetrics` | 当前范围的成效字段、图表与来源；缺乏独立观测时保留空态。 |
| `summaryLayout` | `design-reference` 为原稿三项，`fault-reference` 为兼容的旧四项，`null` 为标准四项。 |
| `taskNoun / preserveSource` | 摘要按范围称呼任务；标准布局保留指定图位，其他布局按需设 `preserveSource: false`。 |

初始 `activeHomeCapabilityId: null` 表示全部可见能力。选择单卡时摘要、关注、成效和地图切换到同一能力，各卡始终显示自身统计。静态摘要只在完整原范围展示；收窄时用任务计数，恢复综合态时恢复原文与强调。切换或取消业务时关注页签回到「全部」、清除旧高亮，保留日期和折叠；只改日期则保留已选业务。依次测试综合态、逐卡选择、同卡与空白取消。点击排除区与折叠焦点见[H15](home-modules/task-statistics.md#h15-选择与收起的界面边界)。

## 四项总览

`summaryMetrics[].relatedCapabilityIds` 指定业务关联。独立快照用有限数字或非空文本 `value`，用 `snapshot / help` 说明来源与窗口，可带 `unit / legend`。原稿 `artwork` 可复用本地 SVG，与 `source / chart` 互斥。故障单卡的三项、故障与检查综合四项及对应素材见[成效口径](data-center-fields.md#整体成效)。例如，累计检查设备的类型分项按下节配置。

| 台账绑定 `source.kind` | 作用 |
| --- | --- |
| `completionRate` | 当前能力或全部范围内的 completed 占比，零任务为 0。 |
| `taskCount` | 可按 `category / group` 过滤。细分 `executionState: queued / running / paused` 时，省略 `group` 或取 `processing`；单用 processing 则为三者合计。 |
| `distributionTotal` | 合计同一能力范围的环形分项，运行时与图表使用同一来源。 |

例如，处置中数量绑定 `{"kind":"taskCount","group":"processing","executionState":"running"}`。旁边的 `visual: "trend"` 读取独立历史快照，可与台账有不同窗口。完整可运行配置见[算力示例](../assets/examples/compute-ops.config.json)。

### 累计检查设备占比图

使用 `visual: "distribution"`、`chart.palette: "equipment"`。细环右侧的图例顺序为交换机／防火墙／其他。三个非负整数分项与静态累计值使用相同范围、时间窗口和去重口径，合计等于累计值。例如，演示的 3280 台对应 2460／492／328，设 `chart.demo: true` 并提供 `chart.label`。换真实分项时移除演示标记。缺分项用 `segments: []` 保留累计值、中性空环及三类标签。

### 环形分布图与趋势图

标准四项布局的第二、三项分别为环形分布和趋势。明确改布局时可设 `appearance.preserveSource: false`。旧网络复刻使用 `id: "network-operations"`、`runtime.demo: true`、`map.useSourceArtwork: true`，未提供 `chart / source` 时对应图位沿用原 `distribution.svg / trend.svg`。

- **分布** 使用 `visual: "distribution"` 和 `chart.label / segments`。每段含 `label` 与非负 `value`，或指定不重复的 `groups` 从当前台账取数。原图位最多三段，人工／自动最多两段，标签宜在六字内；需要图例数量时设 `chart.showValues: true`。
- **分布总量** 可加 `source.category` 指定能力。图表未定义时数值显示「—」，分项为空或合计为零时显示 0，两者图位均显示「暂无数据」。设备类型分布适用上节的静态累计值规则。
- **趋势** 使用 `visual: "trend"` 和有限数值数组 `chart.series`。默认仅输出单曲线，**严禁在用户未要求对比组/同比/环比时自行添加 `comparisonSeries`**；仅当业务明确需要双线对比时才提供等长 `comparisonSeries`。用 `chart.label` 说明口径。新提供的演示时间序列设 `chart.demo: true`，图下显示「演示」；真实历史移除标记。缺历史时图位显示「暂无数据」，台账指标仍取台账值。
- 趋势变化标签用中性色，比较绿色主序列最后两次值。单点或前值为零而现值非零时显示「—」。可选 `chart.anomalyIndices` 仅接受主序列范围内不重复的零基整数；只有指定点及相邻线段标红，蓝色对比序列不参与变化计算。

## 地图与对象

数据中心默认 `map.topologyArtwork: "pixso-light-3-83086"` 属于随包底图、逻辑尺寸和西三旗／嘉定／外高桥三个锚点。支行为常态视觉层，不增加业务记录；保留设计来源及偏移后的连接端点，链路胶囊为空。源图层、原生尺寸和支行细节归[智慧沙盘](home-modules/intelligent-sandbox.md)。该模式与历史 `useSourceArtwork: true`、自定义 `edges` 互斥。旧网络原矢量仅用于其原对象 ID、名称、坐标、底图及尺寸。

换业务或底图时移除 `topologyArtwork`、设 `useSourceArtwork: false`，提供自己的 `objects` 及 `edges`，例如 `[{"from":"north-cloud","to":"east-cloud"}]`。坐标单位为底图像素；真实位置按原投影或底图定位，园区／产线可改用拓扑底图。验证新热点、任务气泡和缩放边界。

底图必填，品牌和欢迎徽标可选；素材须为 `./assets/...` 内的文件，路径用 `/`，禁止 `..`。`--assets` 将额外素材复制到 `assets/custom`，符号链接仅可指向目录内的可解析目标，目录链接无环。

## 校验

在生成项目运行 `node scripts/validate-config.cjs` 检查引用、状态映射、进度、坐标、指标、时区及素材路径。构建还核对素材文件；数据来源和统计口径按[验收清单](acceptance.md)人工核对。

## 独立关注事件与数据中心四卡

`attentionEvents[]` 每项含 `id / title / detail / status / updatedAt / taskIds / capabilityIds / objectId`；`status` 控制事件分组和状态图标，取值见[事件状态](home-modules/attention.md#可配状态的颜色与标识)。可选 `badgeLabel` 自定义卡片右上角的补充文案，圆点沿用状态图标色。卡片默认省略角标，只有明确设置非空文案时才展示。关联任务可为零到多条，引用须属于已声明能力。显式空数组表示无事件。旧配置省略字段时沿用任务派生卡及任务摘要，`task.attention: false` 只过滤该派生展示。闭环后的可见性及来源语义见[页面联动](page-linking.md#演示与真实来源)。

`cardDescription` 是可选的非空首页文案，缺省使用 `detail`，详情保留来源正文。写作和两行验收见[关注卡文案](home-modules/attention.md#生成事件卡描述)。数据中心默认页签为全部／待您接管／处置中。`attentionTabs[].statuses` 可引用任务的已映射状态或事件状态；`snapshotCount` 仅用于有设计来源的独立演示计数。

[数据中心四卡示例](../assets/examples/data-center-four-cards.config.json)复用同一业务台账，将 UC2 黄金基线挖掘单列为能力，用独立时间戳测试不同周期。四卡使用 C04 简洁布局；综合与逐卡选择读取各自的范围配置及事件。
