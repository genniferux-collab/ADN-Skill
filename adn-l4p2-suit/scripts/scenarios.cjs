const presets = require('../assets/scenarios/index.json');
const fs = require('node:fs');
const path = require('node:path');
const { applySceneCommands } = require('./commands.cjs');

const clone = value => JSON.parse(JSON.stringify(value));
const scopeKey = ids => [...new Set(ids || [])].sort().join('+');

function applyPreset(config, preset, presetName) {
  config.homeCardIds = preset.cards;
  applySceneCommands(config, { scene: presetName, cards: preset.cards });
  if (!preset.case) return;
  const data = require(path.join(__dirname, '../assets/scenarios', preset.case));
  const task = config.tasks.find(t => t.id === data.taskId);
  if (!task || !preset.cards.includes(task.category) || task.status !== 'running')
    throw Error('预置案例与运行中任务不匹配');
  const id = preset.event;
  const event = {id, title:task.title, detail:task.detail, objectId:task.objectId,
    location:task.scope, taskIds:[task.id], capabilityIds:[task.category],
    status:'processing', rawStatus:task.status, updatedAt:task.updatedAt, cardDescription:data.description};
  config.attentionEvents = [...(config.attentionEvents || []),event];
  const activeIndex = data.steps.findIndex(s => !s.completed);
  const steps = data.steps.map((s,i) => i !== activeIndex ? s :
    {...s,runningText:task.detail+' '+task.progress+'%'});
  config.exampleEventDetails = {...config.exampleEventDetails,[id]:{
    event:{id,title:task.title,prompt:task.prompt,responseTitle:'处置中'},
    phase:'running',activeIndex,motion:{enabled:false},steps,artifacts:data.artifacts
  }};
}

function addPresetSceneToProject(projectDir, presetName) {
  const preset = presets[presetName];
  if (!preset) throw Error('未知预置场景：' + presetName);
  const skillRoot = path.resolve(__dirname, '..');
  const starterScripts = path.join(skillRoot, 'assets', 'starter', 'scripts');
  const { loadConfig, resolveConfigObject } = require(path.join(starterScripts, 'load-config.cjs'));
  const { validate } = require(path.join(starterScripts, 'validate-config.cjs'));
  const { resolveHomeScope } = require(path.join(skillRoot, 'assets', 'starter', 'src', 'home-scope.js'));

  const businessFile = path.join(projectDir, 'business.config.json');
  const raw = JSON.parse(fs.readFileSync(businessFile, 'utf8'));
  const currentFull = loadConfig(businessFile);

  const sourceConfigFile = path.join(skillRoot, 'assets/examples', (preset.config || 'data-center-four-cards') + '.config.json');
  const sourceFull = loadConfig(sourceConfigFile);
  applyPreset(sourceFull, preset, presetName);

  // 1. 补齐缺失的业务能力并追加到 homeCardIds
  const existingCaps = Array.isArray(raw.capabilities) ? clone(raw.capabilities) : clone(currentFull.capabilities || []);
  const capIds = new Set(existingCaps.map(c => c.id));
  for (const cardId of preset.cards) {
    if (!capIds.has(cardId)) {
      const srcCap = (sourceFull.capabilities || []).find(c => c.id === cardId);
      if (srcCap) {
        existingCaps.push(clone(srcCap));
        capIds.add(cardId);
      }
    }
  }
  raw.capabilities = existingCaps;

  const baseCards = Array.isArray(raw.homeCardIds) && raw.homeCardIds.length
    ? raw.homeCardIds
    : (currentFull.capabilities || []).slice(0, 1).map(c => c.id);
  raw.homeCardIds = [...new Set([...baseCards, ...preset.cards])];

  // 2. 合并预置场景的代表事件、关联任务与完整详情页（并置顶到关注事件列表）
  const objIds = new Set((currentFull.objects || []).map(o => o.id));
  const fallbackObjId = (currentFull.objects || [])[0]?.id ?? null;
  const existingEvents = Array.isArray(raw.attentionEvents) ? clone(raw.attentionEvents) : clone(currentFull.attentionEvents || []);
  const existingTaskIds = new Set((currentFull.tasks || []).map(t => t.id));
  const inlineTasks = Array.isArray(raw.tasks) ? clone(raw.tasks) : [];

  if (preset.event) {
    const srcEvent = (sourceFull.attentionEvents || []).find(e => e.id === preset.event);
    if (srcEvent) {
      const eventCopy = clone(srcEvent);
      if (eventCopy.objectId != null && !objIds.has(eventCopy.objectId)) eventCopy.objectId = fallbackObjId;
      for (const tid of eventCopy.taskIds || []) {
        if (!existingTaskIds.has(tid)) {
          const srcTask = (sourceFull.tasks || []).find(t => t.id === tid);
          if (srcTask) {
            const taskCopy = clone(srcTask);
            if (taskCopy.objectId != null && !objIds.has(taskCopy.objectId)) taskCopy.objectId = fallbackObjId;
            inlineTasks.push(taskCopy);
            existingTaskIds.add(tid);
          }
        }
      }
      const rest = existingEvents.filter(e => e.id !== eventCopy.id);
      raw.attentionEvents = [eventCopy, ...rest];
    }
    if (!currentFull.exampleEventDetails?.[preset.event] && sourceFull.exampleEventDetails?.[preset.event]) {
      raw.exampleEventDetails = {
        ...(raw.exampleEventDetails || {}),
        [preset.event]: clone(sourceFull.exampleEventDetails[preset.event]),
      };
    }
  }
  if (inlineTasks.length) raw.tasks = inlineTasks;

  // 3. 若当前项目启用了 homeScopeProfiles，补齐新组合及单卡的 profile
  if (Array.isArray(currentFull.homeScopeProfiles) && currentFull.homeScopeProfiles.length) {
    const existingKeys = new Set(currentFull.homeScopeProfiles.map(p => scopeKey(p.capabilityIds)));
    const inlineProfiles = Array.isArray(raw.homeScopeProfiles) ? clone(raw.homeScopeProfiles) : [];
    const needed = [raw.homeCardIds, ...preset.cards.map(id => [id])];
    for (const ids of needed) {
      const key = scopeKey(ids);
      if (existingKeys.has(key)) continue;
      const srcProfile = (sourceFull.homeScopeProfiles || []).find(p => scopeKey(p.capabilityIds) === key);
      if (srcProfile) {
        inlineProfiles.push(clone(srcProfile));
        existingKeys.add(key);
      }
    }
    if (inlineProfiles.length) raw.homeScopeProfiles = inlineProfiles;
  }

  // 4. 按合并后的全部启用能力同步指令与提示词模板
  const cmdTarget = {
    capabilities: raw.capabilities,
    homeCardIds: raw.homeCardIds,
    commands: raw.commands || currentFull.commands || [],
    templates: raw.templates || currentFull.templates || [],
    scenarios: raw.scenarios || currentFull.scenarios || [],
  };
  applySceneCommands(cmdTarget, { cards: raw.homeCardIds });
  raw.commands = cmdTarget.commands;
  raw.templates = cmdTarget.templates;
  raw.scenarios = cmdTarget.scenarios;

  // 5. 校验无误后写回
  const merged = resolveConfigObject(raw, businessFile);
  const errors = validate(resolveHomeScope(merged));
  if (errors.length) throw Error(errors.join('\n'));
  fs.writeFileSync(businessFile, JSON.stringify(raw, null, 2) + '\n');
  return { homeCardIds: raw.homeCardIds, eventId: preset.event || null, commandCount: raw.commands.length };
}

module.exports = { presets, applyPreset, addPresetSceneToProject };
