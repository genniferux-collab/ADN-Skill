# LUI 与画布：接口及交互规范

区域、组件及子元素名称统一见[术语表](terminology.md)，行为与样式描述按该表指明层级。

本文仅为详情工作区内部交互规则入口。跨页字段、业务状态及返回以[页面联动](../page-linking.md)为唯一契约；模式与创建命令见[主入口](../../SKILL.md)。尺寸及视觉见[组件规范](components.md)，图标见[图标目录](icons.md)，工程见[工程原则](engineering.md)。

本文的 LUI 规则描述当前默认的落地版；目标态概念版尚待定义。画布为两者共用，不分版本。后续未明确指定其他 LUI 版本时，继续完善并验证落地版。

## 1. 数据关系与接入边界

业务详情向 EventWorkspace 提供 event、steps、artifacts 和回调；套件按真实产物 content 渲染只读内容。框架管理过程、加载呈现、定位、页签和滚动，不生成业务报告、拓扑或后端数据。没有真实详情 payload 时使用只读记录态，不进入下述执行流程。实际配置 schema 以页面联动为准，下面的对象仅说明内部关联。

```js
event = {id:'event-1', title:'事件标题', prompt:'用户指令', thought:'处理说明', summary:'最终结论'};
steps = [{id:'context', title:'获取上下文', runningText:'正在获取…', description:'已获取上下文。', artifactIds:['context'], completed:false},
         {id:'finish', title:'整理结果', runningText:'正在整理…', description:'已完成整理。', artifactIds:[], completed:false}];
artifacts = [{id:'context', title:'上下文', icon:'artifact', surface:'plain'},
             {id:'result', title:'检查报告', artifactType:'report', kind:'table', surface:'plain'}];
```

- 用稳定 id 关联，不能按展示序号反推；artifactIds 支持一对多，兼容旧 artifactId。每个产物至多归属一个步骤。
- 画布按步骤顺序及每步 artifactIds 排列，未归属产物排在最后。来源用 finalArtifactId 指定最终结论卡，其他已生成产物按所属步骤显示小胶囊。兼容未指定主产物的旧数据时，沿用末项作为最终结论。
- 无产物步骤配置空 artifactIds，不显示产物标签或步骤定位按钮。最终报告可以独立存在，不强挂在最后一步下。
- artifactType 是报告/告警业务类型，kind 是 report/table/editor 等内容布局，两者独立。

## 2. 执行状态与展开行为

真实工作区按来源 phase 展示 thinking／running／complete；新执行可逐步呈现，历史回看呈现已有状态。进入页面本身不启动执行或重播定时器；仅有来源支撑时使用完成态。完成后的默认收起与首次进入状态是两个不同规则。

| 状态 | LUI | 画布 |
|---|---|---|
| thinking | 展示思考，未开始的步骤隐藏 | 公共前置占位，不展示实际产物 |
| 当前步骤执行中 | 当前步骤默认展开，显示进行中节点和 runningText | 当前产物占位或按真实进度生成 |
| 当前步骤 completed=true | 完成节点、description、已完成产物标签同步出现 | 同次更新显示结果，并重新定位顶部 |
| 下一步开始 | 前序保持完成，当前步骤默认展开，未来步骤隐藏 | 保留前序结果，开始下一个产物 |
| complete | 输出结论，随后显示最终产物卡片和工具栏；默认收起过程及单步 | 展示全部结果 |

- activeIndex 指当前步骤；前序视为完成。当前步骤可用 completed=true 提前标记结束，不必等下一步开始。
- 同一次业务状态更新提交结果及步骤完成状态，不能出现右侧已完成而左侧仍在进行中的情况。一对多步骤须完成全部产物及工作后才设 completed。
- 原型演示在完成后保留结果约 2 秒再开始下一步，尤其适用于占位直接切结果的场景；停留期间保持完成状态。真实后端由任务事件驱动，不人为阻塞执行。
- 选中与展开独立。点击步骤标题只切该步骤展开并记录选中；思考区与各步骤互不干扰。用户手动折叠保留到下一次进度变化。
- completeBehavior 默认 collapsed，明确需要才用 expanded；重新展开总过程时，小步骤默认收起。
- 外部点击/Escape 只关闭对应菜单，不遍历关闭所有 details。取消、失败等未定义视觉须由业务补齐。

进行中的思考与步骤节点均不画连接线，不预判当前是否最后一步；完成节点仅在已有真实可见后续节点时显示连接线，最后一个节点不画。思考完成但尚无真实步骤时也不画线；回看按实际关系显示，不用预置未来steps提前连线。连线不改变正文缩进或布局占位。

## 3. 产物呈现与一致性

### 加载、生成与标签

- 未准备好使用 loadingStage=preparing，兼容旧 placeholder 和未传值：隐藏标题与正文，完整展示公共 PreparingCanvas 前置动效。
- 报告/复杂表格结构已准备好时可用 skeleton；真实开始绘制内容时可用 content。content 仍为生成态，不代表完整结果已完成。
- 默认逐个生成，generationMode=sequential；仅用户明确要求并行时用 parallel。activeArtifactIndex 指步骤内当前产物，前序保留结果，后续隐藏。
- 标签与画布是同一产物的不同表现。只有 visible && !generating 才显示产物标签；占位、骨架和内容生成阶段均不提前公布标签。步骤仍进行时，前序已完成产物标签可以保留。
- showWhileGenerating 允许业务接管图谱等渐进生成；最终就绪仍需提交完成状态。不要用原型定时器冒充真实任务进度。
- 标签横排、间距 8px、最多两行，超出预留 +N；悬浮/键盘聚焦查看剩余标签并定位，Escape 关闭。浮层不被回答卡片裁切，宽度或字体变化后重新计算。

### 过程画板与阶段结论

在 `canvasVariant: "intent-process"` 的全景画布，用 `canvasHeadingStepId` 关联诊断标题。左侧历史记录与当前查询分层显示，已生成的证据胶囊定位右侧产物；反向定位找到产物所属的实际步骤。正在生成的产物仅显示加载状态。预览、键盘定位及独立页签在产物就绪后可用。

画板显示「仅看结论」复选框。勾选后显示来源提供的阶段结论和已就绪的证据入口；尚无可展示结论时显示空态。取消勾选恢复全景；点击结论内的证据胶囊恢复全景并定位原卡。最终报告按来源的完成阶段出现。筛选不改变业务阶段，也不启动加载计时。

### 最终结论卡片

- event.conclusionBlocks 可按段输出，未传时使用 summary。数据引用保持稳定，普通重渲染不重播文字。
- 回看时保留来源时间。摘要、时间、告警处置状态与可执行动作按[结果卡片的接入规则](result-cards.md#接入最终产物)呈现。
- 同一最终产物的结论卡片、画布标题和产物页签共用同一图标资产及业务状态，仅尺寸按容器规范变化。
- 步骤标签、溢出标签使用系统图标，不套用质感结论图标；普通产物的标签与画布标题共用系统图标。类型与告警状态的精确资产映射见 icons.md。

## 4. 双向定位

| 入口 | 定位目标与展开行为 | 高亮 |
|---|---|---|
| LUI 步骤定位按钮 | 必要时切回全景，滚动画布对应步骤分组 | 不加描边，清除原产物高亮 |
| LUI 产物标签 / 结论卡片预览 | 必要时切回全景，滚动对应画布产物 | 单卡约 2.4 秒彩色描边 |
| 画布步骤定位按钮 | 显示 LUI，展开总过程及目标步骤，滚动到该步骤 | 不加描边 |
| 画布普通步骤产物内容点击 / Enter | 显示 LUI，展开所属过程和步骤，滚动到对应标签 | 对应标签 1px 定位边框 |
| 画布最终产物内容点击 / Enter | 显示 LUI，直接滚动到结论卡片；保留总过程及所有步骤原有展开状态，即使最终产物关联步骤也不展开 | 结论卡片 1px 定位边框 |
| 画布内部按钮、筛选、表单、链接等 | 只执行业务操作 | 不触发反向定位 |

- 步骤定位与产物定位不可共用目标；多产物步骤定位整组，产物标签定位单卡。连续点击同一目标仍须重新定位。
- 目标隐藏先显示、展开，再于布局提交后下一帧测量。只滚动目标侧容器，不能用 window.scrollTo 或让整页随 scrollIntoView 跳动。
- DOM 几何使用 CSS 像素，结合目标与容器相对坐标计算，并校正宿主容器的缩放；具体实现见 scroll-to.js。

## 5. 自动跟随与人工查看

- LUI、画布独立管理自动跟随；步骤/当前产物变化时跟随目标侧当前内容。
- 占位切为结果时，在布局提交后下一帧重新测量并滚动画布，让新产物顶部进入可视区；不能仅在步骤开始时定位。受内容长度与滚动边界限制时，不额外添加空白强行置顶。
- 自动跟随不加彩色描边；只有明确的具体产物定位入口触发定位高亮。
- 用户手动向上查看、拖动滚动条或显式定位后暂停相关侧跟随，不立即抢回位置；新任务恢复。不添加恢复跟随按钮或播放控制栏。

## 6. 页签与布局状态

- 产物页签按 artifactId 去重，重复打开激活已有页签；关闭当前页签回到全景。
- 画布页签用左右方向键、Home 和 End 切换。可用 Delete 关闭聚焦的产物页签，关闭后焦点回到当前画布页签。
- 稳定挂载产物，用 hidden 切换而非卸载；保留内部业务状态及各页签滚动位置。
- 放大/还原只改变布局，保留 LUI、输入、附件、步骤状态。editor 独立页签不额外包公共背景卡片或重复标题，实际编辑器由业务接入。

## 7. 导航、引导页与服务回调

### 公共导航与统一创建

套件沿用首页公共外壳。详情只使用事件工作区，不单独挂载原框架 Shell、导航组件或旧皮肤。仅修改公共导航时按[公共规范](../shared-spec.md)找到首页对应规则，不创建事件或画布。

新建统一使用 `node "<skill-dir>/scripts/create-project.cjs" --out ./cockpit-demo --mode linked`；仅详情改为 `--mode detail --event <event-id>`，仅首页为 `--mode home`。三种模式均打开生成目录的 `index.page.html`，本地文件受限时用 `scripts/preview.cjs` 启动同一页面的预览服务。源码更新后运行生成目录的 `scripts/build.cjs`。

接入已有 React 工程时保留宿主路由和构建流程。事件内部资源位于 `src/event-framework` 与 `assets/event-framework`，运行库和字体由套件共用；嵌套路由与独立 CSS 输出需保持资源 URL 可达，弹层继承当前主题。入口、回调及页面状态归[页面联动](../page-linking.md)。

### 引导页与业务回调

引导页为面板级操作行，详情页为返回、事件标题及更多入口。切换场景不混用标题内容，区域边界见[术语表](terminology.md#5-引导页与详情页的场景差异)。

- 公共导航沿用首页已提供入口，不因旧框架支持更多菜单而自动加入对话历史或策略中心。返回由套件统一接线，不凭截图推断后台功能。
- 唤起当前会话不修改来源事件 ID 或清理会话；新请求由业务服务登记，不能为复用详情组件伪造关注事件。
- linked／detail 下，欢迎页推荐场景、快捷命令和斜杠菜单选择携草稿与附件进入待发送双栏工作区；选择不创建任务或事件，不提交。工作区模板只回填，发送才登记请求；home 保留原流程。入口及身份归[页面联动](../page-linking.md)。不显示深度思考按钮。
- onSubmit 沿用页面联动约定的统一提交入口，附件不自动上传，不自动推进原事件。onVoice 由业务处理权限及识别，无回调不虚构服务。
- 复制处理剪贴板失败；赞踩本地互斥并调用 onFeedback；onRegenerate 由业务实现，不自动执行设备写操作。主题继承公共应用。

### 指令选择与参数化模板

引导页、待发送工作区与事件详情复用完整 Composer。linked／detail 的欢迎态点击胶囊或斜杠菜单命令先进入待发送工作区，并显示当前命令、名称／清除入口和模板开关；已在工作区时只更新命令。模板按 category 分类，选择仅回填不发送。关闭模板或返回保留所选命令、草稿与附件；再次打开可换模板；清除命令将当前参数序列化为普通文本。Escape 或点击输入模块外只关闭对应面板，不折叠 LUI 其他区域。发送成功及失败的导航统一见页面联动。

shortcuts条目可提供templates数组覆盖演示目录；每项{id,title,category,segments}，segments由普通字符串及字段对象{key,label,placeholder,value,required,options}组成。key稳定且唯一；有options的是选择项，默认选value或首个选项，允许用户修改。无options的是填写项，初始为空，placeholder描述如何填写（未提供时兼容旧value提示，再回退label），提示内容不算已填值。是否必填仍由required配置，提示文本不决定必填性。业务接入需提供自身模板，不把示例设备/用户当真实查询目标。缺少目录时使用该指令prompt生成普通模板。选择新模板会替换当前模板和参数，不混用上次值。

普通字段用受控Input，枚举用ICT Select。仅必填字段已填写、序列化内容非空且不超limit时可发送；保持IME行为，下拉选择Enter不触发发送。onSubmit在原{text,files}基础上增加可选commandId/templateId/parameters；实际发送text不包含占位提示，任务仍由业务回调驱动。

## 8. 接口索引与验收

EventWorkspace 常用参数：event、steps、artifacts、phase（默认 thinking）、activeIndex、activeArtifactIndex、generationMode、completedAt、duration、completeBehavior、motion({enabled,speed})、paused、newConversation、luiOpenRequest、shortcuts、disclaimer、renderArtifact、onSubmit/onRegenerate/onFeedback/onVoice/onBack/onNewConversation。

renderArtifact(artifact,presentation) 的 presentation 包含 visible/generating/loadingStage/phase/activeIndex；PreparingCanvas 可单独使用。motion.speed 默认 48，enabled=false 关闭文字动效；减少动态偏好自动降级。paused 可暂停公共加载动效，不意味着业务后端暂停。其余资产、组件几何与 Token 以相应专项规范为准。

套件不默认运行框架演示定时器。无真实工作区数据时采用只读记录态。独立详情与首页均使用同一 `index.page.html` 入口，布局验收在实际浏览器视口进行。

完整详情按真实来源核查加载与标签时机、结果与节点同步、无产物步骤、结论副文本、图标一致性、定位、手动暂停跟随、页签及布局状态。仅记录态只检查可用内容，不要求缺失的执行效果。具体用例与跨页检查统一见[验收清单](../acceptance.md)，不依赖作者机器路径或 UC4 原项目。
