const presets = require('../assets/scenarios/index.json');
const path = require('node:path');
const { applySceneCommands } = require('./commands.cjs');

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
module.exports = {presets,applyPreset};
