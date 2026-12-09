# 交互与接入

维护首页内部交互与可选后端适配（跨页身份、来源与返回契约见[页面联动](page-linking.md)）。

## 统一数据流

- 首页只存一份选中业务与周期；上下文按 `homeScopeProfiles` 解析各区域，任务、关注事件与成效各自过滤、按 ID 关联。
- `src/business-config.js` 由 `build.cjs` 自动生成；配置用 `objectId / type / tasks`（组件内 `centerId / uc / networkTasks` 为兼容名）。
- **交互**：选卡/点空白取消/切周期（按配置 `periods`）同步更新摘要、事件、成效与地图；点事件在 `linked` 进入详情、`home` 打开摘要；搜索与筛选支持关键词/能力/状态/对象/类型/日期组合及清除；分段条形图（故障状态分布、整体成效类型分布）支持条段与图例双向悬浮联动（悬浮项高亮，其余条段与图例变暗）；目标态下输入框提交的新会话实时置顶写入侧栏「历史记录」并支持互相切换；草稿按入口/命令/事件独立保留。

## 默认运行行为

- 未接后端适配器时，提交仅创建本地内存任务（`queued`、进度 0），刷新恢复配置快照；附件不上传，不虚构真实执行能力。
- 顶栏保留「智驾模式」显示；额外后台功能由宿主实现。

## 可选后端适配

修改 `src/adapters.js` 接入宿主已授权接口（严禁写入密钥）：

```js
export const adapters = {
  async onSubmit({ prompt, commandId }) {
    const res = await fetch('/api/cockpit/requests', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, commandId }),
    });
    if (!res.ok) throw new Error('业务请求提交失败');
    const record = await res.json();
    return { task: record?.task };
  },
  onOpenTask: null,
  loadTasks: null,
};
```

- `onSubmit({ prompt, commandId, attachments, task })`（模板另带 `templateId / parameters`）：返回合法 `{ task }`；失败保留草稿与附件。
- `onOpenTask(task)`：宿主已导航时返回 `true`，否则返回 `false`/空值走本地摘要，避免重复打开。
- `loadTasks()` / `loadAttentionEvents()`：分别拉取权威台账与事件，失败保留上一快照；接入后设 `runtime.demo: false` 并移除固定 `now`。
