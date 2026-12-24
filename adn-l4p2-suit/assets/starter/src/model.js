import {eventStates,isAttentionStatus} from './attention-status.cjs';

// Domain-neutral task ledger. Presentation groups are mapped by the business configuration.
export function groupFor(config,status){for(const [group,states] of Object.entries(config.stateGroups))if(states.includes(status))return group;return status==='cancelled'?'cancelled':'processing';}
export function executionStateFor(config, status) {
  if (status === 'cancelled') return 'cancelled';
  const group = groupFor(config, status);
  if (group !== 'processing') return group;
  return status === 'queued' || status === 'paused' ? status : 'running';
}

export function distributionData(config, chart, tasks) {
  const segments = (chart.segments || []).map(segment => ({
    label: segment.label,
    value: segment.groups
      ? tasks.filter(task => task.status !== 'cancelled' && segment.groups.includes(groupFor(config, task.status))).length
      : segment.value
  }));
  return {segments, total: segments.reduce((sum, segment) => sum + segment.value, 0)};
}

export function metricFor(config, definition, tasks) {
  const {source} = definition;
  if (!source) return definition.value ?? '—';
  const base = tasks.filter(task => task.status !== 'cancelled' && (!source.category || task.category === source.category));
  if (source.kind === 'distributionTotal') {
    return definition.chart ? String(distributionData(config, definition.chart, base).total) : '—';
  }
  if (source.kind === 'taskCount') {
    return String(base.filter(task =>
      (!source.group || groupFor(config, task.status) === source.group) &&
      (!source.executionState || executionStateFor(config, task.status) === source.executionState)
    ).length);
  }
  if (source.kind === 'completionRate') {
    const completed = base.filter(task => groupFor(config, task.status) === 'completed').length;
    return base.length ? String(Math.round(completed / base.length * 100)) : '0';
  }
  return '—';
}

export function homeCapabilityIds(config){
  return config.homeCardIds || config.capabilities.slice(0,1).map(cap=>cap.id);
}

// One shared homepage scope; keep the complete ledger available to task-center views.
export function deriveHomeSnapshot(config,rawTasks,periodLabel,now,rawEvents=config.attentionEvents, includeExampleReplays=false){
  const visible=new Set(homeCapabilityIds(config));
  const scopedEvents=Array.isArray(rawEvents)?rawEvents.filter(event=>event.capabilityIds.some(id=>visible.has(id))):undefined;
  return deriveSnapshot(config,rawTasks.filter(task=>visible.has(task.category)),periodLabel,now,scopedEvents,includeExampleReplays);
}

export function deriveSnapshot(config, rawTasks, periodLabel, now, rawEvents=config.attentionEvents, includeExampleReplays=false) {
  const hours = config.periods.find(period => period.label === periodLabel)?.hours ?? Infinity;
  const cutoff = now - hours * 3600000;
  const byRecentUpdate = (a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id);
  const tasks = rawTasks.filter(task => task.updatedAt >= cutoff && task.updatedAt <= now && task.status !== 'cancelled')
    .map(task => ({...task, centerId: task.objectId || null, uc: task.type}))
    .sort(byRecentUpdate);
  const stateOf = task => executionStateFor(config, task.status);
  const countKeys = {review: 'verificationTotal', running: 'runningTotal', queued: 'queuedTotal', paused: 'pausedTotal', completed: 'completedTotal'};
  const capabilityKeys = {review: 'verification', running: 'analyzing', queued: 'queued', paused: 'paused', completed: 'completed'};
  const counts = list => {
    const metrics = {generatedTotal: list.length, runningTotal: 0, completedTotal: 0, verificationTotal: 0, queuedTotal: 0, pausedTotal: 0};
    for (const capability of config.capabilities) {
      metrics[capability.id] = {total: 0, verification: 0, analyzing: 0, processing: 0, queued: 0, paused: 0, completed: 0, pending: 0};
    }
    for (const task of list) {
      const state = stateOf(task);
      metrics[countKeys[state]]++;
      const capability = metrics[task.category];
      if (capability) {
        capability.total++;
        capability[capabilityKeys[state]]++;
        if (groupFor(config, task.status) === 'processing') capability.processing++;
        capability.pending = capability.total - capability.completed;
      }
    }
    return metrics;
  };

  const eventStatuses = {review: 'manual', running: 'processing', queued: 'queued', paused: 'paused'};
  const byEventState = (a,b) => eventStates[a.status].order - eventStates[b.status].order || byRecentUpdate(a,b);
  const waitingLabels = {queued: '待执行', paused: '已暂停'};
  let events = tasks.filter(task => stateOf(task) !== 'completed' && task.attention !== false).map(task => {
    const status = eventStatuses[stateOf(task)];
    const reviewLabel = status === 'manual' ? config.statusLabels[task.status] : null;
    return {
      id: task.id, centerId: task.centerId, title: task.eventTitle || task.title,
      detail: task.detail || task.phase || '', location: task.scope || config.labels.allObjects,
      reviewLabel, statusLabel: reviewLabel || (waitingLabels[status] && (config.statusLabels[task.status] || waitingLabels[status])),
      status, rawStatus: task.status, updatedAt: task.updatedAt
    };
  }).sort(byEventState);
  if(Array.isArray(rawEvents))events=rawEvents.filter(event=>{
    if(event.updatedAt<cutoff||event.updatedAt>now)return false;
    if(event.status!=='closed')return true;
    const example=includeExampleReplays&&config.exampleEventDetails?.[event.id];
    return example?.phase==='complete'&&example.autoplay===true||example?.phase==='running'&&example.demoExecution===true;
  }).map(event=>({
    ...event,centerId:event.objectId||null,location:event.location||config.objects.find(object=>object.id===event.objectId)?.name||config.labels.allObjects,
    statusLabel:eventStates[event.status].label,
    badgeLabel:typeof event.badgeLabel==='string'?event.badgeLabel.trim():null,
    rawStatus:event.rawStatus||event.status,
  })).sort(byEventState);

  const centers = {};
  for (const object of config.objects) {
    const subset = tasks.filter(task => task.objectId === object.id);
    const metrics = counts(subset);
    const pendingTasks = subset.filter(task => groupFor(config, task.status) === 'processing');
    const runningTasks = pendingTasks.filter(task => stateOf(task) === 'running');
    centers[object.id] = {
      id: object.id, name: object.name, tasks: subset, pendingTasks, runningTasks,
      activeTask: subset.find(task => stateOf(task) === 'review') || runningTasks[0] || pendingTasks[0] || subset[0] || null,
      counts: {total: metrics.generatedTotal, running: metrics.runningTotal, processing: pendingTasks.length,
        queued: metrics.queuedTotal, paused: metrics.pausedTotal, verification: metrics.verificationTotal,
        awaitingReview: metrics.verificationTotal, completed: metrics.completedTotal}
    };
  }
  return {tasks, metrics: counts(tasks), events, centers, revision: now};
}

export function assertTaskLedger(config,tasks){
 if(!Array.isArray(tasks))throw Error('任务数据必须是数组');
 const ids=new Set(),caps=new Set(config.capabilities.map(c=>c.id)),objects=new Set(config.objects.map(o=>o.id)),states=new Set(Object.values(config.stateGroups).flat());states.add('cancelled');
 for(const task of tasks){if(!task||typeof task.id!=='string'||!task.id||ids.has(task.id)||!caps.has(task.category)||(task.objectId!=null&&!objects.has(task.objectId))||!states.has(task.status)||typeof task.title!=='string'||!task.title||!Number.isFinite(task.updatedAt)||!Number.isFinite(task.progress)||task.progress<0||task.progress>100)throw Error('业务任务字段或引用无效');ids.add(task.id);}
 return tasks;
}

export function assertAttentionLedger(config,events,tasks){
 if(!Array.isArray(events))throw Error('关注事件必须是数组');
 const ids=new Set(),taskIds=new Set(tasks.map(t=>t.id)),caps=new Set(config.capabilities.map(c=>c.id)),objects=new Set(config.objects.map(o=>o.id));
 for(const event of events){if(!event||typeof event.id!=='string'||!event.id||ids.has(event.id)||typeof event.title!=='string'||!event.title||!isAttentionStatus(event.status)||!Number.isFinite(event.updatedAt)||!Array.isArray(event.taskIds)||new Set(event.taskIds).size!==event.taskIds.length||event.taskIds.some(id=>!taskIds.has(id))||!Array.isArray(event.capabilityIds)||!event.capabilityIds.length||event.capabilityIds.some(id=>!caps.has(id))||(event.objectId!=null&&!objects.has(event.objectId)))throw Error('关注事件字段或关联引用无效');ids.add(event.id);}
 return events;
}

export function objectLabel(config,name){return name.endsWith(config.labels.object)?name:name+config.labels.object;}
