import React,{useCallback,useEffect,useState} from 'react';
import {ConversationStep} from './conversation.jsx';
import {StreamText,prefersReducedMotion} from './motion.jsx';
import ArtifactTags from './artifact-tags.jsx';
import {Chevron} from './icon.jsx';

export default function Substeps({target,entries,replay,completed,publish,finish,artifacts,stateFor,onLocate,highlighted,highlightStyle,appearance,rates,speed,animate}){
  const [selected,setSelected]=useState(null);
  const current=entries.findIndex(entry=>!completed.includes(entry.id));
  return <div className="ck-substeps">{entries.map((entry,index)=>{
    let status=entry.status;
    if(replay)status=completed.includes(entry.id)?'complete':index===current?'running':'pending';
    if(status==='pending')return null;
    const tags=artifacts.filter(a=>entry.artifactIds?.includes(a.id)&&stateFor(a).visible&&!stateFor(a).generating);
    return <Substep target={target} key={entry.id} entry={entry} status={status} replay={replay} publish={publish} finish={finish} tags={tags}
      selected={selected===entry.id} select={setSelected} speed={rates?.[entry.kind==='thought'?'thought':entry.format==='command'?'command':entry.streamKind] || speed} animate={animate}
      onLocate={onLocate} highlighted={highlighted} highlightStyle={highlightStyle} appearance={appearance}/>;
  })}</div>;
}

function Substep({target,entry,status,replay,publish,finish,tags,selected,select,speed,animate,onLocate,highlighted,highlightStyle,appearance}){
  const running=status==='running';
  const thought=entry.kind==='thought';
  const [override,setOverride]=useState(null);
  const [textReady,setTextReady]=useState(false);
  const open=override?.status===status?override.open:running;
  useEffect(()=>{
    if(target && entry.artifactIds?.includes(target.id)){
      select(entry.id);
      setOverride({status,open:true});
    }
  },[target]);
  const toggle=()=>{select(entry.id);setOverride({status,open:!open});};
  const onProgress=useCallback(progress=>{
    if(progress!==1)return;
    setTextReady(true);
    if(!thought)publish(entry.id);
  },[thought,publish,entry.id]);
  useEffect(()=>{
    if(!replay||!running||!textReady)return;
    if(thought||!animate||prefersReducedMotion()){finish(entry.id);return;}
    const timer=setTimeout(()=>finish(entry.id),2000);
    return ()=>clearTimeout(timer);
  },[entry.id,replay,running,textReady,thought,animate,finish]);
  const text=<StreamText as={entry.format==="command"?"pre":"div"} className="ck-substep-text" text={entry.description}
    speed={speed} animate={running&&animate} onProgress={replay&&running?onProgress:undefined}/>;
  return <div className="ck-substep" data-substep-status={status}>
    {thought?<div className="ck-substep-thought">
      <button type="button" aria-expanded={open} onClick={toggle}>{running?'正在思考':entry.title}<Chevron open={open}/></button>
      <div hidden={!open}>{text}</div>
    </div>:<ConversationStep id={entry.id} title={entry.title} nodeIcon="mini" selected={selected}
      stateLabel={running&&!(replay&&textReady)?'进行中':'已完成'} running={running&&!(replay&&textReady)} expanded={open} onToggle={toggle}>
      {text}
      <ArtifactTags artifacts={tags} onLocate={onLocate} highlighted={highlighted}
        highlightStyle={highlightStyle} appearance={appearance}/>
    </ConversationStep>}
  </div>;
}
