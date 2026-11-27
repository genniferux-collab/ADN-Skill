# 标准组件离线接入

详情中的 Table、只读表单及 Composer 内联控件复用包内 Ant Design。按本页处理详情特例，对应控件的完整规则见[ICT 精简层](../ict-coder.md)。

## 资源与皮肤

共用宿主 Ant Design／Day.js、皮肤与主题。Select 浮层挂在 `.ck-root` 内，其他 Portal 继承同一套主题 Token。业务样式写在各组件内。[主题作用域](tokens.md#1-资源与作用域)

## Table

复用 [ICT Table](../ict-coder/component/Table.md) 的稳定 `rowKey`、排序、有限值筛选、分页和样式规则。选中数取受控 `rowSelection`。关注事件的小型只读证据表保留来源的列、行序和值，数字和百分比右对齐，其余与操作列左对齐。一般密度用 `large`，密集可用 `middle`。

## 表单

只读证据用 `dl/dt/dd` 或等价的标签－值网格，无必填标记、校验及保存操作。新增可编辑字段用 HTML form/label 和受控控件，按 [ICT Form](../ict-coder/component/Form.md) 接入；不用 Antd Form/Form.Item。标签居上时间距 8px，多列横距 32px、纵距按密度取 16/24/32px，控件显式宽度，错误反馈预留位置。

## 指令模板参数字段

Composer 用受控 Antd Input／Select 编辑内联参数，分类用 Antd Tabs（middle/line）。画板的胶囊外观只作用于该编辑器，见[模板面板](components.md#所选指令与模板面板)。字段结构、校验及发送见[参数化模板](integration.md#指令选择与参数化模板)。
