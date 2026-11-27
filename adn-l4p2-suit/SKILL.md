---
name: adn-l4p2-suit
description: "生成、复用或修改智慧运维智能驾驶舱（智能驾舱）的首页、事件详情、LUI 或产物画布，包括任务卡、关注事件、成效和首页与详情联动。适用于数据中心、机房、园区、运营商、网络和算力运维；不用于普通营销首页、独立报表或完整业务后台。"
metadata:
  version: "2.0.33"
---

# ADN L4P2 suit

生成智慧运维首页和事件详情。公共框架负责外壳、视觉、步骤、产物和导航，业务配置或适配器提供对象、任务、事件、成效、报告正文及回调。已有项目沿用原结构、构建和入口。只要求分析或评审时，交付分析。

## 选择入口

| 新建模式 | 用途 | 首读 |
| --- | --- | --- |
| `linked`（默认） | 首页点事件进入详情，返回时恢复筛选、位置和焦点 | [首页指南](references/home-guide.md)、[页面联动](references/page-linking.md) |
| `home` | 独立首页与原任务摘要 | [首页模块索引](references/home-guide.md#首页模块索引) |
| `detail` | 独立 LUI 与画布，用 `--event <event-id>` 指定首屏事件 | [详情模块索引](references/detail-guide.md#按改动读取) |

修改已有联动项目时，保留原模式和其他入口。先定位受影响的模块，再读对应规则。

## 按模块修改

| 工作范围 | 规则及入口 |
| --- | --- |
| 首页模块、图表和交互 | [首页模块索引](references/home-guide.md#首页模块索引)。默认浅色、一个故障任务卡、综合态。明确要求四卡时使用 2×2 简洁数值布局。点卡联动摘要、事件、成效和地图，再点同卡或空白处恢复综合态。[任务统计](references/home-modules/task-statistics.md)、[关注卡文案](references/home-modules/attention.md#生成事件卡描述) |
| 首页业务配置与扩展 | [业务配置](references/business-config.md)、[数据中心字段](references/data-center-fields.md)。任务、独立关注事件和成效使用各自来源，按能力、对象与任务 ID 关联。扩展网络运维业务时查[网络运维基础](references/network-ops-basics.md)。 |
| 品牌、导航、主题和输入 | [公共规范](references/shared-spec.md)。智慧边栏、智慧中台与智慧沙盘共用一个外壳。首页用紧凑输入，欢迎与详情复用完整 Composer。 |
| 事件分析、LUI、画布、产物和动效 | [详情模块索引](references/detail-guide.md#按改动读取)定位规则、源码和验收入口。左侧辅助产物用步骤胶囊，最终产物按[结果卡片图例](references/detail/result-cards.md)选型。配置检查的报告与周期历史见[配置检查工程参考](references/config-check-implementation.md)。 |
| 首页、事件、命令之间的联动 | [页面联动](references/page-linking.md)。事件、任务和执行会话各有自己的 ID 与状态。欢迎场景或斜杠指令先打开草稿，显式发送后才登记请求，失败保留输入与附件。 |
| 协作与分发 | [协作合并](references/runtime-and-distribution.md#协作合并)记录上游贡献、适用范围和回归证据。[运行与分发](references/runtime-and-distribution.md)用于环境与打包。 |

详情按来源呈现。接入业务适配器或指定 `source` 时，完整详情使用真实步骤与产物；缺材料时保留事件记录。数据中心示例可按事件 ID 加载对应快照。显式作者演示保留原流程、时序和报告，示例计时和指标只属于演示会话。旧业务缺独立事件时沿用任务摘要，主动命令仍可发起。

## 生成、预览与验收

运行需要 Node.js 18+ 和浏览器，依赖、字体及动效随包离线提供。已有项目用原构建命令。新建时选数据中心、园区或算力配置，在 Skill 目录外指定新目录或空目录。

```bash
node "<skill-dir>/scripts/create-project.cjs" --out ./cockpit-demo --mode linked
```

- 作者原流程用 `--detail-preview demo --detail-case original`，权威业务详情用 `--detail-preview source`。
- 自定义配置用 `--config ./business.config.json`，补充素材用 `--assets ./my-assets`。环境不确定时运行 `node "<skill-dir>/scripts/doctor.cjs"`。
- 修改生成项目后运行 `node ./cockpit-demo/scripts/build.cjs`。三种模式共用一个 `index.page.html`。若浏览器限制本地文件，用 `node ./cockpit-demo/scripts/preview.cjs` 打开同一预览。调整视口时保留当前会话和草稿。

按[验收清单](references/acceptance.md)检查本次范围。视觉改动优先从真实入口打开 1920×1080 页面，对照用户确认的画板保存实拍。响应式变更另查较小视口。交付源码、配置、唯一预览及截图，说明已测场景、尚缺的接口和未验证项。上传、发布或另处安装按用户授权执行。
