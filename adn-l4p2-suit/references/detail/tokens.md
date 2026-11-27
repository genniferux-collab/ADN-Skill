# Token 接入与主题映射

本文件维护当前Token角色及映射，尺寸见[components.md](components.md)，行为见[integration.md](integration.md)，资产映射见[icons.md](icons.md)，工程与单位原则见[engineering.md](engineering.md)。不按历史版本追加覆盖规则。

## 1. 资源与作用域

- 详情主题文件包含自身语义及 ck 桥接，随套件业务内容区加载；公共主题、默认值与资源归属见[公共规范](../shared-spec.md)。既有局部角色保留，不统一替换首页角色。
- Token作用于`.ck-root`及Portal的`.ck-tags-popover`、`.ck-overlay-track`，宿主覆盖时需同时覆盖相应主题作用域，不能只改变主界面而遗漏浮层。不要对宿主添加全局reset。
- 主题继承公共应用，默认白色；详情挂载时不改写全局主题。拥有公共深浅映射不等于所有业务内容或移动端已验收。
- Ant Design 复用套件现有皮肤，不加载另一套旧框架皮肤；扩展前读[标准组件](standard-components.md)。Select 浮层挂主题根内，不单独启用 darkAlgorithm。

## 2. 共用语义角色

| 用途 | 框架桥接／直接Token | 深色 | 浅色 |
|---|---|---|---|
| 主要文字 | ck-text → on-surface → color-text-primary | #FFFFFF | #191919 |
| 次要文字（含思考节点标题） | ck-secondary → on-surface-variant → color-text-secondary | #C9C9C9 | #777777 |
| 占位/弱化文字 | ck-muted → text-placeholder → color-text-placeholder | #939393 | #AEAEAE |
| 主要图标（含完成勾、普通下拉） | ck-icon-primary → color-icon-primary | #DFDFDF | #191919 |
| 次要图标（含思考图标/下拉、输入工具） | ck-icon-secondary → color-icon-secondary | #AEAEAE | #777777 |
| 图标hover | ck-icon-hover → color-icon-hover | brand-20 | brand-40 |
| 标题文字hover | ck-text-hover → interactive-link-hover | brand-20 | brand-40 |
| 链接 | ck-link → interactive-link | brand-30 | brand-50 |
| 公共分割线 | ck-line → divider → color-border-separator | gray-05的15% | gray-10 |
| 生成卡片内结论分割线 | color-border-separator-sbutle | gray-05的10% | gray-05 |
| 步骤/思考展开连线 | ck-step-connector | gray-60 | gray-20 |

浅色画布卡片的 1px 实线描边绑定 `ck-line → divider → color-border-separator → gray-10`，贯穿卡片显示后的执行与完成阶段。浅色过程态的连线使用 `ck-process-border → gray-10`，当前执行步骤文字用 `ck-process-current → color-link`。输入轮廓沿用 `ck-process-violet / blue / rose / orange`。通用画布生成占位复用 PreparingCanvas 的 16.5rem 高度与三组柔光。浅色过程画板的高度用 ck-process-wait-height，渐变虚线和背景使用 intent-process.css 中的过程色角色。

`sbutle`为ICT原始Token拼写，保留以兼容；不能因为拼写而悄悄创建另一套分割线语义。完成勾的色值固定到主要图标角色，不参与hover；其他交互反馈见components.md。

## 3. 背景、填充与派生色

| 部分 | 绑定方式 |
|---|---|
| 顶部导航、侧栏、画布容器 | color-bg-2，深色gray-90、浅色gray-0 |
| LUI面板 | 深色color-bg-3、浅色color-bg-1 |
| 生成卡片 | ck-answer → color-bg-4，两种主题共用，分别#393939/#FFFFFF |
| 发送气泡 | ck-user-message-bg：深色color-select（brand-50的40%），浅色brand-10（#B8D9F9） |
| 指令胶囊 | 默认color-bg-4，hover为color-hover（ICT fill-hover角色），两页及两种主题共用 |
| 输入框 | 深色color-bg-4，浅色color-bg-5；shadow-sm，无描边 |
| 引导页推荐卡 | 默认color-bg-5；hover/focus-visible由ck-welcome-card-hover在bg-5上叠加color-hover，不复用胶囊变量 |
| 侧栏未选中hover | color-hover，图标仍保持主要色 |
| 侧栏选中 | 深色color-select＋color-icon-inverse；浅色color-select＋color-brand |
| Aico品牌入口 | 所有状态透明底，保留品牌原色 |
| 标签背景 | ck-tag-bg：深色gray-30的15%，浅色独立映射 |
| 结论卡片填充 | ck-final-fill：深色gray-50的15%，浅色color-hover；继续叠加专用光晕/遮罩 |
| 浅色通用hover/骨架底色 | 分别映射color-hover / color-fill |
| 滚动条默认色 | gray-60的30%透明派生，hover实色 |
| 阴影颜色 | 精确匹配时使用shadow-sm/base；专用阴影颜色从gray-100及原透明度派生，不近似替换尺寸/透明度 |

ICT浅色bg-1为#F3F3F3，不能因为业务将白色称作bg1就修改全局Token。白色生成卡片用bg-4即可同时匹配深色#393939。

## 4. 专用效果与图标

- 画布卡片默认/hover混色、菜单背景/边框、指令菜单边框、定位渐变、点阵、结论光晕、骨架高光及前置柔光等，使用已有ck专用Token。无精确语义匹配时不套相近ICT值，避免改变确认视觉。
- 能精确引用基础色或语义色的专用Token应继续引用/派生，不在多个组件中直接复制同一色值。基础Token自身的色值定义不属于漏绑。
- 普通单色交互图标使用原始SVG mask/currentColor；品牌、多色、状态及质感资产保留原色。最终产物在结论卡片、画布标题、页签共用资产，步骤/溢出标签仍为系统图标；唯一资产映射入口为icons.md。
- spark颜色通过主要图标Token传入加载组件，不写死#DFDFDF。系统图标通常深色面性、浅色线性，原稿明确指定优先，不能用反色代替不同几何资产。

## 5. 字体、单位与响应式

- 字号、间距、行高、圆角、边框和阴影优先语义Token；仅转换成rem不等于完成语义绑定。当前公共框架以实测根字号16px保持等值尺寸，文档px为该基准下的验收值。
- 需要转换时rem=原px÷实际根字号，不盲目按16计算未知宿主。例如14px=0.875rem、12px=0.75rem、96px=6rem、592px=37rem；输入28px行高=1.75rem、四行112px=7rem，不覆盖为普通正文行高。
- 细边框、描边、地图/图形坐标、素材viewBox和原始绘制尺寸、动效几何、断点及运行时DOM测量按用途保留px；不批量改第三方皮肤和原资产。
- 布局采用Flex/Grid、百分比、vw和断点，不覆盖宿主根字号，也不按视口改变根字号整体缩放。接入不同根字号宿主必须重测。
- scroll-tokens.js把CSS rem值乘实际根字号转为CSS像素参与几何运算；computedStyle已解析为px的属性不重复换算。textarea自动增长读取计算后的min/max-height，不另复制一套常数。
- @font-face的font-weight描述符固定400/500/700，不能使用CSS变量；元素font/font-weight使用对应Token。

## 6. 修改与验收

改Token前保留基准，随后核对深浅主题、主界面和Portal、字重及关键计算尺寸、输入增长、滚动及定位。构建和Token引用闭合校验必须通过，仍需浏览器验证真实效果。颜色表描述的是公共框架，不替业务内容宣称完成Token接入。

## 原生ICT尺寸Token与框架变量边界

公共CSS的等值字体、间距、标准圆角、字重直接使用ICT原名Token，所需原始定义随tokens.css离线提供；不引入ICT的根字号分档媒体规则。原ck对应变量仅保留为兼容别名，不再独立维护值。缺少等值ICT Token的16px大圆角、22px特殊间距与固定行高等保留专用变量。导航及标题栏几何用px；LUI宽度由单一ck-lui-width公式负责，输入框100%跟随。

内联模板参数：`--ck-parameter-bg` 映射 `brand-50` 的10%（两主题分别解析基础Token），`--ck-parameter-placeholder` 映射 `brand-20`；填写值及参数选项直接使用 `color-link`。这是设计稿专用参数样式，不覆盖标准表单Input/Select。
