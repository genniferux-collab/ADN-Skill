// DOM scroll geometry is measured in CSS pixels; CSS tokens may be rem.
export function scrollTokens(style){
 const rootSize=parseFloat(getComputedStyle(document.documentElement).fontSize);
 const pixels=name=>{const value=style.getPropertyValue(name).trim(),number=parseFloat(value);return value.endsWith('rem')?number*rootSize:number;};
 return {size:pixels('--ck-scroll-size'),inset:pixels('--ck-scroll-inset'),min:pixels('--ck-scroll-min')};
}
