# 业务配置

完整可运行示例：`../assets/starter/business.config.json`（网络运维）和 `../assets/examples/compute-ops.config.json`（算力运维）。先复制完整示例，再替换业务字段，不要仅把下面片段保存为完整配置。

主题默认白色，旧配置省略主题字段时也使用白色。可设置 `appearance.theme: "dark"` 指定深色。预览页顶部的主题按钮只切换本次会话，刷新后回到配置默认值。

## 配置表

| 字段 | 作用与约束 |
| --- | --- |
| `version / id` | 当前版本为 1，项目标识使用稳定字符串 |
| `experience` | `mode: home / detail / linked`，默认 linked；`initialEventId` 可引用已有关注事件。由统一生成命令 `--mode / --event` 配置，详见[页面联动](page-linking.md) |
| `eventDetails` | 可选的事件 ID 索引详情对象；仅真实来源包含步骤和产物时使用。精确 schema、加载回调与身份约定唯一维护在[页面联动](page-linking.md)，不从首页任务推导流程 |
| `brand` | `name` 必填；`logo` 可省略以显示文字品牌；`account` 为显示账号 |
| `agent` | `title` 首页标题，`greeting` 守护语，`welcomeDescription` 欢迎介绍，`sceneLabel` 场景小标题；`welcomeLogo` 省略时使用原稿 Aico，内置标识随主题匹配字标颜色。明确换品牌时才配置自有 Logo，`welcomeName` 作为其替代文本，不能自动变成大标题 |
| `agent.summary / summaryPrefix` | 提供 `summary` 时在初始整体范围逐字显示原稿，不追加建议；单能力范围使用现有任务计数摘要，再次点击已选卡片取消选择、恢复综合态时，恢复原文及强调。同一整体范围的单卡仍保留原文；`summaryPrefix` 只改派生摘要前缀 |
| `agent.summaryHighlights[]` | 静态摘要的视觉强调。每项 `text` 必须来自 `summary` 原文，`tone` 为 `gradient`（彩色流光）或 `strong`（加粗）。相同片段只配一次，所有匹配位置生效；重叠时优先较长片段。不写 HTML，不修改原文或数据 |
| `labels` | `object / objectView / allObjects / resource / objectDevices / taskNoun` 统一对象、资源、视图和任务称呼；`alarm` 可改告警名称；`summaryTitle` 可写总览名称和独立快照周期，省略时显示「数据总览」 |
| `homeCardIds[]` | 首页可见能力 ID，非空且不重复。初始无选中卡片，综合态覆盖全部可见能力；单击卡片选其中一类，再点已选卡片取消选择并恢复综合态；卡片自身的统计范围仍保留全部可见业务。省略时只显示第一项；默认单卡。明确选择四项时使用 C04，完整台账保留其他能力 |
| `homeScopeProfiles[]` | 按能力 ID 集合精确匹配成效配置和摘要称呼；须覆盖可见组合与可单独选择的能力。字段见下节；顺序不影响集合匹配 |
| `attentionEvents[]` | 完整独立事件库，按当前业务和事件时间过滤。允许正常空事件，不按任务逐条自动补造 |
| `capabilities[]` | `id / label / glyph`；第一项为主要能力。`glyph` 只决定素材：`inspection / generation / fault`，ID 可用业务自己的名称 |
| `periods[] / defaultPeriod` | 每项 `label / hours`；默认值引用已有 label。范围基于任务的 `updatedAt`，不是任务创建时间 |
| `stateGroups / statusLabels` | 将业务状态映射到展示组，见下文；`groupLabels` 可改主卡上的三组文案 |
| `map` | `width / height / background` 必填，`background` 指向底图文件。`useSourceArtwork / edges` 见地图章节 |
| `objects[]` | `id / name / x / y / alarms / resources[]`；资源包含 `id / label / count`，数量非负。`resourceTotal: null` 隐藏资源数量合计，适合主机/虚机/集群等不可直接相加的资源 |
| `tasks[]` | 统一台账；可为空。每项引用能力和可选业务对象 |
| `summaryMetrics[]` | 数据中心仅故障范围使用 `design-reference` 三项布局；其他业务／多卡综合保留各自四项配置，`fault-reference` 旧四项布局保留兼容。设计快照 `artwork` 指向原图，禁止与新 `source / chart` 混用；其他业务通过 `chart` 配置实际数据。累计检查设备的设备占比图使用 `visual: "distribution"` 与 `chart.palette: "equipment"`，见[设备占比契约](#累计检查设备占比图) |
| `commands[]` | `id / kind / label / prompt`，可加 `capabilityId` 决定请求分类；至少一项 |
| `scenarios[]` | `icon / title / description / prompt / commandId`，至少一项，推荐 3–4 项。可选 `exampleEventId` 引用已有 `exampleEventDetails`，演示请求须同时匹配该场景的命令和原提示词 |
| `templates[]` | `id / icon / label / category / prompt`；可为空，列表显示空态 |
| `runtime` | `demo` 显式布尔，仅作为配置标识，演示标签需放入账号或页面文案；`now` 可冻结快照时间；`autoAdvance` 保持 false；`animateNumbers: false` 可关闭数值过渡；`timezone` 可省略，填写时须为有效的日期展示时区，例如 `Asia/Shanghai` |
| `appearance` | `theme` 为 `light / dark`，默认 `light`；默认保留模板；`beam` 控制光效，`tokens` 是有限色彩覆盖 |

场景图标使用 `scenario-query / scenario-mining / scenario-rule / scenario-check`；模板图标使用 `template-rule / template-device / template-change / template-query / template-set`。这些文件名可选不同搭配，不能直接换成业务 ID；自有图标需同步改组件素材路径。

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

每个状态只属于一组。`processing` 是三组之一，汇总执行阶段内的所有未完成任务。`queued` 表示已登记、等待启动，必须映射到 processing，供默认输入请求使用。`paused` 表示任务启动后暂停、等待恢复，使用该状态时也放进 processing。processing 内其余状态归为执行中。只有执行中的任务触发地图执行动效，待执行和已暂停仍可在关注事项及任务详情中查看。`cancelled` 在总览、关注事项、对象汇总和列表中排除。待复核即使进度 100% 也不算完成。排队与暂停由业务系统推进。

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

`updatedAt` 为毫秒时间戳，落在 `[now - hours, now]` 中才进入当前快照。`objectId: null` 表示全域任务：计入总数与列表，没有地图定位。能力和对象 ID 必须存在；不同任务 ID 不可重复。`progress` 为 0–100；不要根据百分比猜测业务状态。

生产数据使用当前时间，去掉固定 `runtime.now`，接入适配器。演示数据可以冻结 `now`，同时标识为演示；不要把几个月前的样例时间留在采用实时钟的页面里。

## 数据中心首页范围与数据

数据中心默认 `homeCardIds: ["fault"]`，不配置固定 `homeMetric` 或 `agent.summary`，按 7 条故障明细生成总数、状态和摘要。完整 313 条台账保留供任务中心使用。配置检查、配置生成卡片仅在用户后续明确要求时追加，并同步更新首页成效及其他区域。

静态 `homeMetric` API 保留兼容，只有明确要求独立快照时才使用并说明与明细的关系。`taskCardReference` 记录历史来源。次能力用 `pairMetric.primary / secondary / note` 指定台账字段和说明；`designReference.url` 记录设计来源。构建器检查引用素材真实存在。
四卡时按已配置的 `pairMetric` 或独立 `homeMetric` 简化呈现，不展示分布条和图例。没有这两项时，默认 `pairMetric` 等价于 `{"primary":"analyzing","secondary":"total","note":"进行中 / 总任务"}`。`analyzing` 是实际执行数量，`total` 是当前范围内该能力任务总数；`processing` 是原展示组，可能包含待执行、暂停，不用于默认的进行中数量。所有配对字段均可引用 `total`。优先使用数据中心四卡示例 `assets/examples/data-center-four-cards.config.json`；园区四卡为可选旧示例，普通首次生成仍是单卡。


当前范围仅为故障时，数据中心使用 `design-reference` 三项成效配置：故障自动处置率 92%、人工/自动已处置数 11/261、故障总数 284↑。三项分别用 `visual: "trend" / "distribution" / "bar"`，`artwork` 指向随包 `pixso-home/reference-fault-trend.svg`、`reference-handling-donut.svg`、`reference-fault-types.svg`。蓝色趋势、2% 下降标记和「目标值 NA」保留在原 SVG 中；环形图例为自动青色、人工紫色，分类图例依次为业务类 6、协议类 18、设备类 81、网络类 175。指标提供 `value / snapshot / help`，图例用 `legend`，不混配台账 `source` 或新 `chart`。分类合计 280 与总数 284 按原稿分别保留；有真实数据时整体替换快照与图表，不只改一个数。时间切换、新增或完成任务不重算设计快照；任务卡的 7 与关注事件的 5 仍独立统计。从多卡选择故障时也采用这三项；取消选择或切换业务时恢复该范围各自的成效配置。

数据中心关注区为全部／待您接管／处置中。完整独立事件库含故障、配置检查、基线挖掘和规则生成；默认故障范围展示 5 条，页签为 5／1／2。新增或切换能力后重新按业务过滤。旧派生模式的 `attention: false` 只影响兼容展示，不改变台账；独立事件模式以 attentionEvents 为准。可选 `attentionTabs` 的 `statuses` 引用真实状态，不把人工决策混为自动执行。`snapshotCount` 仅限明确有来源的独立演示快照。新增请求以待执行进入对应能力列表；故障请求进入首页任务总数，执行中数量不变；关注事件由其独立数据源明确产生，不自动复制请求。无事件显示暂无数据，不复制补数。

## 新增卡片与业务切换的配置契约

旧园区／算力等配置未提供 `attentionEvents` 时，首页保留派生关注项和原任务摘要，直接查看已有事件显示暂无可查看事件，主动命令请求仍可进入工作区；不能仅打开 linked 模式便宣称已有独立事件联动。默认数据中心已有独立事件，可验证完整跨页流程。需要扩展旧样例时明确事件来源和关联引用；首版允许的场景演示须标明演示，不机械地每条任务复制一条事件。跨页契约见[页面联动](page-linking.md)。

`homeCardIds` 决定哪些卡片可见。运行时初始 `activeHomeCapabilityId: null` 表示覆盖全部可见能力的综合态，选中卡片后表示该单一业务；再次点击已选卡片回到 `null`。只使用已有卡片点击区和选中态。两者不能共用一个筛选状态，否则未选卡片的数字会被清零或卡片会消失。

每个 `homeScopeProfiles` 项含：

| 字段 | 规则 |
| --- | --- |
| `id` | 稳定且唯一的业务范围配置 ID |
| `capabilityIds` | 精确匹配的能力集合，顺序不影响匹配；均须引用已有能力 |
| `summaryMetrics` | 该业务范围的成效字段、数值／来源与图表，维持各项独立统计口径 |
| `summaryLayout` | `design-reference` 使用三项原稿布局（数据中心仅故障范围）；`fault-reference` 保留旧四项布局兼容；`null` 使用标准四项布局 |
| `taskNoun` | 摘要中当前业务的任务称呼；多业务不能继续泛称「故障任务」 |
| `preserveSource` | 使用标准图位时保留；配置不同成果布局时可设 `false`，不能借用无关业务图表填空 |

新增首页业务按以下顺序执行：

1. 加入真实能力及原有／已明确提供的任务，更新 `homeCardIds`；普通首版仍只选故障。
2. 补齐或接入该能力的独立事件来源，声明 `capabilityIds / taskIds / objectId`。没有需关注事件是正常状态，可以为空，不能从每条任务机械生成事件。
3. 为新的可见业务组合和可单选能力配置精确的 `homeScopeProfiles`。内置数据中心配置覆盖现有非空能力组合；未来新增能力要补对应配置。缺少匹配时报出具体范围，不沿用旧故障面板。
4. 构建后实测「默认综合态→逐卡选择→按 H15 分别以同卡和空白单击取消→综合态」，核对摘要称呼、事件类型、成效字段和地图范围，再从事件摘要验证关联任务详情。取消的交互边界见[H15 界面规则](home-modules/task-statistics.md#h15-选择与收起的界面边界)。只新增卡片 DOM 或只改 `homeCardIds` 后看截图不足以完成交付。

Node 构建和浏览器使用同一范围解析规则，返回 `activeHomeScopeProfileId` 供核查，不修改原始配置。内置 profiles 的项目要改匹配项中的成效配置；不要只改顶层 `summaryMetrics` 后期待覆盖 profile。未声明 profiles 的旧配置继续兼容原有 `summaryMetrics`。

H15 的范围与界面状态统一遵循以下约定。

静态原稿摘要只属于初始整体范围：同一整体范围内逐字保留，切到单能力时使用现有任务计数摘要，不复用跨业务结论；按 H15 取消选择、恢复综合态时，恢复原文与强调。

初始无卡片选中，综合态覆盖全部可见能力；任务、事件、成效分别使用该能力集合下各自的数据口径。单击任务卡选中该业务，摘要、关注事件、整体成效和地图一起切换；再次点击已选卡或单击规定的首页空白区域可恢复综合态，完整触发、排除与手势边界唯一维护在[H15 界面规则](home-modules/task-statistics.md#h15-选择与收起的界面边界)。各张卡片自己的统计数字继续使用全部可见业务的任务台账，不将未选中的卡片清零，不增加业务范围工具栏或卡片明细入口。切换能力或取消选择均将关注页签归全部、清除旧事件高亮，保留当前日期和指标收起状态（明确点击收起快捷入口时按 H03 展开）；改变日期保留当前所选业务。

同一业务范围内，任务按任务时间过滤，事件按事件时间过滤。成效使用自身观测窗口；范围切换选择对应快照或业务观测，快照自身的数值不随任务数量伪造变化。单生成等范围缺少独立成果时显示空态，不借用检查曲线。普通首版默认一张故障卡，明确要求多卡再追加；数据中心四卡示例复用已有配置检查、规则生成和黄金基线任务，成效与事件分别注明来源。

## 四项总览

数据中心默认字段以[已确认字段与口径](data-center-fields.md)为准，默认故障任务指标按故障明细计算，业务成效按其来源，不扩写。`assets/examples/data-center-ops.config.json` 与默认配置一致。旧网络复刻在 `assets/examples/network-operations.config.json`。

故障与检查综合四项沿用已确认的 92%、11/261、90%、3280。首项故障自动处置率旁复用 Pixso 同一故障趋势原图 3:83574 的原线段，不添加 `chart.series` 或推造新的时间序列；原快照不随任务数或首页日期伪造变化。3280 旁的设备占比图按下文设备分项契约配置。无任务卡选中的综合态不显示「全部业务」范围文字；选中卡片后的业务名称仍显示，整体成效标题保持。

静态快照的 `value` 使用有限数字或非空文本，例如 `{"label":"设备在线率","value":"99.8","unit":"%","help":"截至本次业务快照的在线率"}`。

绑定台账并保留原图表布局的新业务示例：

```json
[
  {"label":"任务完成率","unit":"%","source":{"kind":"completionRate"},"help":"当前范围内已完成任务占比"},
  {
    "label":"当前任务总量",
    "source":{"kind":"distributionTotal"},
    "help":"当前时间范围内环形图各分项的合计",
    "visual":"distribution",
    "chart":{"label":"当前时间范围内的任务状态分布","segments":[
      {"label":"待复核","groups":["review"]},
      {"label":"其余任务","groups":["processing","completed"]}
    ]}
  },
  {
    "label":"处置中任务",
    "source":{"kind":"taskCount","group":"processing","executionState":"running"},
    "help":"当前范围内实际处置中的任务数量。待执行和已暂停可在关注列表与任务抽屉中查看。小图展示独立历史快照，变化标签比较绿色序列的最近两次快照。",
    "visual":"trend",
    "chart":{
      "label":"处置中任务近七次独立业务快照，绿色为本组、蓝色为对比组（演示）",
      "series":[6,5,4,5,3,3,4],
      "comparisonSeries":[5,6,4,4,5,4,3]
    }
  },
  {"label":"待人工确认任务","source":{"kind":"taskCount","group":"review"},"help":"需要人工确认的任务数量"}
]
```

动态指标跟随首页时间范围。完成率为指定能力或全部任务中 completed 的占比，零任务为 0。`taskCount` 可按 `category` 和 `group` 筛选。若要统计单个执行状态，再设置 `executionState` 为 `queued`、`running` 或 `paused`，同时省略 `group` 或指定 `processing`。现有 `taskCount` 只设置 `group: "processing"` 时仍统计这三种状态的合计。静态值应在 `help` 中说明独立数据口径。

### 累计检查设备占比图

在相应累计检查设备指标上使用 `visual: "distribution"` 与 `chart.palette: "equipment"`。圆图统一为细环加右侧图例，图例顺序固定为「交换机／防火墙／其他」；仅故障范围的原生环形 SVG 保持原样，不为统一形式而重画原图。

```json
{
  "label": "累计检查设备",
  "value": 3280,
  "visual": "distribution",
  "chart": {
    "palette": "equipment",
    "label": "同统计范围的累计检查设备类型分布",
    "demo": true,
    "segments": [
      { "label": "交换机", "value": 2460 },
      { "label": "防火墙", "value": 492 },
      { "label": "其他", "value": 328 }
    ]
  }
}
```

- 数据中心内置示例允许使用上面的演示分项。用 `chart.demo: true` 记录分项来源，页面沿用标准环图和图例。
- 业务配置按上述顺序提供三项有来源的非负整数，三项合计须等于累计检查设备总数。设备分项和累计值采用同一统计范围、时间窗口和去重口径。接入真实分项时替换三项并移除 `chart.demo`。
- 真实业务缺少同口径分项时将 `chart.segments` 设为 `[]`，保留累计值，以中性空环和三类标签表示分项待提供。

### 环形分布图与趋势图

第二项的 `visual: "distribution"` 和第三项的 `visual: "trend"` 是默认保留的首页视觉结构，校验器在 `appearance.preserveSource` 未设为 false 时检查这两个图位。更换业务时保留图位、尺寸和配色，用业务数据替换图例和序列；不要只留下四个数字。用户明确要求移除图表或采用其他布局时，设置 `appearance.preserveSource: false` 再按要求调整。

- 原网络复刻使用 `id: "network-operations"`、`runtime.demo: true` 和 `map.useSourceArtwork: true`。指标沿用原快照标签、数值和单位，且未提供 `chart` 或 `source` 时，对应图位显示原 `distribution.svg / trend.svg`。随包原网络配置与同格式的旧配置无需迁移。
- 新业务分布图：保留 `visual: "distribution"`，提供 `chart.label` 口径和 `chart.segments`。每段为 `{ "label": "名称", "value": 12 }` 或 `{ "label": "待复核", "groups": ["review"] }`。groups 可组合 `review / processing / completed`，数量来自当前首页时间范围过滤后的台账。原图位支持至多三段，图例建议不超过六个字；各段业务含义应明确，组合分组时避免重复计数。
- 普通配对总量使用 `source: {"kind":"distributionTotal"}`，可加 `category` 指定首页唯一能力，数字与环形图共用能力范围及分项数据。总量等于分项之和；部分覆盖时名称须说明范围。未定义图表显示「—」，已定义但分项为空或合计为零显示 0；两者均保留图位和「暂无数据」。设备占比的 `equipment` 空分项不套用零总量规则，按[设备占比契约](#累计检查设备占比图)保留累计值、中性空环及固定标签。
- 新业务趋势图：保留 `visual: "trend"`，提供数值数组 `chart.series`。可选的 `chart.comparisonSeries` 与 series 等长，用于另一组对比序列；用 `chart.label` 说明指标、数据口径和演示属性。
- 新提供的演示时间序列设 `chart.demo: true`，曲线下方显示「演示」，不能只在文档中说明；接入真实历史后移除演示序列并设为 `false`。数据中心故障趋势沿用已注明来源的原生 SVG；仅故障三项与故障加检查综合首项均不另造时间序列。环形图可用 `chart.showValues: true` 在图例中显示分项数量，便于与总量对照。
- 趋势序列是独立历史快照，不由当前任务 updatedAt 推算。没有真实接口时使用明确标注的演示序列；不能因为正在展示折线就宣称是实时趋势。首页周期改变台账指标时，独立历史序列不会自动变成同周期历史数据，需保持说明清楚或由宿主更新相应快照。
- 趋势图顶部变化标签比较绿色主线最后两次快照的相对变化，并统一使用中性色。只有一个数据点或前值为零而当前非零时显示“—”。蓝色对比线不参与变化计算。
- `chart.anomalyIndices` 可省略。填写时使用互不重复的整数，从 `0` 开始对应主序列位置，且须小于主序列长度。红色仅用于这些显式标记的点及其相关线段，普通增减与阈值不产生异常标记。随包示例不配置异常标记。
- 新业务缺少趋势图定义或历史序列为空时，趋势图位显示“暂无数据”。独立绑定台账的指标数值仍按台账计算。

## 地图与对象

默认数据中心示例使用 `map.topologyArtwork: "pixso-light-3-83086"`，保留 40 条绿色连线、8 个外围及 12 个内部支行、4 个圆形聚合和 2 个小点。来源为 `3:83258 / 3:83299 / 3:83308`。按用户明确要求，链路上的全部数字胶囊不显示，包括源稿可见的 `3:83329`；素材清单区分源稿 9 个、最终呈现 0 个。红色异常层和六个源稿隐藏数量牌仍不导入。支行是稿内视觉层，不增加业务对象、任务或支行详情。

该开关限定随包地图逻辑尺寸和西三旗／嘉定／外高桥三个既有业务锚点，不与 `useSourceArtwork: true` 或自定义 `edges` 叠加。既有嘉定／外高桥的横向偏移保持，连接这两个 DC 的端点同步接到既有锚点；支行保留当前稿几何，链路数字胶囊沿用上述用户覆盖规则。换业务、对象、底图或连线时移除 `topologyArtwork`，按新 `objects / edges` 呈现，不强制保留这些支行。

旧网络示例的 `useSourceArtwork: true` 继续使用历史聚焦矢量及轮廓文字，限定其原始对象 ID、名称、坐标、底图和逻辑尺寸；不等同于当前浅色正常拓扑。

换业务时设置 `false`：保留原地图底图和建筑图标风格，按 objects 生成新文字和节点；用 `edges: [{"from":"north-cloud","to":"east-cloud"}]` 生成对象关系。名称不能继续留在原矢量路径里。

坐标是底图像素坐标，不是经纬度。生成器不执行地理编码。对新地理位置要根据底图手工确定或使用项目已有投影；不要把示例坐标称为真实地理定位。非地域业务可替换为园区/产线/业务拓扑底图，并同步坐标和尺寸。

底图必填，品牌和欢迎页徽标可省略。素材使用 `./assets/...` 内的文件路径，分隔符使用 `/`，路径不含 `..`。额外素材通过 `--assets` 复制到 `assets/custom`。素材目录内的符号链接须指向该目录内可解析的目标，目录链接不能形成循环。底图替换后验证对象热点、任务气泡和缩放边界。

## 校验

`node scripts/validate-config.cjs` 检查 ID、状态映射、任务引用、进度、坐标、指标配置、时区和主要素材路径。构建时还确认配置引用的是实际文件。通过校验后仍需核对指标口径和数据来源。

时间选择默认四项：最近三天 72 小时、最近一周 168 小时、最近一个月 720 小时、最近半年 4320 小时，默认最近一周。月、半年为滚动 30／180 天，可在 `periods` 中按需求扩展；`defaultPeriod` 须对应实际选项。

## 独立关注事件与数据中心四卡

新配置提供 `attentionEvents`，每条含 `id / title / detail / status / updatedAt / taskIds / capabilityIds / objectId`。状态为 manual、processing、queued、paused 或 closed；taskIds 可为空或有多项，引用必须存在且属于声明能力。事件按自己的更新时间过滤，已关闭事件退出关注区；任务完成不自动关闭事件。显式空数组不回退为任务派生列表。旧配置缺省此字段时仅为兼容保留派生展示。

`attentionEvents[].cardDescription` 是可选的首页描述。提供时填写非空文本，省略时卡片使用 `detail`。详情中的 `detail` 保存事件原文。写作和两行验收见[生成事件卡描述](home-modules/attention.md#生成事件卡描述)。

`summaryMetrics[].relatedCapabilityIds` 声明成效关联的业务能力，不能把这层关系理解为任务数与指标值必须相等。业务结果快照使用 value／chart／snapshot／help，说明来源和窗口；source 为 taskCount 或 completionRate 时才按任务台账计算。

`data-center-four-cards.config.json` 复用 313 条既有数据中心记录，把 4 条 UC2 黄金基线挖掘从检查类单列。四卡展示进行中／总任务；综合态覆盖全部可见能力，成效采用已确认设计稿的 92%、11/261、90%、3280，单卡选择使用对应业务配置；内置完整事件库为 8 条，按当前业务与时间筛选展示，事件可以关联多条任务。示例仅调整部分时间以验证 3／7／30／180 天筛选，不扩写业务字段，也不把该四卡作为普通首版默认。
