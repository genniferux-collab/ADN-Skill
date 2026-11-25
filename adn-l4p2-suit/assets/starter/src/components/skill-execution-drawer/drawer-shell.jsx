import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Icon} from '../../../assets/shared/icon.jsx';
import './index.css';

const popupSelector='.ui-kit-options,.ant-dropdown:not(.ant-dropdown-hidden),.ant-select-dropdown:not(.ant-select-dropdown-hidden),.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)';
const focusableSelector='button,input,a[href],[tabindex="0"]';

export default function ExecutionDrawerShell({title,titleId,eyebrow,onClose,returnFocusRef,className='',children}){
 const [closing,setClosing]=useState(false);
 const panel=useRef(null),closeButton=useRef(null),closeTimer=useRef(null);
 const onCloseRef=useRef(onClose);
 onCloseRef.current=onClose;

 const close=()=>{
  if(closeTimer.current!==null)return;
  setClosing(true);
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  closeTimer.current=setTimeout(()=>onCloseRef.current(),reduceMotion?0:200);
 };

 useEffect(()=>{
  const origin=returnFocusRef?.current||document.activeElement;
  closeButton.current?.focus({preventScroll:true});
  const key=event=>{
   if(event.defaultPrevented||document.querySelector(popupSelector))return;
   if(event.key==='Escape'){
    event.preventDefault();
    close();
   }
   if(event.key==='Tab'&&panel.current){
    const controls=[...panel.current.querySelectorAll(focusableSelector)].filter(el=>!el.disabled&&el.tabIndex>=0&&el.getClientRects().length);
    const first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
   }
  };
  document.addEventListener('keydown',key);
  return ()=>{
   clearTimeout(closeTimer.current);
   document.removeEventListener('keydown',key);
   if(origin?.isConnected&&!origin.closest('[inert]'))origin.focus({preventScroll:true});
  };
 },[returnFocusRef]);

 return createPortal(<div className={'skill-execution-overlay'+(closing?' is-closing':'')} onPointerDown={event=>{if(event.target===event.currentTarget)close();}}>
  <section ref={panel} className={`skill-execution-drawer ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
   <header className="skill-execution-header">
    <div>{eyebrow&&<span>{eyebrow}</span>}<h2 id={titleId}>{title}</h2></div>
    <button ref={closeButton} type="button" aria-label={'关闭'+title} onClick={close}><Icon name="x" size="1rem"/></button>
   </header>
   {children}
  </section>
 </div>,document.getElementById('stage')||document.body);
}
