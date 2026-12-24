// Shared by configuration validation, the browser route and read-only event adapters.
const text = value => typeof value === 'string' && value.trim().length > 0;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const assetPath = value => typeof value === 'string' && value.startsWith('./assets/') && !/[\\?#\u0000-\u001f]/.test(value) && value.split('/').every(part => part !== '..' && part.trim() !== '');
function validateEventDetail(detail, eventId) {
  const errors = [],
    need = (condition, message) => {
      if (!condition) errors.push(message);
    };
  if (!object(detail)) return ['事件详情必须是对象'];
  if (detail.executionId !== undefined) need(text(detail.executionId), 'executionId 必须是来源提供的非空稳定执行 ID');
  need(object(detail.event) && detail.event.id === eventId, 'event.id 必须等于原事件 ID');
  for (const field of ['title', 'prompt', 'thought', 'summary', 'intent', 'responseTitle']) if (detail.event?.[field] !== undefined) need(typeof detail.event[field] === 'string', 'event.' + field + ' 必须为文本');
  if (detail.event?.conclusionBlocks !== undefined) need(Array.isArray(detail.event.conclusionBlocks) && detail.event.conclusionBlocks.every(block => object(block) && ['p', 'h3'].includes(block.as) && typeof block.text === 'string'), 'conclusionBlocks 使用 p/h3 和原文 text');
  need(['thinking', 'running', 'complete'].includes(detail.phase), '详情必须显式提供 phase: thinking / running / complete；不从业务状态猜测');
  const steps = Array.isArray(detail.steps) ? detail.steps : [],
    artifacts = Array.isArray(detail.artifacts) ? detail.artifacts : [];
  need(Array.isArray(detail.steps) && Array.isArray(detail.artifacts), '详情必须显式提供 steps / artifacts 数组');
  if (detail.autoplay !== undefined) need(typeof detail.autoplay === 'boolean', 'autoplay 必须为布尔值');
  if (detail.demoExecution !== undefined) need(typeof detail.demoExecution === 'boolean', 'demoExecution 必须为布尔值');
  const unique = (items, label) => {
    need(items.every(item => object(item) && text(item.id) && text(item.title)), label + '需要非空 id/title');
    need(new Set(items.map(item => item?.id)).size === items.length, label + ' ID 不可重复');
  };
  if(detail.previousRounds!==undefined){
    need(Array.isArray(detail.previousRounds),'previousRounds 必须是数组');
    const keys=new Set();
    function register(group,history){
      const records=[...(history?[group]:[]),...group.artifacts,...group.steps,
        ...group.steps.flatMap(step=>Array.isArray(step?.substeps)?step.substeps:[])];
      for(const item of records){
        need(text(item?.id)&&!keys.has(item.id),'多轮会话的轮次、步骤及产物 ID 必须唯一');
        keys.add(item?.id);
      }
    }
    register({steps,artifacts},false);
    if(Array.isArray(detail.previousRounds))for(const round of detail.previousRounds){
      if(!object(round)||!Array.isArray(round.steps)||!Array.isArray(round.artifacts)){
        errors.push('历史轮次缺少 steps 或 artifacts 数组');continue;
      }
      register(round,true);
      for(const field of ['summary','prompt','completedAt'])if(round[field]!==undefined)need(typeof round[field]==='string','历史轮次 '+field+' 必须是文本');
      const issues=validateEventDetail({event:{id:eventId},phase:'complete',steps:round.steps,artifacts:round.artifacts,finalArtifactId:round.finalArtifactId},eventId);
      errors.push(...issues.map(issue=>'历史轮次 '+round.id+' '+issue));
    }
  }
  const kinds=['body','thought','planning','command'];
  if(detail.motion?.speeds!==undefined)need(object(detail.motion.speeds)&&Object.entries(detail.motion.speeds).every(([kind,value])=>kinds.includes(kind)&&Number.isFinite(value)&&value>0),'motion.speeds 仅接受 body、thought、planning、command 的正数速度');
  for(const step of steps){
    for(const item of [step,...(Array.isArray(step?.substeps)?step.substeps:[])]){
      if(item?.streamKind!==undefined)need(kinds.includes(item.streamKind),'streamKind 不支持该文本类型');
    }
  }
  unique(steps, '步骤');
  unique(artifacts, '产物');
  const ids = new Set(artifacts.map(artifact => artifact?.id)),
    owners = new Set();
  const validEvidence = refs => Array.isArray(refs) && new Set(refs).size === refs.length && refs.every(id => ids.has(id));
  if (detail.canvasVariant !== undefined) need(detail.canvasVariant === 'intent-process', 'canvasVariant 使用 intent-process');
  if (detail.showConclusionFilter !== undefined) need(typeof detail.showConclusionFilter === 'boolean', 'showConclusionFilter 必须为布尔值');
  if (detail.canvasHeadingStepId !== undefined) need(steps.some(step => step?.id === detail.canvasHeadingStepId) && text(detail.canvasHeadingStepId), 'canvasHeadingStepId 必须引用已有步骤');
  const conclusion = detail.event?.processConclusion;
  if (conclusion !== undefined) {
    need(object(conclusion) && text(conclusion.text), 'processConclusion 需要来源结论 text');
    if (conclusion?.emphasis !== undefined) need(text(conclusion.emphasis) && text(conclusion.text) && conclusion.text.includes(conclusion.emphasis), 'processConclusion.emphasis 必须是结论原文的片段');
    if (conclusion?.artifactIds !== undefined) need(validEvidence(conclusion.artifactIds), 'processConclusion.artifactIds 必须引用已有产物且不重复');
  }
  if (detail.finalArtifactId !== undefined) need(text(detail.finalArtifactId) && ids.has(detail.finalArtifactId), 'finalArtifactId 必须引用已有产物');
  for (const step of steps) {
    if (!object(step)) continue;
    need(!(step.artifactId !== undefined && step.artifactIds !== undefined), '步骤不同时提供 artifactId 和 artifactIds');
    const refs = step.artifactIds !== undefined ? step.artifactIds : step.artifactId !== undefined ? [step.artifactId] : [];
    need(validEvidence(refs), '步骤产物引用必须存在且不重复');
    for (const id of Array.isArray(refs) ? refs : []) {
      need(!owners.has(id), '同一产物不能属于多个步骤');
      owners.add(id);
    }
    if (step.completed !== undefined) need(typeof step.completed === 'boolean', '步骤 completed 必须为布尔值');
    if (step.initiallyExpanded !== undefined) need(typeof step.initiallyExpanded === 'boolean', '步骤 initiallyExpanded 必须为布尔值');
    if (step.history !== undefined) {
      need(Array.isArray(step.history), '步骤 history 使用来源记录数组');
      if (Array.isArray(step.history)) {
        unique(step.history, '步骤历史记录');
        for (const row of step.history) {
          need(typeof row?.description === 'string', '步骤历史记录需要 description 文本');
          if (row?.emphasis !== undefined) need(text(row.emphasis) && text(row.description) && row.description.includes(row.emphasis), '步骤历史记录 emphasis 必须是原文的片段');
          if (row?.artifactIds !== undefined) need(validEvidence(row.artifactIds), '步骤历史记录的 artifactIds 必须引用已有产物且不重复');
        }
      }
    }
    if(step.replaySubsteps!==undefined)need(typeof step.replaySubsteps==='boolean'&&Array.isArray(step.substeps),'replaySubsteps 需要布尔值和子步骤数组');
    if(step.substeps!==undefined){
      need(Array.isArray(step.substeps),'substeps 必须为数组');
      if(Array.isArray(step.substeps)){
        unique(step.substeps,'子步骤');
        const owned=new Set();
        for(const child of step.substeps){
          if(!object(child))continue;
          need(['thought','execution'].includes(child.kind)&&['pending','running','complete'].includes(child.status)&&text(child.description),'子步骤需要 kind、status 和 description');
          if(child.format!==undefined)need(child.format==='command'&&child.kind==='execution','command 仅适用于执行子步骤');
          if(child.artifactIds!==undefined)need(child.kind==='execution'&&validEvidence(child.artifactIds)&&child.artifactIds.every(id=>Array.isArray(refs)&&refs.includes(id)&&!owned.has(id)),'子步骤须唯一引用本主步骤的产物');
          if(Array.isArray(child.artifactIds))for(const id of child.artifactIds)owned.add(id);
        }
      }
    }
    for (const field of ['description', 'runningText']) if (step[field] !== undefined) need(typeof step[field] === 'string', '步骤 ' + field + ' 必须为文本');
  }
  if (detail.phase === 'running') need(Number.isInteger(detail.activeIndex) && detail.activeIndex >= 0 && detail.activeIndex < steps.length, 'running 详情需要有效的 activeIndex');else if (detail.activeIndex !== undefined) need(Number.isInteger(detail.activeIndex) && detail.activeIndex >= 0 && detail.activeIndex < Math.max(1, steps.length), 'activeIndex 超出步骤范围');
  if (detail.activeArtifactIndex !== undefined) {
    const step = steps[detail.activeIndex || 0],
      count = step?.artifactIds?.length || (step?.artifactId ? 1 : 0);
    need(Number.isInteger(detail.activeArtifactIndex) && detail.activeArtifactIndex >= 0 && detail.activeArtifactIndex < Math.max(1, count), 'activeArtifactIndex 超出当前步骤产物范围');
  }
  if (detail.generationMode !== undefined) need(['sequential', 'parallel'].includes(detail.generationMode), 'generationMode 使用 sequential / parallel');
  if (detail.paused !== undefined) need(typeof detail.paused === 'boolean', 'paused 必须为布尔值');
  for (const field of ['completedAt', 'duration']) if (detail[field] !== undefined) need(typeof detail[field] === 'string', field + ' 必须使用来源中的文本');
  for (const artifact of artifacts) {
    if (!object(artifact)) continue;
    if(artifact.downloadable!==undefined)need(typeof artifact.downloadable==='boolean','downloadable 必须为布尔值');
    if(artifact.downloadLabel!==undefined)need(text(artifact.downloadLabel),'downloadLabel 必须是非空文本');
    if (artifact.kind !== undefined) need(['ordinary', 'report', 'table', 'editor', 'alarm'].includes(artifact.kind), '产物 kind 无效');
    if (artifact.artifactType !== undefined) need(['document', 'report', 'alarm'].includes(artifact.artifactType), 'artifactType 使用 document / report / alarm');
    const resultType = artifact.artifactType || (artifact.kind === 'alarm' ? 'alarm' : 'report');
    if (resultType === 'alarm') need(['pending', 'processing', 'closed'].includes(artifact.dispositionStatus), '告警产物需要 dispositionStatus: pending / processing / closed');
    for (const field of ['summary', 'timestamp']) if (artifact[field] !== undefined) need(text(artifact[field]), '产物 ' + field + ' 需要来源文本');
    if (artifact.summaryEmphasis !== undefined) {
      const summary = artifact.summary || artifact.subtitle;
      need(text(artifact.summaryEmphasis) && text(summary) && summary.includes(artifact.summaryEmphasis), 'summaryEmphasis 必须是产物当前摘要原文中的连续片段');
    }
    if (artifact.statusLabel !== undefined) need(resultType === 'document' && text(artifact.statusLabel), '文档 statusLabel 需要来源状态文本');
    if (artifact.evidenceIds !== undefined) need(resultType === 'alarm' && validEvidence(artifact.evidenceIds) && !artifact.evidenceIds.includes(artifact.id), '告警 evidenceIds 必须引用同一详情中其他已有产物且不重复');
    if (artifact.actions !== undefined) {
      const actions = artifact.actions;
      need(resultType !== 'document' && Array.isArray(actions) && actions.every(action => object(action) && text(action.id) && text(action.label)) && new Set(actions.map(action => action.id)).size === actions.length, '报告或告警 actions 需要非重复的 id 和来源 label');
    }
    if (artifact.surface !== undefined) need(['plain', 'dots'].includes(artifact.surface), '产物 surface 使用 plain / dots');
    if (artifact.loadingStage !== undefined) need(['preparing', 'skeleton', 'content'].includes(artifact.loadingStage), 'loadingStage 使用 preparing / skeleton / content');
    if (artifact.iconSrc !== undefined) need(assetPath(artifact.iconSrc), '产物 iconSrc 必须为本地 ./assets/ 路径');
    if (artifact.content === undefined) continue;
    const content = artifact.content;
    need(object(content) && ['text', 'json', 'table', 'facts'].includes(content.type), '产物 content 使用 text / json / table / facts');
    if (content?.type === 'text') need(typeof content.text === 'string', 'text 内容需要 text 字符串');
    if (content?.type === 'json') need(Object.hasOwn(content, 'value'), 'json 内容需要 value');
    if (content?.type === 'table') need(Array.isArray(content.columns) && content.columns.every(column => object(column) && text(column.key) && text(column.title)) && new Set(content.columns.map(column => column.key)).size === content.columns.length && Array.isArray(content.rows) && content.rows.every(object), 'table 内容需要不重复 key/title 的 columns 及对象 rows');
    if (content?.type === 'facts') {
      need(Array.isArray(content.fields) && content.fields.every(field => object(field) && text(field.label) && typeof field.value === 'string' && (field.wide === undefined || typeof field.wide === 'boolean') && (field.emphasis === undefined || text(field.emphasis) && field.value.startsWith(field.emphasis))), 'facts 内容需要 fields 数组，字段包含 label/value 文本，可选布尔值 wide，emphasis 必须为 value 的非空前缀');
      for (const field of Array.isArray(content.fields) ? content.fields : []) {
        if (field?.indicator === undefined) continue;
        const {
          segments,
          highlighted
        } = field.indicator || {};
        need(object(field.indicator) && text(field.value) && field.emphasis === undefined && Number.isInteger(segments) && segments >= 1 && segments <= 24 && Number.isInteger(highlighted) && highlighted >= 0 && highlighted <= segments, 'facts 的 indicator 需要 value 文本、1–24 个分段及有效的高亮数量，并独立于 emphasis');
      }
    }
  }
  return errors;
}
function validateExperience(config) {
  const errors = [],
    experience = config.experience;
  if (experience !== undefined && !object(experience)) return ['experience 必须是对象'];
  if (experience?.mode !== undefined && !['home', 'detail', 'linked'].includes(experience.mode)) errors.push('experience.mode 使用 home / detail / linked');
  if (experience?.detailPreview !== undefined && !['demo', 'source'].includes(experience.detailPreview)) errors.push('experience.detailPreview 使用 demo / source；演示步骤不代表业务任务执行');
  if (experience?.detailDemoCase !== undefined && !['original', 'content', 'empty-step', 'overflow', 'parallel', 'paused', 'welcome'].includes(experience.detailDemoCase)) errors.push('experience.detailDemoCase 需要有效的作者演示用例');
  if (experience?.useAuthorDemo !== undefined && typeof experience.useAuthorDemo !== 'boolean') errors.push('experience.useAuthorDemo 必须为布尔值');
  const events = Array.isArray(config.attentionEvents) ? config.attentionEvents : [],
    ids = new Set(events.map(event => event.id));
  const executionTasks = new Set();
  if (experience?.initialEventId !== undefined && (!text(experience.initialEventId) || !ids.has(experience.initialEventId))) errors.push('experience.initialEventId 必须引用现有 attentionEvents 的事件 ID，不能使用任务 ID');
  for (const scenario of Array.isArray(config.scenarios) ? config.scenarios : []) {
    if (scenario?.exampleEventId !== undefined && (!text(scenario.exampleEventId) || !Object.hasOwn(config.exampleEventDetails || {}, scenario.exampleEventId))) {
      errors.push('scenarios.exampleEventId 必须引用已有的 exampleEventDetails 事件');
    }
    if (scenario?.keywords !== undefined && (!Array.isArray(scenario.keywords) || !scenario.keywords.every(text))) {
      errors.push('scenarios.keywords 必须为非空字符串数组');
    }
  }
  for (const field of ['eventDetails', 'exampleEventDetails']) {
    const details = config[field];
    if (details === undefined) continue;
    if (!object(details)) {
      errors.push(field + ' 必须为事件 ID 到详情对象的映射');
      continue;
    }
    for (const [id, detail] of Object.entries(details)) {
      if (!ids.has(id)) errors.push(field + ' 引用未知事件：' + id);
      if (field === 'exampleEventDetails' && detail?.autoplay === true && (detail.phase !== 'complete' || !detail.steps?.length)) errors.push(field + '.' + id + ': autoplay 需要已完成且包含来源步骤的示例');
      if (field === 'exampleEventDetails' && detail?.demoExecution === true) {
        const label = field + '.' + id + ': ';
        const result = detail.executionResult;
        const event = events.find(item => item.id === id);
        const task = Array.isArray(config.tasks) && config.tasks.find(item => item.id === result?.taskId);
        if (detail.phase !== 'running' || detail.autoplay === true || !detail.steps?.length || !text(detail.finalArtifactId)) errors.push(label + 'demoExecution 需要进行中的来源步骤和最终产物 ID');
        const validTaskState = config.stateGroups?.processing?.includes(task?.status) || config.stateGroups?.review?.includes(task?.status);
        if (!object(result) || !text(result.summary) || !text(result.taskId) || !event?.taskIds?.includes(result.taskId) || !['processing', 'manual'].includes(event.status) || !task || !validTaskState || ['paused', 'queued'].includes(task.status) || !config.stateGroups?.completed?.length) errors.push(label + '本地执行需要处置中或待人工接管事件、明确关联的进行中/待核验任务、完成摘要和完成状态');
        if (executionTasks.has(result?.taskId)) errors.push(label + '同一任务只能由一个本地事件推进');
        executionTasks.add(result?.taskId);
        for (const key of ['completedAt', 'duration']) if (result?.[key] !== undefined && !text(result[key])) errors.push(label + 'executionResult.' + key + ' 必须使用来源文本');
      }
      errors.push(...validateEventDetail(detail, id).map(error => field + '.' + id + ': ' + error));
    }
  }
  return errors;
}
function initialEventId(config, events = config.attentionEvents || []) {
  if (config.experience?.initialEventId) return config.experience.initialEventId;
  const home = new Set(config.homeCardIds || config.capabilities.slice(0, 1).map(capability => capability.id));
  return events.find(event => event.status !== 'closed' && event.capabilityIds?.some(id => home.has(id)))?.id || events[0]?.id || null;
}
function initialRoute(config) {
  return config.experience?.mode === 'detail' ? {
    view: 'event',
    eventId: initialEventId(config)
  } : {
    view: 'home',
    eventId: null
  };
}
function eventRecord(config, events, tasks, eventId) {
  const event = (events || []).find(item => item.id === eventId);
  if (!event) return null;
  const byId = new Map(tasks.map(task => [task.id, task]));
  return {
    event,
    object: config.objects.find(item => item.id === event.objectId) || null,
    tasks: (event.taskIds || []).map(id => byId.get(id)).filter(Boolean),
    missingTaskIds: (event.taskIds || []).filter(id => !byId.has(id)),
    statusLabel: event.statusLabel || config.statusLabels[event.rawStatus] || {
      manual: '待人工核验',
      processing: '处置中',
      queued: '待执行',
      paused: '已暂停',
      closed: '已关闭'
    }[event.status] || event.status
  };
}
function sourceEventPrompt(record) {
  if (text(record?.event?.prompt)) return record.event.prompt;
  const tasks = record?.tasks || [];
  const prompt = tasks[0]?.prompt;
  return text(prompt) && tasks.every(task => task.prompt === prompt) ? prompt : '';
}
function normalizeEventDetail(record, detail) {
  if (!detail) return null;
  const errors = validateEventDetail(detail, record.event.id);
  if (errors.length) throw new Error(errors.join('；'));
  return {
    ...detail,
    event: {
      title: record.event.title,
      prompt: sourceEventPrompt(record),
      summary: '',
      ...detail.event
    },
    activeIndex: detail.activeIndex || 0,
    activeArtifactIndex: detail.activeArtifactIndex || 0
  };
}
function workspaceId(eventId, detail) {
  return JSON.stringify([eventId, detail?.executionId || null]);
}
module.exports = {
  validateEventDetail,
  validateExperience,
  initialEventId,
  initialRoute,
  eventRecord,
  sourceEventPrompt,
  normalizeEventDetail,
  workspaceId
};
