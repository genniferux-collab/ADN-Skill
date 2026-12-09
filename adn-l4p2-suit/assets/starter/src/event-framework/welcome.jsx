import React,{useState} from 'react';
import {Dropdown} from 'antd';
import {useApp} from '../context.jsx';
import {navigationIcons} from '../views/left-rail/navigation-icons.js';
import './welcome.css';
const root='./assets/event-framework/welcome/';
export const welcomeShortcuts=[['data','查数据','帮我查询设备运行数据。'],['knowledge','问知识','帮我查询网络运维知识。'],['fault','故障处置','帮我分析当前网络故障。'],['assessment','看网评估','帮我评估当前网络运行状况。'],['all','全部','展示智能运维可以帮助处理的问题。']].map(([id,label,prompt])=>({id,label,prompt,iconSrc:root+'category-'+id+'.svg'}));
const demoScenarios=[{title:'查询设备指标异常原因',description:'今天 [设备] 发生 [高信道利用率] 的原因',prompt:'帮我查询今天设备高信道利用率的原因。'},{title:'查询指标超阈值用户',description:'宿舍用户连不上无线网是什么原因',prompt:'帮我查询宿舍用户连不上无线网的原因。'},{title:'查询重保应用',description:'排查一下 [今天] [区域] 的 [高干扰] 问题',prompt:'帮我排查今天园区的高干扰问题。'}];

export function WelcomeTool({name,label,onClick,pressed,src}){
  return <button type="button" className="ck-welcome-tool-button" aria-label={label} aria-pressed={pressed} onClick={onClick}>
    <span className="ck-welcome-tool" data-tool={name} style={{'--ck-tool-src':`url("${src||root+name+'.svg'}")`}} aria-hidden="true"/>
  </button>;
}

export function HistoryTool({onAction}) {
  const app = useApp();
  const openHistory = onAction
    ? () => onAction('历史记录')
    : app?.toast && (() => app.toast('历史记录入口尚未接入业务系统。'));
  if (!openHistory) return null;
  return <WelcomeTool name="history" label="历史记录" onClick={openHistory}
    src={navigationIcons.history[app?.isDark ? 'dark' : 'light']}/>;
}

const headerMenuItems=[
  {key:'settings',label:'设置'},
  {key:'favorites',label:'收藏列表'}
];

export function LuiHeaderMenu({onAction,focused=false,onToggleFocus}){
  const app=useApp();
  const [open,setOpen]=useState(false);
  const handleAction=onAction||(app?.toast&&((label)=>app.toast(label+'入口尚未接入业务系统。')));
  const baseItems=handleAction?headerMenuItems:headerMenuItems.map(item=>({...item,disabled:true}));
  const items=onToggleFocus?[{key:'fullscreen',label:focused?'退出全屏':'全屏'},...baseItems]:baseItems;
  return <Dropdown open={open} onOpenChange={setOpen} trigger={['click']} placement="bottomRight"
    getPopupContainer={trigger=>trigger.parentElement}
    overlayClassName="ck-landed-header-menu" menu={{items,onClick:({key})=>{
      setOpen(false);
      if(key==='fullscreen'){onToggleFocus?.();return;}
      handleAction?.(headerMenuItems.find(item=>item.key===key).label);
    }}}>
    <button type="button" className="ck-landed-more" aria-label="LUI更多" aria-haspopup="menu" aria-expanded={open}>
      <span className="ck-welcome-tool" aria-hidden="true"/>
    </button>
  </Dropdown>;
}

export function WelcomeHeader({onNewConversation,focused,onToggleFocus,onClose,onHistory,onMenuAction,showHistory=false}){
  return <header className="ck-panel-head ck-welcome-header">
    {onNewConversation&&<WelcomeTool name="new-conversation" label="新建对话" onClick={onNewConversation}/>}
    <WelcomeTool name={focused?'restore-lui':'expand-lui'} label={focused?'缩小LUI面板':'全屏LUI面板'} pressed={focused}
      src={focused?'./assets/event-framework/welcome/restore-lui.svg':undefined} onClick={onToggleFocus}/>
    {showHistory&&<HistoryTool onAction={onHistory}/>}
    <LuiHeaderMenu onAction={onMenuAction}/>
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
