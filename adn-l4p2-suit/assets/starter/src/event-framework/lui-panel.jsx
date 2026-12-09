import React,{useEffect,useRef} from 'react';
import Icon from './icon.jsx';
import {useApp} from '../context.jsx';
import {businessShortcuts} from '../command-experience.js';
import WelcomeHome from '../views/lui-panel/welcome.jsx';
import {WelcomeHeader} from './welcome.jsx';
import Composer from './composer.jsx';
import ScrollArea from './scroll-area.jsx';

export function LuiHeader({title,onBack,backLabel='返回',showBack=true,children}){
  return <header className="ck-panel-head">
    {showBack&&<button type="button" aria-label={backLabel} disabled={!onBack} onClick={onBack}><Icon name="back" size={20}/></button>}
    <h1><span className="ck-panel-title-text" title={title}>{title}</span></h1>
    {children}
  </header>;
}

export default function LuiPanel({header,guideHeader,areaRef,composer,children,label='LUI面板',scrollLabel='LUI 内容滚动条',targetStyle}){
  const app=useApp();
  const guide=!!app?.inlineGuideRoute&&app.inlineGuideRoute===app.experienceRoute;
  const sequence=guide?app.newConversationSequence:0;
  const controller=useRef(null);
  useEffect(()=>{
    if(!guide||!areaRef.current?.getClientRects().length)return;
    areaRef.current.scrollTop=0;
    const frame=requestAnimationFrame(()=>controller.current?.focus());
    return ()=>cancelAnimationFrame(frame);
  },[areaRef,guide,sequence]);
  const shortcuts=guide?businessShortcuts(app.config):[];
  return <aside className={'ck-lui'+(guide?' ck-lui-guide':'')} data-composer-style={targetStyle?'target':'landed'} aria-label={label}>
    {guide?(guideHeader||<WelcomeHeader showHistory={!targetStyle} onClose={app.goCockpit}/>):header}
    <ScrollArea areaRef={areaRef} label={scrollLabel}>{guide?<WelcomeHome key={sequence} config={app.config} onChoose={(prompt,id)=>{
      const command=shortcuts.find(item=>item.id===id)||shortcuts[0];
      if(command)controller.current?.chooseCommand(command,{fallbackText:prompt,replaceText:true});
    }}/>:children}</ScrollArea>
    {guide?<Composer key={sequence} inlineCommands={targetStyle} shortcuts={shortcuts}
      onController={value=>{controller.current=value;}}
      onCommandSelect={(item,draft)=>app.openCommandDraft(item.id,draft)}
      onSubmit={({text,files,commandId,templateId,parameters})=>app.submitPrompt(text,{commandId,templateId,parameters,attachments:files})}/>:composer}
  </aside>;
}
