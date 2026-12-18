const animations=new WeakMap();
export function scrollToTarget(container,target,{behavior='linear',margin=24,ratio=0.24}={}){
 if(!container||!target)return;
 animations.get(container)?.();
 const containerRect=container.getBoundingClientRect();
 const targetRect=target.getBoundingClientRect();
 const scale=containerRect.height/container.offsetHeight||1;
 const viewportH=container.clientHeight;
 const targetH=targetRect.height/scale;
 const offset=ratio>0?Math.max(margin,Math.min(viewportH*ratio,(viewportH-targetH)*0.38)):margin;
 const destination=Math.max(0,Math.min(container.scrollTop+(targetRect.top-containerRect.top)/scale-offset,container.scrollHeight-viewportH));
 if(behavior!=='linear'||window.matchMedia('(prefers-reduced-motion: reduce)').matches){container.scrollTo({top:destination,behavior:behavior==='linear'?'instant':behavior});return;}
 const start=container.scrollTop,distance=destination-start;if(Math.abs(distance)<1)return;
 const duration=Math.max(350,Math.min(900,Math.abs(distance)/2)),inputs=['wheel','touchstart','pointerdown','keydown'];let frame=0,started=null;
 const cancel=()=>{cancelAnimationFrame(frame);inputs.forEach(type=>container.removeEventListener(type,cancel));if(animations.get(container)===cancel)animations.delete(container);};
 const tick=now=>{started??=now;const fraction=Math.min(1,(now-started)/duration);container.scrollTo({top:start+distance*fraction,behavior:'instant'});if(fraction<1)frame=requestAnimationFrame(tick);else cancel();};
 inputs.forEach(type=>container.addEventListener(type,cancel,{passive:true}));animations.set(container,cancel);frame=requestAnimationFrame(tick);return cancel;
}
export function cancelScroll(container){animations.get(container)?.();}
