// Lean ICT-coder build checks, aligned with upstream ict-coder build.mjs. No extra packages.
const fs = require('node:fs');
const path = require('node:path');

const banned = new Set([
  'Layout', 'Grid', 'Row', 'Col', 'Flex', 'Space', 'Card', 'Skeleton', 'Masonry', 'Popconfirm',
  'Watermark', 'Typography', 'List', 'Listy', 'QRCode', 'Tour', 'Statistic', 'FloatButton',
  'Mentions', 'Descriptions', 'Affix', 'Avatar', 'Transfer', 'Result', 'Upload', 'Alert',
  'AutoComplete', 'Splitter', 'Image', 'Calendar', 'Form',
]);

const bannedPropTagRe = /<(?:Input|InputNumber|Select|DatePicker|TimePicker|Cascader|TreeSelect|Radio|Radio\.Group)\b[^<]*?\b(addonAfter|prefix|optionType)\s*=/gs;
const bannedInputNumberSuffixRe = /<InputNumber\b[^<]*?\bsuffix\s*=/gs;
const iconNumSizeRe = /<Icon\b[^<]*?\bsize=\{(\d+(?:\.\d+)?)\}/gs;
const iconColorRe = /<Icon\b[^<]*?\bcolor=(?:"([^"]*)"|\{'([^']*)'\})/gs;

function bindTokens(root) {
  const file = path.join(root, 'assets/style/theme.css');
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'assets/style/adn-tokens.json')));
  const marker = '/* ADN component token bindings */';
  const current = fs.readFileSync(file, 'utf8').split(marker)[0].trimEnd();
  const css = Object.entries(registry.tokens).map(([name, token]) => {
    if (
      !/^--adn-home-[a-z-]+$/.test(name) ||
      !['color', 'length', 'font-weight', 'shadow'].includes(token.type) ||
      typeof token.value !== 'string' ||
      /[;{}<>]/.test(token.value)
    ) {
      throw Error('Invalid ADN token: ' + name);
    }
    return `  ${name}: ${token.value};`;
  }).join('\n');
  const next = current + '\n\n' + marker + '\n:root {\n' + css + '\n}\n';
  if (next !== fs.readFileSync(file, 'utf8')) fs.writeFileSync(file, next);
  return registry.tokens;
}

function check(root, modules, styles) {
  const defined = new Set();
  const errors = [];
  const warnings = [];

  const css = [
    ...['base', 'light', 'theme', 'dark', 'ant'].map(n => 'assets/style/' + n + '.css'),
    ...styles,
  ].map(file => [file, fs.readFileSync(path.join(root, file), 'utf8')]);

  for (const [, text] of css) {
    for (const m of text.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) defined.add(m[1]);
  }
  for (const file of modules) {
    if (file.startsWith('assets/map-data/')) continue;
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    for (const m of text.matchAll(/['"](--[a-zA-Z0-9-]+)['"]\s*:|setProperty\(['"](--[a-zA-Z0-9-]+)['"]/g)) {
      defined.add(m[1] || m[2]);
    }
  }

  for (const [file, text] of css) {
    // @font-face descriptors require literal weights, even when the component uses a token.
    if (/@font-face\s*\{[^}]*font-weight\s*:\s*var\(/i.test(text)) {
      errors.push(file + ': invalid variable in @font-face weight');
    }
    if (file.startsWith('assets/style/')) continue;
    const issues = require('./style-audit.cjs').audit(file,text,require('./style-exceptions.json'));
    (process.argv.includes('--strict-tokens') ? errors : warnings).push(...issues);
    if (/^\s*(?::root|\.dark)\s*\{/m.test(text)) {
      errors.push(file + ': unscoped theme rule，请用 .dark .组件类名 限定作用域');
    }
    for (const m of text.matchAll(/var\((--[a-zA-Z0-9-]+)/g)) {
      if (!defined.has(m[1])) errors.push(file + ': unknown token ' + m[1] + '，请核对 assets/style/theme.css 或 adn-tokens.json');
    }
  }

  for (const file of modules) {
    if (!/\.(jsx|js)$/.test(file) || file.startsWith('assets/map-data/')) continue;
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    if (/from\s*['"]@ant-design\/icons['"]/.test(text)) {
      errors.push(file + ': use bundled Lucide or user-provided assets');
    }
    for (const m of text.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]antd['"]/g)) {
      for (const name of m[1].split(',').map(x => x.trim())) {
        if (banned.has(name)) errors.push(file + ': banned antd component ' + name + '，布局改用 div + CSS flex/grid，表单用原生 form 和项目已有控件');
      }
    }
    if (/darkAlgorithm|antd\.Form\b|<Form[\s.>]/.test(text)) {
      errors.push(file + ': unsupported form or theme path');
    }
    // 上游 ict-coder 禁用属性与子组件检查
    if (/\bRadio\.Button\b/.test(text)) {
      errors.push(file + ': banned antd pattern Radio.Button，改用 Radio.Group 与 Radio');
    }
    for (const m of text.matchAll(bannedPropTagRe)) {
      errors.push(`${file}: banned antd prop ${m[1]}，请移除该属性并使用外层组合布局`);
    }
    if (bannedInputNumberSuffixRe.test(text)) {
      errors.push(file + ': banned antd prop <InputNumber suffix>');
    }
    bannedInputNumberSuffixRe.lastIndex = 0;

    // 上游 shared/icon.jsx 的尺寸（rem 字符串）与 6 位 hex 颜色告警
    if (/assets\/shared\/icon\.jsx/.test(text)) {
      for (const m of text.matchAll(iconNumSizeRe)) {
        const px = parseFloat(m[1]);
        const rem = `${parseFloat((px / 16).toFixed(4))}rem`;
        warnings.push(`${file}: <Icon size={${px}}> → prefer rem string size="${rem}"`);
      }
      for (const m of text.matchAll(iconColorRe)) {
        const val = m[1] ?? m[2];
        if (val && !/^#[0-9a-fA-F]{6}$/.test(val)) {
          warnings.push(`${file}: <Icon color="${val}"> → prefer 6-digit hex`);
        }
      }
    }
  }

  if (errors.length) {
    throw Error('ICT checks failed:\n' + [...new Set(errors)].join('\n'));
  }
  return {
    engine: 'ict-coder aligned checks + Node precompiled JSX',
    tokens: defined.size,
    modules: modules.length,
    styles: styles.length,
    warnings: [...new Set(warnings)],
  };
}

if (require.main === module) {
  try {
    const root = path.resolve(process.argv.slice(2).find(arg => arg !== '--strict-tokens') || path.join(__dirname, '..'));
    const reportPath = path.join(root, 'build-report.json');
    if (!fs.statSync(reportPath, { throwIfNoEntry: false })?.isFile()) {
      throw Error('请先运行 node scripts/build.cjs 生成 build-report.json');
    }
    const prev = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    const res = check(root, prev.modules || [], prev.styles || []);
    if (res.warnings.length) {
      for (const w of res.warnings) console.log('WARN  ' + w);
    }
    console.log(`RESULT: OK | ICT check passed (${res.modules} modules, ${res.styles} styles, ${res.tokens} tokens, ${res.warnings.length} warnings)`);
  } catch (err) {
    console.error(`RESULT: FAIL | ${err.message}`);
    process.exitCode = 1;
  }
}

module.exports = { bindTokens, check };
