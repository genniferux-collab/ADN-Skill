#!/usr/bin/env node
// 零依赖通用配置修改工具：按点路径或 JSON 补丁修改配置并自动校验，避免手工打开整个配置文件。
const fs = require('node:fs');
const path = require('node:path');
const { resolveConfigObject } = require('./load-config.cjs');
const { validate } = require('./validate-config.cjs');
const { resolveHomeScope } = require('../src/home-scope.js');

const usage = `Usage: node patch-config.cjs [--config <business.config.json>] [--set <path=value>]... [--patch <patch.json>] [--dry-run]

  --config <file>     目标配置文件（默认 ../business.config.json）
  --set <path=value>  按点路径设置字段，可重复多次；value 自动识别 JSON 字面量（布尔/数字/数组/对象/null），否则按字符串处理
                      例：--set appearance.theme=dark --set 'homeCardIds=["fault","inspection"]'
  --patch <file>      JSON 补丁文件（对象递归合并，数组与基本类型覆盖）
  --dry-run           仅执行合并与校验，不写回磁盘
`;

function parseArgs(argv) {
  const opts = { configFile: null, sets: [], patchFile: null, dryRun: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--config' || arg.startsWith('--config=')) {
      opts.configFile = arg.includes('=') ? arg.slice(9) : argv[++i];
    } else if (arg === '--patch' || arg.startsWith('--patch=')) {
      opts.patchFile = arg.includes('=') ? arg.slice(8) : argv[++i];
    } else if (arg === '--set' || arg.startsWith('--set=')) {
      const expr = arg.includes('=') ? arg.slice(6) : argv[++i];
      if (!expr || !expr.includes('=')) throw new Error(`--set 格式必须为 path=value：${expr}`);
      opts.sets.push(expr);
    } else {
      throw new Error(`未知参数：${arg}`);
    }
  }
  return opts;
}

function parseValue(raw) {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return raw;
    }
  }
  return raw;
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function deepMerge(target, patch) {
  const out = { ...target };
  for (const [key, val] of Object.entries(patch)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      throw new Error(`禁止修改危险键名：${key}`);
    }
    if (isPlainObject(val) && isPlainObject(out[key])) {
      out[key] = deepMerge(out[key], val);
    } else {
      out[key] = val;
    }
  }
  return out;
}

function setByPath(obj, dotPath, value) {
  const parts = dotPath.split('.').map(s => s.trim()).filter(Boolean);
  if (!parts.length) throw new Error(`无效路径：${dotPath}`);
  for (const part of parts) {
    if (part === '__proto__' || part === 'constructor' || part === 'prototype') {
      throw new Error(`禁止修改危险键名：${part}`);
    }
  }
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i];
    if (!isPlainObject(cur[key])) cur[key] = {};
    else cur[key] = { ...cur[key] };
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = value;
}

function main(argv) {
  const opts = parseArgs(argv);
  if (opts.help) {
    console.log(usage);
    return;
  }
  if (!opts.sets.length && !opts.patchFile) {
    throw new Error('至少提供一个 --set <path=value> 或 --patch <patch.json>');
  }

  const configPath = path.resolve(opts.configFile || path.join(__dirname, '..', 'business.config.json'));
  const rawConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  let nextRaw = { ...rawConfig };
  const changes = [];

  if (opts.patchFile) {
    const patch = JSON.parse(fs.readFileSync(path.resolve(opts.patchFile), 'utf8'));
    if (!isPlainObject(patch)) throw new Error('--patch 文件内容必须是 JSON 对象');
    nextRaw = deepMerge(nextRaw, patch);
    changes.push(`patch(${Object.keys(patch).join(',')})`);
  }

  for (const expr of opts.sets) {
    const eq = expr.indexOf('=');
    const keyPath = expr.slice(0, eq).trim();
    const val = parseValue(expr.slice(eq + 1));
    setByPath(nextRaw, keyPath, val);
    changes.push(`${keyPath}=${JSON.stringify(val)}`);
  }

  const resolved = resolveConfigObject(nextRaw, configPath);
  const errors = validate(resolveHomeScope(resolved));
  if (errors.length) {
    throw new Error('配置校验未通过，未写入文件：\n' + errors.join('\n'));
  }

  if (!opts.dryRun) {
    fs.writeFileSync(configPath, JSON.stringify(nextRaw, null, 2) + '\n', 'utf8');
  }
  console.log(`${opts.dryRun ? '[DRY-RUN] ' : ''}OK (${changes.join('; ')})`);
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error('patch-config 失败:', err.message);
    process.exitCode = 1;
  }
}

module.exports = { main };
