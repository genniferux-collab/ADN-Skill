import {useEffect,useMemo,useRef,useState} from 'react';
import {Table} from 'antd';
import EventWorkspace from './event-framework/event-workspace.jsx';
import {authorDemoPrompt,authorDemoRows,authorDemoSummary,createDemoState,nextDemoState,demoDelay,demoCaseData} from './author-demo.js';
import {welcomeShortcuts} from './event-framework/welcome.jsx';
import './demo-event-detail.css';

export const authorDemoColumns=[
 {title:'检查项目',dataIndex:'name',sorter:(a,b)=>a.name.localeCompare(b.name)},
 {title:'状态',dataIndex:'status',filters:['已完成','待确认'].map(text=>({text,value:text})),onFilter:(value,row)=>row.status===value,sorter:(a,b)=>a.status.localeCompare(b.status)},
 {title:'责任方',dataIndex:'owner',sorter:(a,b)=>a.owner.localeCompare(b.owner)},
 {title:'进度',dataIndex:'progress',align:'right',sorter:(a,b)=>a.progress-b.progress,render:value=>value+'%'},
];

// Original author renderer: report metrics and Antd's full sorting/filtering/pagination table.
export function DemoArtifactContent({artifact}){
 const id=artifact.demoSourceId||artifact.id;
 return <div className="ck-demo-content"><p className="ck-demo-caption">演示数据</p>{artifact.kind==='report'&&<div className="ck-demo-metrics">{['已核对项','建议项','待确认项'].map((label,i)=><div key={label}><strong>{[24,3,2][i]}</strong>{label}</div>)}</div>}{artifact.kind==='table'?<div data-canvas-interactive><Table rowKey="id" columns={authorDemoColumns} dataSource={authorDemoRows} sortDirections={['ascend','descend','ascend']} showSorterTooltip={false} pagination={{showTotal:total=>'总记录数：'+total,showSizeChanger:true,showQuickJumper:{goButton:'跳转'}}}/></div>:<p>{id==='context'?'已汇总事件来源、影响范围和当前状态，可以结合关联记录进一步核对。':id==='context-note'?'已找到2条相关历史记录，关联资源状态正常。':'优先核对配置一致性，再确认策略覆盖范围。'}</p>}</div>;
}

export function DemoEventDetail({sessionId,prompt:initialPrompt=authorDemoPrompt,active=true,onBack,onSubmit,onNewConversation,shortcuts=[],demoCase='original'}){
 const data=useMemo(()=>demoCaseData(demoCase),[demoCase]);
 const [run,setRun]=useState(0),[notice,setNotice]=useState(''),[prompt,setPrompt]=useState(initialPrompt||authorDemoPrompt),[state,setState]=useState(()=>data.initialState),[completedAt,setCompletedAt]=useState(''),[duration,setDuration]=useState('0.0'),[blank,setBlank]=useState(demoCase==='welcome'),[paused,setPaused]=useState(demoCase==='paused');
 const started=useRef(Date.now());
 useEffect(()=>{
  if(!active||paused||blank||state.phase==='complete')return;
  let skeletonTimer;
  const timer=setTimeout(()=>{const next=nextDemoState(state,data.steps,data.generationMode);if(next.phase==='complete'){setCompletedAt(new Date().toLocaleString('zh-CN',{hour12:false}));setDuration(((Date.now()-started.current)/1000).toFixed(1));}setState(next);},demoDelay(state));
  if(state.phase==='running'&&!state.completed)skeletonTimer=setTimeout(()=>setState(previous=>({...previous,skeleton:true})),1600);
  return()=>{clearTimeout(timer);clearTimeout(skeletonTimer);};
 },[state.phase,state.index,state.artifactIndex,state.completed,run,active,paused,blank,data]);
 const start=({text=prompt}={})=>{started.current=Date.now();setPrompt(text);setCompletedAt('');setDuration('0.0');setNotice('');setBlank(false);setPaused(false);setRun(value=>value+1);setState(createDemoState());return true;};
 const event={id:JSON.stringify(['author-demo',sessionId,run]),title:'事件分析与处理',prompt,thought:'先核对事件与关联记录，再生成处理建议，最后整理结果明细。',summary:authorDemoSummary};
 const liveSteps=data.steps.map((step,index)=>({...step,completed:state.phase==='complete'||index<state.index||(index===state.index&&state.completed)}));
 const newConversation=demoCase==='welcome'?()=>setBlank(true):onNewConversation;
 return <div className="ck-root suite-event-content suite-author-demo" data-detail-state="author-demo" data-demo-session-id={sessionId}>
  <EventWorkspace event={event} steps={blank?[]:liveSteps} artifacts={blank?[]:data.artifacts.map(artifact=>({...artifact,icon:'artifact',surface:'plain',loadingStage:state.skeleton?(demoCase==='content'?'content':'skeleton'):'preparing'}))} newConversation={blank} phase={blank?'complete':state.phase} activeIndex={state.index} activeArtifactIndex={state.artifactIndex} generationMode={data.generationMode} completeBehavior={data.completeBehavior} completedAt={completedAt} duration={duration} shortcuts={demoCase==='welcome'?welcomeShortcuts:shortcuts} composerActive={active} paused={!active||paused} onBack={onBack} onSubmit={demoCase==='welcome'?start:onSubmit||start} onRegenerate={()=>start({text:prompt})} onNewConversation={newConversation} onFeedback={value=>setNotice(value?'已记录本地反馈：'+value:'已取消反馈')} renderArtifact={artifact=><DemoArtifactContent artifact={artifact}/>}/>
  {notice&&<div className="suite-demo-notice" role="status"><span>{notice}</span><button type="button" aria-label="关闭提示" onClick={()=>setNotice('')}>×</button></div>}
 </div>;
}
export default DemoEventDetail;
