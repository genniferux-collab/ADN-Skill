# 素材来源与范围

本文件记录提取历史，不作为当前组件或业务数据规范。首页当前字段与口径以[数据中心来源](data-center-fields.md)为准，公共归属以[公共规范](shared-spec.md)为准；下文被后续要求覆盖的快照仅用于追溯。

模板基于用户本机 FabricAIProject 的 `preview` 首页工作副本，提取日期为 2026-11-02，源仓库 HEAD 为 `3bb1c06`。源工作副本还有未提交修改，因此 HEAD 不是本次全部素材的版本标识。

保留的资源包括 HarmonyOS Sans SC 字体、原稿深色背景、地图、建筑与任务素材、AI 欢迎页插画及原首页相关组件样式。`assets/map-data/source-map-layers.js` 保留原网络示例矢量层；`business-building.svg` 是从原建筑图形抽出的无旧对象文字版本。

首页侧栏的智能体动画来自 `FabricAI-Implementation` 的提交 `20f4ccf`（2026-11-09）。`assets/starter/assets/uploads/agent-motion/awaken-dark-180.webp` 是该版本裁剪后的 180×180 动画。随附 `provenance.json` 记录源帧范围、时长和校验值。系统启用减少动态时，侧栏显示底图中的静态标记。

原网络示例保留 iMaster NCE、NetMaster、Aico 等参考文案/品牌用于视觉复刻。其他业务应使用自己的品牌和业务名称。模板未附带原项目凭据、API 地址、任务报告算法或远程发布配置。

2026-11-16 从用户指定的 `New project/projects/FabricAI-Implementation` 当前工作副本迁入白色首页的 `light-theme.css`、浅色地图矢量、侧栏三张 PNG 装饰切片、高清透明摘要插画及浅色品牌标记。源工作副本包含未提交的白色主题修改，本次按文件内容提取。切片与插画的设计溯源来自该项目的 `design-references/home-light/README.md`。模板在迁入样式之后补充业务主卡、动态图表和通用任务摘要的浅色适配。原网络静态图表的浅色副本仅调整中性色，保留蓝绿配色及图形几何。自有底图保持配置文件内容，仅内置中国地图自动使用对应浅色矢量。

组件状态、数字排布与卡片组合规则已核对 Pixso `v0ssSa5uEPmc2W4raTIzdA` 的 `8:538159` 画板，设计侧对照与人工维护方式见 `component-spec.md`。

随后按用户指定的白色左侧面板 `EK7Fip1D5gCfj8ZkWp3wzQ / 3:87009` 重新导出其摘要插画 `3:87108`。运行时高清 PNG 更新为该节点的 4 倍透明导出，替换先前从 `3:83804` 提取的版本。图形框为 121.939056×124px，PNG 画布包含外溢柔光，显示画布约 156×152.75px。按导出图中的原图形框偏移定位，避免把整张含留白素材压进图形框。元数据与 SHA256 记录在随图的 `summary-art-light.provenance.json`。空状态画板用于面板与插画外观比对；守护摘要与右上成效按该稿及完整首页校正；任务卡片随后按本机项目三卡更新，见本页最新来源记录。

离线运行文件位于 `assets/library`：React、ReactDOM、Day.js、Ant Design、Babel、Lucide 节点数据和 border-beam。保留现有文件中的版权声明及随包许可证；补充了上游公开仓库的 `React-LICENSE.txt / Dayjs-LICENSE.txt / AntDesign-LICENSE.txt / Babel-LICENSE.txt / Lucide-LICENSE.txt`，border-beam 原许可证也保留。构建器采用本地 Babel，不从 CDN 下载依赖；图标由本地节点数据渲染。

本文件记录提取来源，不新增原项目、字体、品牌或第三方素材的授权。对外分发时按各资源实际许可处理，或替换为有权使用的资源。Skill 的生成规则不依赖特定品牌或内网资源。

数据中心守护摘要与右上成效取自同一 Pixso 文件完整首页 `3:83086`。原图导出：趋势 `3:83574`、环形 `3:83636`、分类条 `3:83676`，旧闭环率主卡分布条取自左侧面板 `3:87554`，现仅保留为历史素材，默认任务卡使用项目数据驱动分段条。均以 SVG 保存，来源和 SHA256 记录在 `reference-fields.provenance.json`，不从图形推导历史点或任务数量。具体原文字段及数据差异见 `data-center-fields.md`。

2026-11-16 按用户最新要求，任务统计卡及关注事件优先采用 `New project/projects/FabricAI-Implementation` 当前项目。保留三卡布局、源字段和初始演示数据：故障分布 23（12/8/2/1/0）、配置检查3/8、配置生成1/293。309 条台账由该项目现有注册表生成，事件文案取自其选择器；构建后原项目不是运行依赖。主卡分段条复用随包 DOM/CSS 实现原项目比例、斜纹和状态色，不增加图表库依赖。`project-task-cards.provenance.json` 记录四个源文件的 SHA256 及快照时间。此更新只替换任务区，右上原稿图表继续使用上述来源。

顶部栏品牌与账号按黑色参考版恢复为 iMaster NCE／Admin。复用与源项目字节一致的 `shell-brand.svg` 和 `shell-brand-light.svg`，白色版只使用同源浅色背景字标，不重画或改成 MAE，不对整张 Logo 使用压暗滤镜。帮助图标保留原矢量双颜色，浅色时用反色而不是整图压黑，避免问号被填成实心圆。

用户本轮最终确认以原先白色版布局同步黑色版，并默认只显示一个任务主卡。白色顶盖以原 PNG 保留圆角与光晕，切片下缘用透明蒙版与连续正文渐变重叠，消除原先从切片边缘突然开始的白色覆盖条。右上右侧字段按用户截图恢复为近期检查合规率90%及累计检查设备3280，复用 `pixso-home-map/trend-light.svg / trend.svg` 同源趋势图。

未使用的四份历史 network-regions/network-hcs1 大图、旧 map-base.svg、site-ai-processing.gif 和 site-ai-processing-orbit.gif 已移入维护归档，附 SHA256 校验值。站点任务提示中的轨道动画由 SVG 和 CSS 绘制。分发包保留现用地图、对象层、所有示例、Lucide 节点库及许可声明，构建时只将使用的图标嵌入页面。

当前欢迎页沿用 UC1-3 页面「UC1」中 2:272089 的侧栏基线，尺寸为 592×1032px。随包 Aico 彩色图形与字标源自同一文件的 2:1296260；brand-light.svg 将最外层字标路径改为深色，来源与两份素材 SHA256 见 uc1-sidebar.provenance.json。浅色欢迎页下一次视觉核对使用 [Aico 引导页画板](detail/components.md#6-aico引导页)指定的来源。

## 最新数据口径覆盖说明

用户随后明确选择全部按现有 3 条故障明细实时统计。此要求覆盖上述历史 23 项卡片、284 项摘要及跨业务成效快照的默认使用；历史记录仅供素材追溯。默认故障单卡，摘要、事件和地图共用故障范围；整体成效以后续用户明确指定的独立业务快照为准。完整台账保留，配置检查与配置生成卡片仅在后续明确要求时追加。视觉继续复用，趋势无历史时为空态。

## 浅色组件规范更新

本轮按用户指定的 `EK7Fip1D5gCfj8ZkWp3wzQ / 3:94140`「组件样式汇总-浅色」读取实际生成代码和语义颜色，并在已打开的 Pixso 画布核对默认、悬浮、选中、收起及关注卡片。原生 SVG 导出到 `pixso-home-light`，来源节点与校验值记录在其 provenance 文件。卡片悬浮使用 #191919，选中 #0067D1；不以蓝框同时代替两种状态。原 3 条故障记录保留，按用户后续要求补充 4 条标记的状态演示，这版共 7 条故障任务、313 条台账记录。最新演示数据见[字段与来源](data-center-fields.md)。

用户最新指定数据中心仅故障范围整体成效与 3:83086 一致：一行三项 92% 故障自动处置率、11/261 人工/自动已处置数、284↑ 故障总数。直接复用原生导出 `reference-fault-trend.svg`（3:83574，含原蓝曲线、2% 下降和目标值 NA）、`reference-handling-donut.svg`（3:83636）及 `reference-fault-types.svg`（3:83676）；来源与 SHA256 见 `pixso-home/reference-fields.provenance.json`，不重画曲线或按数字重新推算原图形比例。分类合计 280 与总数 284 的原稿差异原样保留。此要求覆盖旧 29%／7 加右组快照的故障成效布局；首页任务与关注事件继续分别读取其台账和事件来源。

## 统一套件的详情来源

2.0.0 统一版的 LUI、步骤／产物、公共动效及详情专项规范来源为用户提供的 `cockpit-3-framework` 3.2.91 包（2026-11-18 导入，原基线说明为 2026-10-29 framework updates; adaptive LUI）。只提取事件工作区及其依赖；旧独立 Shell 不接入套件公共导航。

2026-11-26 按独立详情收尾版本 [v3.2.92](https://github.com/1564252776-dev/Cockpit-3.0-Framework/tree/v3.2.92/cockpit-3-framework) 对齐生成占位、画布产物排布、七枚浅色图标、正文显现和浅色步骤扫光。后续详情改动在融合版的事件工作区和 `references/detail/` 维护。

2026-11-26 后续确认：画布产物排布采用共享融合版 `ed0e70b` 的条件双列规则；生成占位、七枚浅色图标、正文显现和浅色步骤扫光继续采用独立详情 `v3.2.92`。

2026-11-27 对照从 Pixso 导出的 1920×1080「意图响应阶段-过程」画板（3:91855）。通用详情继续复用 11 月 26 日贡献的原始图标、正文动效、加载占位和条件双列排布。嘉定案例及采用同一结构的业务通过 intent-process 启用结论筛选，生成框沿用通用占位。两份上游贡献可分别追溯至 [50b7d5a](https://github.com/genniferux-collab/ADN-Skill/commit/50b7d5aebca2f71efd5357867c23868454a3e4bd) 和 [3f35624](https://github.com/genniferux-collab/ADN-Skill/commit/3f35624ff68de37c56fe0e7a267b79503167d873)。

详情组件保留在 `assets/starter/src/event-framework`，图标、引导素材及效果位于 `assets/starter/assets/event-framework`。相同运行库、三档字体及可复用文件由套件统一引用；原始许可随资源保留。该来源不包含真实步骤台账、报告业务正文或业务后端；首页记录未提供真实详情时不补造流程。

## 2.0.1 模块与浅色角色校正

首页按用户截图统一命名为智慧边栏、智慧中台、智慧沙盘；智慧中台内为智慧工作摘要模块、智慧任务统计模块、用户待关注模块。公共顶栏与底部输入仍按公共规范维护，界面业务标题「待您关注」保留。原 H01–H15／C01–C04 及无编号附加细则迁入对应模块或公共契约，来源链接、人工修改范本及验收用例保留。

本轮直接读取并核对 Pixso 浅色首页 `EK7Fip1D5gCfj8ZkWp3wzQ / 3:83086`、导航与地图节点，更新原生线性导航 SVG、字体／文字角色、地图常态颜色、控件与阴影。周期文字现按 14px／22px Regular，摘要正文按 14px／22px Regular，GIS 按 64×64px；这些覆盖旧参考中的周期 12px、摘要 25px 行高及 GIS 72px。只校正视觉，不改变已确认台账、业务字段或示例数。仅复用已有 HarmonyOS Sans SC 三档字重，原稿 600 字重的映射由设计 Token 明确，不为补一档字重加入大资源。地图不额外增加异常视觉，真实业务状态保持。

## 浅色地图合成来源校正

本轮以[数字地图 3:83088](https://pixso.net/app/design/EK7Fip1D5gCfj8ZkWp3wzQ?page-id=3%3A1&item-id=3%3A83088)的原图导出与分层为依据。维护证据 `outputs/merged-skill-evidence/pixso-map-color-source.png` 对应该节点，可见海域像素采样为 #E6EFFC；该值不同于底层 Frame 的 #D5E4FA，因为 `image 241`（3:83091）的原生 PNG 覆盖在其上。原 PNG 保存为 `assets/starter/assets/uploads/pixso-home-map/light-base-source.png`，不是用滤镜将另一张地图染成近似蓝色。

地理矢量以本轮从同一原稿 3:83094 原生「复制为 SVG」取得的完整内容为准，替代先前复用的旧地图几何。保留原路径及 43 条蓝色描边：31 条 0.5px、10 条 1px、2 条 2px；基础色为 #9AC2F5，陆地基础填充 #E7ECF1。0.5px 是线宽基准，其余分别保留 2／4 倍层级，不能统一改成细线。原生复制内容未携带所选地理层的 80% 透明度，呈现时仅在该地理层补一次 0.8，不再由父容器整体淡化；不透明海域路径也不能覆盖原 PNG。原 PNG 像素不改，地图外部延伸使用 #E6EFFC，绿线、支行／DC、任务 UI 及控件保持各自原有透明度和交互。

本次对照原导出 PNG 与合成图，两个海域采样点均为 RGB(230,239,252)，所查内陆点均为 RGB(234,238,243)。蓝边在 3px 容差内的覆盖率仍有区域差异：西北 97.2%、南海 99.2%、东北 69.9%。这些是局部核对结果，不增加业务数据，也不等于整图像素完全一致。当前角色与验收边界分别以[设计 Token](design-tokens.md#智慧沙盘的浅色常态-token)及[智慧沙盘指南](home-modules/intelligent-sandbox.md#浅色常态细节383086)为准。

驾舱左栏六个功能图标的深浅主题绑定维护在 [navigation-icons.js](../assets/starter/src/views/left-rail/navigation-icons.js)。构建验证每项两种主题的 SVG 随包存在。任务报告的深色素材 [nav-toolbox-dark.svg](../assets/starter/assets/event-framework/icons/nav-toolbox-dark.svg) 取自 [Pixso「ic_public_toolbox」节点 3:78564](https://pixso.cn/app/design/mWi6uLzz3CHYi05K6LePlw?item-id=3:78564)。对包含多色或依靠填充色区分内部细节的素材，按原图渲染。
