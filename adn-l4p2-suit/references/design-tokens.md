# 设计 Token 绑定

首页沿用 ICT 的四层 Token：基础色阶、浅色语义、主题别名、深色语义。默认浅色组件对照 Pixso「组件样式汇总-浅色」3:94140；切换主题时使用同一语义，不更改字段与统计口径。

组件契约集中在 `assets/starter/assets/style/adn-tokens.json`，构建时自动写入主题层。改规范时先改这里或业务配置的 `appearance.tokens`，再构建和验收；不要在各个卡片里重复写颜色。Token 表中的当前值用于对照，不是新的业务数据。

| 用途 | 组件 Token | ICT 主题来源／默认浅色 |
| --- | --- | --- |
| 卡片底色 | `--adn-home-surface` | `--surface-container`，白色 |
| 主／次文字 | `--adn-home-text`／`--adn-home-muted` | `--on-surface`／`--on-surface-variant`，#191919／#777777 |
| 浅色侧栏卡片默认边框 | `--adn-home-border` | 保留设计稿主文字基色，按最新预览要求将不透明度从 10% 调到 20% |
| 悬浮／选中边框 | `--adn-home-hover`／`--adn-home-selected` | 主文字／`--selected`，#191919／#0067D1 |
| 填充 | `--adn-home-fill` | ICT `--color-fill` |
| 人工核验／执行中／已处置 | `--adn-home-review`／`--adn-home-running`／`--adn-home-completed` | `--critical`／`--info`／`--success` |
| 待执行／暂停／失败 | `--adn-home-queued`／`--adn-home-paused`／`--adn-home-error` | 次文字／`--critical`／`--error` |
| 能力与自动任务图标 | `--adn-home-icon` | `--info`，#2070F3 |
| 人工核验／中性图标 | `--adn-home-icon-review`／`--adn-home-icon-muted` | `--critical`／次文字 |
| 正文／卡片标题 | `--adn-home-font-body`／`--adn-home-font-title` | 14px，行高由 `--adn-home-line-body` 控制为 22px |
| 数字／主卡与成效指标说明 | `--adn-home-font-number`／`--adn-home-font-label` | 最新浅色原稿 24px／14px，行高分别由 number／body 角色控制为 32px／22px；次卡与四卡辅助说明保留 caption 12px／20px |
| 卡片内距／间距／圆角 | `--adn-home-card-padding`／`--adn-home-card-gap`／`--adn-home-card-radius` | 16px／12px／12px |
| 首页事件卡固定外高 | `--adn-home-event-height` | 106px；标题 22px＋间距 8px＋两行正文 44px＋上下视觉内距各 16px |
| 图标／基础边框宽 | `--adn-home-icon-size`／`--adn-home-stroke` | 14px／1px |
| 浅色侧栏卡片边框宽 | `--adn-home-card-stroke-light` | 1.5px，仅在浅色智慧中台内覆盖基础边框宽；任务卡、事件卡和折叠胶囊共用，所有交互状态等宽 |
| 分布条高度／段间隔 | `--adn-home-bar-height`／`--adn-home-bar-gap` | 12px／4px，来源为浅色画板 3:96540 |
| 分布条段圆角／非零段最小宽 | `--adn-home-bar-radius`／`--adn-home-bar-min-width` | 4px／12px；各段独立圆角，最小宽只影响视觉，数量不变 |
| 故障成效分类 | `--adn-home-effect-business`／`--adn-home-effect-protocol`／`--adn-home-effect-device`／`--adn-home-effect-network` | 业务蓝 #2070F3、协议青 #2EB8C9、设备紫 #705AFB、网络蓝 #5CA2E9，按本次截图取色 |
| 故障成效处置方式 | `--adn-home-effect-automatic`／`--adn-home-effect-manual` | 复用协议青／设备紫；不与任务状态绿蓝混淆 |
| 故障卡人工接管色段 | `--adn-home-bar-manual` | `--error`，#E02128；按源稿的红色标识，事件卡的橙色人工图标独立保留 |

浅色故障能力、人工核验、自动任务使用画板导出的 SVG 轮廓，以 CSS mask 绑定图标颜色 Token。品牌 Logo、彩色智能体和插画保留原生色彩，不用单色 Token 覆盖品牌图形。

## 最新浅色原稿的文字与导航角色

以下角色已与随包 Token 契约对应，按[浅色首页 3:83086](https://pixso.net/app/design/EK7Fip1D5gCfj8ZkWp3wzQ?page-id=3%3A1&item-id=3%3A83086)维护。修改时编辑角色及对应组件，不能只在规范列出一个色值而页面仍使用旧样式。

| 视觉角色 | 字号／行高 Token | 字重 Token 与当前映射 |
| --- | --- | --- |
| 首页标题 20px／28px | `--adn-home-font-page-title`／`--adn-home-line-page-title` | `--adn-home-weight-heading`，Bold 700 |
| 守护／关注模块标题 16px／24px | `--adn-home-font-section-title`／`--adn-home-line-section-title` | heading，Bold 700 |
| 成效分组标题 18px／26px | `--adn-home-font-group-title`／`--adn-home-line-group-title` | title，Medium 500 |
| 事件标题 14px／22px | `--adn-home-font-title`／`--adn-home-line-body` | `--adn-home-weight-title`，Medium 500 |
| 正文／按钮 14px／22px | `--adn-home-font-body`／`--adn-home-line-body` | `--adn-home-weight-body`，Regular 400 |
| 周期文字 14px／22px | `--adn-home-font-label`／`--adn-home-line-body` | body，Regular 400 |
| 指标数字 24px／32px | `--adn-home-font-number`／`--adn-home-line-number` | `--adn-home-weight-number`，Bold 700 |
| 指标说明 14px／22px | `--adn-home-font-label`／`--adn-home-line-body` | title，Medium 500 |
| 次卡／四卡辅助说明与气泡 12px／20px | `--adn-home-font-caption`／`--adn-home-line-caption` | body，Regular 400 |

复用现有 HarmonyOS Sans SC Regular／Medium／Bold。左侧主卡大数字原稿为 SC Bold 700；右侧成效三处大数字原稿为 HarmonyOS Sans 2025 Semibold 600，当前映射到 SC Bold 700，是明确的字体与字重近似，不能宣称这组数字已完全还原。原稿事件正文使用 HarmonyHeiTi Regular，当前统一为 SC Regular，属于字体家族替换，不等于事件标题加粗。未附带原字库时不合成或伪称已提供其字重，业务文字与数字不变。

字体文件注册分别写明 400／500／700；`@font-face` 的字重描述符不能使用组件 Token 的 `var()` 写法。组件继续引用上表的语义字重 Token。核查时同时验证浏览器解析后的字体注册及实际字形，不能仅以元素计算出的 `font-weight` 判定字库已匹配。原稿 600 差异仅属于右侧成效大数字，不套用到 Medium 500 的事件标题。

主／次／占位／链接颜色分别由 `--adn-home-text`、`--adn-home-muted`、`--adn-home-placeholder`、`--adn-home-link` 接明暗语义；浅色对应 #191919／#777777／#AEAEAE／#0067D1。

| 智慧边栏角色 | Token | 浅色当前值 |
| --- | --- | --- |
| 导航点击区／常规图标 | `--adn-home-nav-hit-size`／`--adn-home-nav-icon-size` | 48px／16px |
| Aico／收起图标 | `--adn-home-nav-assistant-size`／`--adn-home-nav-collapse-size` | 24px／14px |
| 首页选中底圆角／内缩 | `--adn-home-nav-home-selected-radius`／`--adn-home-nav-home-selected-inset` | 0／0，铺满 48×48px 的直角底 |
| 其他原生内层／对应悬浮底圆角及内缩 | `--adn-home-nav-selected-radius`／`--adn-home-nav-selected-inset` | 8px／6px，对应约 36×36px 内层，不用于首页选中底 |
| 底色／分隔线 | `--adn-home-nav-surface`／`--adn-home-nav-border` | 白色／#DFDFDF |
| 默认／选中图标 | `--adn-home-nav-text`／`--adn-home-nav-selected-text` | 主要中性色／链接蓝 |
| 选中填充／悬浮 | `--adn-home-nav-selected-fill`／`--adn-home-nav-hover` | #E6F2FD／当前主题悬浮语义 |

智慧边栏使用原生线性 SVG，品牌与多色图形保留原色。具体状态和模块边界见[智慧边栏指南](home-modules/intelligent-sidebar.md)，不使用整体滤镜制造线性图标。

3:83086 的主卡标签／图例与成效标签为 14px／22px，不据此改变已确认 C02／C03 与 C04 的 12px／20px 辅助说明；多卡用 caption 角色，不能全局放大导致四卡拥挤。组件变体归[智慧任务统计模块](home-modules/task-statistics.md)维护。

## 智慧沙盘的浅色常态 Token

| 原稿角色 | Token | 当前浅色值／尺寸 |
| --- | --- | --- |
| 海域可见色／外部延伸 | `--adn-home-map-ocean` | #E6EFFC，按原稿合成后可见海域取色，不取底层 Frame 的填充色 |
| 地理陆地基础填充 | `--adn-home-map-land` | #E7ECF1，随原地理矢量层合成，不等于最终屏幕像素值 |
| 地理描边基础色／基准线宽 | `--adn-home-map-border`／`--adn-home-map-boundary-width` | #9AC2F5／0.5px；完整原生矢量保留 0.5／1／2px 层级，分别为基准的 1／2／4 倍，不统一压成 0.5px |
| 省名 | `--adn-home-map-label` | #AEAEAE，保留源稿 12px 字形路径；Token 控制颜色，不用正文字号改写矢量几何 |
| 常态站点底／建筑 | `--adn-home-map-site`／`--adn-home-map-site-icon` | #09AA71／白色 |
| 站点底／建筑尺寸 | `--adn-home-map-site-size`／`--adn-home-map-site-icon-size` | 40px／20px |
| 站点名／白描边 | `--adn-home-map-site-label`／`--adn-home-map-label-halo` | #393939／白色，字形为 14px／22px Medium |
| 名称描边宽度 | `--adn-home-map-label-halo-width` | 3px |
| 气泡底／文字 | `--adn-home-map-popup-surface`／`--adn-home-map-popup-text` | 白色／#191919，字形为 12px／20px Regular |
| GIS 尺寸 | `--adn-home-map-gis-size` | 64px |
| 右下工具组宽／高 | `--adn-home-map-control-width`／`--adn-home-map-control-height` | 32px／114px |
| 地图控件圆角 | `--adn-home-map-control-radius` | 8px |
| 地图控件与成效面板阴影 | `--adn-home-map-shadow` | 0 1px 6px rgba(0,0,0,0.0784) |

浅色地图以[数字地图 3:83088](https://pixso.net/app/design/EK7Fip1D5gCfj8ZkWp3wzQ?page-id=3%3A1&item-id=3%3A83088)的实际合成为准：底层 Frame 填充 #D5E4FA 被 `image 241`（3:83091）的原生 PNG 覆盖，可见海域采样为 #E6EFFC。PNG 保留原像素，不通过滤镜染色；海域 Token 用于外部延伸，不能让不透明海域路径覆盖原 PNG。地理层使用本轮原生「复制为 SVG」取得的完整 3:83094 矢量，保留轮廓与描边层级：31 条 0.5px、10 条 1px、2 条 2px，共 43 条蓝色描边。地理层仅应用一次 0.8 透明度，不得在 SVG 与父容器重复叠加，也不把该透明度套到绿线、DC、任务气泡或业务控件。素材来源见[来源记录](asset-sources.md#浅色地图合成来源校正)。

这些角色用于[智慧沙盘](home-modules/intelligent-sandbox.md)的当前常态视觉。成效面板保留 16px 圆角；地图不增加异常红圈或脉冲，Token 调整不能改变业务状态或样例数值。深色由对应主题适配，不把浅色色值强盖到所有主题。基础色与分层取值的对应不等于整图像素完全一致，仍需检查实际合成结果。

修改单个项目时，可在完整业务配置中加入：

```json
"appearance": {
  "theme": "light",
  "preserveSource": true,
  "tokens": {
    "--adn-home-selected": "#0067D1",
    "--adn-home-card-radius": "12px",
    "--adn-home-card-padding": "16px"
  }
}
```

业务配置的 `appearance.tokens` 覆盖边界如下：颜色接受十六进制色值；长度接受 0 或 0–64px 等值的 px／rem，`--adn-home-map-control-height` 与 `--adn-home-event-height` 放宽到 128px，以容纳原稿 114px 控件和 106px 事件卡。字重角色只接受字符串 `"400" / "500" / "700"`，不接受 `"600"`。阴影仅由随包角色契约维护，不开放业务配置纯值覆盖。

未知名称、错误类型或超出范围会构建失败。覆盖对两种主题生效；需要随主题变化时优先保持 ICT 语义引用，并在主题层定义取值。首页选中底与聊天内层分属不同角色，不能因共用填充色而共用几何。

人工规范只写用途、Token、取值、适用主题、状态和验收，不混入组件源码详情。每次更改核查实际文字、图标、图例和选中态；不能仅凭配置里出现 Token 就宣称完成绑定。
