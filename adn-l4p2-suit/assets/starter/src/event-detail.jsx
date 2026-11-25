import {useEffect,useMemo,useRef,useState} from 'react';
import {useApp} from './context.jsx';
import {adapters} from './adapters.js';
import {previewSearch} from './lib/preview-search.js';
import {eventRecord,normalizeEventDetail,workspaceId} from './event-experience.js';
import {businessShortcuts} from './command-experience.js';
import {authorDemoPrompt,detailPreviewMode,resolveDemoCase} from './author-demo.js';
import DemoEventDetail from './demo-event-detail.jsx';
import EventWorkspace,{ArtifactTitle,CanvasExpandButton} from './event-framework/event-workspace.jsx';
import LuiPanel,{LuiHeader} from './event-framework/lui-panel.jsx';
import Composer from './event-framework/composer.jsx';
import ScrollArea from './event-framework/scroll-area.jsx';
import Icon from './event-framework/icon.jsx';
import './event-framework/tokens.css';
import './event-framework/theme.css';
import './event-framework/framework.css';
import './event-detail.css';

const display = value => value == null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
const updatedAt = (value, config) => Number.isFinite(value) ? new Date(value).toLocaleString('zh-CN',{timeZone:config.runtime.timezone||'Asia/Shanghai'}) : '未提供更新时间';
const isNetworkFault = record => record?.event.capabilityIds?.includes('fault') === true;
const impactChecks = {
  title:'影响核验建议',
  items:['按异常时段对齐业务失败记录、网络告警和相关接口计数。', '若丢弃与业务失败同时上升，再核对对应路径与接口。若时间不一致，分别排查。'],
};
const faultChecks = {
  processing:impactChecks,
  manual:{
    title:'人工核验建议',
    items:['对照处置记录与原告警，确认影响范围和处置对象一致。', '核对处置后的业务回验与接口观测，再判断是否具备关闭条件。'],
  },
  queued:{
    title:'接管后核验建议',
    items:['先确认申报对象、异常时间和受影响业务。', '接管后按该时段对照业务失败记录、接口计数及关联告警，确定排查起点。'],
  },
  paused:{
    title:'恢复前核验建议',
    items:['核对暂停前保留的阶段与当前告警，确认仍是同一事件。', '恢复前更新影响范围和观测时间。若情况变化，先复核影响再继续。'],
  },
  closed:{
    title:'复盘核验建议',
    items:['对照事件关闭记录、恢复验证和原始告警，梳理已留存的证据。'],
  },
};

function FactIndicator({indicator,label}){
  return <span className="suite-fact-indicator" role="img" aria-label={label}>
    {Array.from({length:indicator.segments},(_,index)=><span key={index} aria-hidden="true" className={index<indicator.highlighted?'is-highlighted':undefined}/>)}
  </span>;
}

export function ArtifactContent({artifact}) {
  const content=artifact.content;
  if(!content)return <p className="suite-empty-content">此产物暂无内容。</p>;
  if(content.type==='text')return <p className="suite-source-text">{content.text}</p>;
  if(content.type==='json')return <pre className="suite-source-json">{JSON.stringify(content.value,null,2)}</pre>;
  if(content.type==='table')return <div className="suite-source-table-scroll"><table className="suite-source-table"><thead><tr>{content.columns.map(column=><th key={column.key}>{column.title}</th>)}</tr></thead><tbody>{content.rows.map((row,index)=><tr key={index}>{content.columns.map(column=><td key={column.key}>{display(row[column.key])}</td>)}</tr>)}</tbody></table>{!content.rows.length&&<p>暂无记录</p>}</div>;
  if(content.type==='facts'){
    if(!content.fields.length)return <p className="suite-empty-content">暂无记录</p>;
    return <div className="suite-source-facts">
      <dl>{content.fields.map(({label,value,wide,emphasis,indicator},index)=><div key={index} className={wide?'is-wide':undefined}>
        <dt>{label}</dt>
        <dd>{indicator?<FactIndicator indicator={indicator} label={value}/>:<>
          {emphasis&&<span className="suite-source-fact-emphasis">{emphasis}</span>}{emphasis?value.slice(emphasis.length):value}
        </>}</dd>
      </div>)}</dl>
    </div>;
  }
  return <p>暂无可显示的产物内容。</p>;
}

function RecordSummaryCard({title,icon,children}){
  return <section className="ck-artifact-card is-plain suite-fact-card">
    <header className="ck-artifact-heading">
      {icon?<ArtifactTitle artifact={{title,icon}}/>:<h2>{title}</h2>}
    </header>
    <div className="ck-artifact-body suite-fault-card-content">{children}</div>
  </section>;
}

function FaultRecordCards({record,config}){
  const {event,object,statusLabel}=record;
  const relatedObject=event.location||object?.name;
  const checks=faultChecks[event.status]||impactChecks;
  const fields=[{label:'事件状态',value:statusLabel}];
  if(relatedObject)fields.push({label:'关联对象',value:relatedObject});
  if(Number.isFinite(event.updatedAt))fields.push({label:'记录更新时间',value:updatedAt(event.updatedAt,config),wide:true});

  return <div className="suite-fault-overview">
    <header className="ck-canvas-step-heading"><h2>故障过程核验</h2></header>
    <RecordSummaryCard title="事件线索" icon="remarks">
      <ArtifactContent artifact={{content:{type:'facts',fields}}}/>
    </RecordSummaryCard>
    <RecordSummaryCard title={checks.title} icon="remarks">
      <ul className="suite-fault-checks">{checks.items.map(item=><li key={item}>{item}</li>)}</ul>
    </RecordSummaryCard>
  </div>;
}

export function RecordWorkspace({record,config,onBack,onOpenTask,loadError,loadPending,composer}) {
  const [full,setFull]=useState(false),left=useRef(null),right=useRef(null);
  if(!record)return <section className="suite-event-empty" aria-label="事件详情空态"><h1>暂无可查看的事件</h1><p>当前数据来源未提供事件记录。</p><button type="button" onClick={onBack}>返回首页</button></section>;
  const {event,object,tasks,missingTaskIds,statusLabel}=record;
  const fault=isNetworkFault(record);
  const relatedObject=event.location||object?.name;
  return <div className={'ck-event suite-record-workspace'+(full?' is-full':'')} data-event-id={event.id} data-detail-state="record">
    <LuiPanel areaRef={left} composer={composer} header={<LuiHeader title={event.title} onBack={onBack} backLabel="返回首页"/>}>
      <article className="ck-generated suite-record-response" aria-label="事件记录">
        <h2 className="ck-response-title"><Icon name="remarks" size={14}/>{statusLabel}</h2>
        {(event.detail||loadPending||loadError)&&<div className="ck-process">
          {event.detail&&<p className="suite-source-text">{event.detail}</p>}
          {loadPending&&<p className="suite-record-note" role="status">正在读取事件详情。</p>}
          {loadError&&<p className="suite-detail-error" role="alert">详情加载失败，已保留事件记录。{loadError}</p>}
        </div>}
      </article>
    </LuiPanel>
    <section className="ck-canvas" aria-label="事件记录画布"><header className="ck-canvas-head"><h2 className="ck-tab ck-panorama is-active"><Icon name="panorama" size={14}/>全景画布</h2><CanvasExpandButton full={full} onToggle={()=>setFull(value=>!value)}/></header>
      <ScrollArea areaRef={right} label="事件详情画布滚动条">
        {fault?<FaultRecordCards record={record} config={config}/>:<section className="ck-artifact-card is-plain suite-record-card"><h2>事件摘要</h2><p className="suite-source-text">{event.detail||'未提供事件描述。'}</p><dl><div><dt>事件状态</dt><dd>{statusLabel}</dd></div><div><dt>关联对象</dt><dd>{relatedObject||config.labels.allObjects}</dd></div>{Number.isFinite(event.updatedAt)&&<div><dt>更新时间</dt><dd>{updatedAt(event.updatedAt,config)}</dd></div>}</dl></section>}
        {object&&(fault?<RecordSummaryCard title={object.name}>
          <ArtifactContent artifact={{content:{type:'facts',fields:object.resources.map(({label,count})=>({label,value:display(count)}))}}}/>
        </RecordSummaryCard>:<section className="ck-artifact-card is-plain suite-record-card"><h2>{object.name}</h2><dl>{object.resources.map(resource=><div key={resource.id}><dt>{resource.label}</dt><dd>{resource.count}</dd></div>)}</dl></section>)}
        <section className="ck-artifact-card is-plain suite-record-card"><h2>关联任务（{event.taskIds.length}）</h2>{tasks.map(task=><article className="suite-related-task" key={task.id} data-related-task-id={task.id}><header><h3>{task.title}</h3><span>{config.statusLabels[task.status]||task.status}</span></header><p>{task.detail||task.phase}</p><dl><div><dt>执行范围</dt><dd>{task.scope||config.labels.allObjects}</dd></div><div><dt>任务进度</dt><dd>{task.progress}% · {task.phase}</dd></div><div><dt>更新时间</dt><dd>{updatedAt(task.updatedAt,config)}</dd></div></dl>{task.result!=null&&Object.keys(task.result).length>0?<pre className="suite-source-json">{JSON.stringify(task.result,null,2)}</pre>:<p className="suite-empty-content">暂无任务报告</p>}<button type="button" className="suite-task-link" onClick={()=>onOpenTask(task.id)}>查看任务记录</button></article>)}{missingTaskIds.map(id=><p key={id}>关联任务暂不可用：{id}</p>)}{!event.taskIds.length&&<p>暂无关联任务</p>}</section>
      </ScrollArea>
    </section>
  </div>;
}

function EventDetailSession({eventId,active}){
  const {config,attentionEvents,tasks,goCockpit,openNetworkTask,submitPrompt,startNewConversation}=useApp();
  const record=useMemo(()=>eventRecord(config,attentionEvents,tasks,eventId),[config,attentionEvents,tasks,eventId]);
  const fault=isNetworkFault(record);
  const authorDemo=!!record&&detailPreviewMode(config,adapters)==='demo';
  const examples=config.exampleEventDetails;
  const useExample=authorDemo&&config.runtime?.demo===true&&config.experience?.useAuthorDemo!==true;
  const exampleDetail=useMemo(()=>{
    if(!useExample||!examples||!Object.hasOwn(examples,eventId))return null;
    return normalizeEventDetail(record,examples[eventId]);
  },[useExample,examples,eventId,record]);
  const [loaded,setLoaded]=useState({id:null,detail:null,error:'',pending:false});
  const sequence=useRef(0),heading=useRef(null);
  useEffect(()=>{
    const id=record?.event.id,request=++sequence.current,controller=new AbortController();
    let configured=null,error='';
    try{configured=record?normalizeEventDetail(record,config.eventDetails?.[id]):null;}catch(reason){error=reason.message;}
    setLoaded(current=>({id,detail:configured||(current.id===id?current.detail:null),error,pending:!!record&&!!adapters.loadEventDetail}));
    if(record&&adapters.loadEventDetail)Promise.resolve().then(()=>adapters.loadEventDetail({eventId:id,event:record.event,tasks:record.tasks,signal:controller.signal})).then(detail=>{
      if(controller.signal.aborted||request!==sequence.current)return;
      setLoaded({id,detail:normalizeEventDetail(record,detail)||configured,error:'',pending:false});
    }).catch(reason=>{if(!controller.signal.aborted&&request===sequence.current)setLoaded(current=>({id,detail:current.id===id?(current.detail||configured):configured,error:reason?.message||'无法读取详情',pending:false}));});
    return()=>controller.abort();
  },[record,config]);
  const detail=exampleDetail||(loaded.id===record?.event.id?loaded.detail:null);
  const detailWorkspaceId=detail?workspaceId(record.event.id,detail):null;
  const submit=({text,files,commandId,templateId,parameters})=>submitPrompt(text,{commandId,templateId,parameters,attachments:files,clearDraft:false});
  useEffect(()=>{if(active)requestAnimationFrame(()=>heading.current?.querySelector('button')?.focus({preventScroll:true}));},[active,eventId,!!detail]);
  if(authorDemo&&!exampleDetail&&(!fault||config.experience?.useAuthorDemo))return <DemoEventDetail key={'author-demo:event:'+eventId} sessionId={'event:'+eventId} demoCase={resolveDemoCase(config,previewSearch())} prompt={authorDemoPrompt} active={active} shortcuts={businessShortcuts(config)} onBack={goCockpit} onNewConversation={startNewConversation} onSubmit={submit}/>;
  return <div ref={heading} className="ck-root suite-event-content" data-active-event-id={record?.event.id||''}>
    {detail?<>
      {!exampleDetail&&<div className="suite-detail-source-status">
        <span>{record.statusLabel}</span>
        {loaded.pending&&<span role="status">正在读取详情</span>}
        {loaded.error&&<span role="alert">详情更新失败，保留上次记录。</span>}
      </div>}
      <EventWorkspace
        composerActive={active}
        key={detailWorkspaceId}
        {...detail}
        sourceSnapshot={!!exampleDetail||fault}
        event={{...detail.event,id:detailWorkspaceId}}
        completedAt={detail.completedAt||''}
        duration={detail.duration||''}
        shortcuts={businessShortcuts(config)}
        onBack={goCockpit}
        onSubmit={submit}
        renderArtifact={artifact=><ArtifactContent artifact={artifact}/>}
      />
    </>:<RecordWorkspace key={record?.event.id||'empty'} record={record} config={config} onBack={goCockpit} onOpenTask={openNetworkTask} loadError={loaded.id===record?.event.id?loaded.error:''}
      loadPending={loaded.id===record?.event.id&&loaded.pending}
      composer={fault&&authorDemo&&<Composer active={active} shortcuts={businessShortcuts(config)} onSubmit={submit}/>}
    />}
  </div>;
}

// Keep visited event sessions mounted: drafts, tabs and scroll belong to each event execution.
export default function EventDetailPage(){
  const {experienceRoute,config,goCockpit,startNewConversation,submitPrompt}=useApp(),id=experienceRoute.eventId;
  const [visited,setVisited]=useState(()=>id?[id]:[]);
  useEffect(()=>{if(id)setVisited(current=>current.includes(id)?current:[...current,id]);},[id]);
  const ids=id&&!visited.includes(id)?[...visited,id]:visited;
  return <>{ids.map(eventId=><div className="suite-event-session" key={eventId} hidden={experienceRoute.view!=='event'||eventId!==id} inert={experienceRoute.view!=='event'||eventId!==id?'':undefined}><EventDetailSession eventId={eventId} active={experienceRoute.view==='event'&&eventId===id}/></div>)}{experienceRoute.view==='event'&&!id&&(detailPreviewMode(config,adapters)==='demo'?<DemoEventDetail sessionId="standalone-author-example" active demoCase={resolveDemoCase(config,previewSearch())} shortcuts={businessShortcuts(config)} onBack={goCockpit} onNewConversation={startNewConversation} onSubmit={({text,files,commandId,templateId,parameters})=>submitPrompt(text,{commandId,templateId,parameters,attachments:files,clearDraft:false})}/>:<div className="ck-root suite-event-content"><RecordWorkspace record={null} config={config} onBack={goCockpit}/></div>)}</>;
}
