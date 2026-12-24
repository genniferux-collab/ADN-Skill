const catalog = require('../assets/scenarios/commands.json');

const clone = value => JSON.parse(JSON.stringify(value));

function filterByCapabilities(pack, capIds) {
  const commands = (pack.commands || [])
    .filter(cmd => !cmd.capabilityId || capIds.has(cmd.capabilityId))
    .map(clone);
  const cmdIds = new Set(commands.map(cmd => cmd.id));
  const templates = (pack.templates || [])
    .filter(tpl => !tpl.commandId || cmdIds.has(tpl.commandId))
    .map(clone);
  return { commands, templates };
}

function resolveSceneCommands(config, { scene, cards } = {}) {
  const capIds = new Set((config.capabilities || []).map(cap => cap.id));
  const activeCards = Array.isArray(cards) && cards.length
    ? cards
    : (Array.isArray(config.homeCardIds) && config.homeCardIds.length
      ? config.homeCardIds
      : (config.capabilities || []).slice(0, 1).map(cap => cap.id));

  if (scene && Object.hasOwn(catalog.scenes, scene)) {
    const picked = filterByCapabilities(catalog.scenes[scene], capIds);
    if (picked.commands.length) return picked;
  }

  const commands = [];
  const templates = [];
  const seenCmd = new Set();
  const seenTpl = new Set();
  const perCapLimit = activeCards.length > 1 ? 2 : 4;

  for (const capId of activeCards) {
    const sceneKey = catalog.capabilityScenes[capId];
    const pack = sceneKey && catalog.scenes[sceneKey];
    if (!pack) continue;
    const filtered = filterByCapabilities(pack, capIds);
    const selectedCmds = filtered.commands.slice(0, perCapLimit);
    const addedIds = new Set();
    for (const cmd of selectedCmds) {
      if (seenCmd.has(cmd.id)) continue;
      seenCmd.add(cmd.id);
      addedIds.add(cmd.id);
      commands.push(cmd);
    }
    for (const tpl of filtered.templates) {
      if (seenTpl.has(tpl.id)) continue;
      if (tpl.commandId && !addedIds.has(tpl.commandId)) continue;
      seenTpl.add(tpl.id);
      templates.push(tpl);
    }
  }

  return { commands, templates };
}

function syncScenariosCommandIds(config) {
  const commands = config.commands || [];
  if (!commands.length || !Array.isArray(config.scenarios)) return;
  const cmdIds = new Set(commands.map(cmd => cmd.id));
  const byCap = new Map();
  for (const cmd of commands) {
    if (cmd.capabilityId && !byCap.has(cmd.capabilityId)) byCap.set(cmd.capabilityId, cmd.id);
  }
  const fallbackId = commands[0].id;
  config.scenarios = config.scenarios.map(item => {
    if (!item.commandId || cmdIds.has(item.commandId)) return item;
    const mapped = byCap.get(item.commandId) || fallbackId;
    return { ...item, commandId: mapped };
  });
}

function applySceneCommands(config, options = {}) {
  const { commands, templates } = resolveSceneCommands(config, options);
  if (!commands.length) return config;
  config.commands = commands;
  config.templates = templates;
  syncScenariosCommandIds(config);
  return config;
}

module.exports = {
  commandCatalog: catalog,
  resolveSceneCommands,
  applySceneCommands,
};
