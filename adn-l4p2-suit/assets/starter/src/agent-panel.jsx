import {useMemo,useRef,useState} from 'react';
import {useApp,usePrompt} from './context.jsx';
import WelcomeHome from './views/lui-panel/welcome.jsx';
import {WelcomeHeader} from './event-framework/welcome.jsx';
import Composer from './event-framework/composer.jsx';
import ScrollArea from './event-framework/scroll-area.jsx';
import {businessShortcuts} from './command-experience.js';
import './event-framework/tokens.css';
import './event-framework/theme.css';
import './event-framework/framework.css';
import './command-detail.css';
import {isTargetLui} from './lib/preview-search.js';

export default function AgentPanel(){
 const {luiOpen,luiInstantOpen,goCockpit,submission,submitError,config,openNetworkTask,startNewConversation,openCommandDraft,submitPrompt,newConversationSequence}=useApp();
 const {promptText,setPromptText}=usePrompt();
 const composer=useRef(null),scroll=useRef(null),[focused,setFocused]=useState(false);
 const shortcuts=useMemo(()=>businessShortcuts(config),[config]);
 const chooseScenario=(prompt,id)=>{const command=shortcuts.find(item=>item.id===id)||shortcuts[0];if(command)composer.current?.chooseCommand(command,{fallbackText:prompt,replaceText:true});};
 const targetLui=isTargetLui();
 const closeWelcome=()=>{setFocused(false);goCockpit();};
 return <aside className={'lui suite-agent-welcome'+(focused?' is-welcome-focused':'')+(luiInstantOpen?' is-instant-open':'')+(luiOpen?'':' closed')} id="lui" data-composer-style={targetLui?'target':'landed'} aria-label="智能体面板" aria-hidden={!luiOpen} inert={!luiOpen?'':undefined}>
  <div className="ck-root suite-welcome-content"><section className="ck-lui">
   <WelcomeHeader onNewConversation={!targetLui?startNewConversation:undefined} showHistory={!targetLui} focused={focused} onToggleFocus={()=>setFocused(value=>!value)} onClose={closeWelcome}/>
   <ScrollArea areaRef={scroll} label="智能体欢迎页滚动条">{submission?<section className="ck-generated suite-welcome-receipt"><h2>请求已记录</h2><p className="suite-source-text">{submission.task.prompt}</p><p>{submission.integrated?'已提交至业务系统，可查看任务状态。':'等待业务系统接管，尚未执行业务操作。'}</p><button type="button" className="suite-task-link" onClick={()=>openNetworkTask(submission.task.id)}>查看任务</button><button type="button" className="suite-task-link" onClick={startNewConversation}>继续提问</button></section>:<WelcomeHome config={config} onChoose={chooseScenario}/>}</ScrollArea>
   {submitError&&<p className="suite-submit-error" role="alert">提交失败：{submitError}，请重试。</p>}
   <Composer inlineCommands={targetLui} active={luiOpen} key={newConversationSequence} inputId="prompt" shortcuts={shortcuts} initialDraft={{text:promptText}} onController={controller=>{composer.current=controller;}} onCommandSelect={targetLui?undefined:(command,draft)=>openCommandDraft(command.id,draft)} onTextChange={setPromptText} onSubmit={({text,files,commandId,templateId,parameters})=>submitPrompt(text,{commandId,templateId,parameters,attachments:files})}/>
  </section></div>
 </aside>;
}
