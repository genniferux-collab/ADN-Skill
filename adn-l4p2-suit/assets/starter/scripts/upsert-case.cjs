#!/usr/bin/env node
// 零依赖事件 Case 增量写入工具：安全新增或更新关注事件、详情及可选关联任务，并自动校验配置。
const fs = require('node:fs');
const path = require('node:path');
const { loadConfig, resolveConfigObject } = require('./load-config.cjs');
const { validate } = require('./validate-config.cjs');
const { resolveHomeScope } = require('../src/home-scope.js');

const usage = `Usage: node upsert-case.cjs --case <case.json> [--config <business.config.json>] [--target source|demo] [--prepend] [--dry-run]

  --template <模板名> --out <新文件> [--capability ID] [--object ID] [--title 名称]  仅生成校验过的演示骨架（支持 generic 或任意已有能力 ID）
  --case     包含待写入数据的 JSON 文件，支持字段：
             { "event": {...}, "detail": {...}, "tasks": [...] }
  --config   目标 business.config.json 路径（默认 ../business.config.json）
  --target   详情写入位置：source（写入 eventDetails）或 demo（写入 exampleEventDetails）；
             省略时自动按 runtime.demo 判定（demo=true 写 exampleEventDetails，否则写 eventDetails）
  --prepend  新增关注事件时插入到 attentionEvents 顶部（默认追加到末尾）
  --dry-run  仅执行合并与校验，不写回磁盘
`;

function parseArgs(argv) {
  const opts = { caseFile: null, configFile: null, target: null, prepend: false, dryRun: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (['--template','--out','--capability','--object','--title'].includes(arg)) {
      const value=argv[++i];
      if (!value?.trim() || value.startsWith('--')) throw Error(arg+' 缺少值');
      opts[arg.slice(2)]=value;
    }
    else if (arg === '--prepend') opts.prepend = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--case' || arg.startsWith('--case=')) {
      opts.caseFile = arg.includes('=') ? arg.slice(7) : argv[++i];
    } else if (arg === '--config' || arg.startsWith('--config=')) {
      opts.configFile = arg.includes('=') ? arg.slice(9) : argv[++i];
    } else if (arg === '--target' || arg.startsWith('--target=')) {
      opts.target = arg.includes('=') ? arg.slice(9) : argv[++i];
    } else {
      throw new Error(`未知参数：${arg}`);
    }
  }
  if (opts.help) return opts;
  if (opts.template) {
    if (opts.caseFile || opts.target || opts.dryRun || opts.prepend || !opts.out)
      throw Error('生成模板仅用 --template 名称 --out 新文件，可加 --capability、--object、--title、--config');
  } else if (opts.out || opts.capability || opts.object || opts.title) throw Error('请指定 --template');
  if (!opts.template && !opts.caseFile) throw new Error('必须提供 --case <case.json>');
  if (opts.target && !['source', 'demo'].includes(opts.target)) {
    throw new Error('--target 仅支持 source 或 demo');
  }
  return opts;
}

function upsertById(list, item, prepend) {
  const next = Array.isArray(list) ? [...list] : [];
  const idx = next.findIndex(x => x && x.id === item.id);
  if (idx >= 0) {
    next[idx] = item;
    return { list: next, action: 'updated' };
  }
  if (prepend) next.unshift(item);
  else next.push(item);
  return { list: next, action: 'inserted' };
}

function main(argv) {
  const opts = parseArgs(argv);
  if (opts.help) {
    console.log(usage);
    return;
  }
  const configPath = path.resolve(opts.configFile || path.join(__dirname, '..', 'business.config.json'));
  const casePath = path.resolve(opts.out || opts.caseFile);
  const rawConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const resolvedBase = loadConfig(configPath);
  const payload = opts.template ? require('./case-template.cjs').makeTemplate(resolvedBase,opts) : JSON.parse(fs.readFileSync(casePath, 'utf8'));

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('case JSON 必须是对象');
  }

  const actions = [];
  const nextRaw = { ...rawConfig };

  // 1. 可选关联任务：存在 tasksFile 时作为增量写入内联 tasks（不污染静态分片文件）
  if (Array.isArray(payload.tasks) && payload.tasks.length) {
    let inlineTasks = Array.isArray(nextRaw.tasks) ? [...nextRaw.tasks] : [];
    for (const task of payload.tasks) {
      if (!task || typeof task.id !== 'string' || !task.id.trim()) {
        throw new Error('payload.tasks 中的每条任务必须包含非空 id');
      }
      const res = upsertById(inlineTasks, task, false);
      inlineTasks = res.list;
      actions.push(`task ${task.id}: ${res.action}`);
    }
    nextRaw.tasks = inlineTasks;
  }

  // 2. 关注事件入口
  let eventId = payload.event?.id || payload.id;
  if (payload.event) {
    if (!payload.event.id || typeof payload.event.id !== 'string') {
      throw new Error('payload.event 必须包含非空字符串 id');
    }
    const res = upsertById(nextRaw.attentionEvents, payload.event, opts.prepend);
    nextRaw.attentionEvents = res.list;
    actions.push(`attentionEvent ${payload.event.id}: ${res.action}`);
  }

  // 3. 事件详情
  if (payload.detail) {
    if (!eventId) throw new Error('写入 detail 时必须提供 payload.event.id 或 payload.id');
    const targetMode = opts.template ? 'demo' : opts.target || (resolvedBase.runtime?.demo ? 'demo' : 'source');
    const bucket = targetMode === 'demo' ? 'exampleEventDetails' : 'eventDetails';
    const existed = Boolean(nextRaw[bucket]?.[eventId]);
    nextRaw[bucket] = { ...(nextRaw[bucket] || {}), [eventId]: payload.detail };
    actions.push(`${bucket}.${eventId}: ${existed ? 'updated' : 'inserted'}`);
  }

  if (!actions.length) {
    throw new Error('case JSON 未包含任何可写入字段（event / detail / tasks）');
  }

  // 用完整合并后的配置做严格校验，校验失败绝不落盘
  const tempResolved = resolveConfigObject(nextRaw, configPath);

  const errors = validate(resolveHomeScope(tempResolved));
  if (errors.length) {
    throw new Error('配置校验未通过，未写入文件：\n' + errors.join('\n'));
  }

  if (opts.template) {
    fs.writeFileSync(casePath,JSON.stringify(payload,null,2)+'\n',{flag:'wx'});
    console.log('模板已校验，未修改项目：',casePath,'对象',payload.event.objectId,'能力',payload.event.capabilityIds[0]);
    if(!resolvedBase.homeCardIds?.includes(payload.event.capabilityIds[0])) console.log('注意：该能力尚未显示在首页，请按需调整 homeCardIds。');
    return;
  }
  if (!opts.dryRun) {
    fs.writeFileSync(configPath, JSON.stringify(nextRaw, null, 2) + '\n', 'utf8');
  }
  console.log(`${opts.dryRun ? '[DRY-RUN] ' : ''}OK (${actions.join('; ')})`);
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error('upsert-case 失败:', err.message);
    process.exitCode = 1;
  }
}

module.exports = { main };
