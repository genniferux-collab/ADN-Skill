---
name: adn-l4p2-suit
description: "生成、修改或评审 ADN L4P2 智能运维驾舱首页、关注事件及详情联动。支持数通控制器合规检查、分析器故障定界、数据中心和园区。"
metadata:
  version: "2.2.0"
---

# ADN L4P2 suit

Node.js 18+，无需安装依赖。以下从 Skill 目录运行，`../demo` 为 Skill 目录外的项目路径。

**核心原则：先落底座 → 只改增量（未提及一律沿用预置）→ 低成本优先，合并改动后统一构建一次。**

## 1 先搭底座（项目不存在时先执行，禁止先读 `references/`）
```bash
node scripts/run.cjs --out ../demo [--scene <场景> | --config <业务配置>] [--assets <素材目录>] [--serve]
```
默认浅色数据中心单故障卡。按业务选最接近的 `--scene`：`compliance`（合规检查）、`fault-isolation`（故障定界，默认直达嘉定详情，需首页加 `--mode linked`）、`fault-management`（故障处置）、`configuration-create`（配置生成）、`baseline-mining`（基线挖掘）、`data-center-four`（四卡）、`experience-optimize`（园区）；自定义业务直接用 `--config`（与 `--scene` 互斥）。仅分享预览加 `--delivery preview`。无定制要求直接加 `--serve` 结束。

## 2 增量修改与新增案例（默认 L1：0 读文档、0 改 `src/`）
```bash
# 可选：新增/替换事件先导出校验草稿，保留生成 ID 与 updatedAt（不可晚于 runtime.now）
node ../demo/scripts/upsert-case.cjs --template fault-isolation --out ../case.json [--object <站点ID>] [--title <事件名>]

# 合并追加预置场景（--add-scene）、改配置（--set）与写事件（--case，默认置顶），统一一次构建并预览
node scripts/run.cjs --project ../demo [--add-scene compliance] [--set key=value ...] [--case ../case.json --target demo] [--serve]
```
- 已有项目要求「增加合规检查 / 故障定界 / 配置生成 / 基线挖掘 / 园区」等预置场景时，**优先用 `--add-scene <场景>`**（自动追加对应能力卡、置顶预置场景页面与完整详情、同步指令与模板，不要仅靠 `--set homeCardIds` 或重跑空模板）。
- `--template` 可选 `compliance` / `fault-isolation` / `fault-management` / `configuration-create` / `baseline-mining`，也支持 `generic`（可配 `--capability <能力ID>`）或直接传入当前项目任意能力 ID。
- 步骤产物统一用 `steps[].artifactIds: [...]` 引用 `artifacts[]`，框架自动生成同名 LUI 标签、画布卡片与双向定位；最终报告通过 `finalArtifactId` 绑定结论卡；画布产物默认用内置 `table` / `facts` / `text`（Schema 仅支持 `text / json / table / facts`）。
- 仅改源码后重构建可省略 `--set`/`--case`；已有预览服务时省略 `--serve` 直接刷新。真实数据走 `--target source`，禁止伪造结论。

## 3 按需一级入口（仅改对应模块 / 视觉 / 动效时读 1 篇；L1 改配置严禁预读）

| 需要改什么 | 一级入口 |
| --- | --- |
| 首页视觉与模块（边栏 / 摘要 / 卡片 / 待关注 / 地图沙盘） | [home-guide.md](references/home-guide.md) |
| 详情交互、LUI / 画布视觉、公共动效、结果卡与图标 | [detail-guide.md](references/detail-guide.md) |
| 多卡成效口径、自定义底图与首页 ↔ 详情联动 | [business-config.md](references/business-config.md) · [page-linking.md](references/page-linking.md) |
| 找源码 / CSS 文件路径（进 `src/` 前必看） | [quick-map.md](references/quick-map.md) |
| 公共外壳、Token / ICT 约束、进阶命令、验收与交付 | [advanced-usage.md](references/advanced-usage.md) |

## 4 红线与停止
- 未提及项一律沿用预置；禁止重跑 `--out` 覆盖项目或手改 `index.page.html`；禁止通读 `business.config.json`、`data/`、`assets/map-data/`、`assets/library/`，禁止顺链接递归读文档。
- 严禁改动 `src/event-framework/*` 公共框架；演示态严禁往 `src/adapters.js` 挂函数（会退回 `source` 态跳过演示回放）。
- 默认目标态（首页输入框原地展开，`?lui=landed` 为落地版弹 LUI）；输入框触发归 LUI 历史记录（通过 `scenarios[].keywords` 匹配回放），不写入驾舱事件/任务统计；趋势图默认单曲线，未要求对比时不填 `comparisonSeries`；换业务须同步清理 `objects[].resources` 与 `templates`，关注卡默认无 `badgeLabel` 且正文不重复地点；新增样式使用语义 Token 保持 `ict-check` 0 WARN。
- 构建见 `RESULT: OK`、预览见 `READY` 后打开地址核对首屏与所需入口即结束，不等服务退出。
