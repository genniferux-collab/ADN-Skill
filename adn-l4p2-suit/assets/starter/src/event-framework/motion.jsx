import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
export const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const textUnits = text => typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter('zh-CN', {
  granularity: 'word'
}).segment(String(text || ''))].map(x => x.segment) : Array.from(String(text || ''));
export const streamDuration = (text, speed = 48) => Math.ceil(textUnits(text).length / Math.max(1, speed) * 1000);
export function StreamText({
  text = '',
  as: Tag = 'span',
  animate = true,
  speed = 48,
  delay = 0,
  className = '',
  onProgress
}) {
  const units = useMemo(() => textUnits(text), [text]);
  const [shown, setShown] = useState(() => animate && !prefersReducedMotion() ? -1 : units.length);
  const progressRef = useRef(onProgress);
  progressRef.current = onProgress;
  useEffect(() => {
    if (!animate || prefersReducedMotion()) {
      setShown(units.length);
      progressRef.current?.(1);
      return;
    }
    setShown(-1);
    let frame = 0,
      started = null,
      last = -1;
    const total = Math.max(1, units.length);
    const tick = now => {
      started ??= now;
      const elapsed = now - started - delay;
      if (elapsed >= 0) {
        const count = Math.min(units.length, Math.floor(elapsed / 1000 * Math.max(1, speed)));
        if (count !== last) {
          setShown(count);
          last = count;
          progressRef.current?.(count / total);
        }
        if (count >= units.length) return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, units, animate, speed, delay]);
  if (shown < 0) return null;
  const typing = shown < units.length;
  const headEnd = animate && typing ? Math.max(0, shown - 10) : shown;
  const head = headEnd > 0 ? units.slice(0, headEnd).join('') : '';
  const tail = animate && typing ? units.slice(headEnd, shown) : [];
  return <Tag className={'ck-stream-text ' + className} aria-busy={typing}><span>{head}{tail.map((word, i) => <span key={headEnd + i} className="ck-stream-unit">{word}</span>)}{typing && <span className="ck-stream-caret" aria-hidden="true" />}</span></Tag>;
}
export function MotionTitle({
  text,
  active
}) {
  return <span key={text} className={'ck-motion-title' + (active ? ' is-streaming' : '')} data-text={text}>{text}</span>;
}
export function SoftHeight({
  children
}) {
  const outer = useRef(null),
    inner = useRef(null);
  useLayoutEffect(() => {
    const update = () => {
      if (outer.current && inner.current) outer.current.style.height = inner.current.offsetHeight + 'px';
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(inner.current);
    return () => observer.disconnect();
  }, []);
  return <div className="ck-motion-height" ref={outer}><div className="ck-motion-inner" ref={inner}>{children}</div></div>;
}
export function useRevealAfter(delay, animate = true) {
  const [ready, setReady] = useState(() => !animate || prefersReducedMotion() || delay <= 0);
  useEffect(() => {
    if (!animate || prefersReducedMotion() || delay <= 0) {
      setReady(true);
      return;
    }
    setReady(false);
    const timer = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(timer);
  }, [delay, animate]);
  return ready;
}
