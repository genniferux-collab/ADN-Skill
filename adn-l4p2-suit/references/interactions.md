# 交互与接入

本文件只维护首页内部交互；公共主题与输入变体见[公共规范](shared-spec.md)，页面模式、事件进入详情和返回以[页面联动](page-linking.md)为唯一契约。

## 统一数据流

首页只保存一份选中业务和周期。共享上下文按 `homeScopeProfiles` 解析各区域；完整任务台账供任务中心使用。任务、关注事件和成效各自过滤、按 ID 关联。[数据与范围契约](page-linking.md)

`src/business-config.js` 由构建生成。在配置中使用 `objectId / type / tasks`；组件内的 `centerId / uc / networkTasks` 是兼容接口名。

| 操作 | 结果与规则归属 |
| --- | --- |
| 选择卡片、点空白取消、切换周期 | 按[任务卡交互](home-modules/task-statistics.md)更新摘要、事件、成效和地图。时间选择器共享 3／7／30／180 天滚动窗口，也支持原有自定义周期。[周期规则](page-linking.md#h13-时间范围与独立窗口) |
| 查看关注事件或点「更多」 | 抽屉展示当前页签的独立事件。点击事件时，linked 打开同一事件详情，home 打开事件摘要及其关联任务。聚焦有对象的事件可定位地图。[关注模块](home-modules/attention.md) |
| 搜索和筛选任务 | 可组合关键词、能力、状态、对象、类型及日期；显示匹配数、标签、零结果与清除入口。日期包含首尾，按业务时区，缺省用浏览器时区。清除筛选后展示首页周期内的完整台账。 |
| 地图、折叠与草稿 | GIS、缩放、气泡跟随归[智慧沙盘](home-modules/intelligent-sandbox.md)。切换关注页签时保留折叠；折叠入口展开后聚焦原能力。首页和欢迎共用入口草稿，命令与事件草稿分别按[页面联动](page-linking.md)保留。 |

## 默认运行行为

没有适配器时，发送将创建本地内存任务，状态 queued，进度 0，显示“等待业务系统接管，尚未执行业务操作”。刷新页面会恢复配置快照。不会推理、运行配置检查、更新设备或持久化任务。附件仅保存在本次界面状态，未接入时不会上传。

顶栏驾驶模式保留“智驾模式”显示；完整常规工作台、账号管理、资源后台和报告管理不在本包中。套件连接首页、欢迎态、待发送工作区、请求记录和已有事件详情，额外后台功能由宿主实现。

## 可选后端适配

修改 `src/adapters.js`，在宿主已授权的服务边界内接入：

```js
export const adapters = {
  async onSubmit({prompt, commandId}) {
    const response = await fetch('/api/cockpit/requests', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({prompt, commandId})
    });
    if (!response.ok) throw new Error('业务请求提交失败');
    const record = await response.json();
    return {task: record?.task};
  },
  onOpenTask: null,
  loadTasks: null
};
```

上面的 API 路径只是接入示意，需要宿主实现。不要写入密钥。服务返回的 task 必须仍满足配置中的 ID、状态、时间和进度约束；未知状态应先在配置中映射。附件传输需单独实现真实上传、错误反馈与宿主约束。

- `onSubmit` 收到 `{prompt, commandId, attachments, task}`，完整模板输入可另带可选 `templateId / parameters`。成功返回有效 `{task}`，可只覆盖部分任务字段；错误或无效回执保留原会话草稿和附件。导航与请求身份的完整约定见[页面联动](page-linking.md)。
- `onOpenTask(task)`：若宿主已完成导航，返回 true；返回 false/空值则打开本地摘要。不要让一个点击同时打开两处详情。
- `loadTasks()` 返回完整权威任务数组。宿主可在刷新入口或订阅事件中调用上下文的 `reloadTasks()`。刷新失败时保留上一快照，提交成功时忽略回执到达前仍在等待的刷新结果。

接入后设置 `runtime.demo: false`，去掉固定 now；测试服务失败与重复点击。需要持久化时由服务承担，不能仅把本地 React 状态称为已接入。

独立事件由 `loadAttentionEvents()` 接入。任务和事件分别取数、整体校验，失败保留上一有效快照。旧配置接入了独立事件后，「更多」也走事件列表；返回空数组时展示空态。新增能力须配齐对应范围的成效配置。[配置契约](business-config.md#新增卡片与业务切换的配置契约)
