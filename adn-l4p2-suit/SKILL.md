---
name: adn-l4p2-suit
description: "生成、修改或评审 ADN L4P2 智能运维驾舱首页、关注事件及详情联动。支持数通控制器合规检查、分析器故障定界、数据中心和园区。"
metadata:
  version: "2.2.0"
---

# ADN L4P2 suit

Node.js 18+，无需安装依赖。只选一条路径。以下从 Skill 目录运行，../demo 为项目路径。已有场景无需读其他文件，不重复构建。

## 1 新建并预览
```bash
node scripts/run.cjs --out ../demo --serve
```
默认浅色数据中心单故障卡。按需加 `--scene 名称`，控制器合规检查用 `compliance`，分析器故障定界用 `fault-isolation`（默认直达嘉定会话详情，首页入口加 `--mode linked`），故障自动处置用 `fault-management`，四卡用 `data-center-four`。仅分享预览加 `--delivery preview`，一起交付 index.page.html 与 assets。无需打开页面时省略 --serve。

## 2 新增案例
```bash
node ../demo/scripts/upsert-case.cjs --template fault-isolation --out ../case.json
```
可换 compliance，加 --object 指定站点。先填业务描述、证据与进度，保留生成的 ID，再执行 `node scripts/run.cjs --project ../demo --case ../case.json --target demo`。真实数据走 source，禁止伪造结论。

## 3 原地修改
```bash
node scripts/run.cjs --project ../demo --set appearance.theme=dark
```
可多次 --set。已改源码时省略 --set。复用现有预览并刷新，未启动才加 --serve。不要覆盖项目或手改 HTML。

## 验收与停止
- 生成成功看 RESULT: OK。预览收到 READY 后直接打开地址，核对首屏与所需入口即结束，不等服务退出。报错按首条提示修正，重复失败先定位原因。
- 改视觉或交互需实测受影响路径、明暗主题与返回。框架发布才在仓库跑 `node tests/quality.cjs`，不在用户项目安装测试依赖。
- 配置查询用 inspect-config.cjs，禁止通读大配置、data、地图和库。改源码先读[定位表](references/quick-map.md)，遵守[开发约束](references/advanced-usage.md)，保留 ICT Token、原组件与加载时序。案例不写入公共组件。

按需单跳：[其他命令](references/advanced-usage.md)、[首页](references/home-guide.md)、[详情](references/detail-guide.md)、[联动](references/page-linking.md)、[验收](references/acceptance.md)、[交付](references/runtime-and-distribution.md)。
