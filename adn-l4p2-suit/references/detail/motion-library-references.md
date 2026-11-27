# React 画布卡片动效参考

业务明确需要自定义卡片动效时，可查阅下列参考。默认加载、定位与结论出场见[公共动效](components.md#9-公共动效与交互视觉)。

| 来源 | 适用效果 |
| --- | --- |
| [Libraries.dev · Border Beam](https://libraries.dev/beam) | 卡片边缘流光、发光强调 |
| [affectUI](https://www.affectui.com/components) | AI／Agent 进度、任务队列、图谱与数据展示 |
| [Transitions.dev](https://transitions.dev/library.html) | 骨架切内容、尺寸过渡、数字变化、面板展开 |

## 使用方式

明确业务状态、触发与结束条件，在 `renderArtifact` 或业务卡组件内实现。优先复用随包库，确需外部资源时核对源码与许可。支持减少动态偏好，结束、暂停或卸载时停止循环并清理监听。步骤定位仅滚动或展开；具体产物定位才高亮单卡。自定义动效应遵循[真实加载与定位](integration.md)。
