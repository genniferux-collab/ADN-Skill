import React,{useState} from 'react';
import Icon,{Chevron,ArtifactIcon} from './icon.jsx';
import MarkedText from './marked-text.jsx';
import './intent-process.css';

function EvidenceTags({sources,onLocate}){
 if(!sources.length)return null;
 return <div className="ck-artifact-tags">{sources.map(evidence=>
  <button key={evidence.id} type="button" className="ck-artifact-tag" onClick={()=>onLocate(evidence.id)}>
   <ArtifactIcon artifact={evidence} size={12}/><span>{evidence.title}</span>
  </button>)}</div>;
}

export function ProcessHistory({entries,visible,artifacts,stateFor,onLocate}){
 const [expanded,setExpanded]=useState(true),[closed,setClosed]=useState({});
 return <section className="ck-process-history" aria-label="步骤历史记录" hidden={!visible}>
  <button type="button" className="ck-history-summary" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}>
   <Icon name="thought" size={16}/>已思考<Chevron open={expanded}/>
  </button>
  <div hidden={!expanded}>{entries.map(entry=>{
   const sources=(entry.artifactIds||[]).map(id=>artifacts.find(item=>item.id===id)).filter(artifact=>{
    if(!artifact)return false;
    const state=stateFor(artifact);
    return state.visible&&!state.generating;
   });
   const open=!closed[entry.id];
   const toggle=()=>setClosed(previous=>({...previous,[entry.id]:!previous[entry.id]}));
   return <section key={entry.id} data-history-id={entry.id} className="ck-history-entry">
    <span className="ck-history-node" aria-hidden="true"/>
    <div className="ck-step-heading">
     <button type="button" aria-expanded={open} onClick={toggle}>{entry.title}</button>
     <div className="ck-step-actions">
      {sources.length>0&&<><button type="button" aria-label={'定位证据：'+entry.title} onClick={()=>onLocate(sources[0].id)}><Icon name="locate" size={12}/></button><span/></>}
      <button type="button" aria-expanded={open} aria-label={(open?'收起':'展开')+entry.title} onClick={toggle}><Chevron open={open}/></button>
     </div>
    </div>
    <div className="ck-step-content" hidden={!open}>
     <MarkedText text={entry.description||''} emphasis={entry.emphasis} className="ck-history-emphasis"/>
     <EvidenceTags sources={sources} onLocate={onLocate}/>
    </div>
   </section>;
  })}</div>
 </section>;
}

export function ProcessConclusion({conclusion,artifacts,showEvidence,onLocate}){
 if(!conclusion)return <p className="ck-conclusion-empty">暂无已生成的结论</p>;
 if(!conclusion.text)return null;
 const sources=showEvidence?conclusion.artifactIds.map(id=>artifacts.find(artifact=>artifact.id===id)).filter(Boolean):[];
 return <div className="ck-process-conclusion">
  <p><MarkedText text={conclusion.text} emphasis={conclusion.emphasis} className="ck-history-emphasis"/></p>
  <EvidenceTags sources={sources} onLocate={onLocate}/>
 </div>;
}
