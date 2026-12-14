# 结果卡片

事件详情左栏在来源允许展示最终结论时，用一张大卡呈现 `finalArtifactId` 指向的最终产物。已生成的辅助结果放在所属步骤下，以小胶囊定位右侧证据。右侧画布呈现同一产物的业务正文。[出现时机](integration.md#3-产物呈现与一致性)

![Pixso 深色结果卡片图例，展示文档、报告及三种告警的交互样式](images/result-cards-pixso.webp)

原稿为深色组件分区。浅色页面沿用相同结构，填充、文字与悬浮反馈绑定[主题 Token](tokens.md)。[放大本地图例](images/result-cards-pixso.webp) · [Pixso「结果卡片」](https://pixso.net/app/design/EK7Fip1D5gCfj8ZkWp3wzQ?page-id=3%3A1&item-id=3%3A76575)

| 来源字段 `artifactType` 和告警业务状态 `dispositionStatus` | 左栏选型 | 核对重点 |
| --- | --- | --- |
| `document` | 文档卡 | 标题旁可带来源提供的 `statusLabel`，例如「待试运行」。时间与摘要同排，超过一行省略。 |
| `report` | 报告卡 | 整卡定位全景报告，右上「预览」打开独立页签，openInTab 为 false 时隐藏预览。时间与摘要最多两行。底部可接「下载」「发送」。 |
| `alarm` ＋ `pending` | 红色「待决策」 | 显示待确认的告警摘要，可接「确认下发」「忽略」。 |
| `alarm` ＋ `processing` | 蓝色「处置中」 | 显示当前处置摘要，进度以业务记录为准。 |
| `alarm` ＋ `closed` | 绿色「已处置」 | 来源有处置回执时显示完成态，展开后可呈现执行记录。 |

告警的折叠箭头控制卡内详情。原稿按「网络环境信息采集」「根因定位」「优化方案推荐」组织证据，已处置示例另有「执行」。接入其他业务时取该告警已有的分段、数值及执行回执。展开或收起仅改变可见内容。告警摘要中的建议值可用蓝紫橙渐变强调，展开证据中的异常指标可用红色强调。两者各自用 `summaryEmphasis` 指定摘要中的一段原文。

文档与报告核对默认、悬浮、定位三态。告警核对收起、展开及对应的悬浮和定位或点击反馈。整卡定位与卡内按钮分开处理。点报告卡主体或步骤胶囊应定位右侧原产物；从画布反向定位，应回到所属的大卡或胶囊。[双向定位](integration.md#4-双向定位)

## 接入最终产物

将结果卡字段放在原有 `artifacts[]` 条目。摘要取 `summary`，兼容旧字段 `subtitle`；时间取 `timestamp`，缺失时可用来源中的 `completedAt`。旧最终产物缺类型时沿用报告卡。

```json
{
  "id": "ap1-interference",
  "title": "空口侧高干扰",
  "kind": "alarm",
  "artifactType": "alarm",
  "dispositionStatus": "pending",
  "summary": "检测到 AP-1 平均干扰率 85%，建议将射频 1 的信道由 44 调整为 149。",
  "summaryEmphasis": "44 调整为 149",
  "evidenceIds": ["ap1-environment"],
  "actions": [{ "id": "confirm-dispatch", "label": "确认下发" }]
}
```

示例中，`finalArtifactId` 取 `ap1-interference`。`evidenceIds` 指向同一详情内已就绪的产物。报告或告警的动作需同时提供 `actions` 和对应的 `adapters.artifactActions[id]` 函数。按钮调用时传入 `{eventId, artifact, actionId}`。业务回执决定后续状态。[详情数据契约](../page-linking.md)

维护用 WebP 缩略图取自 Pixso 2× PNG（5348×5414）。原件 SHA-256 为 `bc94fb59bbc001d420f60d469724584d72bb96d42c41c557085897f6b7d1ab84`。页面引用组件和主题资产，缩略图仅用于本规范对照。
