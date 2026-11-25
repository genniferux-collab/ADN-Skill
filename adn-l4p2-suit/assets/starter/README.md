# ADN L4P2 suit

需要 Node.js 18 或更高版本。依赖和素材已随项目提供，无需运行 `npm install`。

生成后的 `index.page.html` 是唯一预览入口。可直接用浏览器打开，`assets/` 需与它保留在同一目录。若浏览器限制本地文件访问，在本目录启动预览服务：

```sh
node scripts/preview.cjs
```

打开终端输出的 `http://127.0.0.1:.../index.page.html` 地址。按 `Ctrl+C` 停止服务。

顶部「预览尺寸」提供 1920×1080、1440×900、1366×768、1024×768、铺满窗口和自定义宽高。固定尺寸等比适配浏览器窗口，应用按选定宽高实际排版。切换尺寸时保留当前页面和交互状态。

修改源码或 `business.config.json` 后，重新构建并刷新预览：

```sh
node scripts/build.cjs
```

模式在 `business.config.json` 的 `experience` 中配置，保留其余业务字段：

```json
{"experience":{"mode":"linked"}}
```

- `home`：首页及原任务摘要入口。
- `detail`：先打开事件详情，可返回首页。
- `linked`：默认模式，首页独立事件进入对应详情。

可选 `experience.initialEventId` 必须引用现有 `attentionEvents` 的事件 ID，不能使用任务 ID；没有独立事件时，详情显示空态。

默认未连接业务系统。来源没有真实步骤和产物时，详情只读展示已有事件、对象与关联任务记录，不模拟思考、执行或完成。发送仅记录本地待执行请求，等待业务系统接管；刷新会恢复配置快照。真实数据接入入口为 `src/adapters.js`，完整详情可由 `eventDetails` 或 `loadEventDetail` 提供。
