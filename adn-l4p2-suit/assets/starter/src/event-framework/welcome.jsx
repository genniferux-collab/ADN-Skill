import React,{useState} from 'react';
import Icon from './icon.jsx';
import './welcome.css';
const root='./assets/event-framework/welcome/';
export const welcomeShortcuts=[['data','查数据','帮我查询设备运行数据。'],['knowledge','问知识','帮我查询网络运维知识。'],['fault','故障处理','帮我分析当前网络故障。'],['assessment','看网评估','帮我评估当前网络运行状况。'],['all','全部','展示智能运维可以帮助处理的问题。']].map(([id,label,prompt])=>({id,label,prompt,iconSrc:root+'category-'+id+'.svg'}));
const demoScenarios=[{title:'查询设备指标异常原因',description:'今天 [设备] 发生 [高信道利用率] 的原因',prompt:'帮我查询今天设备高信道利用率的原因。'},{title:'查询指标超阈值用户',description:'宿舍用户连不上无线网是什么原因',prompt:'帮我查询宿舍用户连不上无线网的原因。'},{title:'查询重保应用',description:'排查一下 [今天] [区域] 的 [高干扰] 问题',prompt:'帮我排查今天园区的高干扰问题。'}];

function WelcomeTool({name,label,onClick,pressed}){
  return <button type="button" className="ck-welcome-tool-button" aria-label={label} aria-pressed={pressed} onClick={onClick}>
    <span className="ck-welcome-tool" data-tool={name} style={{'--ck-tool-src':`url("${root}${name}.svg")`}} aria-hidden="true"/>
  </button>;
}

export function WelcomeHeader({onNewConversation,focused,onToggleFocus,onClose,children}){
  return <header className="ck-panel-head ck-welcome-header">
    <WelcomeTool name="new-conversation" label="新建对话" onClick={onNewConversation}/>
    <WelcomeTool name="expand-lui" label={focused?'退出Aico专注模式':'Aico专注模式'} pressed={focused} onClick={onToggleFocus}/>
    <details className="ck-welcome-tools-more">
      <summary aria-label="Aico更多"><Icon name="more" size={20}/></summary>
      <div className="ck-menu">{children}</div>
    </details>
    <WelcomeTool name="close-lui" label="关闭Aico面板" onClick={onClose}/>
  </header>;
}

export default function WelcomeHome({
  onChoose, scenarios=demoScenarios, description='我是你的生活和工作的智能助手',
  sceneLabel='智能运维百宝箱', logoSrc, brandName='Aico',
}){
  const [batch,setBatch]=useState(0);
  const ordered=scenarios.map((_,index)=>scenarios[(index+batch)%scenarios.length]);
  return <section className="ck-ai-welcome-screen" aria-label="Aico引导页">
    <div className="ck-ai-welcome-brand">{logoSrc
      ? <img className="ck-ai-welcome-custom-logo" src={logoSrc} alt={brandName} draggable="false"/>
      : <><img className="ck-ai-welcome-asset-dark" src={root+'brand-mark.svg'} alt=""/><img className="ck-ai-welcome-asset-light" src={root+'brand-mark-light.svg'} alt=""/><strong>Aico</strong></>}
    </div>
    <p className="ck-ai-welcome-description">{description}</p>
    <div className="ck-ai-welcome-scenarios-heading">
      <span>{sceneLabel}</span>
      {scenarios.length>1&&<button type="button" onClick={()=>setBatch(value=>(value+1)%scenarios.length)}><span className="ck-ai-welcome-refresh" aria-hidden="true"/>换一批</button>}
    </div>
    <div className="ck-ai-welcome-scenarios">{ordered.map(scenario=><button type="button" className="ck-ai-welcome-scenario" key={scenario.id||scenario.title} onClick={()=>onChoose(scenario.prompt,scenario.commandId)}>
      <span className="ck-ai-welcome-scenario-title">
        <img className="ck-ai-welcome-asset-dark" src={scenario.iconSrc||root+'scenario-insight.svg'} alt=""/>
        <img className="ck-ai-welcome-asset-light" src={scenario.lightIconSrc||root+'scenario-insight-light.svg'} alt=""/>
        <span>{scenario.title}</span>
      </span>
      <span className="ck-ai-welcome-scenario-description">{scenario.description}</span>
    </button>)}</div>
  </section>;
}
