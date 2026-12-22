# 驾舱浏览器回归

在仓库根目录运行 `node tests/quality.cjs`。浏览器验收只面向维护者，生成项目无需安装这些工具。

## 复现环境

本次排查使用 Windows x64、Chrome 159.0.8154.108、Node 24.24.0、playwright-core 1.62.1 和 sharp 0.35.5。历史基准图的原始浏览器版本未记录。两台机器对比时优先使用同一系统和同一版本的 Chrome，确保 Node 能解析这两个依赖。

默认使用本机 Chrome。要固定版本，可在 PowerShell 指定对应的浏览器文件，并开启严格版本校验。版本不匹配会停止该套测试，脚本不会安装或替换浏览器。

```powershell
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:ADN_CHROME_VERSION = '159.0.8154.108'
node tests/quality.cjs
```

## 如何看结果

- 浏览器回归统一使用无头模式和 `--disable-lcd-text`。参数只作用于测试进程。视觉对比使用 1 倍像素比、1920×1080 和 1366×768 预览，减少动态效果，截图时禁用动画并隐藏光标。
- 截图前等待可见组件、字体、非懒加载图片与连续稳定的布局。通过 Chrome DevTools 协议抽查深浅首页、小屏四卡左栏和待核验详情 LUI 中前 160 个后代节点的实际字形。若没有文字或发现非随包 HarmonyOS Sans 字体，先核对资源加载与回退原因。
- 构建及静态检查通过后，事件联动、结果卡片、视觉对比分别执行。单套失败仍运行后续套件，最终以非零退出码报告失败。
- 在视觉测试输出的临时目录查看原图。基准与实测统一为 640px 宽，任一通道差值超过 24 的像素计入变化，比例超过 0.8% 时生成 `*-compare.png`，从左到右为基准、实测、红色差异标记。
- 先核对浏览器版本、字体和原尺寸截图，再判断是否存在布局变化。普通验收不覆盖基准。仅在设计变更经确认后按[维护者验收说明](../adn-l4p2-suit/references/runtime-and-distribution.md)更新基准。
