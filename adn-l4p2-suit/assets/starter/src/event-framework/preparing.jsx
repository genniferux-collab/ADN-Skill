import React,{useId} from 'react';
import {InlineLoader} from 'generative-loaders';
import 'generative-loaders/styles.css';
import './preparing.css';

// Shared pre-generation state: the step is executing, but content is not ready to render.
export default function PreparingCanvas({label='内容生成中...',paused=false}){
 const gradientId=useId();
 return <section className="ck-preparing" style={{'--generation-play-state':paused?'paused':'running'}} role="status" aria-label="画布准备中" aria-busy="true">
  <svg className="ck-preparing-outline" aria-hidden="true" focusable="false">
   <defs><linearGradient id={gradientId} x1="0%" y1="65%" x2="100%" y2="35%">
    <stop stopColor="var(--ck-process-violet)"/><stop offset=".36" stopColor="var(--ck-process-blue)"/>
    <stop offset=".68" stopColor="var(--ck-process-rose)"/><stop offset="1" stopColor="var(--ck-process-orange)"/>
   </linearGradient></defs>
   <rect x=".75" y=".75" rx="16" fill="none" stroke={`url(#${gradientId})`} strokeWidth="1.5" strokeDasharray="4 5"/>
  </svg>
  <div className="ck-preparing-cloud" aria-hidden="true"><span className="ck-preparing-orb orb-rose"/><span className="ck-preparing-orb orb-violet"/><span className="ck-preparing-orb orb-blue"/></div>
  <p className="ck-preparing-label"><InlineLoader variant="spark" size={32} color="var(--color-icon-primary)" paused={paused} className="ck-preparing-spark"/><span>{label}</span></p>
 </section>;
}
