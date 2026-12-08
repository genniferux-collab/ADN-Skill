import { scrollTokens } from './scroll-tokens.js';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Native scrolling retains selection, IME and wheel behavior; only the visual bar is overlaid.
export default function OverlayScrollbars() {
  const [bars, setBars] = useState([]),
    drag = useRef(null);
  useEffect(() => {
    let frame = 0,
      alive = true;
    const update = () => {
      frame = 0;
      if (!alive) return;
      const next = [];
      document.querySelectorAll('.ck-root *,.ck-tags-popover,.ck-tags-popover *').forEach(el => {
        if (el.closest('.ck-overlay-track') || el.classList.contains('ck-scroll-body')) return;
        const css = getComputedStyle(el),
          r = el.getBoundingClientRect();
        if (!r.width || !r.height || css.visibility === 'hidden') return;
        for (const axis of ['y', 'x']) {
          const vertical = axis === 'y',
            overflow = vertical ? css.overflowY : css.overflowX;
          const client = vertical ? el.clientHeight : el.clientWidth,
            total = vertical ? el.scrollHeight : el.scrollWidth;
          if (!/auto|scroll/.test(overflow) || total - client <= 1) continue;
          const anchor = el.tagName === 'TEXTAREA' ? el.closest('.ck-composer') || el : el.classList.contains('ck-template-list') ? el.closest('.ck-template-panel') || el : el,
            a = anchor.getBoundingClientRect();
          const scale = vertical ? r.height / el.offsetHeight : r.width / el.offsetWidth;
          const geometry = scrollTokens(css),
            length = (vertical ? r.height : r.width) - 2 * geometry.inset * scale,
            thumb = Math.min(length, Math.max(geometry.min * scale, length * client / total));
          const position = vertical ? el.scrollTop : el.scrollLeft,
            travel = length - thumb;
          next.push({
            el,
            axis,
            left: vertical ? a.right - (geometry.inset + geometry.size) * scale : r.left + geometry.inset * scale,
            top: vertical ? r.top + geometry.inset * scale : a.bottom - (geometry.inset + geometry.size) * scale,
            thickness: geometry.size,
            length,
            thumb,
            offset: travel * position / (total - client),
            scale,
            max: total - client,
            value: Math.round(position / (total - client) * 100)
          });
        }
      });
      setBars(old => old.length === next.length && old.every((b, i) => Object.keys(b).every(k => b[k] === next[i][k])) ? old : next);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(schedule);
    const observe = () => {
      document.querySelectorAll('.ck-root,.ck-root *,.ck-tags-popover,.ck-tags-popover *').forEach(el => resize.observe(el));
      schedule();
    };
    const mutations = new MutationObserver(records => {
      if (records.some(r => !r.target.closest?.('.ck-overlay-track'))) observe();
    });
    mutations.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden']
    });
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    document.addEventListener('input', schedule, true);
    observe();
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('input', schedule, true);
    };
  }, []);
  const move = (b, value) => {
    if (b.axis === 'y') b.el.scrollTop = value;else b.el.scrollLeft = value;
  };
  return createPortal(<>{bars.map((b, i) => <div key={i} className={'ck-scroll-track ck-overlay-track is-' + b.axis} style={{
      display: 'block',
      position: 'fixed',
      left: b.left,
      top: b.top,
      right: 'auto',
      bottom: 'auto',
      width: b.axis === 'y' ? b.thickness * b.scale : b.length,
      height: b.axis === 'y' ? b.length : b.thickness * b.scale
    }} role="scrollbar" tabIndex={0} aria-label={(b.el.getAttribute('aria-label') || '内容') + '滚动条'} aria-orientation={b.axis === 'y' ? 'vertical' : 'horizontal'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={b.value} onKeyDown={e => {
      const pos = b.axis === 'y' ? b.el.scrollTop : b.el.scrollLeft,
        delta = {
          ArrowDown: 40,
          ArrowRight: 40,
          ArrowUp: -40,
          ArrowLeft: -40,
          PageDown: b.max * .2,
          PageUp: -b.max * .2
        }[e.key];
      if (delta !== undefined) move(b, pos + delta);else if (e.key === 'Home') move(b, 0);else if (e.key === 'End') move(b, b.max);else return;
      e.preventDefault();
    }} onPointerDown={e => {
      e.preventDefault();
      const point = b.axis === 'y' ? e.clientY : e.clientX,
        start = b.axis === 'y' ? b.top : b.left,
        travel = b.length - b.thumb;
      if (travel <= 0) return;
      if (e.target === e.currentTarget) move(b, (point - start - b.thumb / 2) / travel * b.max);
      drag.current = {
        point,
        pos: b.axis === 'y' ? b.el.scrollTop : b.el.scrollLeft
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }} onPointerMove={e => {
      if (drag.current) move(b, drag.current.pos + ((b.axis === 'y' ? e.clientY : e.clientX) - drag.current.point) / (b.length - b.thumb) * b.max);
    }} onPointerUp={() => drag.current = null} onPointerCancel={() => drag.current = null} onLostPointerCapture={() => drag.current = null}>
 <div className="ck-scroll-thumb" style={{
        width: b.axis === 'y' ? '100%' : b.thumb,
        height: b.axis === 'y' ? b.thumb : '100%',
        minHeight: 0,
        minWidth: 0,
        transform: b.axis === 'y' ? `translateY(${b.offset}px)` : `translateX(${b.offset}px)`
      }} />
 </div>)}</>, document.body);
}
