// The supplied cockpit-3-framework examples/demo.jsx, kept separate from business ledgers.
const authorDemoPrompt = '请分析当前事件并生成处理建议。';
const authorDemoSteps = [{
  id: 'context',
  title: '获取事件上下文',
  description: '已汇总当前事件信息。',
  runningText: '正在核对事件来源、关联资源与历史记录…',
  artifactIds: ['context', 'context-note']
}, {
  id: 'proposal',
  title: '分析并生成建议',
  description: '已生成供用户确认的建议。',
  runningText: '正在分析核对结果，整理处理建议与待确认项…',
  artifactIds: ['proposal']
}, {
  id: 'result',
  title: '整理最终产物',
  description: '已生成当前事件处理结果。',
  runningText: '正在整理处理结果明细，并核对各项状态…',
  artifactIds: ['result']
}];
const authorDemoArtifacts = [{
  id: 'context',
  title: '事件上下文'
}, {
  id: 'context-note',
  title: '上下文补充'
}, {
  id: 'proposal',
  title: '处理建议报告',
  kind: 'report'
}, {
  id: 'result',
  title: '处理结果明细',
  artifactType: 'report',
  kind: 'table'
}];
const authorDemoRows = ['配置一致性', '资源可用性', '策略完整性', '执行记录', '变更确认'].map((name, i) => ({
  id: String(i),
  name,
  status: i === 4 ? '待确认' : '已完成',
  owner: '演示团队',
  progress: i === 4 ? 0 : 100
}));
const authorDemoSummary = '已完成事件上下文核对并生成处理建议。共核对24项，形成3项建议，另有2项待确认。详细内容可在右侧报告和结果明细中查看。';
function createDemoState() {
  return {
    phase: 'thinking',
    index: 0,
    artifactIndex: 0,
    completed: false,
    skeleton: false
  };
}
function demoDelay(state) {
  return state.phase === 'thinking' ? 1400 : state.completed ? 2000 : 3200;
}
function nextDemoState(state, steps = authorDemoSteps, generationMode = 'sequential') {
  if (state.phase === 'complete') return state;
  if (!steps.length) return {
    ...state,
    phase: 'complete'
  };
  if (state.phase === 'thinking') return {
    ...createDemoState(),
    phase: 'running'
  };
  if (!state.completed) {
    const step = steps[state.index],
      count = step.artifactIds?.length || (step.artifactId ? 1 : 0);
    const last = generationMode === 'parallel' || state.artifactIndex >= Math.max(1, count) - 1;
    return {
      ...state,
      artifactIndex: last ? state.artifactIndex : state.artifactIndex + 1,
      completed: last,
      skeleton: false
    };
  }
  if (state.index < steps.length - 1) return {
    phase: 'running',
    index: state.index + 1,
    artifactIndex: 0,
    completed: false,
    skeleton: false
  };
  return {
    ...state,
    phase: 'complete'
  };
}
const authorDemoCases = ['original', 'content', 'empty-step', 'overflow', 'parallel', 'paused', 'welcome'];
function resolveDemoCase(config, query = '') {
  const selected = /(?:^|[?&])detail-case=([a-z-]+)/.exec(query);
  const requested = selected?.[1] || config.experience?.detailDemoCase || 'original';
  return authorDemoCases.includes(requested) ? requested : 'original';
}
function demoCaseData(name = 'original') {
  const steps = authorDemoSteps.map(step => ({
      ...step,
      artifactIds: [...step.artifactIds]
    })),
    artifacts = authorDemoArtifacts.map(artifact => ({
      ...artifact
    }));
  if (name === 'empty-step') steps.unshift({
    id: 'no-artifact',
    title: '无产物步骤（演示用例）',
    description: authorDemoSteps[0].description,
    runningText: authorDemoSteps[0].runningText,
    artifactIds: []
  });
  if (name === 'overflow') {
    for (let index = 1; index <= 8; index++) {
      const id = 'context-note-copy-' + index;
      artifacts.splice(artifacts.length - 2, 0, {
        id,
        title: '上下文补充（演示副本 ' + index + '）',
        demoSourceId: 'context-note'
      });
      steps[0].artifactIds.push(id);
    }
  }
  return {
    steps,
    artifacts,
    generationMode: name === 'parallel' ? 'parallel' : 'sequential',
    completeBehavior: name === 'overflow' ? 'expanded' : 'collapsed',
    initialState: name === 'overflow' ? {
      ...createDemoState(),
      phase: 'complete'
    } : name === 'paused' ? {
      ...createDemoState(),
      phase: 'running',
      index: 1
    } : createDemoState()
  };
}
function detailPreviewMode(config, adapters = {}) {
  return config.experience?.detailPreview === 'demo' && !Object.keys(config.eventDetails || {}).length && !Object.values(adapters).some(adapter => typeof adapter === 'function') ? 'demo' : 'source';
}
function allowsExamplePlayback(config, adapters = {}) {
  return config.runtime?.demo === true && detailPreviewMode(config, adapters) === 'demo' && !Object.values(adapters.artifactActions || {}).some(handler => typeof handler === 'function');
}
module.exports = {
  authorDemoPrompt,
  authorDemoSteps,
  authorDemoArtifacts,
  authorDemoRows,
  authorDemoSummary,
  authorDemoCases,
  createDemoState,
  nextDemoState,
  demoDelay,
  detailPreviewMode,
  allowsExamplePlayback,
  resolveDemoCase,
  demoCaseData
};
