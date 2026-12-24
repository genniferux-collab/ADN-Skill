const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const {presets, applyPreset} = require('./scenarios.cjs');
const usage = `Usage: node create-project.cjs --out <directory> [--mode home|detail|linked] [--event <event-id>] [--detail-preview demo|source] [--detail-case <case>] [--config <file> | --preset <name>] [--delivery project|preview] [--assets <directory>]

  --preset   ${Object.keys(presets).join(", ")} (exclusive with --config)
  --delivery project|preview (default project)
  --out      New or empty output directory
  --mode     home, detail, or linked (defaults to linked)
  --event    Initial attention event ID for detail mode
  --detail-preview  Bundled demo data or authoritative business source
  --detail-case     Choose an original author case: original, content, empty-step, overflow, parallel, paused, welcome
  --config   Business JSON (defaults to the bundled data-center example)
  --assets   Custom assets copied into assets/custom
`;

function readOptions(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const [flag, inlineValue] = args[index].split(/=(.*)/s, 2);
    if (!['--preset', '--delivery', '--out', '--config', '--assets', '--mode', '--event', '--detail-preview', '--detail-case'].includes(flag)) {
      throw new Error(`Unknown option: ${flag}`);
    }
    const value = inlineValue ?? args[++index];
    if (!value || (inlineValue === undefined && value.startsWith('--'))) {
      throw new Error(`${flag} needs a path`);
    }
    options[flag] = value;
  }
  if (!options['--out']) throw new Error('--out is required. Run with --help for usage.');
  if (options['--mode'] && !['home', 'detail', 'linked'].includes(options['--mode'])) {
    throw new Error('--mode must be home, detail, or linked');
  }
  if (options['--detail-preview'] && !['demo', 'source'].includes(options['--detail-preview'])) {
    throw new Error('--detail-preview must be demo or source');
  }
  if (options['--detail-case'] && !['original','content','empty-step','overflow','parallel','paused','welcome'].includes(options['--detail-case'])) {
    throw new Error('--detail-case must be original, content, empty-step, overflow, parallel, paused, or welcome');
  }
  return options;
}

function resolvePath(input) {
  const homePath = input === '~' ? os.homedir() : input.replace(/^~[\\/]/, () => os.homedir() + path.sep);
  let current = path.resolve(homePath);
  const missing = [];
  while (!fs.lstatSync(current, { throwIfNoEntry: false })) {
    missing.unshift(path.basename(current));
    current = path.dirname(current);
  }
  return path.join(fs.realpathSync(current), ...missing);
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

function copyCustomAssets(root, destination, directory = root, ancestors = new Set([root])) {
  fs.mkdirSync(destination, { recursive: true });
  for (const name of fs.readdirSync(directory)) {
    const entry = path.join(directory, name);
    const relative = path.relative(root, entry);
    let target;
    try {
      target = fs.realpathSync(entry);
    } catch {
      throw new Error(`Cannot resolve custom asset: ${relative}`);
    }
    if (!isInside(root, target)) {
      throw new Error(`Custom asset link points outside the assets directory: ${relative}`);
    }
    const output = path.join(destination, name);
    const info = fs.statSync(target);
    if (info.isDirectory()) {
      if (ancestors.has(target)) {
        throw new Error(`Custom asset directory link creates a cycle: ${relative}`);
      }
      copyCustomAssets(root, output, target, new Set([...ancestors, target]));
    } else if (info.isFile()) {
      fs.copyFileSync(target, output);
    } else {
      throw new Error(`Custom asset must be a regular file or directory: ${relative}`);
    }
  }
}

function publish(project, output, previous) {
  try {
    fs.renameSync(project, output);
  } catch (error) {
    // Windows may reject replacing even an existing empty directory.
    if (process.platform !== 'win32' || !previous || !['EEXIST', 'ENOTEMPTY', 'EPERM'].includes(error.code)) {
      throw error;
    }
    const current = fs.lstatSync(output, { throwIfNoEntry: false });
    if (!current?.isDirectory() || current.dev !== previous.dev || current.ino !== previous.ino) {
      throw error;
    }
    fs.rmdirSync(output);
    try {
      fs.renameSync(project, output);
    } catch (publishError) {
      fs.mkdirSync(output, { recursive: true });
      throw publishError;
    }
  }
}

function main(args) {
  if (args.includes('--help') || args.includes('-h')) {
    console.log(usage);
    return;
  }
  if (Number(process.versions.node.split('.')[0]) < 18) throw new Error('Node.js 18+ is required');

  const options = readOptions(args);
  const skill = fs.realpathSync(path.join(__dirname, '..'));
  const starter = path.join(skill, 'assets', 'starter');
  const output = resolvePath(options['--out']);
  if (isInside(skill, output)) throw new Error('Output must be outside the skill directory');
  const previous = fs.lstatSync(output, { throwIfNoEntry: false });
  if (previous && (!previous.isDirectory() || fs.readdirSync(output).length)) {
    throw new Error('目录非空，未覆盖。修改已有项目请用 run.cjs --project 原目录；新建请换空目录');
  }

  const name = options['--preset'];
  if (name && (!Object.hasOwn(presets,name) || options['--config'])) throw Error('请选择有效的 --preset，不能同时指定 --config');
  if (!['project','preview'].includes(options['--delivery'] || 'project')) throw Error('Invalid --delivery');
  const preset = presets[name];
  const config = preset ? path.join(skill,'assets/examples',(preset.config || 'data-center-four-cards')+'.config.json') : options['--config'] ? resolvePath(options['--config']) : path.join(starter, 'business.config.json');
  if (!fs.statSync(config, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Cannot read configuration: ${config}`);
  }
  const assets = options['--assets'] && resolvePath(options['--assets']);
  if (assets && !fs.statSync(assets, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`--assets must point to a directory: ${assets}`);
  }
  if (assets && isInside(assets, output)) throw new Error('Output must be outside the custom assets directory');

  const outputParent = path.dirname(output);
  fs.mkdirSync(outputParent, { recursive: true });
  const staging = fs.mkdtempSync(path.join(outputParent, `.${path.basename(output)}-`));
  try {
    const { SPLIT_SPECS, resolveSplitFilePath } = require(path.join(starter, 'scripts', 'load-config.cjs'));
    const project = path.join(staging, 'project');
    const generated = new Set(['index.page.html', 'build-report.json', '__pycache__']);
    const compiledConfig = path.join(starter, 'src', 'business-config.js');
    fs.cpSync(starter, project, {
      recursive: true,
      filter: source => source !== compiledConfig && !generated.has(path.basename(source)),
    });
    fs.rmSync(path.join(project, 'data'), { recursive: true, force: true });
    fs.copyFileSync(config, path.join(project, 'business.config.json'));
    const businessFile = path.join(project, 'business.config.json');
    const business = JSON.parse(fs.readFileSync(businessFile, 'utf8'));
    for (const spec of SPLIT_SPECS) {
      if (business[spec.fileField] !== undefined) {
        const sourceSplitFile = resolveSplitFilePath(config, business[spec.fileField], spec.fileField);
        fs.mkdirSync(path.join(project, 'data'), { recursive: true });
        fs.copyFileSync(sourceSplitFile, path.join(project, 'data', spec.destName));
        business[spec.fileField] = `./data/${spec.destName}`;
      }
    }
    if (preset) {
      applyPreset(business, preset, name);
      if (options['--mode']==='detail' && preset.event) options['--event'] ||= preset.event;
    }
    business.experience = {
      ...business.experience,
      mode: options['--mode'] || business.experience?.mode || 'linked',
      detailPreview: options['--detail-preview'] || business.experience?.detailPreview || 'source',
      detailDemoCase: options['--detail-case'] || business.experience?.detailDemoCase || 'original',
      ...(options['--detail-case'] ? {useAuthorDemo: true} : {}),
      ...(options['--event'] ? {initialEventId: options['--event']} : {}),
    };
    fs.writeFileSync(businessFile, JSON.stringify(business, null, 2) + '\n');
    if (assets) copyCustomAssets(assets, path.join(project, 'assets', 'custom'));

    const build = spawnSync(process.execPath, ['scripts/build.cjs'], { cwd: project, stdio: 'inherit' });
    if (build.error) throw build.error;
    if (build.status !== 0) {
      process.exitCode = build.status ?? 1;
      return;
    }
    if (options['--delivery'] === 'preview') {
      const preview = path.join(staging,'preview');
      fs.mkdirSync(preview);
      fs.copyFileSync(path.join(project,'index.page.html'), path.join(preview,'index.page.html'));
      // Map modules, styles and business data are bundled. Keep dynamically selected artwork.
      const runtime = new Set(['react.production.min.js','react-dom.production.min.js','dayjs.min.js','antd.min.js']);
      const root = path.join(project,'assets');
      fs.cpSync(root,path.join(preview,'assets'),{recursive:true,filter(source){
        const [dir,file] = path.relative(root,source).split(path.sep);
        return dir === 'library' ? !file || runtime.has(file) : !['map-data','style','shared'].includes(dir);
      }});
      publish(preview,output,previous);
    } else publish(project, output, previous);
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }

  console.log('Created:', output);
  console.log('Preview:', path.join(output, 'index.page.html'));
}

module.exports = { main };
if (require.main === module) try {
  main(process.argv.slice(2));
} catch (error) {
  console.error('Could not generate project:', error.message);
  process.exitCode = 1;
}
