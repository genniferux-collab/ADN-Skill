import {executionStateFor,objectLabel} from "../../model.js";
import config from "../../business-config.js";
import "./index.css";

const assetRoot="./assets/uploads/pixso-site-tips/icons/";
const kindLabels=Object.fromEntries(config.tasks.map(t=>[t.type,t.typeLabel]));
const waitingStates={queued:"待执行",paused:"已暂停"};
const stateIcons={running:"ai-running.svg",queued:"timer.svg",paused:"timer-running-cyan.svg"};

// 将任务源状态归一为站点提示的视觉状态，避免地图另维护一套状态口径。
export function siteTaskState(task){
  return !task||task.status==="cancelled"?"idle":executionStateFor(config,task.status);
}

export function SiteTaskCluster({centerName,centerId,tasks,counts,onOpen,onPeek,onLeave}){
  const state=counts.running?"running":counts.queued?"queued":"paused";
  const breakdown=[[counts.running,"处置中"],[counts.queued,"待执行"],[counts.paused,"已暂停"]]
    .filter(([count])=>count>0).map(([count,label])=>`${count}项${label}`).join("，");
  const copy=`${objectLabel(config,centerName)}${breakdown}`;
  return <button type="button" className={`site-task-tip site-task-cluster is-${state}`} data-center-id={centerId} data-task-ids={tasks.map(task=>task.id).join(" ")} data-task-count={tasks.length} aria-label={`${copy}，查看事件`} title={copy} onClick={onOpen} onMouseEnter={onPeek} onMouseLeave={onLeave} onFocus={onPeek} onBlur={onLeave}>
    <span className="site-task-tip-symbol" aria-hidden="true"><span className="site-task-tip-orbit"/><img src={`${assetRoot}${stateIcons[state]}`} width="16" height="16" alt=""/></span><strong>{counts.running||tasks.length}</strong>
  </button>;
}

export default function SiteTaskTip({task,centerName,onOpen,expanded=false,taskCount,aggregateState,centerId,taskIds}){
  const state=aggregateState||siteTaskState(task);
  const kind=task?.typeLabel||kindLabels[task?.type]||task?.title||"AI";
  const ending={running:"任务进行中",queued:"任务待执行",paused:"任务已暂停",review:"任务完成，待审阅",completed:"任务已完成",idle:"暂无执行中任务"}[state];
  const object=objectLabel(config,centerName);
  const copy=taskCount>0?`${object}${taskCount}项任务${waitingStates[state]||"处置中"}`:task?`${object}的${kind}${ending}`:`${object}${ending}`;
  const icon=stateIcons[state]||"completed.svg";
  return <button type="button" className={`site-task-tip is-${state}${expanded?" is-wide":""}`} data-center-id={centerId} data-task-ids={taskIds?.join(" ")} data-task-count={taskCount} data-task-id={task?.id} data-task-status={task?.status||"idle"} onClick={()=>task&&onOpen?.(task.id)} disabled={!task||!onOpen} aria-label={`${copy}${task&&onOpen?taskCount>0?"，查看站点任务":"，查看任务":""}`} title={copy}>
    <span className="site-task-tip-symbol" aria-hidden="true"><span className="site-task-tip-orbit"/><img src={`${assetRoot}${icon}`} width="16" height="16" alt=""/></span>
    <span className="site-task-tip-copy">{copy}</span>
  </button>;
}
