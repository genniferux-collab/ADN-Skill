import {useEffect,useMemo,useRef,useState} from 'react';
import {useApp} from './context.jsx';
import {businessShortcuts} from './command-experience.js';
import {adapters} from './adapters.js';
import {isTargetLui,previewSearch} from './lib/preview-search.js';
import {HistoryTool,LuiHeaderMenu,WelcomeHeader,WelcomeTool} from './event-framework/welcome.jsx';
import {detailPreviewMode,allowsExamplePlayback,resolveDemoCase} from './author-demo.js';
import DemoEventDetail,{ExampleReplayWorkspace} from './demo-event-detail.jsx';
import {ArtifactContent} from './event-detail.jsx';
import EventWorkspace,{CanvasExpandButton} from './event-framework/event-workspace.jsx';
import LuiPanel,{LuiHeader} from './event-framework/lui-panel.jsx';
import Composer from './event-framework/composer.jsx';
import ScrollArea from './event-framework/scroll-area.jsx';
import Icon from './event-framework/icon.jsx';
import './command-detail.css';

function RecordLayout({title,state,identity,active,onBack,left,right,composer}){
 const [full,setFull]=useState(false),[luiFocus,setLuiFocus]=useState(false),leftScroll=useRef(null),rightScroll=useRef(null),root=useRef(null);
 const command=state==='command';
 const targetLui=isTargetLui();
 const {luiOpenRequest,startNewConversation}=useApp();
 useEffect(()=>{setFull(false);setLuiFocus(false);},[luiOpenRequest]);
 useEffect(()=>{if(active)requestAnimationFrame(()=>root.current?.querySelector(command?'.ck-composer textarea,.ck-parameter-editor input':'.ck-panel-head button')?.focus({preventScroll:true}));},[active,command]);
 const toggleFocus=()=>setLuiFocus(value=>!value);
 const closeLui=()=>{setLuiFocus(false);if(onBack)onBack();else setFull(true);};
 const guideHeader=<WelcomeHeader onNewConversation={!targetLui?startNewConversation:undefined} focused={luiFocus} showHistory={!targetLui} onToggleFocus={toggleFocus} onClose={closeLui}/>;
 return <div className="ck-root suite-event-content" ref={root} data-detail-state={state} data-workspace-id={identity}><div className={'ck-event suite-record-workspace suite-command-workspace'+(luiFocus?' is-lui-focus':'')+(full?' is-full':'')}>
  <LuiPanel targetStyle={targetLui} guideHeader={guideHeader} label={command?'命令草稿面板':'请求记录面板'} scrollLabel="指令与请求内容滚动条" areaRef={leftScroll} composer={composer}
   header={<LuiHeader title={title} onBack={onBack} backLabel="返回首页" showBack={targetLui}>
    {targetLui?<LuiHeaderMenu focused={luiFocus} onToggleFocus={toggleFocus}/>:<div className="ck-landed-header-actions" role="group" aria-label="面板操作">
     <WelcomeTool name="new-conversation" label="新建对话" onClick={startNewConversation}/>
     <WelcomeTool name={luiFocus?'restore-lui':'expand-lui'} label={luiFocus?'缩小LUI面板':'全屏LUI面板'} pressed={luiFocus} src={luiFocus?'./assets/event-framework/welcome/restore-lui.svg':undefined} onClick={toggleFocus}/>
     <HistoryTool/>
     <LuiHeaderMenu/>
     <WelcomeTool name="close-lui" label="关闭LUI面板" onClick={closeLui}/>
    </div>}
   </LuiHeader>}>{left}</LuiPanel>
  <section className="ck-canvas" aria-label={command?'待发送详情画布':'请求详情画布'} inert={luiFocus?'':undefined}><header className="ck-canvas-head"><h2>全景画布</h2><CanvasExpandButton full={full} onToggle={()=>setFull(value=>!value)}/></header><ScrollArea areaRef={rightScroll} label="请求详情画布滚动条">{right}</ScrollArea></section>
 </div></div>;
}

export function CommandDraftSession({commandId,draftId=commandId,active}){
 const {config,commandDrafts,openCommandDraft,resumeCommandDraft,submitPrompt,goCockpit}=useApp();
 const shortcuts=useMemo(()=>businessShortcuts(config),[config]),seed=commandDrafts[draftId],command=shortcuts.find(item=>item.id===commandId);
 if(!seed||!command)return null;
 return <RecordLayout title={command.label} state="command" identity={'command:'+draftId} active={active} onBack={goCockpit}
  left={<article className="ck-generated suite-event-record"><span className="suite-business-status">待发送草稿</span><h2>{command.label}</h2><p>编辑下方指令或选择业务模板，确认后发送。</p><p className="suite-record-note">尚未提交请求。</p>{seed.previousDraftId&&<div className="suite-saved-drafts"><p>本次新输入已打开为独立草稿，原草稿仍保留。</p><button type="button" onClick={()=>resumeCommandDraft(seed.previousDraftId)}>返回保留的草稿</button></div>}</article>}
  right={<section className="ck-artifact-card is-plain suite-record-card suite-waiting-artifacts"><Icon name="panorama" size={24}/><h2>等待发送</h2><p>发送后将在此查看请求记录。</p><p className="suite-empty-content">业务系统返回产物后才展示内容。</p></section>}
  composer={<Composer inlineCommands={isTargetLui()} active={active} shortcuts={shortcuts} initialDraft={seed} draftRequest={seed} onCommandSelect={(next,draft)=>next.id===commandId?false:openCommandDraft(next.id,draft)} onSubmit={({text,files,commandId,templateId,parameters})=>submitPrompt(text,{commandId,templateId,parameters,attachments:files,clearDraft:false})}/>}/>;
}

export function RequestReceiptSession({taskId,active}){
 const {config,tasks,luiRequests,requestReceipts,openCommandDraft,submitPrompt,goCockpit,startNewConversation,luiOpenRequest}=useApp();
 const shortcuts=useMemo(()=>businessShortcuts(config),[config]),task=(luiRequests||[]).find(item=>item.id===taskId)||tasks.find(item=>item.id===taskId),receipt=requestReceipts[taskId];
 if(!task)return <div className="ck-root suite-event-content"><section className="suite-event-empty"><h1>请求记录暂不可用</h1><p>当前历史会话中没有这条请求。</p><button type="button" onClick={goCockpit}>返回首页</button></section></div>;
 const submit=({text,files,commandId,templateId,parameters})=>submitPrompt(text,{commandId,templateId,parameters,attachments:files,clearDraft:false});
 if(detailPreviewMode(config,adapters)==='demo'){
  const promptLower=(task.prompt||'').toLowerCase();
  const scenario=!config.experience?.useAuthorDemo&&config.scenarios.find(item=>item.exampleEventId&&(
   (item.prompt===task.prompt&&(!item.commandId||!receipt?.commandId||item.commandId===receipt.commandId))||
   (Array.isArray(item.keywords)&&item.keywords.some(kw=>typeof kw==='string'&&kw.trim()&&promptLower.includes(kw.trim().toLowerCase())))
  ));
  const preset=scenario&&config.exampleEventDetails?.[scenario.exampleEventId];
  if(preset){
   const replay=preset.autoplay===true&&preset.phase==='complete'&&preset.steps?.length>0&&allowsExamplePlayback(config,adapters);
   const Workspace=replay?ExampleReplayWorkspace:EventWorkspace;
   return <div className="ck-root suite-event-content" data-detail-state="example-request">
   <Workspace
    {...preset}
    onDownload={adapters.downloadArtifact}
    hostNewConversation
    luiOpenRequest={luiOpenRequest}
    event={{...preset.event,id:'request:'+task.id,title:preset.event?.title||task.title,prompt:task.prompt,responseTitle:preset.event?.responseTitle||'已完成'}}
    composerActive={active}
    sourceSnapshot
    shortcuts={shortcuts}
    onBack={goCockpit}
    onNewConversation={startNewConversation}
    onSubmit={submit}
    renderArtifact={artifact=><ArtifactContent artifact={artifact}/>}
   />
  </div>;
  }
  return <DemoEventDetail hostNewConversation luiOpenRequest={luiOpenRequest} key={'author-demo:request:'+task.id} sessionId={'request:'+task.id} demoCase={resolveDemoCase(config,previewSearch())} prompt={task.prompt||task.title} active={active} shortcuts={shortcuts} onBack={goCockpit} onNewConversation={startNewConversation} onSubmit={submit}/>;
 }
 const hasResult=task.result!=null&&(typeof task.result!=='object'||Object.keys(task.result).length>0),status=config.statusLabels[task.status]||task.status;
 const sourceNote=receipt?(receipt.integrated?'请求已提交至业务系统。':'等待业务系统接管，尚未执行业务操作。'):(task.detail||task.phase);
 return <RecordLayout title={task.title} state="request" identity={'request:'+task.id} active={active} onBack={goCockpit}
  left={<><div className="ck-user-message">{task.prompt||task.title}</div><article className="ck-generated suite-event-record" data-request-task-id={task.id}><span className="suite-business-status">{status}</span><h2>请求已记录</h2><p>{sourceNote}</p>{receipt?.attachments.length>0&&<p className="suite-record-note">附件：{receipt.attachments.map(file=>file.name).join('、')}{!receipt.integrated?'（仅保留本次选择，尚未上传）':''}</p>}<p className="suite-record-note">继续输入将创建新的请求。</p></article></>}
  right={<><section className="ck-artifact-card is-plain suite-record-card"><h2>请求摘要</h2><p className="suite-source-text">{task.prompt||task.title}</p><dl><div><dt>请求状态</dt><dd>{status}</dd></div><div><dt>执行范围</dt><dd>{task.scope||config.labels.allObjects}</dd></div><div><dt>任务阶段</dt><dd>{task.phase}</dd></div><div><dt>更新时间</dt><dd>{new Date(task.updatedAt).toLocaleString('zh-CN',{timeZone:config.runtime.timezone||'Asia/Shanghai'})}</dd></div></dl></section><section className="ck-artifact-card is-plain suite-record-card"><h2>业务产物</h2>{hasResult?<pre className="suite-source-json">{typeof task.result==='string'?task.result:JSON.stringify(task.result,null,2)}</pre>:<><p>暂无产物</p><p className="suite-empty-content">业务系统尚未提供处理步骤或结果。</p></>}</section></>}
  composer={<Composer inlineCommands={isTargetLui()} active={active} shortcuts={shortcuts} onCommandSelect={isTargetLui()?undefined:(command,draft)=>openCommandDraft(command.id,draft)} onSubmit={submit}/>}/>;
}

// Keep unsent command editors and visited receipts mounted, independently of the homepage and events.
export default function RequestDetailPage(){
 const {experienceRoute,commandDrafts}=useApp(),taskId=experienceRoute.view==='request'?experienceRoute.taskId:null;
 const [visited,setVisited]=useState(()=>taskId?[taskId]:[]);
 useEffect(()=>{if(taskId)setVisited(current=>current.includes(taskId)?current:[...current,taskId]);},[taskId]);
 const ids=taskId&&!visited.includes(taskId)?[...visited,taskId]:visited;
 return <>{Object.entries(commandDrafts).map(([draftId,seed])=><div className="suite-event-session" key={'command:'+draftId} hidden={experienceRoute.view!=='command'||(experienceRoute.draftId||experienceRoute.commandId)!==draftId} inert={experienceRoute.view!=='command'||(experienceRoute.draftId||experienceRoute.commandId)!==draftId?'':undefined}><CommandDraftSession commandId={seed.commandId} draftId={draftId} active={experienceRoute.view==='command'&&(experienceRoute.draftId||experienceRoute.commandId)===draftId}/></div>)}{ids.map(id=><div className="suite-event-session" key={'request:'+id} hidden={experienceRoute.view!=='request'||taskId!==id} inert={experienceRoute.view!=='request'||taskId!==id?'':undefined}><RequestReceiptSession taskId={id} active={experienceRoute.view==='request'&&taskId===id}/></div>)}</>;
}
