import React from 'react';
import {ArtifactIcon} from './icon.jsx';
import MarkedText from './marked-text.jsx';
import './intent-process.css';

function EvidenceTags({sources,onLocate}){
 if(!sources.length)return null;
 return <div className="ck-artifact-tags">{sources.map(evidence=>
  <button key={evidence.id} type="button" className="ck-artifact-tag" onClick={()=>onLocate(evidence.id)}>
   <ArtifactIcon artifact={evidence} size={12}/><span>{evidence.title}</span>
  </button>)}</div>;
}

export function ProcessConclusion({conclusion,artifacts,showEvidence,onLocate}){
 if(!conclusion)return <p className="ck-conclusion-empty">暂无已生成的结论</p>;
 if(!conclusion.text)return null;
 const sources=showEvidence?conclusion.artifactIds.map(id=>artifacts.find(artifact=>artifact.id===id)).filter(Boolean):[];
 return <div className="ck-process-conclusion">
  <p><MarkedText text={conclusion.text} emphasis={conclusion.emphasis} className="ck-process-emphasis"/></p>
  <EvidenceTags sources={sources} onLocate={onLocate}/>
 </div>;
}
