// 零依赖配置加载器：兼容单文件内联配置与静态外置分片（tasksFile / homeScopeProfilesFile / exampleEventDetailsFile）。
const fs = require('node:fs');
const path = require('node:path');

function isSafeRelativeJsonPath(value) {
  if (typeof value !== 'string' || !value.startsWith('./') || !value.endsWith('.json')) {
    return false;
  }
  if (/[\\?#\u0000-\u001f]/.test(value) || value !== value.trim()) {
    return false;
  }
  return value.slice(2).split('/').every(part => part.trim() !== '' && part !== '..' && part !== '.');
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

function resolveSplitFilePath(configPath, relPath, fieldName = 'tasksFile') {
  if (!isSafeRelativeJsonPath(relPath)) {
    throw new Error(`${fieldName} 必须指向配置文件同目录或其子目录内的 .json 文件（使用 ./ 开头且不含 ..）：${relPath}`);
  }
  const configDir = fs.realpathSync(path.dirname(path.resolve(configPath)));
  const candidate = path.resolve(configDir, relPath);
  let resolved;
  try {
    resolved = fs.realpathSync(candidate);
  } catch {
    throw new Error(`找不到 ${fieldName} 指向的文件：${relPath}`);
  }
  if (!isInside(configDir, resolved)) {
    throw new Error(`${fieldName} 不允许越界指向配置目录之外：${relPath}`);
  }
  if (!fs.statSync(resolved).isFile()) {
    throw new Error(`${fieldName} 必须是普通文件：${relPath}`);
  }
  return resolved;
}

// 保持旧函数名导出兼容
const resolveTasksFilePath = (configPath, tasksFile) => resolveSplitFilePath(configPath, tasksFile, 'tasksFile');

function mergeArrayById(externalList, inlineList) {
  if (!inlineList || !inlineList.length) return externalList;
  const inlineById = new Map();
  for (const item of inlineList) {
    if (item && typeof item.id === 'string') inlineById.set(item.id, item);
  }
  const seen = new Set();
  const merged = [];
  for (const item of externalList) {
    if (item && typeof item.id === 'string' && inlineById.has(item.id)) {
      merged.push(inlineById.get(item.id));
      seen.add(item.id);
    } else {
      merged.push(item);
    }
  }
  for (const item of inlineList) {
    if (!item || typeof item.id !== 'string' || !seen.has(item.id)) {
      merged.push(item);
    }
  }
  return merged;
}

const SPLIT_SPECS = [
  { fileField: 'tasksFile', targetField: 'tasks', kind: 'array', destName: 'tasks.json' },
  { fileField: 'homeScopeProfilesFile', targetField: 'homeScopeProfiles', kind: 'array', destName: 'home-scope-profiles.json' },
  { fileField: 'exampleEventDetailsFile', targetField: 'exampleEventDetails', kind: 'object', destName: 'example-event-details.json' },
];

function resolveConfigObject(raw, configPath) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return raw;
  }
  const result = { ...raw };
  for (const spec of SPLIT_SPECS) {
    const relPath = raw[spec.fileField];
    if (relPath === undefined) continue;
    const resolvedFile = resolveSplitFilePath(configPath, relPath, spec.fileField);
    const externalData = JSON.parse(fs.readFileSync(resolvedFile, 'utf8'));
    delete result[spec.fileField];
    if (spec.kind === 'array') {
      if (!Array.isArray(externalData)) {
        throw new Error(`${spec.fileField} 内容必须是数组：${relPath}`);
      }
      if (raw[spec.targetField] !== undefined && !Array.isArray(raw[spec.targetField])) {
        throw new Error(`${spec.targetField} 必须是数组`);
      }
      result[spec.targetField] = mergeArrayById(externalData, raw[spec.targetField]);
    } else {
      if (!externalData || typeof externalData !== 'object' || Array.isArray(externalData)) {
        throw new Error(`${spec.fileField} 内容必须是对象：${relPath}`);
      }
      if (raw[spec.targetField] !== undefined && (!raw[spec.targetField] || typeof raw[spec.targetField] !== 'object' || Array.isArray(raw[spec.targetField]))) {
        throw new Error(`${spec.targetField} 必须是对象`);
      }
      result[spec.targetField] = { ...externalData, ...(raw[spec.targetField] || {}) };
    }
  }
  return result;
}

function loadConfig(configPath) {
  const resolvedConfig = path.resolve(configPath);
  const raw = JSON.parse(fs.readFileSync(resolvedConfig, 'utf8'));
  return resolveConfigObject(raw, resolvedConfig);
}

module.exports = {
  SPLIT_SPECS,
  isSafeRelativeJsonPath,
  resolveSplitFilePath,
  resolveTasksFilePath,
  resolveConfigObject,
  loadConfig,
};
