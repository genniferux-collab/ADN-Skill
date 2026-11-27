# 事件详情使用指南

`linked` 与 `detail` 共用事件工作区。详情使用宿主顶栏、导航、离线资产和完整 Composer。来源决定展示的步骤、产物、时间和状态，业务正文通过 `renderArtifact` 接入。生成命令见[套件入口](../SKILL.md)。

## 先选择来源

| 入口 | 取数与行为 |
| --- | --- |
| 首页关注卡或「更多」 | 按事件 ID 打开同一详情。优先业务适配器或 `eventDetails[eventId]`。数据中心演示可使用同 ID 的项目快照。[字段来源](data-center-fields.md#事件详情) |
| 真实业务 `source` | 仅呈现来源中的阶段、证据和回执。缺完整详情时，用相同对话栏展示事件及关联任务。无事件保留空态。回看已有记录不启动执行。 |
| 快捷命令或推荐场景 | 先打开待发送工作区。显式发送后登记请求并保留请求身份；匹配的数据中心命令演示使用对应事件预置，真实接口使用请求回执。失败保留草稿和附件。[三条入口](page-linking.md#三条工作区入口) |
| 原作者演示 | `--mode detail --detail-preview demo --detail-case original` 运行完整时序。另有 `content`、`empty-step`、`overflow`、`parallel`、`paused`、`welcome`，覆盖生成进度、无产物步骤、标签溢出、并行、暂停和指令模板。24／3／2 和演示计时仅用于作者示例。 |

业务状态以来源为准。生成结束和 100% 进度均可与待人工核验并存。演示沿用原报告的来源标识；页面只使用原稿或业务配置提供的控件、文案和数值。

## 故障治理事件

内置 `fault` 能力按事件所属站点、任务阶段和关联对象组织分析。从关注卡或抽屉进入嘉定故障时，按[过程画板](detail/integration.md#过程画板与阶段结论)展示已完成证据、正在生成的内容及来源中的阶段结论。视觉基准为 [Pixso「意图响应阶段-过程」](https://pixso.net/app/design/EK7Fip1D5gCfj8ZkWp3wzQ?page-id=3%3A1&item-id=3%3A91855)。

其他故障按各自记录展示。处置中的事件读取可用证据；待执行、暂停或待人工核验分别采用接管检查、恢复前复核或处置回验建议。真实输入提供的时间、数值与根因进入事实卡，建议只说明下一步可核验的内容。[数据中心快照](data-center-fields.md#事件详情)

## 按改动读取

先用[术语表](detail/terminology.md)区分左侧生成卡、最终结论卡和右侧画布产物。下表给出各模块的规则、实现和可复现的浏览器入口，详细核对项见[详情验收](acceptance.md#详情验收)。

| 修改模块 | 规则 | 实现 | 浏览器验收入口 |
| --- | --- | --- | --- |
| 事件来源、只读记录、回调与返回 | [字段与返回](page-linking.md#字段来源与返回对照) | [来源校验](../assets/starter/src/event-experience.js)、[事件入口](../assets/starter/src/event-detail.jsx) | 首页和「更多」打开同一事件；核对状态、关联任务和返回焦点 |
| 共享对话栏、步骤和结果卡 | [LUI 视觉](detail/components.md#4-落地版-lui)、[步骤状态](detail/integration.md#2-执行状态与展开行为)、[结果卡片图例](detail/result-cards.md) | [对话组件](../assets/starter/src/event-framework/conversation.jsx)、[工作区](../assets/starter/src/event-framework/event-workspace.jsx) | 逐张打开运行、完成、暂停和待核验事件；核对气泡、步骤胶囊、最终大卡和画布定位 |
| 产物可见性、定位、页签与滚动 | [内部交互](detail/integration.md)、[公共画布](detail/components.md#7-公共画布) | [状态模型](../assets/starter/src/event-framework/model.js)、[工作区](../assets/starter/src/event-framework/event-workspace.jsx) | 在原作者示例定位辅助产物、打开最终报告页签并返回全景 |
| 故障过程画板 | [过程与阶段结论](detail/integration.md#过程画板与阶段结论) | [过程组件](../assets/starter/src/event-framework/intent-process.jsx)、[画板样式](../assets/starter/src/event-framework/intent-process.css) | 从首页与匹配的演示指令进入嘉定故障；核对历史、活动步骤、证据和「仅看结论」 |
| 欢迎、参数模板和发送 | [Aico 引导页](detail/components.md#6-aico引导页)、[公共输入](shared-spec.md#首页紧凑入口与统一完整输入) | [Composer](../assets/starter/src/event-framework/composer.jsx)、[请求回执](../assets/starter/src/request-detail.jsx) | 选择模板、编辑后返回、重进、显式发送；核对草稿、附件和回执 |
| 业务表格、只读字段和报告 | [标准组件](detail/standard-components.md)、[配置检查](config-check-implementation.md) | [业务正文渲染](../assets/starter/src/event-detail.jsx) | 周期检查报告与辅助明细分别定位，核对字段、表格和当前审核状态 |
| 主题、图标与公共动效 | [Token](detail/tokens.md)、[图标](detail/icons.md)、[动效](detail/components.md#9-公共动效与交互视觉) | [主题](../assets/starter/src/event-framework/theme.css)、[动效](../assets/starter/src/event-framework/motion.jsx)、[占位](../assets/starter/src/event-framework/preparing.jsx) | 同一事件切换主题；以作者生成、暂停用例核对动效及减少动态偏好 |

现有工程接入包内实现时遵循[工程原则](detail/engineering.md)。跨模块贡献按[协作合并](runtime-and-distribution.md#协作合并)保留双方的用例和视觉证据。
