# 公共图标索引

[图标清单](../../assets/starter/assets/event-framework/icons/manifest.json)记录名称、原始文件与素材来源。普通操作按名称查表；分组 SVG 按原 viewBox 裁出，单色图标以 mask/currentColor 接入[主题](tokens.md)。

| 使用位置 | 素材与状态 |
| --- | --- |
| 全景画布 | `panorama` / `panorama-light` 分别对应 `ic_ict_deployment.svg` 和 `ic_ict_deployment-light.svg`，14×14px。选中用 `--ck-icon-primary`，未选中用 `--ck-icon-secondary`。`panorama.svg` 供旧深色引用。 |
| 画布操作 | 右侧新开页签图标与点击区均为 14×14px，放大／还原为 20px。普通文档、会话及放大／还原使用主要图标色，浅色为 #191919。 |
| 会话与线索 | `remarks` 对应 `ic_public_remarks.svg`，取自 Pixso 3:93286 / 3:93356 的 14px 会话线框。信秒贷、IFIT、故障线索及核验建议复用这个标题图标。[过程画板](https://pixso.net/app/design/EK7Fip1D5gCfj8ZkWp3wzQ?page-id=3%3A1&item-id=3%3A91855) |
| 标题、输入工具 | `regenerate`、`copy`、`like`、`dislike`、`attachment`、`microphone` 按主题取原文件及对应 `-light.svg`。 |
| 思考节点 | 正在思考／已思考使用静态图标。浅色使用 `ic_bpit_data_service.svg`，深色使用 `thought.svg`。节点 14×14px，历史记录标题 16×16px，沿用各自图标色。 |
| 执行步骤 | 16×16px 原生 SVG。浅色按执行与选中态选 `step-running-light`、`step-running-selected-light`、`step-done-light`、`step-selected-light`；深色取相应原资产。保留多色与透明填充。**无论是否注入详情回放数据，步骤区标题一律用 `processing`/`completed`（目标态为固定「任务规划与执行」+ 状态标签），主步骤节点用 `step-done`/`step-running`，严禁借用 `thought`、`remarks` 或 `nav-history` 替代。** |
| 参数模板 | [template-expand.svg](../../assets/starter/assets/event-framework/welcome/template-expand.svg) 向外展开、`template-collapse.svg` 向内收起，`parameter-chevron.svg` 用于 10px 参数选择箭头。分别以 mask 绑定 `color-link`。 |

执行子步骤使用小圆点。进行中为蓝色实心，完成默认态为绿色空心，完成选中态为绿色实心。子步骤内的思考沿用自身标题和箭头，省略独立图标。独立思考节点沿用上表的静态图标。

总过程进行中用原始深色动画 [result_dark_180.webp](../../assets/starter/assets/event-framework/icons/result_dark_180.webp)，180×180、240 帧、透明循环。动图绘制 18×18px，静态回退 14×14px，在同一个 14×14px 占位中居中。减少动态偏好或暂停时用 `processing.svg`。`motion.processing` 可独立控制这颗图标，省略时沿用 `motion.enabled`，完成切换 `completed`。播放层仅跳过此文件末尾完全透明的 ANMF 帧；保留原字节及其他帧时序，卸载时取消请求并释放 Blob URL。柔光[原始资源](../../assets/starter/assets/event-framework/effects/generating-glow.svg)及可选 [Border Beam 许可](../../assets/starter/assets/library/border-beam/LICENSE)随包提供。

### 最终结论卡片固定图标

结论卡、同一产物的画布标题和内部页签共用 28×28px 原始渐变 SVG，按容器调整尺寸。[结果卡类型及业务状态](result-cards.md)决定报告／文档用文件图标、告警用对应处置态图标。辅助产物标签与溢出标签使用 `artifact.icon` / `iconSrc`，默认 `artifact`；普通产物画布标题与其标签共用系统图标。`file` 为兼容资源。[定位与时序](integration.md)
