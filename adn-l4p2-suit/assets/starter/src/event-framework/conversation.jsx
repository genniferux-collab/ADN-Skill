import Icon,{Chevron} from './icon.jsx';
import {MotionTitle,SoftHeight} from './motion.jsx';

export function ProcessMenu({expanded,onToggle}){
  return <details>
    <summary aria-label="LUI更多"><Icon name="more" size={20}/></summary>
    <div className="ck-menu"><button type="button" onClick={onToggle}>{expanded?'收起':'展开'}全部步骤</button></div>
  </details>;
}

export function ConversationResponse({prompt,title,icon,expanded,onToggle,process,processStatus,complete=false,animate=false,paused=true,children}){
  return <>
    {prompt&&<div className="ck-user-message">{prompt}</div>}
    <article className={'ck-generated'+(!expanded?' is-process-collapsed':'')} aria-label="事件处理回答">
      <SoftHeight>
        {process && processStatus ? (
          <button type="button" className="ck-response-title ck-planning-header" aria-expanded={expanded} onClick={onToggle}>
            <strong>任务规划与执行</strong>
            <span className="ck-planning-status" data-complete={complete}>{processStatus}</span>
            <Chevron open={expanded}/>
          </button>
        ) : (
          <button type="button" className="ck-response-title" aria-expanded={process?expanded:undefined}
          disabled={!process} onClick={onToggle}>
          <Icon name={icon} size={14} paused={paused}/>
          <MotionTitle text={title} active={animate}/>
          {process&&<Chevron open={expanded}/>}
          </button>
        )}
        {process&&<div className="ck-process" hidden={!expanded}>{process}</div>}
        {children}
      </SoftHeight>
    </article>
  </>;
}

export function ConversationStep({id,title,nodeIcon,stateLabel,recorded=false,selected=false,running=false,animate=false,
  expanded=false,onToggle,onLocate,style,highlight=false,children}){
  const label=<MotionTitle text={title} active={animate}/>;
  return <section data-lui-step={id} style={style} className={'ck-step'+(running?' is-running':'')+(highlight?' is-highlight':'')}>
    <span className={'ck-step-node'+(running?' is-running':'')} data-node-state={recorded?'record':undefined} data-selected={selected?'true':'false'} aria-label={stateLabel}>
      <Icon name={nodeIcon}/>
    </span>
    <div className="ck-step-heading">
      {onToggle?<button type="button" aria-expanded={expanded} onClick={onToggle}>{label}</button>:label}
      {(onToggle||onLocate)&&<div className="ck-step-actions">
        {onLocate&&<button type="button" aria-label={'定位步骤：'+title} onClick={onLocate}><Icon name="locate" size={12}/></button>}
        {onLocate&&onToggle&&<span/>}
        {onToggle&&<button type="button" aria-label={(expanded?'收起':'展开')+'步骤：'+title} aria-expanded={expanded} onClick={onToggle}><Chevron open={expanded}/></button>}
      </div>}
    </div>
    {onToggle&&<div className="ck-step-content" hidden={!expanded}>{children}</div>}
  </section>;
}
