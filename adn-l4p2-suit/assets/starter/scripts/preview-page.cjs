const presets = ['1920x1080', '1440x900', '1366x768', '1024x768'];
const defaultSize = presets[0];

function escapeHtml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return String(value).replace(/[&<>"]/g, character => entities[character]);
}

function renderPreviewPage({ appHtml, title }) {
  const tabTitle = escapeHtml(title);
  const payload = JSON.stringify(appHtml).replace(/</g, '\\u003c');
  const presetOptions = presets.map(size =>
    '<option value="' + size + '">' + size.replace('x', ' × ') + '</option>'
  ).join('\n');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${tabTitle}</title>
<style>
*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;overflow:hidden}
body{display:flex;flex-direction:column;background:#f1f2f4;color:#383d44;font:14px/20px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
.preview-toolbar,.preview-custom{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.preview-toolbar{min-height:48px;flex:none;padding:8px 20px;border-bottom:1px solid #dfe2e6;background:#fafafa}
.preview-toolbar label{font-weight:500;white-space:nowrap}
.preview-toolbar select,.preview-toolbar input,.preview-toolbar button{height:28px;padding:2px 10px;border:1px solid #d6dbe1;border-radius:6px;background:#fff;color:inherit;font:inherit}
.preview-toolbar select,.preview-toolbar button{cursor:pointer}
.preview-toolbar button:hover{background:#edf3fb}
.preview-toolbar input{width:5.4rem;font-variant-numeric:tabular-nums}
.preview-toolbar :is(select,input,button):focus-visible{outline:2px solid #2684ff;outline-offset:2px}
.preview-scale{margin-left:auto;color:#767d87;font-size:12px;white-space:nowrap;font-variant-numeric:tabular-nums}
.preview-workspace{display:grid;place-items:center;flex:1;min-width:0;min-height:0;padding:24px;overflow:hidden}
.preview-workspace.is-fill{padding:0}
.preview-frame{position:relative;min-width:0;min-height:0;overflow:hidden;border-radius:4px;background:#191919;box-shadow:0 0 0 1px #cbd1d9,0 12px 32px #202b3b12}
.preview-workspace.is-fill .preview-frame{border-radius:0;box-shadow:none}
.preview-frame iframe{position:absolute;inset:0 auto auto 0;display:block;border:0;transform-origin:0 0;background:#191919}
[hidden]{display:none!important}
@media(max-width:600px){.preview-toolbar{padding:8px 12px}.preview-workspace{padding:12px}.preview-scale{margin-left:0}}
</style>
</head>
<body>
<header class="preview-toolbar">
  <label for="preview-size">预览尺寸</label>
  <select id="preview-size">
    ${presetOptions}
    <option value="fill">铺满窗口</option>
    <option value="custom">自定义</option>
  </select>
  <form class="preview-custom" id="preview-custom" hidden>
    <label for="preview-width">宽</label>
    <input id="preview-width" type="number" inputmode="numeric" min="1" max="8192" step="1" value="1920" required>
    <label for="preview-height">高</label>
    <input id="preview-height" type="number" inputmode="numeric" min="1" max="8192" step="1" value="1080" required>
    <button type="submit">应用</button>
  </form>
  <output class="preview-scale" id="preview-scale" aria-live="polite"></output>
</header>
<main class="preview-workspace" id="preview-workspace" aria-label="页面预览区域">
  <div class="preview-frame" id="preview-frame">
    <iframe id="app-preview" title="${tabTitle}"></iframe>
  </div>
</main>
<script id="preview-payload" type="application/json">${payload}</script>
<script>
(() => {
  const workspace = document.getElementById('preview-workspace');
  const frame = document.getElementById('preview-frame');
  const app = document.getElementById('app-preview');
  const size = document.getElementById('preview-size');
  const custom = document.getElementById('preview-custom');
  const inputWidth = document.getElementById('preview-width');
  const inputHeight = document.getElementById('preview-height');
  const status = document.getElementById('preview-scale');
  let customSize = [1920, 1080];
  const validDimensions = dimensions => dimensions.every(value => Number.isInteger(value) && value >= 1 && value <= 8192);

  function fit() {
    const fill = size.value === 'fill';
    workspace.classList.toggle('is-fill', fill);
    const style = getComputedStyle(workspace);
    const availableWidth = Math.max(1, workspace.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    const availableHeight = Math.max(1, workspace.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
    const [width, height] = fill ? [availableWidth, availableHeight]
      : size.value === 'custom' ? customSize : size.value.split('x').map(Number);
    const scale = fill ? 1 : Math.min(1, availableWidth / width, availableHeight / height);

    frame.style.width = width * scale + 'px';
    frame.style.height = height * scale + 'px';
    app.style.width = width + 'px';
    app.style.height = height + 'px';
    app.style.transform = 'scale(' + scale + ')';
    status.value = width + ' × ' + height + ' · ' + Math.round(scale * 100) + '%';
  }

  function selectSize() {
    custom.hidden = size.value !== 'custom';
    fit();
  }

  const preferred = new URLSearchParams(location.search).get('viewport');
  size.value = '${defaultSize}';
  if (preferred && [...size.options].some(option => option.value === preferred)) {
    size.value = preferred;
  } else if (/^[0-9]{1,4}x[0-9]{1,4}$/.test(preferred || '')) {
    const preferredDimensions = preferred.split('x').map(Number);
    if (validDimensions(preferredDimensions)) {
      customSize = preferredDimensions;
      [inputWidth.value, inputHeight.value] = customSize;
      size.value = 'custom';
    }
  }

  size.addEventListener('change', selectSize);
  custom.addEventListener('submit', event => {
    event.preventDefault();
    const dimensions = [inputWidth.valueAsNumber, inputHeight.valueAsNumber];
    if (!validDimensions(dimensions)) return;
    customSize = dimensions;
    fit();
  });
  selectSize();
  new ResizeObserver(fit).observe(workspace);
  const payload = document.getElementById('preview-payload');
  app.srcdoc = JSON.parse(payload.textContent);
  payload.remove();
})();
</script>
</body>
</html>`;
}

module.exports = { renderPreviewPage };
