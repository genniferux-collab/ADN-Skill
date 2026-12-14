import React,{useId,useRef,useState} from 'react';
import Icon,{ArtifactIcon,Chevron} from './icon.jsx';
import {finalResultType} from './model.js';
import MarkedText from './marked-text.jsx';
import './result-card.css';

const alarmLabels={pending:'待决策',processing:'处置中',closed:'已处置'};

export default function FinalArtifact({artifact,timestamp,onPreview,onLocate,highlight=0,artifacts=[],eventId,artifactActions={}}){
 const type=finalResultType(artifact);
 const alarm=type==='alarm',report=type==='report';
 const status=alarm?alarmLabels[artifact.dispositionStatus]:type==='document'?artifact.statusLabel:null;
 const summary=artifact.summary||artifact.subtitle;
 const meta=alarm?summary:[artifact.timestamp||timestamp,summary].filter(Boolean).join(' 丨 ');
 const evidence=(alarm?artifact.evidenceIds||[]:[]).map(id=>artifacts.find(item=>item.id===id&&id!==artifact.id)).filter(Boolean);
 const actions=(type==='document'?[]:artifact.actions||[]).filter(action=>artifactActions&&Object.hasOwn(artifactActions,action.id)&&typeof artifactActions[action.id]==='function');
 const [expanded,setExpanded]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const pending=useRef(false),evidenceId=useId();
 const locate=()=>onLocate(artifact.id);
 async function run(action){
  if(pending.current)return;
  pending.current=true;setBusy(true);setError('');
  try{await artifactActions[action.id]({eventId,artifact,actionId:action.id});}
  catch{setError(action.label+'失败，请重试。');}
  finally{pending.current=false;setBusy(false);}
 }
 function locateFromSurface(event){
  if(!event.target.closest('button,.ck-result-evidence,.ck-result-actions,[role="alert"]'))locate();
 }
 return <article className={'ck-final-artifact'+(highlight?' is-highlight':'')} data-lui-artifact={artifact.id}
   data-result-kind={type} data-disposition={alarm?artifact.dispositionStatus:undefined} aria-label={artifact.title}
   style={{'--ck-highlight-animation':highlight%2?'ck-highlight':'ck-highlight-repeat'}} onClick={locateFromSurface}>
  <div className="ck-result-icon"><ArtifactIcon artifact={artifact} size={28} final/></div>
  <div className="ck-final-copy">
   <div className="ck-result-heading">
    {report?<strong title={artifact.title}>{artifact.title}</strong>:<button type="button" className="ck-result-locate" aria-label={'定位'+artifact.title} onClick={locate}><strong title={artifact.title}>{artifact.title}</strong></button>}
    {status&&<span className="ck-result-status">{status}</span>}
    {report&&artifact.openInTab!==false&&onPreview&&<button type="button" className="ck-result-locate ck-preview" aria-label={'预览'+artifact.title} onClick={()=>onPreview(artifact.id)}>预览</button>}
    {evidence.length>0&&<button type="button" className="ck-result-toggle" aria-label={expanded?'收起证据':'展开证据'} aria-expanded={expanded}
      aria-controls={evidenceId} onClick={()=>setExpanded(!expanded)}><Chevron open={expanded}/></button>}
   </div>
   {meta&&<div className="ck-result-summary" title={meta}>{alarm?<MarkedText text={meta} emphasis={artifact.summaryEmphasis} className="ck-result-summary-emphasis"/>:meta}</div>}
   {evidence.length>0&&<div id={evidenceId} hidden={!expanded} className="ck-result-evidence">{evidence.map(item=>{
    const description=item.summary||item.subtitle||(item.content?.type==='text'?item.content.text:'');
    return <section key={item.id}><button type="button" data-result-evidence={item.id} aria-label={'定位'+item.title}
      onClick={()=>onLocate(item.id)}>{item.title}<Icon name="locate" size={14}/></button>{description&&<p><MarkedText text={description} emphasis={item.summaryEmphasis} className="ck-result-metric-emphasis"/></p>}</section>;
   })}</div>}
   {actions.length>0&&<div className="ck-result-actions">{actions.map(action=><button type="button" key={action.id}
     disabled={busy} data-result-action={action.id} onClick={()=>run(action)}>{action.label}</button>)}</div>}
   {error&&<p role="alert" className="ck-result-error">{error}</p>}
  </div>
 </article>;
}
