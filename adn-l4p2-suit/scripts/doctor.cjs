// Read-only, offline preflight. No package manager, shell commands or downloads.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const starter = path.join(root, 'assets', 'starter');
const checks = [];
const check = (name, ok, detail) => checks.push({ name, ok, detail });

check('Node.js', Number(process.versions.node.split('.')[0]) >= 18, process.version + ' (requires 18+)');
check('Quick entry',fs.existsSync(path.join(root,'scripts/run.cjs')),'scripts/run.cjs');
check('Command module',fs.existsSync(path.join(root,'scripts/commands.cjs'))&&fs.existsSync(path.join(root,'assets/scenarios/commands.json')),'scripts/commands.cjs + assets/scenarios/commands.json');
const required = [
  'scripts/case-template.cjs', 'scripts/style-audit.cjs', 'scripts/style-exceptions.json', 'app.jsx', 'business.config.json', 'scripts/build.cjs', 'scripts/verify-build.cjs', 'scripts/load-config.cjs',
  'scripts/inspect-config.cjs', 'scripts/patch-config.cjs', 'scripts/upsert-case.cjs', 'scripts/preview.cjs',
  'scripts/preview-page.cjs',
  'scripts/ict-check.cjs', 'assets/style/adn-tokens.json',
  'assets/uploads/pixso-home-light/fault.svg', 'assets/uploads/pixso-home-light/event-review.svg', 'assets/uploads/pixso-home-light/event-processing.svg',
  'assets/library/react.production.min.js', 'assets/library/react-dom.production.min.js',
  'assets/library/dayjs.min.js', 'assets/library/antd.min.js', 'assets/library/babel.min.js',
  'assets/library/lucide-icon-nodes.json', 'assets/library/border-beam/index.cjs',
  'src/event-experience.js', 'src/event-detail.jsx',
  'src/command-experience.js', 'src/request-detail.jsx', 'src/command-detail.css',
  'src/author-demo.js', 'src/demo-event-detail.jsx', 'src/demo-event-detail.css',
  'src/event-framework/event-workspace.jsx', 'src/event-framework/composer.jsx',
  'src/event-framework/tokens.css', 'src/event-framework/theme.css',
  'assets/event-framework/icons/manifest.json',
  'assets/library/generative-loaders/index.cjs', 'assets/library/generative-loaders/styles.css',
  'assets/library/generative-loaders/LICENSE',
  'assets/uploads/pixso-ai-welcome/brand.svg', 'assets/uploads/pixso-ai-welcome/brand-light.svg',
  ...['assistant','home','chat','resource','management','task','history','collapse'].map(name => `assets/uploads/navigation/linear/${name}.svg`),
  ...['fault.svg','event-review.svg','event-processing.svg'].map(name => `assets/uploads/pixso-home-light/${name}`),
  ...['Regular', 'Medium', 'Bold'].map(name => `assets/font/HarmonyOS_SansSC/${name}.woff2`),
];
const missing = required.filter(file => !fs.statSync(path.join(starter, file), { throwIfNoEntry: false })?.isFile());
check('Bundled files', !missing.length, missing.length ? missing.join(', ') : `${required.length} essential files present`);
try {
  const { loadConfig } = require(path.join(starter, 'scripts', 'load-config.cjs'));
  const config = loadConfig(path.join(starter, 'business.config.json'));
  const errors = require(path.join(starter, 'scripts', 'validate-config.cjs')).validate(config);
  check('Default configuration', !errors.length, errors.length ? errors.join('; ') : 'valid');
  const modes = require(path.join(starter, 'src', 'event-experience.js'));
  const modeErrors = ['home','detail','linked'].flatMap(mode => modes.validateExperience({...config, experience:{mode}}));
  check('Experience modes', !modeErrors.length, modeErrors.length ? modeErrors.join('; ') : 'home / detail / linked valid');
  const previewErrors = ['demo','source'].flatMap(detailPreview => modes.validateExperience({...config, experience:{mode:'detail',detailPreview}}));
  check('Detail presentation', !previewErrors.length, previewErrors.length ? previewErrors.join('; ') : 'explicit demo and authoritative source valid');
} catch (error) {
  check('Default configuration', false, error.message);
}
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(starter, 'package.json'), 'utf8'));
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies };
  check('Package installation', !Object.keys(dependencies).length, Object.keys(dependencies).length ? 'unexpected install dependencies' : 'no npm install, Python, oil-ui or API key required');
} catch (error) {
  check('Package installation', false, error.message);
}
try {
  const examples = path.join(root, 'assets', 'examples');
  const configs = [path.join(starter, 'business.config.json'), ...fs.readdirSync(examples)
    .filter(name => name.endsWith('.config.json'))
    .map(name => path.join(examples, name))];
  const mismatchedFaultLabels = configs.filter(file => {
    const config = JSON.parse(fs.readFileSync(file, 'utf8'));
    return config.commands?.some(command => command.id === 'fault' && command.label !== '故障处置');
  });
  check('Bundled command labels', mismatchedFaultLabels.length === 0, mismatchedFaultLabels.length
    ? 'Use 故障处置 for the fault command: ' + mismatchedFaultLabels.map(file => path.relative(root, file)).join(', ')
    : 'fault uses the current label');
} catch (error) {
  check('Bundled command labels', false, error.message);
}
try {
  const { presets, applyPreset } = require('./scenarios.cjs');
  const { loadConfig } = require('../assets/starter/scripts/load-config.cjs');
  const { resolveHomeScope } = require('../assets/starter/src/home-scope.js');
  const { validate } = require('../assets/starter/scripts/validate-config.cjs');
  for (const [name,preset] of Object.entries(presets)) {
    const config = loadConfig(path.join(root,'assets/examples',(preset.config || 'data-center-four-cards')+'.config.json'));
    applyPreset(config,preset,name);
    const errors = validate(resolveHomeScope(config));
    if (!config.commands?.some(cmd => !cmd.capabilityId || preset.cards.includes(cmd.capabilityId))) {
      errors.push('预置场景缺少与当前能力匹配的指令');
    }
    if (!Array.isArray(config.templates) || !config.templates.length) {
      errors.push('预置场景缺少提示词模板');
    }
    if (preset.event) {
      const event = config.attentionEvents.find(e=>e.id===preset.event);
      if (!event?.capabilityIds.some(id=>preset.cards.includes(id)) ||
          !config.exampleEventDetails?.[preset.event] || !event.taskIds?.some(id=>config.tasks.some(t=>t.id===id)))
        errors.push('预置事件缺少任务、能力或详情');
    }
    check('Preset '+name,!errors.length,errors.join('; ') || 'valid');
  }
} catch (err) {
  check('Scenario presets',false,err.message);
}
const result = { ok: checks.every(item => item.ok), checks, browser: 'Open the generated index.page.html with its assets directory, or serve it via scripts/preview.cjs. Voice input is optional and browser-dependent.' };
if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
else {
  for (const item of checks) console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.name}: ${item.detail}`);
  console.log(result.browser);
}
if (!result.ok) process.exitCode = 1;
