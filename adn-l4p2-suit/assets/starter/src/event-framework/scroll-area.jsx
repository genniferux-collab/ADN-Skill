import { scrollTokens } from './scroll-tokens.js';
import React, { useCallback, useEffect, useId, useRef } from 'react';
export default function ScrollArea({
  children,
  areaRef,
  label,
  className = '',
  panelId,
  labelledBy
}) {
  const content = useRef(null),
    track = useRef(null),
    thumb = useRef(null),
    drag = useRef(null),
    generatedId = useId();
  const id = panelId ?? generatedId;
  const sync = useCallback(() => {
    const el = areaRef.current,
      t = track.current,
      h = thumb.current;
    if (!el || !t || !h) return;
    const overflow = el.scrollHeight - el.clientHeight;
    t.style.display = overflow > 1 ? 'block' : 'none';
    if (overflow <= 1) return;
    const height = Math.min(t.clientHeight, Math.max(scrollTokens(getComputedStyle(t)).min, t.clientHeight * el.clientHeight / el.scrollHeight));
    h.style.height = height + 'px';
    h.style.transform = `translateY(${(t.clientHeight - height) * el.scrollTop / overflow}px)`;
    t.setAttribute('aria-valuenow', String(Math.round(el.scrollTop / overflow * 100)));
  }, [areaRef]);
  useEffect(() => {
    const observer = new ResizeObserver(sync);
    if (areaRef.current) observer.observe(areaRef.current);
    if (content.current) observer.observe(content.current);
    const frame = requestAnimationFrame(sync);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [sync]);
  const down = e => {
    const el = areaRef.current,
      t = track.current,
      h = thumb.current,
      travel = t.clientHeight - h.clientHeight,
      overflow = el.scrollHeight - el.clientHeight;
    if (travel <= 0 || overflow <= 0) return;
    e.preventDefault();
    const rect = t.getBoundingClientRect(),
      scale = rect.height / t.clientHeight;
    if (e.target !== h) {
      el.scrollTop = Math.max(0, Math.min(travel, (e.clientY - rect.top) / scale - h.clientHeight / 2)) / travel * overflow;
      sync();
    }
    drag.current = {
      y: e.clientY,
      top: el.scrollTop,
      ratio: overflow / travel / scale
    };
    t.setPointerCapture(e.pointerId);
  };
  const keyboard = e => {
    const el = areaRef.current,
      d = {
        ArrowDown: 40,
        ArrowUp: -40,
        PageDown: el.clientHeight * .8,
        PageUp: -el.clientHeight * .8
      }[e.key];
    if (d !== undefined) el.scrollTop += d;else if (e.key === 'Home') el.scrollTop = 0;else if (e.key === 'End') el.scrollTop = el.scrollHeight;else return;
    e.preventDefault();
    sync();
  };
  return <div className={'ck-scroll ' + className}><div id={id} role={panelId ? 'tabpanel' : undefined} aria-labelledby={labelledBy} className="ck-scroll-body" ref={areaRef} onScroll={sync}><div ref={content} className="ck-scroll-content">{children}</div></div><div ref={track} className="ck-scroll-track" role="scrollbar" aria-label={label} aria-controls={id} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} tabIndex={0} onKeyDown={keyboard} onPointerDown={down} onPointerMove={e => {
      if (drag.current) {
        areaRef.current.scrollTop = drag.current.top + (e.clientY - drag.current.y) * drag.current.ratio;
        sync();
      }
    }} onPointerUp={() => drag.current = null} onPointerCancel={() => drag.current = null} onLostPointerCapture={() => drag.current = null}><div className="ck-scroll-thumb" ref={thumb} /></div></div>;
}
