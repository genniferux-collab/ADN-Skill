import React from 'react';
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
