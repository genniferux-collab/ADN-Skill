import Icon from './icon.jsx';
import ScrollArea from './scroll-area.jsx';

export function LuiHeader({title,onBack,backLabel='返回',children}){
  return <header className="ck-panel-head">
    <button type="button" aria-label={backLabel} disabled={!onBack} onClick={onBack}><Icon name="back" size={20}/></button>
    <h1><span className="ck-panel-title-text" title={title}>{title}</span></h1>
    {children}
  </header>;
}

export default function LuiPanel({header,areaRef,composer,children,label='LUI面板',scrollLabel='LUI 内容滚动条'}){
  return <aside className="ck-lui" aria-label={label}>
    {header}
    <ScrollArea areaRef={areaRef} label={scrollLabel}>{children}</ScrollArea>
    {composer}
  </aside>;
}
