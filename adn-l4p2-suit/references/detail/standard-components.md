# 标准组件离线接入

本文件只覆盖当前已验证的Select、Table、只读表单及指令模板内联Input与分类Tabs，不等同完整ict-react-coder规范。

## 资源与皮肤

套件共用既有 Ant Design／Day.js 运行时、皮肤和主题，不再导入旧框架 Shell，也不并行加载第二套完整皮肤。公共归属见[公共规范](../shared-spec.md)；新增控件按[ICT 精简层](../ict-coder.md)读取对应随包规范，详情局部组合按本文件。

可选Token作用域为.ck-root及其深浅主题，不修改html根字号。Select弹层继续挂在.ck-root内；新增Portal同样挂主题容器或补齐Token作用域。不要将完整皮肤与默认Select皮肤同时加载。业务CSS继续写组件文件。

## Table

- 使用Antd Table，不手画排序、筛选、分页或复选列；稳定rowKey。
- 数字右对齐，其他及操作列左对齐；适用的数据列启用sorter，有限取值列启用filters/onFilter。
- Table设置sortDirections=['ascend','descend','ascend']和showSorterTooltip=false。
- pagination提供showTotal、showSizeChanger:true、showQuickJumper:{goButton:'跳转'}；选中数量来自受控rowSelection，不编造统计。
- 关注事件的只读证据表沿用同一 Table 皮肤，直接展示来源提供的列和值。小型静态表保留原有行序，数值与百分比列右对齐。
- 默认large，密集内容可middle。普通单元格文字统一语义色，链接/告警/状态使用对应Token。
- 不使用Table title/footer，不同时固定左右两侧，不将普通行做成卡片；操作列用纯图标动作，不套Button，数据链接使用a元素。

## 表单

- 禁止Antd Form/Form.Item；编辑表单采用HTML form/label/div及受控输入组件。
- 只读表单采用dl/dt/dd或等价标签和值布局，不使用禁用输入框伪装，不出现保存/重置。
- 标签左对齐，标签居上时与控件间距使用8px等值Token；多列横距32px，纵距按密度选16/24/32px并绑定Token。
- 控件显式宽度；错误文案不推挤布局；只读内容不添加必填或校验状态。
- 当前仅提供只读方案的接入原则；新增编辑输入、日期等控件时读取套件已有对应规范，未覆盖时说明缺失，不把本文件当完整控件规范，也不自动安装另一份 Skill。

## 指令模板参数字段

Composer复用Antd Input与Select构建内联参数化编辑器，模板分类复用Antd Tabs（middle/line），样式在模板面板作用域内按设计稿绑定Token，属于设计稿指定的非标组合；不使用Form/Form.Item。此能力不代表已提供全部编辑表单规范。字段样式见components，模板schema、校验和发送接口见integration。
