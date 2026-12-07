# 首页与详情联动契约

维护跨页身份、数据来源、草稿和返回行为。组件内部视觉见[首页模块](home-guide.md#首页模块索引)及[详情交互](detail/integration.md)。

## 模式与入口

| `experience.mode` | 首屏和已有事件入口 |
| --- | --- |
| `linked`（默认） | 从首页卡片或「更多」按事件 ID 进入详情，返回原首页。 |
| `detail` | 优先打开 `initialEventId`；省略时优先选首页业务范围内的未关闭事件，再回退首个可用事件。支持返回首页。 |
| `home` | 打开原首页事件摘要和关联任务。 |

生成参数 `--mode / --event` 写入对应配置。旧园区／算力配置省略 `attentionEvents` 时，首页沿用任务派生关注项；主动命令仍可发起。指定 source 且无独立事件时，已有事件详情显示空态。

## 演示与真实来源

随包数据中心配置启用 `experience.detailPreview: "demo"`；自定义配置省略此项时使用 `source`。同一详情外壳按以下来源呈现。

| 来源 | 入口与行为 |
| --- | --- |
| 业务来源 | `source`、非空 `eventDetails` 或已注册的顶层业务回调使详情走来源路径。用当前事件的配置和 `loadEventDetail` 接入权威步骤／产物，缺少材料显示事件记录，无事件显示空态。 |
| 项目快照 | 本地 `runtime.demo: true` 的 demo 按 `exampleEventDetails[eventId]` 呈现。普通快照停在来源阶段。已有事件始终按该 ID 打开。 |
| 可执行示例 | 显式 `demoExecution: true` 的进行中事件在首页卡片或「更多」首次打开时启动单次本地处置。离开后继续，重进沿用同一实例；核验完成后更新该事件和指定关联任务。关闭事件通常退出关注列表；此示例完成后退出「处置中」，在当前范围和时间的「全部」可复看报告。真实业务回调、已注册产物动作或 source 禁用本地推进。旧演示配置显式指定 `phase: "complete", autoplay: true` 时保留其历史回放兼容。 |
| 原作者流程 | `--mode detail --detail-preview demo --detail-case original` 独立运行完整示例；独立 detail 的 demo 没有事件时也可展示作者流程。作者的 24／3／2、完成时间及报告仅属于该演示会话。各 case、时序与画布见[详情指南](detail-guide.md)。 |

`demoExecution` 的事件、关联任务初始均在执行中，详情 `phase: "running"` 且有步骤与 `finalArtifactId`。`executionResult.taskId` 引用该事件的单个进行中任务，`summary` 提供核验后的结论。同一任务只交由一个本地示例推进；案例与报告规则见[故障治理事件](detail-guide.md#故障治理事件)。

## H10 业务关联与独立口径

任务统计读任务台账，待关注区读独立事件，成效读业务观测或已注明来源的快照。按能力、对象与任务 ID 关联；一事件可关联多项任务。新任务默认不创建事件，单项任务完成也不自动关闭事件。「更多」展示事件，可从该事件打开关联任务。可见能力与切业务后的摘要、成效、页签和地图范围按[H15 配置契约](business-config.md#新增卡片与业务切换的配置契约)。扩展网络业务时查[N01–N06](network-ops-basics.md)。

## H13 时间范围与独立窗口

默认最近一周，内置滚动 3／7／30／180 天，对应最近三天／一周／一个月／半年；已有自定义周期可保留。任务和事件各按自己的 `updatedAt` 及能力范围筛选；改变周期时保留业务选择。台账绑定成效随其范围更新，独立成果和历史曲线沿用自己的观测窗口。控件视觉与键盘操作见[智慧中台](home-modules/intelligent-middle.md)。

### 任务可观察状态

| 任务状态 | 任务列表和兼容派生关注项 | 地图与统计 |
| --- | --- | --- |
| 待人工复核 | 待您接管，显示人工标识与状态；100% 仍待核验 | 计入待复核 |
| 处置中 | 可筛选「处置中」，显示阶段和进度 | 计入正在运行，站点显示执行动效 |
| 待执行／已暂停 | 「全部」保留等待／暂停提示，在任务列表可分别筛选 | 待执行典型为 0%，暂停保留进度，两个状态均静止 |
| 已完成／已取消 | 完成项可筛选并查看结果；已取消从当前列表排除 | 前者计入完成统计；后者从总览及地图任务排除 |

执行阶段合计包含待执行、运行及暂停，「处置中」只计实际运行。独立事件页签按**事件状态**分组。

## 三条工作区入口

| 操作 | 工作区 | 数据变化 |
| --- | --- | --- |
| 欢迎页点快捷命令、斜杠菜单或推荐场景 | linked／detail 进入双栏待发送命令工作区，带入命令、草稿、模板参数与附件；home 沿用现有准备流程。右侧只呈现待发送状态。 | 选择及编辑模板仅准备输入。 |
| 欢迎页或待发送工作区发送 | 自由输入可直接发送。成功进入该请求的详情，home 保留首页回执；失败留在发起页。 | 成功仅登记返回的任务，首页按其能力、时间与状态更新。事件台账独立，source 的执行及结果取业务回执；demo 可显示独立示例。 |
| 首页卡片或「更多」点已有事件 | linked 打开同一事件 ID 的详情，home 打开事件摘要。 | 读取权威记录或对应示例。仅上节显式可执行的本地示例在首次进入后推进。 |

**草稿范围**。紧凑入口与欢迎页共用一份草稿；不同命令、不同事件／执行各自保存文本、附件和模板参数。同一输入种子重进命令恢复原稿，默认 prompt 不覆盖。欢迎页明确编辑新输入时开启新草稿，发生冲突可点「返回保留的草稿」切回。成功只清除该次已提交输入，失败保留草稿与附件；切页不会自动上传或持久化附件。

## 字段、来源与返回对照

| 首页字段 | 详情字段或呈现 | 状态／数据来源 | 返回行为 |
| --- | --- | --- | --- |
| `attentionEvents[].id` | 来源事件标识；有工作区时为 `event.id` | 独立事件源；不是任务 ID | 保持同一来源身份；记录不可见时撤销失效选中 |
| `title` | 事件标题 | 来源事件原文；真实详情可提供其已确认标题 | 不将生成回答覆盖首页标题 |
| `objectId`、对象名称／位置 | 关联对象与位置 | 对象台账；`location` 为展示位置，不反推对象 ID | 保留地图视角；更新后按有效对象恢复定位 |
| `taskIds[]` | 关联任务列表；选择后查看该任务 | 完整任务台账，一事件可关联零条、一条或多条任务 | 各任务分别更新，不默认用第一条代替整个事件 |
| `capabilityIds[]` | 相关业务能力 | 已有能力定义与有效引用 | 恢复原业务选择；不因进入其他关联任务改变首页范围 |
| `detail` | 事件摘要／记录正文 | 事件源原文 | 保留业务原文；本地可执行案例的阶段摘要由其运行实例提供 |
| 事件 `status` | 事件状态 | 事件权威源：`manual / processing / queued / paused / closed` | 按最新状态筛选；本地闭环的「全部」例外见[来源规则](#演示与真实来源) |
| 关联任务 `status / phase` | 每条任务状态及业务阶段 | 任务权威源与首页状态映射 | 按任务台账重新计算卡片和地图执行状态 |
| 任务 `progress` | 该任务进度百分比 | 任务源的 0–100 数值 | 不从百分比推断任务完成或事件关闭 |
| 事件／任务 `updatedAt` | 各记录更新时间 | 各自的毫秒时间戳与业务时区 | 分别按首页周期过滤；不当作 `completedAt` |
| 首页未提供 `steps / artifacts` | 按来源读取完整详情，缺少相应资料时显示记录态 | source 的 `eventDetails[eventId]`／适配器，demo 的 `exampleEventDetails[eventId]` | 详情展示独立于首页任务和事件状态 |
| 首页未提供结果生成时间 | source 的 `completedAt / duration`，或标明演示的计时 | 真实来源与演示运行各自负责 | 不把示例完成时刻冒充业务完成时间 |
| 成效字段与图表 | 可引用相关业务结果，仍独立于步骤进度 | 范围成果配置、业务观测或已注明快照 | 使用自身来源和窗口，不按步骤数或任务进度重算 |

## ID 与状态边界

路由使用事件 ID；关联任务保留自己的 ID。`eventDetails` 以现有事件 ID 为键，条目中的 `event.id` 必须与键一致。工作区以「事件 ID，executionId 或空」识别一次执行。原执行续看保留草稿、页签与局部状态；来源提供新 `executionId` 时创建新的处理视图。

| 来源 | 含义 | 不能据此推断 |
| --- | --- | --- |
| 任务 `awaiting-review`，进度 100 | 已有分析／结果仍待人工核验；属于 review 组 | 任务完成、事件关闭、自动处置成功 |
| 任务 completed 组 | 该任务已按业务规则完成 | 关联事件自动关闭，或其他关联任务完成 |
| 工作区 `phase=thinking / running / complete` | 本次回答与步骤、产物的呈现阶段 | 首页任务状态、告警处置状态或事件是否关闭 |
| 步骤 `completed=true` | 该步骤与其产物工作完成 | 所有步骤完成、业务问题闭环 |
| 事件 `status=closed` | 事件源明确关闭该事件 | 所有关联任务记录可以删除 |

`complete` 的回答可以展示仍待人工核验的业务结果。业务事件、任务状态分别由对应服务确认。

## 真实详情配置

`eventDetails` 为按已有事件 ID 索引的对象。以下字段描述当前可接入的只读工作区数据；未知事件、无效引用或错误状态在生成／接入阶段报错，不静默补造。

| 字段 | 契约 |
| --- | --- |
| `event` | 必填对象，`id` 等于索引键；可提供来源中的 `title / prompt / thought / summary / intent`，`conclusionBlocks` 为 `{as:'p'或'h3', text}` 数组 |
| `executionId` | 可选，来源提供的非空稳定执行 ID；同事件的新执行可重置工作区局部状态，路由与来源 `event.id` 保持原值 |
| `steps` | 必填数组，可为空；项含稳定 `id / title`，可有 `description / runningText / completed`；`artifactId` 或 `artifactIds[]` 引用本条目已有产物 |
| `artifacts` | 必填数组，可为空。项含稳定 `id / title`。`kind` 为 `ordinary / report / table / editor / alarm`，决定正文布局。左侧最终产物的 `artifactType` 见[结果卡片](detail/result-cards.md)。 |
| `canvasVariant / canvasHeadingStepId` | 过程画板可指定 `intent-process` 与一个已存在的诊断步骤 ID。产物归属仍取各步骤的 artifactIds。 |
| `showConclusionFilter` | 可选布尔值，默认隐藏「仅看结论」。为 `true` 时在过程画板显示复选框，初始未勾选。 |
| `event.processConclusion` | 可选阶段结论含 text、可选原文 emphasis 和 artifactIds。引用的证据全部就绪后才可展示。 |
| `step.history` | 可选历史记录数组。每项含 id、title、description，可附原文强调片段 emphasis 和已就绪证据的 artifactIds。省略或为空时仅显示该步骤的说明与标签。 |
| `step.initiallyExpanded` | 已完成步骤可在运行快照中指定首次展开。 |
| `finalArtifactId` | 可选，引用 `artifacts` 中一个已有 ID，指定左侧最终大卡和双向定位目标；右侧产物排列独立于此字段 |
| 产物状态与表面 | 告警从业务 `dispositionStatus` 取状态。`surface` 为 `plain / dots`，报告使用 plain。`loadingStage` 为 `preparing / skeleton / content`。 |
| 产物正文 `content` | 文本 `{type:'text', text}`、结构化值 `{type:'json', value}`、只读表格 `{type:'table', columns:[{key,title}], rows:[对象]}`、原文键值卡 `{type:'facts', fields:[{label,value,wide?,emphasis?,indicator?}]}`。`wide` 指定跨列，`emphasis` 为着错误色的原文前缀。来源提供分段结果时可使用 `indicator:{segments,highlighted}`，其中 `segments` 为 1–24 的整数，`highlighted` 为从左开始标红的段数，`value` 提供可读描述。该字段独立于 `emphasis`。 |
| 图标 `iconSrc` | 可选有效本地素材路径 `./assets/...`，不依赖作者目录或外部图标服务 |
| `phase` | 必填 `thinking / running / complete`，来自真实详情状态；running 时必填有效的零基 `activeIndex` |
| 其他展示字段 | 可有零基 `activeArtifactIndex`、`completedAt / duration` 来源字符串、`paused` 布尔值、`generationMode:'sequential'或'parallel'` |

网络故障记录态可呈现来源线索及核验建议。空步骤和缺失产物保持原样；允许独立最终产物，一步骤可关联多个产物，每个产物至多归属一个步骤。[故障治理事件](detail-guide.md#故障治理事件)

项目示例沿用同一 schema，可通过 `event.responseTitle` 显示来源状态，`motion.enabled: false` 可立即呈现已有内容。场景提供 `exampleEventId` 后，匹配其命令及原提示词的 demo 请求在显式发送后才展示对应预置；请求保留自己的回执与 ID。

## 业务回调与失败

- `loadEventDetail({eventId, event, tasks, signal})` 返回完整详情或 `null`。当前有效响应可更新快照；取消或过时的响应丢弃。失败时保留同一事件的上一有效详情和记录，并显示反馈。
- 工作区通过 `submitPrompt` 提交。`onSubmit({prompt, commandId, attachments, task, templateId?, parameters?})` 返回 `{task}`。无后端时登记待执行请求。source 按该任务 ID 读取 `result`，缺少结果显示空态，提交不会生成独立事件、额外报告或更改旧事件。
- 任务打开由业务导航接管或显示本地摘要，一次操作只开一个目标。`onBack` 恢复首页；已接入的任务／事件服务分别刷新，更新失败保留上一有效快照。

## 返回恢复与刷新

保留周期、业务选中状态（含综合态）、关注页签、指标折叠、列表滚动、地图视角、未发送草稿及附件／所选命令、主题和触发入口焦点。短列表在可用范围内恢复滚动。返回沿用原页签；只有切换业务时才归到「全部」。

按共享上下文中的最新任务、事件与成效重新派生界面，记录已删除或不再符合范围时清除失效高亮。已注册刷新回调时验证更新；纯本地使用会话快照。验收按[联动验收](acceptance.md#联动验收)。
