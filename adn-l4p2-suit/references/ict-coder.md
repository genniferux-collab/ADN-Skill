# 内置 ICT 代码构建层

ADN L4P2 suit 在同一包内提供首页视觉规则、业务配置、ICT Token 和轻量构建校验。使用者无需另外安装 ict-coder。这里内置的是适用于该首页的精简构建层，不是完整的上游 Skill 或独立前端脚手架。

## 执行

首版复用随包模板，只调整业务配置后运行已有 `scripts/build.cjs`。构建会绑定组件 Token，执行 `scripts/ict-check.cjs`，再用本地 Babel 在 Node 中预编译 JSX。唯一的预览 HTML 为 `index.page.html`，页面引用随项目提供的本地资源，源码保留在 `app.jsx` 和 `src/`。浏览器只加载预编译代码和已使用的库；不在浏览器编译 JSX，也不为未使用的图表、国际化或组件安装依赖。

修改组件时沿用 `src/context.jsx → components / views → app.jsx` 分层。中文单语言、默认浅色、HTML `.dark` 类切换。布局使用 H5/CSS，使用到的 Ant Design 组件按对应参考规范；表单不使用 antd Form。操作图标使用随包 Lucide，用户指定设计稿的品牌与业务图标使用随包原生素材。原有小型图表与装饰素材按用户保留视觉的要求继续复用，不额外装图表库。

## 按需查阅

- 改颜色、尺寸或主题：先读 [Token 绑定](design-tokens.md)，需要 ICT 全表时再读 [设计系统](ict-coder/design_system.md)。
- 改图标：读 [Icon](ict-coder/component/Icon.md)。
- 改表格或表单：分别读 [Table](ict-coder/component/Table.md)、[Form](ict-coder/component/Form.md)。
- 使用其他已有组件：只读取 `ict-coder/component/` 内对应的规范，不在每次生成时全量加载。

`ict-check.cjs` 保留上游的 Token、主题、组件与图标导入检查，并适配已有运行时设置的 CSS 变量。上游来源、校验值和精简范围见 `ict-coder/provenance.json`。构建通过之后仍需真实浏览器验证，不能把静态检查当作视觉验收。

检查首页到详情时，从「待您关注」和「更多」打开同一事件。用浏览器核对状态点的实际填色与主题 Token：「处置中」使用 `--adn-home-running`，「已处置」使用 `--adn-home-completed`。切换深色后再核对一次。进入详情时，检查当前步骤、辅助产物胶囊、核验完成后的最终报告卡和「预览」入口。

字体按 400、500、700 注册。组件可以使用字重 Token，`@font-face` 的字重描述符使用字体文件对应的数值。样式嵌入 HTML 后，字体地址相对于预览页解析。验收时在生成的预览中加载三个字重，并确认本地字体请求成功。
