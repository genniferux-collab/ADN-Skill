import React from 'react';

export default function MarkedText({text,emphasis,className}){
 const start=emphasis?text.indexOf(emphasis):-1;
 if(start<0)return text;
 return <>{text.slice(0,start)}<span className={className}>{emphasis}</span>{text.slice(start+emphasis.length)}</>;
}
