import React from "react";
const icons=typeof LUCIDE!=="undefined"?LUCIDE:{};
export function Icon({name,size="1.25rem",className="",style,...props}){const nodes=icons[name]||icons[name?.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase()]||icons["circle-help"]||[];return <svg {...props} className={"ic "+className} width={size} height={size} viewBox="0 0 24 24" style={{width:size,height:size,...style}} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{nodes.map(([tag,attrs],i)=>React.createElement(tag,{...attrs,key:i}))}</svg>}
export default Icon;
