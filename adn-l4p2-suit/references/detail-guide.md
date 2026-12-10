# 事件详情使用指南

`linked` 和 `detail` 共用事件工作区、宿主导航及完整 Composer。按入口选择数据来源，再按改动查阅对应模块。

## 先选择来源

| 入口 | 展示与执行 |
| --- | --- |
| 首页关注卡或「更多」 | 用同一事件 ID 取业务适配器或 `eventDetails[eventId]`。数据中心示例可取同 ID 的快照。 |
| 真实业务 `source` | 阶段、产物、时间来自业务记录。缺完整详情时以同款对话栏显示事件和关联任务；缺事件显示空态。回看保留已有进度，100% 也可能待人工核验。 |
| 快捷命令或推荐场景 | 先打开待发送工作区，显式发送才登记请求。业务请求使用回执；匹配的演示命令使用对应预置，提交失败保留草稿和附件。[入口与返回](page-linking.md#三条工作区入口) |
| 原作者演示 | `--mode detail --detail-preview demo --detail-case original` 保留原步骤、加载时序和报告。其余用例为 `content`、`empty-step`、`overflow`、`parallel`、`paused`、`welcome`。24／3／2、演示标识及计时只属于该示例。 |

## 故障治理事件

嘉定故障的 IFIT 查询按[过程画板](detail/integration.md#过程画板与阶段结论)显示已完成证据、当前加载、阶段结论。其他站点按各自阶段和对象取数。待执行、已暂停、待人工核验分别给出接管检查、恢复前复核、处置回验建议；事实卡中的时间、数值和根因取自该事件。[数据中心字段与快照](data-center-fields.md#事件详情)

外高桥 DC 出口 BGP 邻居中断是可执行的本地示例。`exampleEventDetails[eventId].demoExecution: true`、初始 `phase: "running"`。首次点击才启动同一实例，依次定位告警、诊断、处置、核验；离开详情后继续。验证结束后用 `finalArtifactId` 展示报告，取 `executionResult.summary` 更新本事件及 `executionResult.taskId` 引用的任务。完成后重进直接查看报告。普通快照、作者演示和业务适配器各用自己的状态来源。

## 子步骤最小示例

[示例配置](../assets/examples/substep.case.json)包含一个主步骤、一段思考、一个执行子步骤和一个画布产物。先用 `create-project.cjs --out ./substep-demo --detail-preview demo` 生成项目，再在项目中使用 `node scripts/upsert-case.cjs --case <skill-dir>/assets/examples/substep.case.json --target demo --prepend` 写入示例并重新构建。从首页「子步骤演示」进入。

`steps[].substeps` 按业务顺序填写，行内提供 `id`、`kind`（`thought` 或 `execution`）、`title`、`description` 和来源 `status`（`pending`、`running`、`complete`）。各步骤和子步骤的 ID 在详情内保持唯一。执行子步骤用 `artifactIds` 引用所属主步骤的产物。示例配置中的 `replaySubsteps: true` 让演示从思考播到执行，真实详情按来源状态展示。

## 按改动读取

| 改动 | 首读规则 | 源码入口 |
| --- | --- | --- |
| 事件字段、记录态与返回 | [字段来源与返回](page-linking.md#字段来源与返回对照) | [校验](../assets/starter/src/event-experience.js) · [事件入口](../assets/starter/src/event-detail.jsx) |
| 对话栏、步骤与最终卡 | [LUI 视觉](detail/components.md#4-落地版-lui) · [步骤状态](detail/integration.md#2-执行状态与展开行为) · [结果卡图例](detail/result-cards.md) | [对话组件](../assets/starter/src/event-framework/conversation.jsx) · [工作区](../assets/starter/src/event-framework/event-workspace.jsx) |
| 画布布局、定位、页签、滚动 | [公共画布](detail/components.md#7-公共画布) · [工作区交互](detail/integration.md) | [产物模型](../assets/starter/src/event-framework/model.js) |
| 故障过程画板 | [阶段结论与可见性](detail/integration.md#过程画板与阶段结论) · [Pixso 原稿](https://pixso.net/app/design/EK7Fip1D5gCfj8ZkWp3wzQ?page-id=3%3A1&item-id=3%3A91855) | [过程组件](../assets/starter/src/event-framework/intent-process.jsx) · [样式](../assets/starter/src/event-framework/intent-process.css) |
| 欢迎页、指令与输入 | [Aico 引导页](detail/components.md#6-aico引导页) · [共用输入](shared-spec.md#首页紧凑入口与统一完整输入) | [Composer](../assets/starter/src/event-framework/composer.jsx) · [请求回执](../assets/starter/src/request-detail.jsx) |
| 表格、只读字段与配置检查报告 | [标准组件](detail/standard-components.md) · [配置检查](config-check-implementation.md) | [业务正文渲染](../assets/starter/src/event-detail.jsx) |
| 主题、图标与动效 | [Token](detail/tokens.md) · [原始图标](detail/icons.md) · [动效](detail/components.md#9-公共动效与交互视觉) · [自定义动效参考](detail/motion-library-references.md) | [主题](../assets/starter/src/event-framework/theme.css) · [动效](../assets/starter/src/event-framework/motion.jsx) · [占位](../assets/starter/src/event-framework/preparing.jsx) |

跨项目接入见[工程原则](detail/engineering.md)，组件命名见[术语表](detail/terminology.md)。从实际改动的入口运行[详情验收](acceptance.md#详情验收)。
