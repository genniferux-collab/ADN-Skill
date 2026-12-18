import WelcomeHome, { HistoryTool, LuiHeaderMenu, WelcomeHeader, WelcomeTool, welcomeShortcuts } from './welcome.jsx';
import ArtifactTags from './artifact-tags.jsx';
import { Checkbox, Dropdown } from 'antd';
import FinalArtifact from './result-card.jsx';
export { FinalArtifact };
import PreparingCanvas, {PlanningCanvas} from './preparing.jsx';
import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Icon, { Chevron, ArtifactIcon } from './icon.jsx';
import LuiPanel, { LuiHeader } from './lui-panel.jsx';
import { ConversationResponse, ConversationStep } from './conversation.jsx';
import ScrollArea from './scroll-area.jsx';
import Composer from './composer.jsx';
import IntelligenceBeam from './beam.jsx';
import { stepState, nextFeedback, disclosureState, artifactState, stepArtifactIds, owningStep, loadingStage, orderedGroups, visibleConclusion } from './model.js';
import { scrollToTarget, cancelScroll } from './scroll-to.js';
import { StreamText, MotionTitle, streamDuration, useRevealAfter } from './motion.jsx';
import { navigateHorizontalTabs } from '../lib/horizontal-tabs.js';
import { isTargetLui } from '../lib/preview-search.js';
import './motion.css';
import { ProcessHistory, ProcessConclusion } from './intent-process.jsx';
import Substeps from './substeps.jsx';
import './substeps.css';
function highlightStyle(sequence) {
  return {
    '--ck-highlight-animation': sequence % 2 ? 'ck-highlight' : 'ck-highlight-repeat'
  };
}
export function CanvasExpandButton({
  full,
  onToggle
}) {
  return <button type="button" className="ck-expand" aria-label={full ? '还原画布' : '放大画布'} onClick={onToggle}><Icon name={full ? 'restore' : 'expand'} size={20} /></button>;
}
export function ArtifactTag({
  artifact,
  onLocate,
  highlight
}) {
  return <button data-lui-artifact={artifact.id} style={highlightStyle(highlight)} className={'ck-artifact-tag' + (highlight ? ' is-highlight' : '')} title={artifact.title} onClick={() => onLocate(artifact.id)}><ArtifactIcon artifact={artifact} size={12} /><span>{artifact.title}</span></button>;
}
export function GeneratingArtifact(props) {
  return <PreparingCanvas {...props} />;
}
export function ArtifactSkeleton({
  kind
}) {
  return <div className={'ck-skeleton ck-skeleton-' + kind} role="status" aria-label={kind === 'table' ? '表格加载中' : '报告加载中'} aria-busy="true"><div className="ck-skeleton-line ck-skeleton-title" />{kind === 'report' ? <><div className="ck-skeleton-metrics">{[1, 2, 3].map(i => <div key={i} />)}</div>{[1, 2, 3, 4].map(i => <div className="ck-skeleton-line" key={i} />)}</> : <div className="ck-skeleton-table">{Array.from({
        length: 6
      }, (_, i) => <div key={i}>{[1, 2, 3, 4].map(j => <span key={j} />)}</div>)}</div>}</div>;
}
export function ArtifactTitle({
  artifact,
  final = false
}) {
  const size = artifact.titleIconSize || (artifact.surface === 'plain' ? 16 : 14);
  return <h2><ArtifactIcon artifact={artifact} final={final} size={size} /><span>{artifact.title}</span></h2>;
}
const standaloneKinds = new Set(['table', 'report', 'editor']);
const standaloneContent = new Set(['table', 'chart', 'topology', 'path', 'path-diagram', 'report']);
export function CanvasArtifact({
  artifact,
  children,
  onLocate,
  onDownload,
  onOpen,
  highlight,
  standalone = false,
  preparing = false,
  final = false,
  interactive = true
}) {
  const surface=useRef(null), lastHeight=useRef(0);
  useLayoutEffect(()=>{
    const node=surface.current;
    if(!node || standalone)return;
    if(!interactive){
      const measure=()=>{if(node.offsetHeight)lastHeight.current=node.offsetHeight;};
      measure();
      const observer=new ResizeObserver(measure);
      observer.observe(node);
      return ()=>observer.disconnect();
    }
    const from=lastHeight.current,to=node.offsetHeight;
    lastHeight.current=0;
    if(!from||!to||Math.abs(from-to)<2||!node.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const animation=node.animate([{height:from+'px',overflow:'clip'},{height:to+'px',overflow:'clip'}],
      {duration:320,easing:'cubic-bezier(.22,1,.36,1)'});
    return ()=>animation.cancel();
  },[interactive,standalone,artifact.id]);
  const download = interactive && artifact.downloadable && typeof onDownload==='function' &&
    <button type="button" className="ck-download-artifact" aria-label={'下载：'+artifact.title} onClick={()=>onDownload(artifact)}><Icon name="download" size={14}/>{artifact.downloadLabel || '下载'}</button>;
  const supportsTab = artifact.openInTab ?? (standaloneKinds.has(artifact.kind) || standaloneContent.has(artifact.content?.type) || artifact.artifactType === 'report');
  return <section ref={surface} data-canvas-artifact={artifact.id} tabIndex={interactive ? 0 : undefined} aria-busy={interactive ? undefined : true} style={highlightStyle(highlight)} className={(standalone ? 'ck-editor-surface ' : 'ck-artifact-card ') + (artifact.surface === 'dots' ? 'has-dots' : 'is-plain') + (highlight ? ' is-highlight' : '') + (preparing ? ' is-preparing' : '')} onClick={e => {
    if (interactive && !e.target.closest('button,a,input,select,textarea,summary,label[for],[role="button"],[role="tab"],[role="checkbox"],[data-canvas-interactive]')) onLocate(artifact.id);
  }} onKeyDown={e => {
    if (interactive && e.target === e.currentTarget && ['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      onLocate(artifact.id);
    }
  }}>
  {artifact.beam && !standalone && <IntelligenceBeam active radius={16} />}
  <header className="ck-artifact-heading" hidden={preparing || standalone}><ArtifactTitle artifact={artifact} final={final} /><div className="ck-artifact-actions">{!standalone && download}{download && supportsTab && !standalone && <span className="ck-artifact-action-divider" aria-hidden="true"/>}{interactive && supportsTab && !standalone && <button className="ck-open-artifact" aria-label={'新开页签：' + artifact.title} title="新开页签" onClick={() => onOpen(artifact.id)}><Icon name="open-tab" size={14} /></button>}</div></header>
  {standalone && download && <div className="ck-standalone-actions">{download}</div>}
  <div className="ck-artifact-body" style={{
      paddingTop: standalone ? 0 : artifact.contentGap ?? 16
    }}>{children}</div>
 </section>;
}
function Completion({
  blocks,
  artifact,
  artifacts,
  actionEventId,
  artifactActions,
  timestamp,
  speed,
  animate,
  onLocate,
  highlight,
  onPreview,
  onPresented,
  forceReveal
}) {
  const lines = useMemo(() => {
    let delay = 0;
    return blocks.map(block => {
      const line = {
        ...block,
        delay
      };
      delay += streamDuration(block.text, speed) + 80;
      return line;
    });
  }, [blocks, speed]);
  const delay = lines.length ? lines.at(-1).delay + streamDuration(lines.at(-1).text, speed) + 180 : 0;
  const ready = useRevealAfter(delay, animate) || forceReveal;
  useEffect(() => {
    if (ready) onPresented();
  }, [ready, onPresented]);
  return <section className="ck-completion" aria-label="事件处理结论">{lines.map((line, i) => <StreamText key={i} {...line} speed={speed} animate={animate} />)}{ready && artifact && <FinalArtifact onPreview={onPreview} key={artifact.id} artifact={artifact} artifacts={artifacts} eventId={actionEventId} artifactActions={artifactActions} timestamp={timestamp} onLocate={onLocate} highlight={highlight} />}</section>;
}
const responseMoreItems = [{
  key: 'favorite',
  label: '收藏'
}, {
  key: 'share',
  label: '分享'
}, {
  key: 'fork',
  label: '派生对话'
}];
const formatTime = (d = new Date()) => {
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};
export default function EventWorkspace({
  attentionEntry = false,
  event,
  previousRounds = [],
  onDownload,
  actionEventId = event.id,
  artifactActions,
  steps = [],
  artifacts = [],
  finalArtifactId,
  phase = 'thinking',
  activeIndex = 0,
  completedAt = '',
  duration = '',
  shortcuts = welcomeShortcuts,
  onSubmit,
  onRegenerate,
  onFeedback,
  onVoice,
  onBack,
  renderArtifact,
  disclaimer,
  completeBehavior = 'collapsed',
  motion = {},
  paused = false,
  activeArtifactIndex = 0,
  generationMode = 'sequential',
  newConversation = false,
  luiOpenRequest = 0,
  onNewConversation,
  hostNewConversation = false,
  onHeaderAction,
  composerActive = true,
  sourceSnapshot = false,
  replayingSnapshot = false,
  sourceNotice,
  artifactTagAppearance,
  responseIcon,
  canvasVariant,
  canvasHeadingStepId,
  showConclusionFilter = false,
  allowSubstepReplay = false
}) {
  const runStartRef = useRef(phase === 'complete' ? null : Date.now());
  const [fallbackAt, setFallbackAt] = useState(() => phase === 'complete' && !completedAt ? formatTime() : '');
  const [fallbackDuration, setFallbackDuration] = useState('');
  useEffect(() => {
    runStartRef.current = phase === 'complete' ? null : Date.now();
  }, [event.id]);
  useEffect(() => {
    if (phase === 'thinking' || phase === 'running') {
      if (runStartRef.current === null) runStartRef.current = Date.now();
      setFallbackAt('');
      setFallbackDuration('');
      return;
    }
    if (phase === 'complete') {
      if (!completedAt) setFallbackAt(prev => prev || formatTime());
      if (!duration && runStartRef.current !== null) {
        const elapsed = Math.max(0.1, (Date.now() - runStartRef.current) / 1000).toFixed(1);
        setFallbackDuration(prev => prev || elapsed);
      }
      runStartRef.current = null;
    }
  }, [event.id, phase, completedAt, duration]);
  const generatedAt = completedAt || fallbackAt;
  const elapsedDuration = duration || fallbackDuration;
  const lui = useRef(null),
    canvas = useRef(null),
    root = useRef(null),
    timer = useRef(null),
    pending = useRef(null),
    sequence = useRef(0),
    followed = useRef(false),
    scrollPositions = useRef(new Map()),
    followLui = useRef(true),
    followCanvas = useRef(true);
  const pauseFollow = side => {
    (side === 'lui' ? followLui : followCanvas).current = false;
    cancelScroll(side === 'lui' ? lui.current : canvas.current);
  };
  const [expanded, setExpanded] = useState(() => phase !== 'complete' || completeBehavior === 'expanded');
  useEffect(() => {
    setFull(false);
  }, [luiOpenRequest]);
  const [luiFocus, setLuiFocus] = useState(false);
  useEffect(() => {
    if (!composerActive) {
      setFull(false);
      setLuiFocus(false);
    }
  }, [composerActive]);
  const focusScroll = useRef(null),
    splitScrollTop = useRef(0);
  const toggleLuiFocus = () => {
    const area = lui.current;
    if (area) {
      cancelScroll(area);
      if (!luiFocus) splitScrollTop.current = area.scrollTop;
      const bounds=area.getBoundingClientRect();
      const anchor=Array.from(area.querySelectorAll('.ck-user-message,.ck-response-title,.ck-step-heading,.ck-completion p,.ck-final-artifact'))
        .find(node=>!node.closest('[inert]') && node.offsetHeight && node.getBoundingClientRect().top>=bounds.top && node.getBoundingClientRect().top<bounds.bottom);
      const firstStep = area.querySelector('.ck-step');
      const nearStart = firstStep && firstStep.getBoundingClientRect().top >= area.getBoundingClientRect().top;
      focusScroll.current = {top:luiFocus ? splitScrollTop.current : nearStart ? 0 : area.scrollTop,
        anchor:area.scrollTop>0 ? anchor : null,
        offset:anchor ? (anchor.getBoundingClientRect().top-bounds.top)/(bounds.height/area.offsetHeight||1) : 0};
    }
    setLuiFocus(value => !value);
  };
  useLayoutEffect(() => {
    const snapshot = focusScroll.current,
      area = lui.current;
    if (!snapshot || !area) return;
    focusScroll.current = null;
    const holdScroll = () => {
      const bounds=area.getBoundingClientRect(), scale=bounds.height/area.offsetHeight||1;
      const top=snapshot.anchor?.isConnected && snapshot.anchor.offsetHeight
        ? area.scrollTop+(snapshot.anchor.getBoundingClientRect().top-bounds.top)/scale-snapshot.offset : snapshot.top;
      const next = Math.min(top, Math.max(0, area.scrollHeight - area.clientHeight));
      const message = area.querySelector('.ck-user-message');
      const messageBottom = message ? (message.getBoundingClientRect().bottom - bounds.top)/scale + area.scrollTop : 0;
      area.scrollTo({
        top: luiFocus && next < messageBottom && next > 0 ? 0 : next,
        behavior: 'instant'
      });
    };
    holdScroll();
    const observer = new ResizeObserver(holdScroll);
    observer.observe(area);
    const timeout = setTimeout(() => {
      holdScroll();
      observer.disconnect();
    }, 410);
    const stop=()=>{observer.disconnect();clearTimeout(timeout);};
    const inputs=['wheel','touchstart','pointerdown','keydown'];
    inputs.forEach(type=>area.addEventListener(type,stop,{passive:true}));
    return () => {
      inputs.forEach(type=>area.removeEventListener(type,stop));
      clearTimeout(timeout);
      observer.disconnect();
    };
  }, [luiFocus]);
  const [doneChildren,setDoneChildren]=useState([]);
  const [readyChildren,setReadyChildren]=useState([]);
  const publishChild=useCallback(id=>setReadyChildren(previous=>previous.includes(id)?previous:[...previous,id]),[]);
  const finishChild=useCallback(id=>setDoneChildren(previous=>previous.includes(id)?previous:[...previous,id]),[]);
  useEffect(()=>{setDoneChildren([]);setReadyChildren([]);},[event.id,previousRounds.length]);
  const followOutput=phase!=='complete';
  useLayoutEffect(()=>{
    const area=lui.current;
    const content=area?.querySelector('.ck-scroll-content');
    if(!followOutput||!composerActive||!expanded||!content)return;
    let previous=content.offsetHeight,width=area.clientWidth;
    const observer=new ResizeObserver(()=>{
      const height=content.offsetHeight;
      if(height>previous&&followLui.current && !focusScroll.current && area.clientWidth===width)area.scrollTop=area.scrollHeight-area.clientHeight;
      previous=height;width=area.clientWidth;
    });
    observer.observe(content);
    return ()=>observer.disconnect();
  },[followOutput,composerActive,expanded,event.id]);
  const [draft, setDraft] = useState(null);
  const [open, setOpen] = useState(() => disclosureState(steps, phase, activeIndex, completeBehavior).open),
    [selected, setSelected] = useState(null),
    [highlight, setHighlight] = useState(null),
    [tabs, setTabs] = useState([]),
    [activeTab, setActiveTab] = useState(null),
    [full, setFull] = useState(false),
    [feedback, setFeedback] = useState(null),
    [notice, setNotice] = useState(''),
    [thinkingOpen, setThinkingOpen] = useState(phase === 'thinking'),
    [presented, setPresented] = useState(false),
    [forceReveal, setForceReveal] = useState(false);
  const [conclusionsOnly, setConclusionsOnly] = useState(false);
  const intentProcess = canvasVariant === 'intent-process';
  const canvasPanelId = useId();
  const archive = previousRounds.flatMap(round=>round.artifacts);
  const archivedIds = new Set(archive.map(a=>a.id));
  const [childTarget,setChildTarget]=useState(null);
  const [revealed,setRevealed]=useState({});
  const revealHistory=(id,kind)=>{
    const round=previousRounds.find(r=>kind==='step'?r.steps.some(s=>s.id===id):r.artifacts.some(a=>a.id===id));
    if(!round)return false;
    const step=kind==='step'?{id}:owningStep(round.steps,id);
    if(kind==='step'||round.finalArtifactId!==id)setRevealed(old=>({...old,[round.id]:true,...(step?{[step.id]:true}:{})}));
    return true;
  };
  const openedArtifacts = tabs.map(id => [...archive,...artifacts].find(artifact => artifact.id === id)).filter(Boolean);
  const tabId = index => `${canvasPanelId}-tab-${index}`;
  const enabled = motion.enabled !== false,
    baseSpeed = motion.speed || 48,
    speed = motion.speeds?.body ?? baseSpeed,
    rates = {body:speed,thought:motion.speeds?.thought ?? baseSpeed,planning:motion.speeds?.planning ?? baseSpeed,command:motion.speeds?.command ?? baseSpeed},
    thinking = phase === 'thinking',
    running = phase !== 'complete',
    groups = orderedGroups(steps, artifacts);
  const final = finalArtifactId ? artifacts.find(a => a.id === finalArtifactId) : groups.flatMap(g => g.artifacts).filter(a=>!steps.some(step=>step.substeps?.some(child=>child.artifactIds?.includes(a.id)))).at(-1);
  const sharedHeading = intentProcess && steps.find(step => step.id === canvasHeadingStepId);
  const roundCount=useRef(previousRounds.length);
  useLayoutEffect(()=>{
    if(roundCount.current===previousRounds.length)return;
    roundCount.current=previousRounds.length;
    followLui.current=followCanvas.current=true;
    setActiveTab(null);
    setConclusionsOnly(false);
    setFeedback(null);
    setChildTarget(null);
  },[previousRounds.length]);
  const currentGroups = intentProcess ? [{
    step: sharedHeading || steps[activeIndex],
    artifacts: groups.flatMap(group => group.artifacts)
  }] : groups;
  const canvasGroups = [...previousRounds.flatMap(r=>orderedGroups(r.steps,r.artifacts).map(g=>({...g,archived:true}))), ...currentGroups];
  const isFinal=id=>id===final?.id || previousRounds.some(r=>r.finalArtifactId===id);
  const hasProcess = !sourceSnapshot || steps.length > 0 || !!event.thought || !!event.intent;
  const targetLui = isTargetLui();
  const responseTitle = sourceSnapshot && event.responseTitle || (running ? '正在执行处置步骤' : '已完成思考');
  useEffect(() => {
    const next = disclosureState(steps, phase, activeIndex, completeBehavior);
    setOpen(next.open);
    setExpanded(next.expanded);
    setSelected(phase === 'running' ? steps[activeIndex]?.id : null);
    setThinkingOpen(phase === 'thinking');
    if (phase !== 'complete') {
      setPresented(false);
      setForceReveal(false);
    }
  }, [phase, activeIndex, event.id, previousRounds.length, completeBehavior]);
  useEffect(() => {
    setLuiFocus(false);
    setFull(false);
    setRevealed({});setChildTarget(null);
    setTabs([]);
    setActiveTab(null);
    setConclusionsOnly(false);
    setFeedback(null);
    setHighlight(null);
    setNotice('');
    scrollPositions.current.clear();
    followLui.current = true;
    followCanvas.current = true;
  }, [event.id]);
  useEffect(() => () => {
    clearTimeout(timer.current);
    cancelScroll(lui.current);
    cancelScroll(canvas.current);
  }, []);
  const onPresented = useCallback(() => setPresented(true), []);
  const find = (side, id, kind = 'artifact') => {
    if (intentProcess && side === 'canvas' && kind === 'step' && id !== sharedHeading?.id) {
      const owned = Array.from(root.current?.querySelectorAll('[data-canvas-owner]:not([hidden])') || []).find(item => item.dataset.canvasOwner === id);
      if (owned) return owned;
    }
    return kind === 'step' ? Array.from(root.current?.querySelectorAll(`[data-${side}-step]`) || []).find(el => el.getAttribute(`data-${side}-step`) === id) : Array.from(root.current?.querySelectorAll(side === 'canvas' ? '[data-canvas-artifact]' : '[data-lui-artifact]') || []).find(el => el.getAttribute(side === 'canvas' ? 'data-canvas-artifact' : 'data-lui-artifact') === id);
  };
  useLayoutEffect(() => {
    const first = !followed.current;
    followed.current = true;
    if (first && phase === 'complete') return;
    let stopLui, stopCanvas;
    const frame = requestAnimationFrame(() => {
      if (thinking) {
        if (followLui.current) lui.current?.scrollTo({
          top: previousRounds.length ? lui.current.scrollHeight : 0
        });
        if (!archive.length && !activeTab && followCanvas.current) canvas.current?.scrollTo({
          top: 0
        });
        return;
      }
      const currentStep = steps[activeIndex];
      const activeId = stepArtifactIds(currentStep || {})[activeArtifactIndex];
      const id = phase === 'complete' ? final?.id : activeId || currentStep?.id;
      if (!id) return;
      if (!activeTab && followCanvas.current && !(first && intentProcess && sourceSnapshot)) stopCanvas = scrollToTarget(canvas.current, find('canvas', id, phase === 'complete' || activeId ? 'artifact' : 'step'));
      const target = phase === 'complete' ? root.current?.querySelector('.ck-completion') : find('lui', currentStep?.id, 'step');
      if (followLui.current) stopLui = scrollToTarget(lui.current, target);
    });
    return () => {
      cancelAnimationFrame(frame);
      stopLui?.();
      stopCanvas?.();
    };
  }, [phase, activeIndex, event.id, previousRounds.length, activeArtifactIndex, steps[activeIndex]?.completed]);
  const [locateSequence, setLocateSequence] = useState(0);
  const flash = (side, id, kind = 'artifact') => {
    clearTimeout(timer.current);
    setHighlight({
      side,
      id,
      kind,
      seq: ++sequence.current
    });
    timer.current = setTimeout(() => setHighlight(null), 2400);
  };
  const switchTab = id => {
    if (canvas.current) scrollPositions.current.set(activeTab || 'panorama', canvas.current.scrollTop);
    setActiveTab(id);
  };
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!pending.current && canvas.current) canvas.current.scrollTop = scrollPositions.current.get(activeTab || 'panorama') || 0;
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTab]);
  const locateCanvas = id => {
    setLuiFocus(false);
    setConclusionsOnly(false);
    pauseFollow('canvas');
    pending.current = {
      side: 'canvas',
      id
    };
    switchTab(null);
    setSelected(owningStep(steps, id)?.id || null);
    flash('canvas', id);
  };
  const locateStep = (side, id) => {
    pauseFollow(side);
    pending.current = {
      side,
      id,
      kind: 'step'
    };
    setSelected(id);
    if (side === 'canvas') {
      setLuiFocus(false);
      setConclusionsOnly(false);
      switchTab(null);
    } else {
      setFull(false);
      if(!revealHistory(id,"step")) {
      setExpanded(true);
      setOpen(o => ({
        ...o,
        [id]: true
      }));
      }
    }
    clearTimeout(timer.current);
    setHighlight(null);
    setLocateSequence(n => n + 1);
  };
  const locateLui = id => {
    pauseFollow('lui');
    pending.current = {
      side: 'lui',
      id
    };
    setFull(false);
    setChildTarget({id});
    if(revealHistory(id,"artifact")){flash("lui",id);return;}
    const isConclusion = phase === 'complete' && id === final?.id;
    const step = isConclusion ? null : owningStep(steps, id);
    if (step) {
      setExpanded(true);
      setOpen(o => ({
        ...o,
        [step.id]: true
      }));
      setSelected(step.id);
    }
    if (isConclusion) setForceReveal(true);
    flash('lui', id);
  };
  useLayoutEffect(() => {
    if (!pending.current) return;
    const {
      side,
      id,
      kind
    } = pending.current;
    const go = () => {
      if (!pending.current || pending.current.id!==id || pending.current.side!==side) return;
      const target = find(side, id, kind) || (side === 'lui' ? find('lui', owningStep(steps, id)?.id, 'step') : null);
      if (target) {
        scrollToTarget(side === 'canvas' ? canvas.current : lui.current, target);
        pending.current = null;
      }
    };
    // Let the destination column or disclosure finish opening before measuring.
    const wait=((side==='canvas' && canvas.current?.clientWidth<40) || (side==='lui' && lui.current?.querySelector('.ck-thinking-reveal.is-open'))) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame=wait?setTimeout(go,380):requestAnimationFrame(go);
    return ()=>wait?clearTimeout(frame):cancelAnimationFrame(frame);
  }, [locateSequence, highlight, activeTab, full, expanded, open, forceReveal, presented, conclusionsOnly,luiFocus]);
  const openTab = id => {
    setLuiFocus(false);
    setTabs(t => t.includes(id) ? t : [...t, id]);
    switchTab(id);
  };
  const closeTab = (event, id) => {
    const tabList = event.currentTarget.closest('[role="tablist"]');
    const closingActive = id === activeTab;
    const focusTarget = tabList.querySelector(closingActive ? '.ck-panorama [role="tab"]' : '[role="tab"][aria-selected="true"]');
    setTabs(current => current.filter(tab => tab !== id));
    if (closingActive) switchTab(null);
    focusTarget?.focus();
  };
  const onCanvasTabKey = (event, id) => {
    if (id && event.key === 'Delete') {
      event.preventDefault();
      closeTab(event, id);
      return;
    }
    navigateHorizontalTabs(event, index => switchTab(openedArtifacts[index - 1]?.id ?? null));
  };
  const toggleProcess = () => {
    pauseFollow('lui');
    if (!expanded) setOpen({});
    setExpanded(!expanded);
  };
  const toggle = id => {
    pauseFollow('lui');
    setSelected(id);
    setOpen(o => ({
      ...o,
      [id]: !o[id]
    }));
  };
  const highlighted = (side, id, kind = 'artifact') => kind === 'artifact' && highlight?.side === side && highlight.id === id && highlight.kind === kind ? highlight.seq : 0;
  const conclusionBlocks = useMemo(() => event.conclusionBlocks ?? [{
    as: 'p',
    text: event.summary || ''
  }], [event.conclusionBlocks, event.summary]);
  const copyText = conclusionBlocks.map(block => block.text).filter(text => text.trim()).join('\n');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setNotice('已复制回答');
    } catch {
      setNotice('复制暂不可用，请选择回答文字复制。');
    }
  };
  const stateFor = a => {
    if(archivedIds.has(a.id))return {visible:true,generating:false};
    const state = artifactState(a, steps, phase, activeIndex, {
      activeArtifactIndex,
      generationMode
    });
    const owner=steps.find(step=>step.substeps?.some(child=>child.artifactIds?.includes(a.id)));
    const child=owner?.substeps.find(item=>item.artifactIds?.includes(a.id));
    if(child&&state.visible&&phase!=='complete'){
      const ready=owner.replaySubsteps&&allowSubstepReplay?readyChildren.includes(child.id):child.status==='complete';
      return {...state,generating:!ready};
    }
    // The completed example's final payload is published only after its verification interval.
    return replayingSnapshot && a.id === final?.id && state.visible ? {
      ...state,
      generating: true
    } : state;
  };
  const preparingWithoutEvidence = phase === 'running' && !artifacts.some(a => stateFor(a).visible);
  const processCanvas = intentProcess && !thinking;
  const canFilterConclusions = processCanvas && showConclusionFilter;
  const filterActive = canFilterConclusions && conclusionsOnly && !activeTab;
  const conclusion = intentProcess ? visibleConclusion(event, phase, final, artifacts, stateFor) : null;
  const artifactContent = a => renderArtifact ? renderArtifact(a, {
    ...stateFor(a),
    loadingStage: loadingStage(a, stateFor(a)),
    phase:archivedIds.has(a.id)?"complete":phase,
    standalone:activeTab===a.id,
    activeIndex
  }) : <p>通过 renderArtifact 接入此产物内容。</p>;
  const closeWorkspace = () => {
    setLuiFocus(false);
    if (onBack) onBack();
    else setFull(true);
  };
  const welcomeHeader = <WelcomeHeader onNewConversation={!targetLui && onNewConversation ? () => {
    setDraft(null);
    onNewConversation();
  } : undefined} focused={luiFocus} showHistory={!targetLui} onHistory={onHeaderAction} onToggleFocus={toggleLuiFocus} onClose={closeWorkspace} onMenuAction={onHeaderAction} />;
  return <div ref={root} data-phase={phase} data-target-lui={targetLui ? 'true' : undefined} data-canvas-variant={canvasVariant} className={'ck-event' + (newConversation ? ' is-new-conversation' : '') + (luiFocus ? ' is-lui-focus' : '') + (full ? ' is-full' : '')} onWheelCapture={e => {
    if (e.deltaY < 0) pauseFollow(e.target.closest('.ck-lui') ? 'lui' : 'canvas');
  }} onPointerDownCapture={e => {
    if (e.target.closest('.ck-scroll-track')) pauseFollow(e.target.closest('.ck-lui') ? 'lui' : 'canvas');
  }} onKeyDownCapture={e => {
    if (['ArrowUp', 'PageUp', 'Home'].includes(e.key) && !e.target.closest('input,textarea')) pauseFollow(e.target.closest('.ck-lui') ? 'lui' : 'canvas');
  }}>
  <LuiPanel areaRef={lui} targetStyle={targetLui} guideHeader={welcomeHeader} header={newConversation ? welcomeHeader : <LuiHeader title={event.title} onBack={onBack} showBack={targetLui}>
     {targetLui ? <LuiHeaderMenu focused={luiFocus} onToggleFocus={toggleLuiFocus} onAction={onHeaderAction} /> : <div className="ck-landed-header-actions" role="group" aria-label="面板操作">
         {!targetLui && onNewConversation && <WelcomeTool name="new-conversation" label="新建对话" onClick={onNewConversation} />}
         <WelcomeTool name={luiFocus ? 'restore-lui' : 'expand-lui'} label={luiFocus ? '缩小LUI面板' : '全屏LUI面板'} pressed={luiFocus} src={luiFocus ? './assets/event-framework/welcome/restore-lui.svg' : undefined} onClick={toggleLuiFocus} />
         <HistoryTool onAction={onHeaderAction} />
         <LuiHeaderMenu onAction={onHeaderAction} />
         <WelcomeTool name="close-lui" label="关闭LUI面板" onClick={closeWorkspace} />
       </div>}
   </LuiHeader>} composer={<Composer inlineCommands={targetLui} active={composerActive} key={event.id} draftRequest={draft?.eventId === event.id ? draft : null} shortcuts={shortcuts} onSubmit={onSubmit} onVoice={onVoice} disclaimer={disclaimer} />}>
   {!newConversation && previousRounds.map(round=>{
     const result=round.artifacts.find(a=>a.id===round.finalArtifactId);
     const toggleHistory=id=>setRevealed(old=>({...old,[id]:!old[id]}));
     return <ConversationResponse key={round.id} complete prompt={round.prompt} title="已完成思考" icon="completed"
       processStatus={targetLui?'已完成':undefined} expanded={!!revealed[round.id]} onToggle={()=>toggleHistory(round.id)}
       process={round.steps.length>0 && <div className="ck-steps">{round.steps.map(step=>{
         const tags=round.artifacts.filter(a=>stepArtifactIds(step).includes(a.id)&&a!==result);
         return <ConversationStep key={step.id} id={step.id} title={step.title} expanded={!!revealed[step.id]}
           nodeIcon="step-done" stateLabel="已完成" onToggle={()=>toggleHistory(step.id)} onLocate={tags.length?()=>locateStep('canvas',step.id):undefined}>
           {step.description && <p>{step.description}</p>}
           {!!step.substeps?.length && <Substeps target={childTarget} entries={step.substeps.map(c=>({...c,status:'complete'}))} completed={[]} artifacts={round.artifacts} stateFor={stateFor} onLocate={locateCanvas} highlighted={id=>highlighted('lui',id)} highlightStyle={highlightStyle} appearance={artifactTagAppearance} animate={false}/>}
           <ArtifactTags artifacts={tags.filter(a=>!step.substeps?.some(c=>c.artifactIds?.includes(a.id)))} onLocate={locateCanvas} highlighted={id=>highlighted('lui',id)} highlightStyle={highlightStyle} appearance={artifactTagAppearance}/>
         </ConversationStep>;
       })}</div>}>
       {round.summary && <p>{round.summary}</p>}
       {result && <FinalArtifact artifact={result} artifacts={round.artifacts} eventId={actionEventId} artifactActions={artifactActions} timestamp={round.completedAt} onLocate={locateCanvas} onPreview={openTab} highlight={highlighted('lui',result.id)}/>}
     </ConversationResponse>;
   })}
   {newConversation && <WelcomeHome onChoose={text => setDraft({
        text,
        eventId: event.id
      })} />}{!newConversation && <ConversationResponse processStatus={targetLui ? running ? '进行中' : '已完成' : undefined} complete={!running} prompt={event.prompt} title={responseTitle} icon={responseIcon || (!hasProcess ? 'thought' : running ? 'processing' : 'completed')} expanded={expanded} onToggle={toggleProcess} paused={paused || !(motion.processing ?? enabled)} animate={running && enabled} process={hasProcess && <>{(!sourceSnapshot || event.thought) && <details className={'ck-thought' + (!thinking && steps.some((step, i) => stepState(i, phase, activeIndex, selected, step.id, step.completed).visible) ? ' has-connector' : '')} open><summary aria-expanded={thinkingOpen} onClick={e => {
          e.preventDefault();
          pauseFollow('lui');
          setThinkingOpen(value => !value);
        }}><Icon name="thought" size={14} /><MotionTitle text={thinking ? '正在思考' : '已思考'} active={thinking && enabled} /><Chevron open={thinkingOpen} /></summary><div className={'ck-thinking-reveal' + (thinkingOpen ? ' is-open' : '')} inert={thinkingOpen ? undefined : ''}><div><StreamText as="div" className="ck-thinking-copy" text={event.thought || '正在整理任务上下文。'} animate={thinking && enabled} speed={rates.thought} /></div></div></details>}
     {!thinking && (!sourceSnapshot || event.intent) && <p>{event.intent || '已理解您的意图，开始处理当前事件。'}</p>}
     <div className="ck-steps">{steps.map((step, i) => {
            const state = stepState(i, phase, activeIndex, selected, step.id, step.completed);
            if (!state.visible) return null;
            const stepArtifacts = stepArtifactIds(step).map(id => artifacts.find(a => a.id === id)).filter(Boolean);
            const tags = stepArtifacts.filter(a=>!step.substeps?.some(child=>child.artifactIds?.includes(a.id))).filter(a => (a.id !== final?.id || phase !== 'complete' && intentProcess) && stateFor(a).visible && !stateFor(a).generating);
            const description = state.running ? step.runningText || (sourceSnapshot ? '' : '正在处理…') : step.description;
            const hasHistory = step.history?.length > 0;
            const highlight = highlighted('lui', step.id, 'step');
            const row = <ConversationStep key={step.id} id={step.id} title={step.title} expanded={!!open[step.id]} running={state.running} selected={state.selected} animate={state.running && enabled} nodeIcon={state.running ? 'step-running' : state.selected ? 'step-selected' : 'step-done'} stateLabel={state.running ? '进行中' : '已完成'} highlight={highlight} style={highlightStyle(highlight)} onToggle={!sourceSnapshot || running || description || tags.length > 0 || hasHistory || step.substeps?.length ? () => toggle(step.id) : undefined} onLocate={stepArtifacts.some(a => stateFor(a).visible) || sharedHeading?.id === step.id ? () => locateStep('canvas', step.id) : undefined}>
         {description && <StreamText text={description} animate={state.running && enabled} speed={rates[step.streamKind] || speed} />}
         {!!step.substeps?.length&&<Substeps target={childTarget} entries={step.substeps} replay={allowSubstepReplay&&step.replaySubsteps===true&&state.running}
           completed={doneChildren} publish={publishChild} finish={finishChild} artifacts={artifacts} stateFor={stateFor}
           onLocate={locateCanvas} highlighted={id=>highlighted('lui',id)} highlightStyle={highlightStyle}
           appearance={artifactTagAppearance} rates={rates} speed={speed} animate={enabled&&!paused}/>}
         <ArtifactTags artifacts={tags} onLocate={locateCanvas} highlighted={id => highlighted('lui', id)} highlightStyle={highlightStyle} appearance={artifactTagAppearance} />
       </ConversationStep>;
            if (!hasHistory) return row;
            return <React.Fragment key={step.id}>
        {row}
        <ProcessHistory entries={step.history} visible={!!open[step.id]} artifacts={artifacts} stateFor={stateFor} onLocate={locateCanvas} />
       </React.Fragment>;
          })}</div>
    </>}>
    {phase === 'complete' && <><Completion onPreview={openTab} key={event.id+":"+previousRounds.length} blocks={conclusionBlocks} artifact={final} artifacts={artifacts} actionEventId={actionEventId} artifactActions={artifactActions} timestamp={generatedAt} speed={speed} animate={enabled} onLocate={locateCanvas} highlight={highlighted('lui', final?.id)} onPresented={onPresented} forceReveal={forceReveal} />{presented && <footer className="ck-response-footer">{(generatedAt || elapsedDuration) && <span>{generatedAt}{generatedAt && elapsedDuration ? ' | ' : ''}{elapsedDuration ? '用时' + elapsedDuration + '秒' : ''}</span>}<div className="ck-response-tools"><button aria-label="重新生成" disabled={!onRegenerate} onClick={onRegenerate}><Icon name="regenerate" size={20} /></button><button aria-label="复制回答" disabled={!copyText} onClick={copy}><Icon name="copy" size={20} /></button>{['like', 'dislike'].map(value => <button key={value} aria-label={value === 'like' ? '点赞' : '点踩'} aria-pressed={feedback === value} onClick={() => {
                const next = nextFeedback(feedback, value);
                setFeedback(next);
                onFeedback?.(next);
              }}><Icon name={value} size={20} /></button>)}<Dropdown trigger={['click']} placement="topRight" overlayClassName="ck-landed-header-menu" getPopupContainer={trigger => trigger.closest('.ck-root') || document.body} menu={{
                items: responseMoreItems,
                onClick: ({
                  key
                }) => {
                  const messages = {
                    favorite: '已收藏该回答',
                    share: '已复制分享链接',
                    fork: '已从当前上下文派生新对话'
                  };
                  setNotice(messages[key] || '');
                }
              }}><button type="button" aria-label="回答更多操作" aria-haspopup="menu"><Icon name="tools-more" size={20} /></button></Dropdown></div></footer>}</>}
    {sourceNotice}
    {notice && <p className="ck-notice" role="status">{notice}</p>}
   </ConversationResponse>}
  </LuiPanel>
  <section className="ck-canvas" aria-label="全景画布" inert={luiFocus ? '' : undefined}>
   <header className="ck-canvas-head">
    <div className="ck-tabs" role="tablist" aria-label="画布页签">
     <div className={'ck-tab ck-panorama' + (!activeTab ? ' is-active' : '')}>
      <button type="button" role="tab" id={tabId(0)} aria-controls={canvasPanelId} aria-selected={!activeTab} tabIndex={activeTab ? -1 : 0} onClick={() => switchTab(null)} onKeyDown={onCanvasTabKey}><Icon name="panorama" size={14} /><span className="ck-tab-label">全景画布</span></button>
     </div>
     {openedArtifacts.length > 0 && <span className="ck-tab-divider" aria-hidden="true" />}
     {openedArtifacts.map((artifact, index) => <div className={'ck-tab' + (activeTab === artifact.id ? ' is-active' : '')} key={artifact.id}>
      <button type="button" role="tab" id={tabId(index + 1)} aria-controls={canvasPanelId} aria-selected={activeTab === artifact.id} tabIndex={activeTab === artifact.id ? 0 : -1} onClick={() => switchTab(artifact.id)} onKeyDown={event => onCanvasTabKey(event, artifact.id)}>
       <ArtifactIcon artifact={artifact} final={isFinal(artifact.id)} size={14} /><span className="ck-tab-label">{artifact.title}</span>
      </button>
      <button type="button" className="ck-close-tab" aria-label={'关闭页签：' + artifact.title} onClick={event => closeTab(event, artifact.id)}><Icon name="close" size={14} /></button>
     </div>)}
    </div>
    <CanvasExpandButton full={full} onToggle={() => setFull(value => !value)} />
   </header>
   <ScrollArea areaRef={canvas} label="画布内容滚动条" panelId={canvasPanelId} labelledBy={tabId(openedArtifacts.findIndex(artifact => artifact.id === activeTab) + 1)}>
    {!filterActive && !activeTab && !archive.length && <PlanningCanvas active={thinking || preparingWithoutEvidence} paused={paused}/>}
    {canvasGroups.map((group, index) => {
          const visible = group.artifacts.some(artifact => stateFor(artifact).visible && (!activeTab || artifact.id === activeTab));
          return <section key={group.archived ? 'history:'+ (group.step?.id || group.artifacts[0]?.id) : intentProcess ? 'intent-process' : group.step?.id || index} data-canvas-step={group.step?.id} className="ck-canvas-step" hidden={!visible && !(!group.archived && processCanvas && !activeTab && !preparingWithoutEvidence)}>
      {(!thinking || group.archived) && !activeTab && (group.step || intentProcess) && <header className="ck-canvas-step-heading">
       {group.step && <><h2>{group.step.title}</h2><button aria-label={'定位左侧步骤：' + group.step.title} onClick={() => locateStep('lui', group.step.id)}><Icon name="locate" size={12} /></button></>}
       {!group.archived && canFilterConclusions && <Checkbox className="ck-conclusion-filter" checked={conclusionsOnly} onChange={e => {
                pauseFollow('canvas');
                setConclusionsOnly(e.target.checked);
              }}>仅看结论</Checkbox>}
      </header>}
      {!group.archived && filterActive && <ProcessConclusion conclusion={conclusion} artifacts={artifacts} showEvidence={phase === 'running'} onLocate={locateCanvas} />}
      {group.artifacts.map(artifact => {
              const state = stateFor(artifact),
                stage = loadingStage(artifact, state);
              const ready = state.visible && !state.generating;
              const showContent = state.visible && (stage === 'ready' || stage === 'content' || artifact.showWhileGenerating);
              const compact = (!artifact.kind || artifact.kind === 'ordinary') && ready;
              const filtered = filterActive && !(phase === 'complete' && artifact.id === final?.id);
              return <div key={artifact.id} className="ck-artifact-slot" data-compact={compact || undefined} data-canvas-owner={intentProcess ? owningStep(steps, artifact.id)?.id : undefined} hidden={!state.visible || filtered || !!activeTab && artifact.id !== activeTab}>
        <CanvasArtifact onDownload={onDownload} artifact={artifact} final={group.archived ? isFinal(artifact.id) : artifact.id === final?.id && !replayingSnapshot && (phase === 'complete' || !intentProcess)} onLocate={locateLui} onOpen={openTab} highlight={highlighted('canvas', artifact.id)} standalone={activeTab === artifact.id} interactive={ready} preparing={stage === 'preparing' && !artifact.showWhileGenerating || replayingSnapshot && artifact.id === final?.id}>
         {showContent && <div className="ck-content-reveal">{artifactContent(artifact)}</div>}
         {state.generating && stage !== 'content' && !artifact.showWhileGenerating && (stage === 'skeleton' ? <ArtifactSkeleton kind={artifact.kind} /> : <GeneratingArtifact label={artifact.generatingLabel} paused={paused} />)}
        </CanvasArtifact>
       </div>;
            })}
     </section>;
        })}
   </ScrollArea>
  </section>
 </div>;
}
