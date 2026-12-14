import { processingLoopBytes } from './processing-loop.js';
import { artifactIconSpec } from './model.js';
import React, { useEffect, useState } from 'react';
const monochrome = new Set(['artifact', 'tab-file', 'remarks', 'panorama', 'expand', 'restore', 'completed', 'thought', 'back', 'more', 'tools-more', 'regenerate', 'copy', 'like', 'dislike', 'attachment', 'microphone', 'locate', 'open-tab', 'download', 'menu', 'search', 'help', 'theme', 'navigation', 'close', 'home', 'chat', 'resource', 'checks', 'user', 'nav-home', 'nav-new-chat', 'nav-history', 'nav-policy', 'nav-collapse', 'top-menu', 'top-search', 'top-help', 'top-theme', 'top-user']);
const files = {
  brand: 'brand.svg',
  assistant: 'assistant.png',
  remarks: 'ic_public_remarks.svg',
  panorama: 'ic_ict_deployment.svg'
};
export default function Icon({
  name,
  size = 16,
  src,
  className = '',
  paused = false
}) {
  if (name === 'processing' && !src) return <ProcessingIcon size={size} className={className} paused={paused} />;
  const asset = src || './assets/event-framework/icons/' + (files[name] || name + '.svg');
  if (!src && monochrome.has(name)) {
    const maskImage = `url("${asset}")`;
    return <span data-icon={name} className={'ck-icon ck-mask-icon ' + className} style={{
      width: size,
      height: size,
      maskImage,
      WebkitMaskImage: maskImage
    }} aria-hidden="true" />;
  }
  return <img className={'ck-icon ' + className} src={asset} width={size} height={size} alt="" aria-hidden="true" />;
}
export function Chevron({
  open = false
}) {
  return <span className={'ck-chevron' + (open ? ' is-open' : '')} style={{
    maskImage: 'url("./assets/event-framework/icons/chevron-down.svg")',
    WebkitMaskImage: 'url("./assets/event-framework/icons/chevron-down.svg")'
  }} aria-hidden="true" />;
}
export function ArtifactIcon({
  artifact,
  size = 14,
  final = false
}) {
  const {
    name,
    src
  } = artifactIconSpec(artifact, {
    final
  });
  return <Icon name={name} src={src} size={size} />;
}
function ProcessingIcon({
  size,
  className,
  paused
}) {
  const [animatedSrc, setAnimatedSrc] = useState('./assets/event-framework/icons/result_dark_180.webp');
  useEffect(() => {
    let disposed = false,
      url;
    const controller = new AbortController();
    fetch('./assets/event-framework/icons/result_dark_180.webp', {
      signal: controller.signal
    }).then(r => {
      if (!r.ok) throw new Error('Processing image unavailable');
      return r.arrayBuffer();
    }).then(data => {
      if (disposed) return;
      url = URL.createObjectURL(new Blob([processingLoopBytes(data)], {
        type: 'image/webp'
      }));
      setAnimatedSrc(url);
    }).catch(() => {});
    return () => {
      disposed = true;
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, []);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)'),
      change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  const isStatic = paused || reduced,
    displaySize = isStatic ? size : size * 18 / 14;
  return <span className={'ck-icon ck-processing-slot ' + className} style={{
    width: size,
    height: size,
    position: 'relative',
    overflow: 'visible'
  }} aria-hidden="true"><img className="ck-processing-motion" src={isStatic ? './assets/event-framework/icons/processing.svg' : animatedSrc} width={displaySize} height={displaySize} style={{
      display: 'block',
      position: 'absolute',
      maxWidth: 'none',
      left: '50%',
      top: '50%',
      transform: 'translate(-50%,-50%)'
    }} alt="" aria-hidden="true" /></span>;
}
