import React, {useRef,useLayoutEffect,useState} from 'react';
import {InlineLoader} from 'generative-loaders';
import 'generative-loaders/styles.css';
import './preparing.css';

// Shared pre-generation state: the step is executing, but content is not ready to render.
export default function PreparingCanvas({label='内容生成中...',paused=false}){
 return <section className="ck-preparing" style={{'--generation-play-state':paused?'paused':'running'}} role="status" aria-label="画布准备中" aria-busy="true">
  <div className="ck-preparing-cloud" aria-hidden="true"><span className="ck-preparing-orb orb-rose"/><span className="ck-preparing-orb orb-violet"/><span className="ck-preparing-orb orb-blue"/></div>
  <p className="ck-preparing-label"><InlineLoader variant="spark" size={32} color="var(--color-icon-primary)" paused={paused} className="ck-preparing-spark"/><span>{label}</span></p>
 </section>;
}

function placeCluster(node){
  const area=node.parentElement;
  const columns=area.clientWidth>=area.clientHeight?3:2;
  const index=Number(node.dataset.index);
  const coordinate=(size,count,slot)=>{
    const fraction=(slot+.12+Math.random()*.76)/count;
    return 10*Math.round(Math.max(0,size-20)*fraction/10)+'px';
  };
  node.style.left=coordinate(area.clientWidth,columns,index%columns);
  node.style.top=coordinate(area.clientHeight,groupCount/columns,Math.floor(index/columns));
}

const groupCount=6;
export function PlanningCanvas({active,paused}){
  const field=useRef(null);
  const [visible,setVisible]=useState(active);
  useLayoutEffect(()=>{
    if(active){setVisible(true);return;}
    if(!visible)return;
    const timer=setTimeout(()=>setVisible(false),480);
    return ()=>clearTimeout(timer);
  },[active,visible]);
  useLayoutEffect(()=>{
    const area=field.current;
    if(!area)return;
    const layout=()=>area.querySelectorAll('[data-index]').forEach(placeCluster);
    const observer=new ResizeObserver(layout);
    observer.observe(area);
    return ()=>observer.disconnect();
  },[visible]);
  if(!visible)return null;
  return <div ref={field} className={'ck-planning-field'+(active?'':' is-leaving')} role="status"
    aria-label="正在准备画布" aria-hidden={!active} aria-busy={active} style={{'--dot-play':paused?'paused':'running'}}>
    {Array.from({length:groupCount},(_,i)=><span key={i} data-index={i} aria-hidden="true"
      style={{'--offset':-i*4/groupCount+'s'}}
      onAnimationIteration={e=>{if(e.target===e.currentTarget)placeCluster(e.currentTarget);}}>
      <i/><i/><i/><i/>
    </span>)}
    <div className="ck-planning-center">
      {!paused && <img src="./assets/event-framework/icons/result_dark_180.webp" width="80" height="80" alt=""/>}
      画布准备中...
    </div>
  </div>;
}
