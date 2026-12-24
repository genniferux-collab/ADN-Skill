import {useEffect,useRef,useState} from "react";
import {useApp,usePrompt} from "../../context.jsx";
import Composer from "../../event-framework/composer.jsx";
import {businessShortcuts} from "../../command-experience.js";
import {isTargetLui} from "../../lib/preview-search.js";
import "./index.css";

const assetRoot="./assets/uploads/pixso-home/";

export default function ChatComposer({onOpen}) {
  const {config}=useApp();
  const homeEntry = config.intentArea?.homeEntry ?? (isTargetLui() ? "inline" : "panel");
  return homeEntry==="inline"
    ? <InlineHomeComposer shortcuts={businessShortcuts(config)}/>
    : <PanelEntry onOpen={onOpen}/>;
}

function PanelEntry({onOpen}) {
  const {luiOpen,openAgentHome}=useApp();
  const {promptText}=usePrompt();
  const open=()=>{
    (onOpen||openAgentHome)();
    requestAnimationFrame(()=>document.getElementById("prompt")?.focus({preventScroll:true}));
  };
  return <div className="fabric-home-composer-region">
    <button type="button" className="fabric-home-composer fabric-home-composer-entry" aria-label="打开 AI 对话框" aria-controls="lui" aria-expanded={luiOpen} onClick={open}>
      <span className={promptText?"fabric-home-composer-placeholder has-draft":"fabric-home-composer-placeholder"}>{promptText||'输入问题或输入“/”触发提示词'}</span>
      <span className="fabric-home-composer-send" aria-hidden="true"><img src={assetRoot+"send.svg"} alt=""/></span>
    </button>
  </div>;
}

function InlineHomeComposer({shortcuts}) {
  const {luiOpen,experienceRoute,submitPrompt}=useApp();
  const {promptText,setPromptText}=usePrompt();
  const [expanded,setExpanded]=useState(false);
  const entry=useRef(null);
  const region=useRef(null);
  const controller=useRef(null);
  const available=!luiOpen&&experienceRoute.view==="home";
  const active=available&&expanded;

  useEffect(()=>{
    if(!available) setExpanded(false);
  },[available]);

  useEffect(()=>{
    if(!active) return;
    const frame=requestAnimationFrame(()=>controller.current?.focus());
    const closeOutside=event=>{
      if(!region.current?.contains(event.target)) setExpanded(false);
    };
    document.addEventListener("pointerdown",closeOutside);
    return ()=>{
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown",closeOutside);
    };
  },[active]);

  function closeWithKeyboard(event) {
    if(!active||event.key!=="Escape"||event.defaultPrevented) return;
    setExpanded(false);
    requestAnimationFrame(()=>entry.current?.focus());
  }

  async function submit({text,files,commandId,templateId,parameters}) {
    const sent=await submitPrompt(text,{attachments:files,commandId,templateId,parameters});
    if(sent) setExpanded(false);
    return sent;
  }

  const targetLui=isTargetLui();

  return (
    <div ref={region} className="fabric-home-composer-region ck-root" data-composer-style={targetLui?"target":"landed"} data-expanded={active} onKeyDown={closeWithKeyboard}>
      <div inert={active?undefined:""}>
        <Composer inlineCommands={targetLui} compact={!active} active={active} inputId="home-intent"
          draftText={promptText} onDraftTextChange={setPromptText}
          shortcuts={shortcuts} onController={value=>{controller.current=value;}}
          getMenuContainer={()=>region.current} onSubmit={submit}/>
      </div>
      {!active&&<button ref={entry} type="button" className="fabric-home-composer-entry fabric-home-composer-expand"
        aria-label="展开首页意图交互区" aria-controls="home-intent" aria-expanded={false}
        onClick={()=>setExpanded(true)}/>}
    </div>
  );
}
