import {useRef} from "react";

// Panels and controls keep their own actions. Only unoccupied home surfaces
// dismiss a task selection; geographic artwork is part of the map background.
const controls='button,a,input,textarea,select,label,summary,form,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="tab"],[role="combobox"],[role="menu"],[role="dialog"],.map-site-popup,.map-dc-card,.map-dc-events-popup,.map-gis-region,.figma-map-controls,.fabric-home-composer';
export function isHomeBlankTarget(target){
  if(!target?.closest||target.closest(controls))return false;
  return !!target.closest('.figma-map')||target.matches('main,aside,section,header,div');
}

export default function useHomeBlankDismiss(enabled,onDismiss){
  const gesture=useRef(null);
  const pointers=useRef(new Set());
  if(!enabled){gesture.current=null;pointers.current.clear();}
  return {
    onPointerDownCapture:event=>{
      const multiple=pointers.current.size>0;
      pointers.current.add(event.pointerId);
      gesture.current=enabled&&!multiple&&event.button===0&&event.isPrimary!==false&&event.currentTarget.contains(event.target)&&isHomeBlankTarget(event.target)
        ? {id:event.pointerId,x:event.clientX,y:event.clientY,moved:false}:null;
    },
    onPointerMoveCapture:event=>{
      const start=gesture.current;
      if(start?.id===event.pointerId&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>6)start.moved=true;
    },
    onPointerUpCapture:event=>{
      pointers.current.delete(event.pointerId);
      const start=gesture.current;
      if(start?.id===event.pointerId&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>6)start.moved=true;
    },
    onPointerCancelCapture:event=>{pointers.current.delete(event.pointerId);gesture.current=null;},
    onWheelCapture:()=>{gesture.current=null;},
    onScrollCapture:()=>{gesture.current=null;},
    onClickCapture:event=>{
      const start=gesture.current;gesture.current=null;
      const page=event.currentTarget.ownerDocument;
      const hit=page.elementFromPoint(event.clientX,event.clientY);
      if(enabled&&start&&!start.moved&&event.detail>0&&!event.defaultPrevented&&
        Math.hypot(event.clientX-start.x,event.clientY-start.y)<=6&&
        page.getSelection()?.isCollapsed!==false&&
        event.currentTarget.contains(event.target)&&isHomeBlankTarget(event.target)&&
        event.currentTarget.contains(hit)&&isHomeBlankTarget(hit))onDismiss();
    }
  };
}
