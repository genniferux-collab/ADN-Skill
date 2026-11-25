const animations=new WeakMap();
export function scrollToTarget(container,target,{behavior='linear',margin=16}={}){
 if(!container||!target)return;
 animations.get(container)?.();
 const scale=container.getBoundingClientRect().height/container.offsetHeight||1;
 const destination=Math.max(0,Math.min(container.scrollTop+(target.getBoundingClientRect().top-container.getBoundingClientRect().top)/scale-margin,container.scrollHeight-container.clientHeight));
 if(behavior!=='linear'||window.matchMedia('(prefers-reduced-motion: reduce)').matches){container.scrollTo({top:destination,behavior:behavior==='linear'?'instant':behavior});return;}
 const start=container.scrollTop,distance=destination-start;if(Math.abs(distance)<1)return;
 const duration=Math.max(350,Math.min(900,Math.abs(distance)/2)),inputs=['wheel','touchstart','pointerdown','keydown'];let frame=0,started=null;
 const cancel=()=>{cancelAnimationFrame(frame);inputs.forEach(type=>container.removeEventListener(type,cancel));if(animations.get(container)===cancel)animations.delete(container);};
 const tick=now=>{started??=now;const fraction=Math.min(1,(now-started)/duration);container.scrollTo({top:start+distance*fraction,behavior:'instant'});if(fraction<1)frame=requestAnimationFrame(tick);else cancel();};
 inputs.forEach(type=>container.addEventListener(type,cancel,{passive:true}));animations.set(container,cancel);frame=requestAnimationFrame(tick);return cancel;
}
export function cancelScroll(container){animations.get(container)?.();}
