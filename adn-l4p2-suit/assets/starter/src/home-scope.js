// Shared by the Node build and the browser bundle. Configurations are JSON data.
const clone = value => JSON.parse(JSON.stringify(value));
const scopeKey = ids => [...ids].sort().join('|');

function resolveHomeScope(config, capabilityIds) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('首页业务范围需要有效配置对象');
  }
  const capabilities = Array.isArray(config.capabilities) ? config.capabilities : [];
  const known = new Map(capabilities.map(capability => [capability.id, capability.label]));
  const ids = capabilityIds === undefined
    ? (config.homeCardIds || capabilities.slice(0, 1).map(capability => capability.id))
    : capabilityIds;
  if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== 'string' || !known.has(id)) ||
      new Set(ids).size !== ids.length) {
    throw new Error('首页业务范围必须是非空、不重复的已有能力 ID');
  }
  const selectedIds = [...ids];
  const selectedKey = scopeKey(selectedIds);
  const originalIds = config.homeCardIds || capabilities.slice(0, 1).map(capability => capability.id);
  const agent = {...config.agent};
  // A static summary belongs to the original overall scope. A narrower view
  // uses the existing task-derived summary rather than copying its conclusions.
  if (selectedKey !== scopeKey(originalIds)) {
    delete agent.summary;
    delete agent.summaryHighlights;
  }
  const profiles = config.homeScopeProfiles;
  if (profiles === undefined) {
    const binding = config.homeScopeCapabilityIds;
    if (binding !== undefined && (!Array.isArray(binding) || scopeKey(binding) !== selectedKey)) {
      throw new Error('当前成效配置绑定其他业务范围，请补充对应 homeScopeProfiles 后再切换任务卡片');
    }
    return {...config, homeCardIds: selectedIds, agent};
  }
  if (!Array.isArray(profiles) || !profiles.length) {
    throw new Error('homeScopeProfiles 必须提供至少一套明确的业务范围配置');
  }
  const profileIds = new Set(), profileScopes = new Set();
  let selected;
  for (const profile of profiles) {
    if (!profile || typeof profile !== 'object' || typeof profile.id !== 'string' || !profile.id.trim() ||
        profileIds.has(profile.id) || !Array.isArray(profile.capabilityIds) || !profile.capabilityIds.length ||
        profile.capabilityIds.some(id => !known.has(id)) ||
        new Set(profile.capabilityIds).size !== profile.capabilityIds.length) {
      throw new Error('homeScopeProfiles 需要不重复的 profile ID 和有效 capabilityIds');
    }
    const key = scopeKey(profile.capabilityIds);
    if (profileScopes.has(key)) throw new Error('homeScopeProfiles 不能重复声明同一业务范围');
    if (profile.summaryLayout !== null && !['fault-reference', 'design-reference'].includes(profile.summaryLayout)) {
      throw new Error('业务范围 summaryLayout 仅支持 null、fault-reference 或 design-reference');
    }
    if (typeof profile.taskNoun !== 'string' || !profile.taskNoun.trim() ||
        !Array.isArray(profile.summaryMetrics) || !profile.summaryMetrics.length ||
        (profile.preserveSource !== undefined && typeof profile.preserveSource !== 'boolean')) {
      throw new Error('业务范围需提供 taskNoun、summaryMetrics 和有效 preserveSource');
    }
    profileIds.add(profile.id); profileScopes.add(key);
    if (key === selectedKey) selected = profile;
  }
  if (!selected) {
    const names = selectedIds.map(id => known.get(id)).join('、');
    throw new Error('缺少「' + names + '」的成效与摘要范围配置；请补充精确匹配的 homeScopeProfiles，不沿用其他业务快照');
  }
  const appearance = {...config.appearance};
  if (selected.summaryLayout === null) delete appearance.summaryLayout;
  else appearance.summaryLayout = selected.summaryLayout;
  if (selected.preserveSource !== undefined) appearance.preserveSource = selected.preserveSource;
  return {
    ...config,
    homeCardIds: selectedIds,
    agent,
    appearance,
    labels: {...config.labels, taskNoun: selected.taskNoun},
    summaryMetrics: clone(selected.summaryMetrics),
    activeHomeScopeProfileId: selected.id,
  };
}

module.exports = {resolveHomeScope};
