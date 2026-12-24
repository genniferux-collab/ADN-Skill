import {createDemoState,demoDelay,nextDemoState} from './author-demo.js';

function stageWindow(state,now){
 return {state,advanceAt:state.phase==='complete'?Infinity:now+demoDelay(state),
  skeletonAt:state.phase==='running'&&!state.completed?now+1600:Infinity};
}

// A run belongs to the local event instance. Route visibility does not own its clock.
export function startDemoExecution(runs,detail,event,task,startedAt,now){
 if(Object.hasOwn(runs,event.id)||detail?.demoExecution!==true||detail.phase!=='running'||!['processing','manual'].includes(event.status)||
    !task||detail.executionResult?.taskId!==task.id||!event.taskIds.includes(task.id))return runs;
 const state={...createDemoState(),phase:'running',index:detail.activeIndex||0,artifactIndex:detail.activeArtifactIndex||0};
 return {...runs,[event.id]:{eventId:event.id,taskId:task.id,startedAt,initialProgress:task.progress,...stageWindow(state,now)}};
}

export function nextExecutionTick(runs){
 return Object.values(runs).reduce((time,run)=>Math.min(time,run.advanceAt,run.skeletonAt),Infinity);
}

export function advanceDemoExecutions(runs,details,now){
 let updated=runs;
 for(const [id,run] of Object.entries(runs)){
  let next=run;
  while(next.advanceAt<=now){
   const detail=details[id];
   const state=nextDemoState(next.state,detail.steps,detail.generationMode);
   next={...next,...stageWindow(state,next.advanceAt)};
  }
  if(next.skeletonAt<=now)next={...next,state:{...next.state,skeleton:true},skeletonAt:Infinity};
  if(next!==run){
   if(updated===runs)updated={...runs};
   updated[id]=next;
  }
 }
 return updated;
}

// Project both ledgers from the same run. The configured records remain available as the initial snapshot.
export function demoExecutionLedgers(config,tasks,events,runs){
 const changes=Object.values(runs);
 if(!changes.length)return {tasks,events};
 const eventUpdates=new Map(),taskUpdates=new Map();
 for(const run of changes){
  const detail=config.exampleEventDetails[run.eventId],{state}=run;
  const done=state.phase==='complete',step=detail.steps[state.index];
  const verifying=state.completed&&state.index===detail.steps.length-1;
  const summary=done?detail.executionResult.summary:verifying?'正在核验处置结果。':
   (state.completed?step.description:step.runningText)||step.title;
  const title=done?'已处置':verifying?'核验处置结果':step.title;
  const count=step.artifactIds?.length||1;
  const fraction=state.completed?1:state.artifactIndex/count;
  const progress=done?100:Math.min(99,Math.max(run.initialProgress,Math.round((state.index+fraction)*100/detail.steps.length)));
  const common={detail:summary,updatedAt:run.startedAt};
  const status=config.stateGroups.completed[0];
  const artifact=detail.artifacts.find(item=>item.id===detail.finalArtifactId);
  taskUpdates.set(run.taskId,{...common,phase:title,progress,...(done?{status,
   result:{artifactId:artifact.id,title:artifact.title,summary}}:{})});
  eventUpdates.set(run.eventId,{...common,cardDescription:summary,...(done?{status:'closed',rawStatus:status,statusLabel:'已处置'}:{})});
 }
 return {
  tasks:tasks.map(task=>taskUpdates.has(task.id)?{...task,...taskUpdates.get(task.id)}:task),
  events:events.map(event=>eventUpdates.has(event.id)?{...event,...eventUpdates.get(event.id)}:event)
 };
}
