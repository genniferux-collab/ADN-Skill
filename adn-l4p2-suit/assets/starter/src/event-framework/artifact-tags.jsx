import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArtifactIcon } from './icon.jsx';
import { fitArtifactTags } from './model.js';
export default function ArtifactTags({
  artifacts,
  onLocate,
  highlighted,
  highlightStyle,
  appearance
}) {
  const popupRef = useRef(null);
  const root = useRef(null),
    measure = useRef(null),
    more = useRef(null),
    hideTimer = useRef(null),
    [count, setCount] = useState(artifacts.length),
    [popup, setPopup] = useState(null);
  const key = artifacts.map(a => a.id + ':' + a.title).join('|');
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    let alive = true;
    const update = () => {
      if (!alive) return;
      const zoom=el.getBoundingClientRect().width/el.offsetWidth || 1;
      const widths = Array.from(measure.current.querySelectorAll('[data-measure-tag]')).map(n => n.getBoundingClientRect().width/zoom);
      const n = fitArtifactTags(el.getBoundingClientRect().width/zoom, widths, hidden => {
        more.current.textContent = '+' + hidden;
        return more.current.getBoundingClientRect().width/zoom;
      });
      setCount(n);
      setPopup(null);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    document.fonts?.ready.then(update);
    return () => {
      alive = false;
      observer.disconnect();
      clearTimeout(hideTimer.current);
    };
  }, [key]);
  useLayoutEffect(() => {
    if (!popup || !popupRef.current) return;
    const z=popupRef.current.currentCSSZoom || 1, r = popupRef.current.getBoundingClientRect(),
      left = Math.max(8, Math.min(popup.left, (window.innerWidth-r.width)/z - 8)),
      top = Math.max(8, Math.min(popup.top, (window.innerHeight-r.height)/z - 8));
    if (left !== popup.left || top !== popup.top) setPopup({
      left,
      top
    });
  }, [popup]);
  useLayoutEffect(()=>{
    if(!popup)return;
    const closeOnMove=event=>{if(!popupRef.current?.contains(event.target))setPopup(null);};
    window.addEventListener('resize',closeOnMove);
    document.addEventListener('scroll',closeOnMove,true);
    return ()=>{
      window.removeEventListener('resize',closeOnMove);
      document.removeEventListener('scroll',closeOnMove,true);
    };
  },[popup]);
  const hidden = artifacts.slice(count),
    close = () => {
      clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setPopup(null), 150);
    };
  const show = e => {
    clearTimeout(hideTimer.current);
    const z=document.body.currentCSSZoom || 1, r = e.currentTarget.getBoundingClientRect();
    setPopup({
      left: Math.max(8, Math.min(r.left/z, window.innerWidth/z - 8)),
      top: r.bottom/z + 6
    });
  };
  const overflowMatch=hidden.find(a=>highlighted(a.id));
  const overflowSeq=overflowMatch && highlighted(overflowMatch.id);
  const tag = (a, overflow = false) => <button key={a.id} data-lui-artifact={a.id} style={highlightStyle(highlighted(a.id))} className={'ck-artifact-tag' + (highlighted(a.id) ? ' is-highlight' : '')} title={a.title} onClick={() => {
    onLocate(a.id);
    setPopup(null);
  }}><ArtifactIcon artifact={a} size={overflow ? 10 : 12} /><span>{a.title}</span></button>;
  if (!artifacts.length) return null;
  return <div className="ck-artifact-tags" data-artifact-tag-appearance={appearance} ref={root}>{artifacts.slice(0, count).map(a => tag(a))}{hidden.length > 0 && <button data-lui-artifact={overflowMatch?.id} style={highlightStyle(overflowSeq)} title={overflowMatch?.title} className={'ck-artifact-tag ck-tags-more'+(overflowSeq?' is-highlight':'')} aria-label={'其余' + hidden.length + '个产物'} aria-expanded={!!popup} onMouseEnter={show} onMouseLeave={close} onFocus={show} onBlur={close} onClick={show} onKeyDown={e => {
      if (e.key === 'Escape') setPopup(null);
    }}>+{hidden.length}</button>}
  <div className="ck-tags-measure" aria-hidden="true" ref={measure}>{artifacts.map(a => <span key={a.id} data-measure-tag className="ck-artifact-tag"><span style={{
          width: 12,
          flexShrink: 0
        }} /><span>{a.title}</span></span>)}<span className="ck-artifact-tag" ref={more}>+1</span></div>
  {popup && createPortal(<div ref={popupRef} className="ck-tags-popover" data-artifact-tag-appearance={appearance} role="region" aria-label="其余产物" style={popup} onMouseEnter={() => clearTimeout(hideTimer.current)} onMouseLeave={close} onFocusCapture={() => clearTimeout(hideTimer.current)} onBlurCapture={close} onKeyDown={e => {
      if (e.key === 'Escape') setPopup(null);
    }}>{hidden.map(a => tag(a, true))}</div>, document.body)}
 </div>;
}
