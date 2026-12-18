# LUI 与画布：接口及交互规范

本页维护详情工作区内部状态和交互。跨页身份、业务回执与返回归[页面联动](../page-linking.md)；尺寸与视觉归[组件规范](components.md)。

## 1. 数据关系与接入边界

`EventWorkspace` 接收 `event`、`steps`、`artifacts` 和回调；`renderArtifact` 渲染业务正文。真实详情缺 payload 时展示只读事件与关联任务。字段见[详情契约](../page-linking.md)。

| 关联 | 规则 |
| --- | --- |
| 步骤 → 产物 | 用稳定 ID。每步 `artifactIds` 支持零到多个，兼容旧 `artifactId`。每个产物最多归属一个步骤。空步骤保留执行说明、隐藏产物标签和定位按钮。 |
| 画布顺序 | 按步骤及其 `artifactIds` 的顺序排列，独立产物在最后。最终报告可以独立存在。 |
| 结论入口 | `finalArtifactId` 指最终大卡，旧数据缺该字段时兼容末项。其余已就绪产物在所属步骤下显示小胶囊。 |
| 产物类型 | `artifactType` 决定报告、文档、告警等业务外观，`kind` 决定表格、报告、编辑器等正文布局。 |

## 2. 执行状态与展开行为

真实工作区按来源 `phase` 展示；打开已有记录保留实际进度。仅数据中心显式配置的[可执行本地示例](../detail-guide.md#故障治理事件)从首次点击开始推进。原作者演示使用其独立时序。

| 状态 | LUI | 画布 |
| --- | --- | --- |
| `thinking` | 显示思考，隐藏未开始的步骤 | 首次无产物时显示全幅点阵准备态，保留已有轮次画布 |
| 当前步骤执行中 | 默认展开，显示进行中节点与 `runningText` | 按真实进度占位或生成当前产物 |
| 当前步骤 `completed=true` | 同次更新完成节点、`description`、已就绪产物标签 | 显示结果并重新定位顶部 |
| 下一步开始 | 前序保留完成，当前步展开，未来步骤隐藏 | 保留前序结果，开始下一产物 |
| `complete` | 结论正文结束后出现最终卡和工具栏；默认收起过程及单步 | 展示全部结果 |

- `activeIndex` 标识当前步骤，前序均完成。一对多步骤的全部产物和工作都完成后再设 `completed`，可提前于下一步标记。原型完成后停留约 2 秒；业务接口按实际事件推进。
- 点击步骤标题切换其展开并记录选中。思考与各步骤可分别展开；手动折叠保留至下次进度变化。已完成且仅有历史条目的步骤也可展开。`completeBehavior` 默认 `collapsed`，可显式 `expanded`；重开总过程时，单步默认收起。
- 思考正文生成完毕后自动收起。执行步骤与执行子步骤完成后可短暂停留展示结果，下一节点开始时自动收起前序内容。演示可沿用约 2 秒的停留，业务接口按实际进度推进。已完成的思考和步骤可手动重新展开。
- 连线按同一层级真实可见的节点关系显示。已完成节点有后续节点时保留两者之间的连线；运行中的末项、没有可见后续的节点及折叠分组内的节点不延伸连线。收展时保持标题和节点轴对齐。
- 外部点击／Escape 只关闭对应菜单。未定义的失败、取消态由业务提供视觉。

## 3. 产物呈现与一致性

### 加载、生成与标签

- `loadingStage=preparing`（兼容旧 `placeholder` 和缺省值）隐藏标题及正文，显示 `PreparingCanvas`。报告或复杂表格骨架已就绪可用 `skeleton`，真实内容开始绘制时用 `content`。两者都属于生成态。
- `generationMode` 默认 `sequential`，明确要求并行时用 `parallel`。`activeArtifactIndex` 指步骤内的当前产物，前序已就绪、后续隐藏。`showWhileGenerating` 允许图谱等由业务渐进绘制。
- `visible && !generating` 时才发布标签、预览和独立页签。当前步骤仍执行时保留已就绪的前序胶囊。超两行时 `+N` 浮层支持悬浮、键盘聚焦、定位和 Escape，宽度或字体改变后重新测量。[标签几何](components.md#产物标签与溢出浮层)

### 过程画板与阶段结论

`canvasVariant: "intent-process"` 用 `canvasHeadingStepId` 关联诊断标题。左栏按配置顺序展示步骤，证据胶囊双向定位所属步骤。可选历史由步骤的 `history` 字段控制，独立于右侧画布的筛选模式。[故障示例](../detail-guide.md#故障治理事件)

「仅看结论」默认隐藏，用户要求时由事件详情配置 `showConclusionFilter: true` 显示，初始未勾选。勾选后显示来源中的阶段结论及已就绪证据，暂无结论时显示空态。取消勾选恢复全景；点击结论内的证据胶囊则恢复全景并定位原卡。筛选只改变显示范围。

### 最终结论卡片

结论逐段显示 `event.conclusionBlocks`，缺省取 `summary`。普通重渲染保留进度，复制与显示共用原文。来源完成后呈现[最终卡的类型、时间、摘要与动作](result-cards.md#接入最终产物)。同一最终产物的左卡、右侧标题及页签按[图标映射](icons.md#最终结论卡片固定图标)复用素材，辅助胶囊沿用系统图标。

## 4. 双向定位

| 入口 | 目标与展开行为 | 高亮 |
| --- | --- | --- |
| LUI 步骤定位 | 必要时回全景，滚动整个步骤分组 | 清除旧产物描边 |
| LUI 标签／报告卡主体 | 必要时回全景，定位该产物 | 约 2.4 秒单卡彩色描边 |
| 报告卡「预览」 | 打开或激活报告独立页签 | 保留全景滚动位置 |
| 画布步骤定位 | 显示 LUI，展开总过程和目标步骤 | 无描边 |
| 普通步骤产物的内容区域点击／Enter | 显示 LUI，展开所属过程及步骤，滚动到对应胶囊 | 胶囊 1px 定位边框 |
| 最终产物的内容区域点击／Enter | 显示 LUI，滚动到结论卡，保留全部原展开状态 | 结论卡 1px 定位边框 |
| 画布内部按钮、表单、筛选、链接 | 只执行业务操作 | 无反向定位 |

重复操作同一目标也须重新定位。隐藏目标先显示或展开，待布局提交后下一帧用 CSS 像素量取目标相对容器的坐标，校正宿主缩放。只滚动目标侧容器。[滚动实现](../../assets/starter/src/event-framework/scroll-to.js)

### 显式定位与缩放

显式定位先切回目标视图，展开所属轮次、步骤和子步骤，等待布局稳定再测量。按容器实际缩放比例换算坐标。目标上方优先保留视口高度的 24%，高卡收紧至最小 24px，首尾受滚动范围限制。标签在溢出列表时高亮 +N 并提示目标名称。浮层、滚动条拖拽使用各自容器坐标。自定义滚动容器添加 data-framework-scroll 以复用公共悬浮滚动条。

## 5. 自动跟随与人工查看

两侧独立跟随当前步骤或产物。LUI 内思考正文、嵌套子步骤和产物标签持续生成时，随内容增长保持最新输出可见；手动向上查看、拖滚动条或显式定位后，后续生成保留当前阅读位置。占位切结果后重新测量，使新卡顶部尽量进入可视区；尊重原有滚动边界。自动跟随保持普通外观。手动向上查看、拖滚动条或显式定位会暂停该侧跟随，新任务恢复。保持原稿控件范围。

## 6. 页签与布局状态

产物页签以 `artifactId` 去重，重复打开激活原页签。使用方向键、Home、End 切换，Delete 关闭聚焦的产物页签；关闭激活页签后返回全景并恢复焦点。页签内容保持挂载，以 `hidden` 切换，保留内部状态和滚动位置。放大／还原只改布局，保留输入、附件及步骤。所有独立页签由业务渲染，省去重复的公共标题和背景。

## 7. 导航、引导页与服务回调

### 公共导航与统一创建

沿用首页公共外壳、宿主路由及同一预览入口。生成命令见[套件入口](../../SKILL.md)，嵌套路由与资产见[工程原则](engineering.md)，返回行为见[页面联动](../page-linking.md)。

### 引导页与业务回调

引导页用面板操作行，详情用事件标题栏。[区域区别](terminology.md#5-引导页与详情页的场景差异)

- 沿用已启用的导航入口。唤起当前会话保留事件 ID 与草稿。推荐项、快捷命令和斜杠菜单在 linked／detail 下进入待发送工作区；home 沿用首页原流程。选择本身不创建请求。
- 显式发送由 `onSubmit` 登记请求。附件随请求传递；`onVoice` 由业务处理权限和识别。发送失败保留草稿与附件，成功按[请求身份与回执](../page-linking.md)接续。
- 复制处理剪贴板写入失败；赞／踩本地互斥并调用 `onFeedback`；`onRegenerate` 由业务实现。真实业务操作由适配器接管。

### 指令选择与参数化模板

欢迎、待发送及详情复用 Composer。已在工作区时切换命令只更新所选命令。选择模板替换当前参数，关闭或返回保留命令、草稿和附件；清除命令将参数序列化为普通文本。Escape／点击输入区外只关闭对应面板。

| 配置 | 绑定与校验 |
| --- | --- |
| `shortcuts[].templates[]` | 每项 `{id,title,category,segments}`，按 `category` 分类。业务模板覆盖演示目录，缺目录时取命令 `prompt` 生成普通模板。 |
| `segments` | 普通文本或字段 `{key,label,placeholder,value,required,options}`，键稳定且唯一。有 `options` 时用受控 Select，默认配置值或首项；否则用受控 Input，初始为空，提示依次取 `placeholder`、旧 `value`、`label`。 |
| 发送 | 必填由 `required` 决定；必填齐全、正文非空且未超 `limit` 才可提交。处理 IME，选择下拉项时 Enter 只确认选项。提交 `{text,files}`，可另带 `commandId/templateId/parameters`；提示文本不进正文。 |

## 8. 接口索引与验收

`EventWorkspace` 常用参数包括 `event, steps, artifacts, phase, activeIndex, activeArtifactIndex, generationMode, completedAt, duration, completeBehavior, motion, paused, newConversation, luiOpenRequest, shortcuts, disclaimer, renderArtifact, onSubmit, onRegenerate, onFeedback, onVoice, onBack, onNewConversation`。默认 `phase=thinking`。

`renderArtifact(artifact,presentation)` 提供 `visible/generating/loadingStage/phase/activeIndex`；`PreparingCanvas` 可独立使用。`motion.speed` 默认 48，`motion.enabled=false` 关闭文字动效，减少动态偏好自动降级。`paused` 暂停公共动效，业务任务状态另取来源。

按[详情验收](../acceptance.md#详情验收)实测所改入口。完整详情核对阶段、产物、定位及页签；只读记录核对其现有证据。

## 多轮执行

- 执行子步骤可选 format 为 command，description 提供多行命令文本。沿用 StreamText 的逐字显示和减少动效逻辑，只展示文本。
- 单轮沿用原接口。用户确认后由业务侧提交下一轮，保持同一会话，向 EventWorkspace 传当前步骤与产物，并按先后顺序传入已结束的 previousRounds。确认未成功时保留原轮，不提前生成结果。
- 每个历史项包含 id、prompt、steps、artifacts，可带 summary、completedAt 和 finalArtifactId。轮次、步骤、子步骤与产物 ID 在会话内唯一且稳定。历史轮只读回显，保留原结论及画布，当前轮独立推进和收起。跨轮定位只展开目标路径，不重播历史。
- 结果卡随业务状态更新。将 dispositionStatus、摘要、证据、可用操作一起传回原产物。用户确认、执行成功和处置完成是不同节点，不根据按钮点击或展示时长推测状态。
- 步骤启动即发布对应画布区域。需要边生成边展示时设置 showWhileGenerating 为 true，通过 renderArtifact(artifact, state) 读取 generating、phase 和 standalone。保持同一产物 ID，原位过渡到结果。生成中不开放标签、下载或页签。
- 画布下载需同时设置 downloadable 为 true 并实现 adapters.downloadArtifact(artifact)。可用 downloadLabel 自定义文案。结果卡的业务操作仍使用 artifactActions。没有处理函数不显示下载入口。

### 流式速度与内容连续性

- 详情顶层 motion.speeds 支持 body（正文及结论）、thought（思考）、planning（规划）、command（命令行），值为每秒文本单元数。缺省依次使用 motion.speed、48。各项皆可省略，不设置时保持既有节奏。
- 主步骤或执行子步骤用 streamKind 指定文本类型。思考子步骤和 format 为 command 的执行子步骤自动匹配。规划只是一类文本，无需增加专属卡片。业务进度由调用方驱动，速度不改变执行状态或触发下一步。
- 生成中已有内容的产物保留原节点，完成时平滑过渡高度。全景与独立页签共享内容实例和输入状态，分别记录滚动位置。全屏切换保持可见标题的相对位置，正文与意图交互区限宽 1080px。人工滚动可中断自动定位。
