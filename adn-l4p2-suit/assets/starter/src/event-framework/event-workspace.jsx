import WelcomeHome,{WelcomeHeader,welcomeShortcuts} from './welcome.jsx';
import ArtifactTags from './artifact-tags.jsx';
import PreparingCanvas from './preparing.jsx';
import React,{useCallback,useEffect,useId,useLayoutEffect,useMemo,useRef,useState} from 'react';
import Icon,{Chevron,ArtifactIcon} from './icon.jsx';
import LuiPanel,{LuiHeader} from './lui-panel.jsx';
import ScrollArea from './scroll-area.jsx';
import Composer from './composer.jsx';
import IntelligenceBeam from './beam.jsx';
import {stepState,nextFeedback,disclosureState,artifactState,stepArtifactIds,owningStep,loadingStage,orderedGroups} from './model.js';
import {scrollToTarget,cancelScroll} from './scroll-to.js';
import {StreamText,MotionTitle,SoftHeight,streamDuration,useRevealAfter} from './motion.jsx';
import {navigateHorizontalTabs} from '../lib/horizontal-tabs.js';
import './motion.css';

function highlightStyle(sequence){return {'--ck-highlight-animation':sequence%2?'ck-highlight':'ck-highlight-repeat'};}
export function CanvasExpandButton({full,onToggle}){
 return <button type="button" className="ck-expand" aria-label={full?'还原画布':'放大画布'} onClick={onToggle}><Icon name={full?'restore':'expand'} size={20}/></button>;
}
export function ArtifactTag({artifact,onLocate,highlight}){
 return <button data-lui-artifact={artifact.id} style={highlightStyle(highlight)} className={'ck-artifact-tag'+(highlight?' is-highlight':'')} title={artifact.title} onClick={()=>onLocate(artifact.id)}><ArtifactIcon artifact={artifact} size={12}/><span>{artifact.title}</span></button>;
}
export function FinalArtifact({artifact,timestamp,onLocate,highlight}){
 return <button data-lui-artifact={artifact.id} style={highlightStyle(highlight)} className={'ck-final-artifact'+(highlight?' is-highlight':'')} onClick={()=>onLocate(artifact.id)}><ArtifactIcon artifact={artifact} size={28} final/><span className="ck-final-copy"><strong title={artifact.title}>{artifact.title}</strong>{(artifact.subtitle||timestamp)&&<span>{artifact.subtitle||timestamp}</span>}</span><span className="ck-preview">预览</span></button>;
}
export function GeneratingArtifact(props){return <PreparingCanvas {...props}/>;}
export function ArtifactSkeleton({kind}){return <div className={'ck-skeleton ck-skeleton-'+kind} role="status" aria-label={kind==='table'?'表格加载中':'报告加载中'} aria-busy="true"><div className="ck-skeleton-line ck-skeleton-title"/>{kind==='report'?<><div className="ck-skeleton-metrics">{[1,2,3].map(i=><div key={i}/>)}</div>{[1,2,3,4].map(i=><div className="ck-skeleton-line" key={i}/>)}</>:<div className="ck-skeleton-table">{Array.from({length:6},(_,i)=><div key={i}>{[1,2,3,4].map(j=><span key={j}/>)}</div>)}</div>}</div>;}
export function ArtifactTitle({artifact,final=false}){
 const size=artifact.titleIconSize||(artifact.surface==='plain'?16:14);
 return <h2><ArtifactIcon artifact={artifact} final={final} size={size}/><span>{artifact.title}</span></h2>;
}
export function CanvasArtifact({artifact,children,onLocate,onOpen,highlight,standalone=false,preparing=false,final=false}){
 return <section data-canvas-artifact={artifact.id} tabIndex={0} style={highlightStyle(highlight)} className={(standalone&&artifact.kind==='editor'?'ck-editor-surface ':'ck-artifact-card ')+(artifact.surface==='dots'?'has-dots':'is-plain')+(highlight?' is-highlight':'')+(preparing?' is-preparing':'')} onClick={e=>{if(!e.target.closest('button,a,input,select,textarea,summary,label[for],[role="button"],[role="tab"],[role="checkbox"],[data-canvas-interactive]'))onLocate(artifact.id);}} onKeyDown={e=>{if(e.target===e.currentTarget&&['Enter',' '].includes(e.key)){e.preventDefault();onLocate(artifact.id);}}}>
  {artifact.beam&&<IntelligenceBeam active radius={16}/>}
  <header className="ck-artifact-heading" hidden={preparing||(standalone&&artifact.kind==='editor')}><ArtifactTitle artifact={artifact} final={final}/>{!standalone&&<button className="ck-open-artifact" aria-label={'新开页签：'+artifact.title} title="新开页签" onClick={()=>onOpen(artifact.id)}><Icon name="open-tab" size={14}/></button>}</header>
  <div className="ck-artifact-body" style={{paddingTop:standalone&&artifact.kind==='editor'?0:(artifact.contentGap??16)}}>{children}</div>
 </section>;
}
function Completion({event,artifact,timestamp,speed,animate,onLocate,highlight,onPresented,forceReveal}){
 const lines=useMemo(()=>{let delay=0;return (event.conclusionBlocks||[{as:'p',text:event.summary||''}]).map(block=>{const line={...block,delay};delay+=streamDuration(block.text,speed)+80;return line;});},[event.conclusionBlocks,event.summary,speed]);
 const delay=lines.length?lines.at(-1).delay+streamDuration(lines.at(-1).text,speed)+180:0;
 const ready=useRevealAfter(delay,animate)||forceReveal;
 useEffect(()=>{if(ready)onPresented();},[ready,onPresented]);
 return <section className="ck-completion" aria-label="事件处理结论">{lines.map((line,i)=><StreamText key={i} {...line} speed={speed} animate={animate}/>)}{ready&&artifact&&<FinalArtifact artifact={artifact} timestamp={timestamp} onLocate={onLocate} highlight={highlight}/>}</section>;
}

export default function EventWorkspace({event,steps=[],artifacts=[],phase='thinking',activeIndex=0,completedAt='',duration='',shortcuts=welcomeShortcuts,onSubmit,onRegenerate,onFeedback,onVoice,onBack,renderArtifact,disclaimer,completeBehavior='collapsed',motion={},paused=false,activeArtifactIndex=0,generationMode='sequential',newConversation=false,luiOpenRequest=0,onNewConversation,composerActive=true,sourceSnapshot=false,sourceNotice,artifactTagAppearance}){
 const generatedAt=completedAt||(sourceSnapshot?'':'未提供完成时间');
 const lui=useRef(null),canvas=useRef(null),root=useRef(null),timer=useRef(null),pending=useRef(null),sequence=useRef(0),followed=useRef(false),scrollPositions=useRef(new Map()),followLui=useRef(true),followCanvas=useRef(true);
 const pauseFollow=side=>{(side==='lui'?followLui:followCanvas).current=false;cancelScroll(side==='lui'?lui.current:canvas.current);};
 const [expanded,setExpanded]=useState(()=>phase!=='complete'||completeBehavior==='expanded');
 useEffect(()=>{setFull(false);},[luiOpenRequest]);
 const [luiFocus,setLuiFocus]=useState(false);
 const [draft,setDraft]=useState(null);
 const [open,setOpen]=useState({}),[selected,setSelected]=useState(null),[highlight,setHighlight]=useState(null),[tabs,setTabs]=useState([]),[activeTab,setActiveTab]=useState(null),[full,setFull]=useState(false),[feedback,setFeedback]=useState(null),[notice,setNotice]=useState(''),[thinkingOpen,setThinkingOpen]=useState(phase==='thinking'),[presented,setPresented]=useState(false),[forceReveal,setForceReveal]=useState(false);
 const canvasPanelId=useId();
 const openedArtifacts=tabs.map(id=>artifacts.find(artifact=>artifact.id===id)).filter(Boolean);
 const tabId=index=>`${canvasPanelId}-tab-${index}`;
 const enabled=motion.enabled!==false,speed=motion.speed||48,thinking=phase==='thinking',running=phase!=='complete',groups=orderedGroups(steps,artifacts),final=groups.flatMap(g=>g.artifacts).at(-1);
 const hasProcess=!sourceSnapshot||steps.length>0||!!event.thought||!!event.intent;
 const responseTitle=(sourceSnapshot&&event.responseTitle)||(running?'正在执行处置步骤':'已完成思考');
 useEffect(()=>{const next=disclosureState(steps,phase,activeIndex,completeBehavior);setOpen(next.open);setExpanded(next.expanded);setSelected(phase==='running'?steps[activeIndex]?.id:null);setThinkingOpen(phase==='thinking');if(phase!=='complete'){setPresented(false);setForceReveal(false);}},[phase,activeIndex,event.id,completeBehavior]);
 useEffect(()=>{setLuiFocus(false);setFull(false);setTabs([]);setActiveTab(null);setFeedback(null);setHighlight(null);setNotice('');scrollPositions.current.clear();followLui.current=true;followCanvas.current=true;},[event.id]);
 useEffect(()=>()=>{clearTimeout(timer.current);cancelScroll(lui.current);cancelScroll(canvas.current);},[]);
 const onPresented=useCallback(()=>setPresented(true),[]);
 const find=(side,id,kind='artifact')=>kind==='step'?Array.from(root.current?.querySelectorAll(`[data-${side}-step]`)||[]).find(el=>el.getAttribute(`data-${side}-step`)===id):Array.from(root.current?.querySelectorAll(side==='canvas'?'[data-canvas-artifact]':'[data-lui-artifact]')||[]).find(el=>el.getAttribute(side==='canvas'?'data-canvas-artifact':'data-lui-artifact')===id);
 useLayoutEffect(()=>{const first=!followed.current;followed.current=true;if(first&&phase==='complete')return;let stopLui,stopCanvas;const frame=requestAnimationFrame(()=>{if(thinking){if(followLui.current)lui.current?.scrollTo({top:0});if(followCanvas.current)canvas.current?.scrollTo({top:0});return;}const currentStep=steps[activeIndex];const activeId=stepArtifactIds(currentStep||{})[activeArtifactIndex];const id=phase==='complete'?final?.id:activeId||currentStep?.id;if(!id)return;if(!activeTab&&followCanvas.current)stopCanvas=scrollToTarget(canvas.current,find('canvas',id,phase==='complete'||activeId?'artifact':'step'));const target=phase==='complete'?root.current?.querySelector('.ck-completion'):root.current?.querySelectorAll('.ck-step')[activeIndex];if(followLui.current)stopLui=scrollToTarget(lui.current,target);});return()=>{cancelAnimationFrame(frame);stopLui?.();stopCanvas?.();};},[phase,activeIndex,event.id,activeArtifactIndex,steps[activeIndex]?.completed]);
 const [locateSequence,setLocateSequence]=useState(0);
 const flash=(side,id,kind='artifact')=>{clearTimeout(timer.current);setHighlight({side,id,kind,seq:++sequence.current});timer.current=setTimeout(()=>setHighlight(null),2400);};
 const switchTab=id=>{if(canvas.current)scrollPositions.current.set(activeTab||'panorama',canvas.current.scrollTop);setActiveTab(id);};
 useLayoutEffect(()=>{const frame=requestAnimationFrame(()=>{if(!pending.current&&canvas.current)canvas.current.scrollTop=scrollPositions.current.get(activeTab||'panorama')||0;});return()=>cancelAnimationFrame(frame);},[activeTab]);
 const locateCanvas=id=>{pauseFollow('canvas');pending.current={side:'canvas',id};switchTab(null);setSelected(owningStep(steps,id)?.id||null);flash('canvas',id);};
 const locateStep=(side,id)=>{pauseFollow(side);pending.current={side,id,kind:'step'};setSelected(id);if(side==='canvas')switchTab(null);else{setFull(false);setExpanded(true);setOpen(o=>({...o,[id]:true}));}clearTimeout(timer.current);setHighlight(null);setLocateSequence(n=>n+1);};
 const locateLui=id=>{pauseFollow('lui');pending.current={side:'lui',id};setFull(false);const step=id===final?.id?null:owningStep(steps,id);if(step){setExpanded(true);setOpen(o=>({...o,[step.id]:true}));setSelected(step.id);}if(id===final?.id)setForceReveal(true);flash('lui',id);};
 useLayoutEffect(()=>{if(!pending.current)return;const {side,id,kind}=pending.current;const frame=requestAnimationFrame(()=>{const target=find(side,id,kind)||(side==='lui'?find('lui',owningStep(steps,id)?.id,'step'):null);if(target){scrollToTarget(side==='canvas'?canvas.current:lui.current,target);pending.current=null;}});return()=>cancelAnimationFrame(frame);},[locateSequence,highlight,activeTab,full,expanded,open,forceReveal,presented]);
 const openTab=id=>{setTabs(t=>t.includes(id)?t:[...t,id]);switchTab(id);};
 const closeTab=(event,id)=>{
  const tabList=event.currentTarget.closest('[role="tablist"]');
  const closingActive=id===activeTab;
  const focusTarget=tabList.querySelector(closingActive?'.ck-panorama [role="tab"]':'[role="tab"][aria-selected="true"]');
  setTabs(current=>current.filter(tab=>tab!==id));
  if(closingActive)switchTab(null);
  focusTarget?.focus();
 };
 const onCanvasTabKey=(event,id)=>{
  if(id&&event.key==='Delete'){
   event.preventDefault();
   closeTab(event,id);
   return;
  }
  navigateHorizontalTabs(event,index=>switchTab(openedArtifacts[index-1]?.id??null));
 };
 const toggleProcess=()=>{pauseFollow('lui');if(!expanded)setOpen({});setExpanded(!expanded);};
 const toggle=id=>{pauseFollow('lui');setSelected(id);setOpen(o=>({...o,[id]:!o[id]}));};
 const highlighted=(side,id,kind='artifact')=>kind==='artifact'&&highlight?.side===side&&highlight.id===id&&highlight.kind===kind?highlight.seq:0;
 const copy=async()=>{try{await navigator.clipboard.writeText(event.summary||'');setNotice('已复制回答');}catch{setNotice('复制暂不可用，请选择回答文字复制。');}};
 const stateFor=a=>artifactState(a,steps,phase,activeIndex,{activeArtifactIndex,generationMode});
 const artifactContent=a=>renderArtifact?renderArtifact(a,{...stateFor(a),loadingStage:loadingStage(a,stateFor(a)),phase,activeIndex}):<p>通过 renderArtifact 接入此产物内容。</p>;
 return <div ref={root} data-phase={phase} className={'ck-event'+(newConversation?' is-new-conversation':'')+(luiFocus?' is-lui-focus':'')+(full?' is-full':'')} onWheelCapture={e=>{if(e.deltaY<0)pauseFollow(e.target.closest('.ck-lui')?'lui':'canvas');}} onPointerDownCapture={e=>{if(e.target.closest('.ck-scroll-track'))pauseFollow(e.target.closest('.ck-lui')?'lui':'canvas');}} onKeyDownCapture={e=>{if(['ArrowUp','PageUp','Home'].includes(e.key)&&!e.target.closest('input,textarea'))pauseFollow(e.target.closest('.ck-lui')?'lui':'canvas');}}>
  <LuiPanel areaRef={lui} header={newConversation?<WelcomeHeader
    onNewConversation={()=>{setDraft(null);onNewConversation?.();}}
    focused={luiFocus}
    onToggleFocus={()=>setLuiFocus(value=>!value)}
    onClose={()=>{setLuiFocus(false);setFull(true);}}
   >
    <button type="button" onClick={()=>setDraft({text:'帮我查询设备运行数据。',eventId:event.id})}>查询设备数据</button>
   </WelcomeHeader>:<LuiHeader title={event.title} onBack={onBack}><details><summary aria-label="LUI更多"><Icon name="more" size={20}/></summary><div className="ck-menu"><button onClick={toggleProcess}>{expanded?'收起':'展开'}全部步骤</button></div></details></LuiHeader>}
   composer={<Composer active={composerActive} key={event.id} draftRequest={draft?.eventId===event.id?draft:null} shortcuts={shortcuts} onSubmit={onSubmit} onVoice={onVoice} disclaimer={disclaimer}/>}
  >
   {newConversation&&<WelcomeHome onChoose={text=>setDraft({text,eventId:event.id})}/>}{!newConversation&&<>{(!sourceSnapshot||event.prompt)&&<div className="ck-user-message">{event.prompt}</div>}<article className={'ck-generated'+(!expanded?' is-process-collapsed':'')} aria-label="事件处理回答"><SoftHeight>
    <button className="ck-response-title" aria-expanded={hasProcess?expanded:undefined} disabled={!hasProcess} onClick={toggleProcess}><Icon name={!hasProcess?'thought':running?'processing':'completed'} size={14} paused={paused||!enabled}/><MotionTitle text={responseTitle} active={running&&enabled}/>{hasProcess&&<Chevron open={expanded}/>}</button>
    <div className="ck-process" hidden={!expanded}>{(!sourceSnapshot||event.thought)&&<details className={'ck-thought'+(!thinking&&steps.some((step,i)=>stepState(i,phase,activeIndex,selected,step.id,step.completed).visible)?' has-connector':'')} open={thinkingOpen} onToggle={e=>{if(e.currentTarget.open!==thinkingOpen)setThinkingOpen(e.currentTarget.open);}}><summary onClick={()=>pauseFollow('lui')}><Icon name="thought" size={14}/><MotionTitle text={thinking?'正在思考':'已思考'} active={thinking&&enabled}/><Chevron open={thinkingOpen}/></summary><StreamText as="div" className="ck-thinking-copy" text={event.thought||'正在整理任务上下文。'} animate={thinking&&enabled} speed={speed}/></details>}
     {!thinking&&(!sourceSnapshot||event.intent)&&<p>{event.intent||'已理解您的意图，开始处理当前事件。'}</p>}
     <div className="ck-steps">{steps.map((step,i)=>{const state=stepState(i,phase,activeIndex,selected,step.id,step.completed);if(!state.visible)return null;const stepArtifacts=stepArtifactIds(step).map(id=>artifacts.find(a=>a.id===id)).filter(Boolean);return <section data-lui-step={step.id} style={highlightStyle(highlighted('lui',step.id,'step'))} className={'ck-step'+(state.running?' is-running':'')+(highlighted('lui',step.id,'step')?' is-highlight':'')} key={step.id}>
      <span className={'ck-step-node'+(state.running?' is-running':'')} data-selected={state.selected?'true':'false'} aria-label={state.running?'进行中':'已完成'}><Icon name={state.running?'step-running':state.selected?'step-selected':'step-done'}/></span>
      <div className="ck-step-heading"><button aria-expanded={!!open[step.id]} onClick={()=>toggle(step.id)}><MotionTitle text={step.title} active={state.running&&enabled}/></button><div className="ck-step-actions">{stepArtifacts.length>0&&<><button aria-label={'定位步骤：'+step.title} onClick={()=>locateStep('canvas',step.id)}><Icon name="locate" size={12}/></button><span/></>}<button aria-label={(open[step.id]?'收起':'展开')+'步骤：'+step.title} aria-expanded={!!open[step.id]} onClick={()=>toggle(step.id)}><Chevron open={open[step.id]}/></button></div></div>
      <div className="ck-step-content" hidden={!open[step.id]}><StreamText text={state.running?(step.runningText||'正在处理…'):step.description} animate={state.running&&enabled} speed={speed}/><ArtifactTags artifacts={stepArtifacts.filter(a=>a.id!==final?.id&&stateFor(a).visible&&!stateFor(a).generating)} onLocate={locateCanvas} highlighted={id=>highlighted('lui',id)} highlightStyle={highlightStyle} appearance={artifactTagAppearance}/></div>
     </section>;})}</div>
    </div>
    {phase==='complete'&&<><Completion key={event.id} event={event} artifact={final} timestamp={completedAt||generatedAt} speed={speed} animate={enabled} onLocate={locateCanvas} highlight={highlighted('lui',final?.id)} onPresented={onPresented} forceReveal={forceReveal}/>{presented&&<footer className="ck-response-footer">{(generatedAt||duration)&&<span>{generatedAt}{duration?'｜用时'+duration+'秒':''}</span>}<div className="ck-response-tools"><button aria-label="重新生成" disabled={!onRegenerate} onClick={onRegenerate}><Icon name="regenerate" size={20}/></button><button aria-label="复制回答" onClick={copy}><Icon name="copy" size={20}/></button>{['like','dislike'].map(value=><button key={value} aria-label={value==='like'?'点赞':'点踩'} aria-pressed={feedback===value} onClick={()=>{const next=nextFeedback(feedback,value);setFeedback(next);onFeedback?.(next);}}><Icon name={value} size={20}/></button>)}<details><summary aria-label="回答更多操作"><Icon name="tools-more" size={20}/></summary><div className="ck-menu"><button disabled={!final} onClick={()=>final&&locateCanvas(final.id)}>定位最终产物</button></div></details></div></footer>}</>}
    {sourceNotice}
    {notice&&<p className="ck-notice" role="status">{notice}</p>}
   </SoftHeight></article></>}
  </LuiPanel>
  <section className="ck-canvas" aria-label="全景画布">
   <header className="ck-canvas-head">
    <div className="ck-tabs" role="tablist" aria-label="画布页签">
     <div className={'ck-tab ck-panorama'+(!activeTab?' is-active':'')}>
      <button type="button" role="tab" id={tabId(0)} aria-controls={canvasPanelId} aria-selected={!activeTab} tabIndex={activeTab?-1:0}
       onClick={()=>switchTab(null)} onKeyDown={onCanvasTabKey}><Icon name="panorama" size={14}/>全景画布</button>
     </div>
     {openedArtifacts.length>0&&<span className="ck-tab-divider" aria-hidden="true"/>}
     {openedArtifacts.map((artifact,index)=><div className={'ck-tab'+(activeTab===artifact.id?' is-active':'')} key={artifact.id}>
      <button type="button" role="tab" id={tabId(index+1)} aria-controls={canvasPanelId} aria-selected={activeTab===artifact.id} tabIndex={activeTab===artifact.id?0:-1}
       onClick={()=>switchTab(artifact.id)} onKeyDown={event=>onCanvasTabKey(event,artifact.id)}>
       <ArtifactIcon artifact={artifact} final={artifact.id===final?.id} size={14}/>{artifact.title}
      </button>
      <button type="button" className="ck-close-tab" aria-label={'关闭页签：'+artifact.title} onClick={event=>closeTab(event,artifact.id)}><Icon name="close" size={14}/></button>
     </div>)}
    </div>
    <CanvasExpandButton full={full} onToggle={()=>setFull(value=>!value)}/>
   </header>
   <ScrollArea areaRef={canvas} label="画布内容滚动条" panelId={canvasPanelId} labelledBy={tabId(openedArtifacts.findIndex(artifact=>artifact.id===activeTab)+1)}>{thinking&&<div className="ck-preparing-card"><GeneratingArtifact paused={paused}/></div>}{groups.map((group,gi)=><section key={group.step?.id||'ungrouped'} data-canvas-step={group.step?.id} style={highlightStyle(highlighted('canvas',group.step?.id,'step'))} className={'ck-canvas-step'+(highlighted('canvas',group.step?.id,'step')?' is-highlight':'')} hidden={!group.artifacts.some(a=>stateFor(a).visible&&(!activeTab||a.id===activeTab))}>{group.step&&!activeTab&&<header className="ck-canvas-step-heading"><h2>{group.step.title}</h2><button aria-label={'定位左侧步骤：'+group.step.title} onClick={()=>locateStep('lui',group.step.id)}><Icon name="locate" size={12}/></button></header>}{group.artifacts.map(a=>{const state=stateFor(a),stage=loadingStage(a,state);const compact=(!a.kind||a.kind==='ordinary')&&!state.generating;return <div key={a.id} className="ck-artifact-slot" data-compact={compact||undefined} hidden={!state.visible||(activeTab&&a.id!==activeTab)}><CanvasArtifact artifact={a} final={a.id===final?.id} onLocate={locateLui} onOpen={openTab} highlight={highlighted('canvas',a.id)} standalone={activeTab===a.id} preparing={stage==='preparing'&&!a.showWhileGenerating}><div className="ck-content-reveal" hidden={!['ready','content'].includes(stage)&&!a.showWhileGenerating}>{artifactContent(a)}</div>{state.generating&&stage!=='content'&&!a.showWhileGenerating&&(stage==='skeleton'?<ArtifactSkeleton kind={a.kind}/>:<GeneratingArtifact label={a.generatingLabel} paused={paused}/>)}</CanvasArtifact></div>;})}</section>)}</ScrollArea>
  </section>
 </div>;
}
