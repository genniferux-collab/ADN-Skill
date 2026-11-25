# 公共图标索引

本文件列出公共图标名称及原始资产。完整可用名称以 assets/event-framework/icons/manifest.json 为准；几何来自原始资源，分组SVG按viewBox独立裁出。

| name | 文件 | 来源 |
| --- | --- | --- |
| artifact | assets/event-framework/icons/artifact.svg | generic artifact #DFDFDF |
| assistant | assets/event-framework/icons/assistant.png | shell-assistant.png |
| attachment | assets/event-framework/icons/attachment.svg | lui-input-actions.svg |
| back | assets/event-framework/icons/back.svg | lui-back.svg |
| brand | assets/event-framework/icons/brand.svg | shell-brand.svg |
| chat | assets/event-framework/icons/chat.svg | shell-chat.svg |
| checks | assets/event-framework/icons/checks.svg | shell-checks.svg |
| close | assets/event-framework/icons/close.svg | original Lucide registry: x |
| command-change | assets/event-framework/icons/command-change.svg | lui-command-change.svg |
| command-check | assets/event-framework/icons/command-check.svg | lui-command-check.svg |
| command-document | assets/event-framework/icons/command-document.svg | lui-command-document.svg |
| completed | assets/event-framework/icons/completed.svg | lui-completed.svg |
| copy | assets/event-framework/icons/copy.svg | lui-response-tools.svg |
| dislike | assets/event-framework/icons/dislike.svg | lui-response-tools.svg |
| expand | assets/event-framework/icons/expand.svg | canvas-area original path |
| file | assets/event-framework/icons/file.svg | lui-report-file.svg |
| help | assets/event-framework/icons/help.svg | shell-help.svg |
| home | assets/event-framework/icons/home.svg | shell-home.svg |
| info | assets/event-framework/icons/info.svg | lui-disclaimer.svg |
| like | assets/event-framework/icons/like.svg | lui-response-tools.svg |
| locate | assets/event-framework/icons/locate.svg | lui-step-locate.svg |
| menu | assets/event-framework/icons/menu.svg | shell-menu.svg |
| microphone | assets/event-framework/icons/microphone.svg | lui-input-actions.svg |
| more | assets/event-framework/icons/more.svg | lui-more.svg |
| navigation | assets/event-framework/icons/navigation.svg | shell-navigation.svg |
| open-tab | assets/event-framework/icons/open-tab.svg | artifact-open-tab.svg |
| panorama | assets/event-framework/icons/ic_ict_deployment.svg | 用户2026-10-29确认的全景画布固定图标，14×14 |
| processing | assets/event-framework/icons/result_dark_180.webp | 用户提供深色进行中动效 |
| regenerate | assets/event-framework/icons/regenerate.svg | lui-response-tools.svg |
| remarks | assets/event-framework/icons/ic_public_remarks.svg | Pixso 浅色「意图响应阶段-过程」会话卡 3:93286 / 3:93356 |
| resource | assets/event-framework/icons/resource.svg | shell-resource.svg |
| restore | assets/event-framework/icons/restore.svg | canvas-area original path |
| search | assets/event-framework/icons/search.svg | shell-search.svg |
| send | assets/event-framework/icons/send.svg | lui-input-actions.svg |
| send-active | assets/event-framework/icons/send-active.svg | lui-input-active.svg |
| step-done | assets/event-framework/icons/step-done.svg | lui-step-done.svg |
| step-running | assets/event-framework/icons/step-running.svg | lui-step-running.svg |
| step-selected | assets/event-framework/icons/step-selected.svg | lui-step-selected.svg |
| tab-file | assets/event-framework/icons/tab-file.svg | original Lucide registry: file-text |
| theme | assets/event-framework/icons/theme.svg | shell-sun.svg |
| thought | assets/event-framework/icons/thought.svg | lui-thought.svg |
| tools-more | assets/event-framework/icons/tools-more.svg | lui-response-tools.svg |
| user | assets/event-framework/icons/user.svg | shell-user.svg |

全景画布图标为 14px。未选中的全景画布使用 `--ck-icon-secondary`，选中时使用 `--ck-icon-primary`。普通文档、会话产物图标及画布放大／还原使用主要图标 Token，浅色对应 `#191919`。保留各自矢量轮廓。
artifact为通用系统产物图标；file为兼容资源。结论卡片及同一最终产物的实际图标由下文固定类型映射决定，不用file代替。
画布卡片右新开页签：图标与点击区均14×14。标题栏的放大/还原是20，二者不可混淆。
思考光云资源在assets/effects/generating-glow.svg；可选流光依赖及LICENSE在assets/runtime/border-beam。

全景画布panorama使用原工程实心版：上方横条、下方左窄右宽分区；不可替换成Lucide线框三个矩形版。

全景画布图标固定为用户提供的ic_ict_deployment.svg；panorama.svg保留相同原图作为旧路径兼容副本。

「信秒贷业务会话详情」「IFIT会话信息」标题使用 Pixso 原始 14px 会话线框资产。故障记录画布中的「事件线索」和状态对应的核验建议使用同一图标及产物标题组件。思考节点保留 `thought.svg` 和次要图标色。多色步骤状态及质感结论产物沿用原始资产颜色。[Pixso 意图响应阶段-过程](https://pixso.net/app/design/EK7Fip1D5gCfj8ZkWp3wzQ?page-id=3%3A1&item-id=3%3A91855)

进行中总过程图标processing使用用户提供的深色result_dark_180.webp（180×180、240帧），保持原文件、透明背景、彩色动态；动效显示18×18，静态回退14×14，共用14×14排版占位并居中溢出绘制，不添加旋转/滤镜或改成单色mask；适用于“正在执行处置步骤”左侧图标。完成切换completed。减少动态偏好、motion.enabled=false或paused时使用processing.svg静态回退。该资产只声明深色版本。动画有透明出血，不能与静态直接按相同图片尺寸替换；默认按18/14比例补偿，不裁切帧、不改变标题位置或行高。

思考节点统一使用原始thought.svg静态图标，包括正在思考和已思考；保持#AEAEAE、14×14尺寸和原位置。上方总过程五色动效作为视觉焦点，不同时为思考子节点添加运动。

### 最终结论卡片固定图标
原稿SVG均28×28，保留原始渐变和颜色，不用通用文件图标或单色mask替代。artifactType表示业务产物类型，与kind（report/table/editor内容布局）分开。报告artifactType:report使用final-report.svg，不存在处置状态；即使传入dispositionStatus也不影响报告图标。告警artifactType:alarm必须提供dispositionStatus：pending待处置→final-alarm-pending.svg，processing处置中→final-alarm-processing.svg，closed已闭环→final-alarm-closed.svg。缺失/未知告警状态不得猜测为已闭环，接入时须补齐有效值。最终卡片默认报告图标；同一最终产物的结论卡片、画布标题和内部页签共用该资产及状态，尺寸按对应组件规范。步骤内及溢出产物标签继续使用系统图标（artifact.icon/iconSrc，默认artifact），不使用质感资产。普通产物标签与画布标题共用系统图标。交互时序及定位行为统一见[integration.md](integration.md)。业务状态更新后图标随同一产物对象更新，不从步骤running/complete推断告警状态。

五色进行中资源实际为动画WebP，原文件240帧、无限循环，最后一帧完全透明。播放层仅对已确认的该240帧资源跳过末尾ANMF空白帧，避免循环闪空；原文件字节保持不变，其他帧/时间不变。组件卸载取消请求并释放Blob URL；完成、暂停和减少动态偏好规则仍保留。

浅色步骤状态使用独立16×16原始SVG：step-running-light、step-running-selected-light、step-done-light、step-selected-light，按执行状态和选中状态切换；深色保持原资产。保留SVG自身多色与透明填充，不套普通图标hover或单色滤镜。

模板输入专用资产：`assets/event-framework/welcome/template-expand.svg`（收起面板时向外展开）、`template-collapse.svg`（展开面板时向内收起）、`parameter-chevron.svg`（参数选择10px）。来自设计稿原始SVG，以mask绑定color-link；不要将双箭头整体旋转180度代替状态切换。
