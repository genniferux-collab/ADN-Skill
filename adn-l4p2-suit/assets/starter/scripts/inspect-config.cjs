#!/usr/bin/env node
// 零依赖配置摘要查询工具：避免读取数千行完整配置，按需输出骨架、单段或单事件。
const path = require('node:path');
const { loadConfig } = require('./load-config.cjs');

const usage = `Usage: node inspect-config.cjs [config.json] [--event <id>] [--section <key>] [--json]

  [config.json]    配置路径（默认 ../business.config.json）
  --event <id>     仅输出指定事件（attentionEvents 入口、详情与关联任务）
  --section <key>  仅输出指定顶层配置字段（如 capabilities / objects / appearance / commands）
  --json           以紧凑 JSON 输出摘要
`;

function parseArgs(argv) {
  const opts = { file: null, event: null, section: null, json: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--event' || arg.startsWith('--event=')) {
      opts.event = arg.includes('=') ? arg.slice(8) : argv[++i];
    } else if (arg === '--section' || arg.startsWith('--section=')) {
      opts.section = arg.includes('=') ? arg.slice(10) : argv[++i];
    } else if (!arg.startsWith('-') && !opts.file) {
      opts.file = arg;
    } else {
      throw new Error(`未知参数：${arg}`);
    }
  }
  return opts;
}

function buildSummary(config, configPath) {
  const tasks = Array.isArray(config.tasks) ? config.tasks : [];
  const taskCounts = {};
  for (const t of tasks) {
    const cat = t.category || 'unknown';
    const st = t.status || 'unknown';
    taskCounts[cat] = taskCounts[cat] || { total: 0, byStatus: {} };
    taskCounts[cat].total += 1;
    taskCounts[cat].byStatus[st] = (taskCounts[cat].byStatus[st] || 0) + 1;
  }
  const sourceDetailIds = Object.keys(config.eventDetails || {});
  const demoDetailIds = Object.keys(config.exampleEventDetails || {});
  return {
    file: configPath,
    id: config.id,
    brand: config.brand?.name,
    agentTitle: config.agent?.title,
    experience: config.experience || {},
    appearance: {
      theme: config.appearance?.theme || 'light',
      summaryLayout: config.appearance?.summaryLayout || 'default',
    },
    runtime: {
      demo: config.runtime?.demo,
      now: config.runtime?.now,
      timezone: config.runtime?.timezone,
    },
    homeCardIds: config.homeCardIds || (config.capabilities || []).slice(0, 1).map(c => c.id),
    capabilities: (config.capabilities || []).map(c => ({ id: c.id, label: c.label, glyph: c.glyph })),
    objects: (config.objects || []).map(o => ({ id: o.id, name: o.name, alarms: o.alarms, resources: (o.resources || []).map(r => `${r.label}:${r.count}`) })),
    templates: (config.templates || []).map(t => ({ id: t.id, category: t.category, label: t.label })),
    periods: (config.periods || []).map(p => p.label),
    defaultPeriod: config.defaultPeriod,
    tasksTotal: tasks.length,
    taskCounts,
    attentionEvents: (config.attentionEvents || []).map(e => ({
      id: e.id,
      status: e.status,
      objectId: e.objectId ?? null,
      capabilityIds: e.capabilityIds,
      title: e.title,
      hasSourceDetail: sourceDetailIds.includes(e.id),
      hasDemoDetail: demoDetailIds.includes(e.id),
    })),
    homeScopeProfiles: (config.homeScopeProfiles || []).map(p => ({
      id: p.id,
      capabilityIds: p.capabilityIds,
    })),
    commands: (config.commands || []).map(c => ({ id: c.id, label: c.label })),
  };
}

function formatTextSummary(s) {
  const lines = [];
  lines.push(`# 配置摘要: ${s.id} (${s.brand || '-'} / ${s.agentTitle || '-'})`);
  lines.push(`- 体验模式: mode=${s.experience.mode || 'linked'}, detailPreview=${s.experience.detailPreview || 'source'}, theme=${s.appearance.theme}, demo=${s.runtime.demo}`);
  lines.push(`- 首页卡片: [${s.homeCardIds.join(', ')}] | 全部能力: ${s.capabilities.map(c => `${c.id}(${c.label})`).join(', ')}`);
  lines.push(`- 业务对象(${s.objects.length}): ${s.objects.map(o => `${o.id}:${o.name}[${o.resources.join('/')}]`).join(', ')}`);
  lines.push(`- 时间范围: ${s.periods.join(' / ')}（默认: ${s.defaultPeriod}）`);
  lines.push(`- 指令(${s.commands.length}): ${s.commands.map(c => `${c.id}:${c.label}`).join(', ')} | 模板(${s.templates.length}): ${s.templates.map(t => t.category || t.label).join(', ')}`);
  lines.push(`- 任务台账(${s.tasksTotal}): ${Object.entries(s.taskCounts).map(([cat, info]) => `${cat}=${info.total}(${Object.entries(info.byStatus).map(([k, v]) => `${k}:${v}`).join(',')})`).join(' | ')}`);
  lines.push(`- 业务范围配置(${s.homeScopeProfiles.length}): ${s.homeScopeProfiles.map(p => `${p.id}[${p.capabilityIds.join('+')}]`).join(', ')}`);
  lines.push(`- 关注事件(${s.attentionEvents.length}):`);
  for (const e of s.attentionEvents) {
    const detailFlags = [e.hasSourceDetail ? 'source' : null, e.hasDemoDetail ? 'demo' : null].filter(Boolean).join('+') || 'none';
    lines.push(`  * ${e.id} [${e.status}] obj=${e.objectId || '-'} caps=[${(e.capabilityIds || []).join(',')}] detail=${detailFlags} | ${e.title}`);
  }
  return lines.join('\n');
}

function main(argv) {
  const opts = parseArgs(argv);
  if (opts.help) {
    console.log(usage);
    return;
  }
  const configPath = path.resolve(opts.file || path.join(__dirname, '..', 'business.config.json'));
  const config = loadConfig(configPath);

  if (opts.event) {
    const entry = (config.attentionEvents || []).find(e => e.id === opts.event) || null;
    const sourceDetail = config.eventDetails?.[opts.event] || null;
    const demoDetail = config.exampleEventDetails?.[opts.event] || null;
    const linkedTaskIds = new Set(entry?.taskIds || []);
    const linkedTasks = (config.tasks || []).filter(t => linkedTaskIds.has(t.id));
    if (!entry && !sourceDetail && !demoDetail) {
      throw new Error(`未找到事件 ID：${opts.event}`);
    }
    console.log(JSON.stringify({ id: opts.event, attentionEvent: entry, eventDetail: sourceDetail, exampleEventDetail: demoDetail, linkedTasks }, null, 2));
    return;
  }

  if (opts.section) {
    if (!Object.prototype.hasOwnProperty.call(config, opts.section)) {
      throw new Error(`配置中不存在字段：${opts.section}（可用字段：${Object.keys(config).join(', ')}）`);
    }
    console.log(JSON.stringify({ [opts.section]: config[opts.section] }, null, 2));
    return;
  }

  const summary = buildSummary(config, configPath);
  console.log(opts.json ? JSON.stringify(summary, null, 2) : formatTextSummary(summary));
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error('inspect-config 失败:', err.message);
    process.exitCode = 1;
  }
}

module.exports = { buildSummary, main };
