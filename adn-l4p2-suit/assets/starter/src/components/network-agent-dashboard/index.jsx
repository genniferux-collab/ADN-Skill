import {eventStates} from '../../attention-status.cjs';
import {Icon} from '../../../assets/shared/icon.jsx';
import config from "../../business-config.js";
import { Tooltip, Select, Modal, Button } from "antd";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../../context.jsx";
import ChatComposer from "../chat-composer/index.jsx";
import OrangePurpleBeam from "../orange-purple-beam/index.jsx";
import useLiveMetrics from "./use-live-metrics.js";
import LiveMetricValue from "./live-metric-value.jsx";
import useAttentionAutoCollapse from "./use-attention-auto-collapse.js";
import AttentionEventsDrawer, { matchesAttentionTab } from "../skill-execution-drawer/attention-events.jsx";
import { navigateHorizontalTabs } from "../../lib/horizontal-tabs.js";
import "./index.css";
const assetRoot = "./assets/uploads/pixso-home/";
const tabs = config.attentionTabs || [{
  label: "全部",
  filter: null
}, {
  label: "待您接管",
  filter: "manual"
}, {
  label: "处置中",
  filter: "processing"
}];
const homeCapabilities = config.homeCardIds ? config.homeCardIds.map(id => config.capabilities.find(cap => cap.id === id)) : config.capabilities.slice(0, 1);
const compactCards = homeCapabilities.length === 2 || homeCapabilities.length >= 4;
const metricShortcuts = homeCapabilities.map(c => ({
  id: c.id,
  glyph: c.glyph,
  iconSrc: c.iconSrc,
  title: c.label
}));
const inspectionLabels = [{
  id: "completed",
  label: config.groupLabels?.completed || "已完成"
}, {
  id: "analyzing",
  label: config.groupLabels?.processing || "分析中"
}, {
  id: "verification",
  label: config.groupLabels?.review || "待验证"
}];
const waitingLabels = [{
  id: "queued",
  label: "待执行"
}, {
  id: "paused",
  label: "已暂停"
}];
const lightAssetRoot = './assets/uploads/pixso-home-light/';
const periods = config.periods.map(p => ({
  label: p.label,
  value: p.label
}));

// 首页统计和事件读取共享任务源；本组件只保留筛选、折叠等界面状态。
export default function DataCenterNetworkAgent({
  onOpenAgent,
  onOpenSkill,
  onFocusEvent,
  onBlurEvent,
  focusedEventId,
  attentionDrawerOpen,
  onCloseAttentionDrawer
}) {
  const {
    homeCardTasks: networkTasks,
    homeTasks: scopedTasks,
    homeViewConfig,
    activeHomeCapabilityId,
    selectHomeCapability,
    tasks: taskLedger,
    openNetworkTask,
    openEvent,
    experienceRoute,
    period,
    setPeriod,
    isDark
  } = useApp();
  const [selectedAttentionEvent, setSelectedAttentionEvent] = useState(null);
  const moreRef = useRef(null),
    summaryReturnFocus = useRef(null);
  const openAttentionEvent = (event, returnFocus) => {
    if (!Array.isArray(event.taskIds)) {
      openNetworkTask(event.id);
      return;
    }
    if (openEvent(event.id, returnFocus)) return;
    summaryReturnFocus.current = returnFocus || null;
    onFocusEvent?.(event, true);
    setSelectedAttentionEvent(event);
  };
  const closeAttentionEvent = () => {
    onBlurEvent?.(selectedAttentionEvent, true);
    setSelectedAttentionEvent(null);
  };
  const primary = homeCapabilities[0],
    primaryStats = networkTasks.metrics[primary.id];
  const events = scopedTasks.events.filter(event => event.status !== "completed");
  const tabCount = tab => Number.isFinite(tab.snapshotCount) ? tab.snapshotCount + events.filter(event => matchesAttentionTab(event, tab) && !config.tasks.some(task => task.id === event.id)).length : events.filter(event => matchesAttentionTab(event, tab)).length;
  const liveMetrics = useLiveMetrics();
  const waitingStates = waitingLabels.filter(status => primaryStats[status.id] > 0);
  const inspectionStates = [...inspectionLabels, ...waitingStates].map(status => ({
    ...status,
    value: primaryStats[status.id]
  }));
  const inspectionTotal = inspectionStates.reduce((total, status) => total + status.value, 0);
  const inspectionDescription = inspectionStates.map(status => `${status.label}${status.value}`).join("，");
  const [activeTab, setActiveTab] = useState(0);
  const [attentionBeam, setAttentionBeam] = useState(null);
  const attentionBeamTimer = useRef(null);
  const [metricsCollapsed, setMetricsCollapsed] = useState(false);
  const eventsRef = useRef(null);
  const attentionRef = useRef(null);
  const attentionScroll = useAttentionAutoCollapse({
    collapsed: metricsCollapsed,
    onCollapse: () => setMetricsCollapsed(true),
    onExpand: () => setMetricsCollapsed(false),
    scrollRef: attentionRef
  });
  const metricsExpandRef = useRef(null);
  const collapseMetrics = () => {
    attentionScroll.protectManualToggle(attentionRef.current?.scrollTop || 0);
    setMetricsCollapsed(true);
    requestAnimationFrame(() => metricsExpandRef.current?.focus({
      preventScroll: true
    }));
  };
  const expandMetrics = (id = primary.id) => {
    attentionScroll.protectManualToggle(attentionRef.current?.scrollTop || 0);
    setMetricsCollapsed(false);
    requestAnimationFrame(() => document.getElementById(`fabric-home-metric-${id}`)?.focus({
      preventScroll: true
    }));
  };
  useEffect(() => () => clearTimeout(attentionBeamTimer.current), []);
  const selectAttentionTab = index => {
    if (index !== activeTab) attentionScroll.resetScrollIntent();
    setActiveTab(index);
    setAttentionBeam(index);
    clearTimeout(attentionBeamTimer.current);
    attentionBeamTimer.current = setTimeout(() => setAttentionBeam(null), 1600);
  };
  useEffect(() => {
    setActiveTab(0);
    setSelectedAttentionEvent(null);
    attentionScroll.resetScrollIntent();
  }, [activeHomeCapabilityId]);
  const filtered = events.filter(event => matchesAttentionTab(event, tabs[activeTab]));
  useAttentionEventMotion({
    listRef: eventsRef,
    scrollRef: attentionRef,
    events: filtered,
    activeTab,
    metricsCollapsed
  });
  return <div className="fabric-home-sidebar">
    {isDark && <div className="fabric-home-dark-art" aria-hidden="true"><div className="fabric-home-dark-card" /></div>}
    {!isDark && <><div className="fabric-home-panel-art" aria-hidden="true" /><span className="fabric-home-agent-icon" aria-hidden="true"><img className="home-agent-motion" src="./assets/uploads/agent-motion/awaken-dark-180.webp" alt="" draggable="false" /><img className="home-agent-static" src="./assets/uploads/navigation/nav-assistant.svg" alt="" /></span></>}
    <header className="fabric-home-header">
      <h1>{config.agent.title}</h1>
      <Select className="fabric-home-period-select" aria-label="时间范围" value={period} options={periods} onChange={setPeriod} size="small" variant="borderless" placement="bottomRight" popupClassName="adn-home-period-popup" popupMatchSelectWidth={144} virtual={false} />
    </header>
    <div className="fabric-home-content" onWheel={attentionScroll.onWheel}>
      <section className="fabric-home-intro" aria-label="业务守护概览">
        <h2 title={config.agent.greeting}>{config.agent.greeting}</h2>
        {homeViewConfig.agent.summary ? <p className="fabric-home-summary-copy" title={homeViewConfig.agent.summary}><SummaryCopy text={homeViewConfig.agent.summary} highlights={homeViewConfig.agent.summaryHighlights} /></p> : <p><span className="fabric-home-summary-sheen">{homeViewConfig.agent.summaryPrefix || "当前累计生成"}<b>{liveMetrics.generatedTotal ?? "—"}</b>个{homeViewConfig.labels.taskNoun || "任务"}</span>，<b><LiveMetricValue value={liveMetrics.runningTotal} /></b>个正在处置中，<b><LiveMetricValue value={liveMetrics.completedTotal} /></b>个已处置</p>}
        <span className={`fabric-home-summary-art${isDark ? " is-dark" : ""}`} aria-hidden="true"><img src={`${assetRoot}${isDark ? "summary-art.png" : "summary-art-light-hd.png"}`} alt="" draggable="false" /></span>
      </section>
      <section className={`fabric-home-metrics${metricsCollapsed ? " is-collapsed" : ""}`} aria-label="智慧任务统计模块">
        <div className="fabric-home-metrics-header">
        <div className="fabric-home-metric-capsule" aria-label="已收起的指标卡片" aria-hidden={!metricsCollapsed} inert={!metricsCollapsed ? "" : undefined}>
          <div className="fabric-home-metric-shortcuts">{metricShortcuts.map(metric => <Tooltip trigger={['hover', 'focus']} key={metric.id} title={metric.title}><button type="button" className={`fabric-home-metric-shortcut${activeHomeCapabilityId === metric.id ? " is-selected" : ""}`} aria-label={`展开并聚焦${metric.title}`} aria-controls="fabric-home-metric-cards" aria-expanded="false" onClick={() => {
                  selectHomeCapability(metric.id);
                  expandMetrics(metric.id);
                }}><CapabilityIcon glyph={metric.glyph} iconSrc={metric.iconSrc} /></button></Tooltip>)}</div>
          <button type="button" className="fabric-home-metrics-expand" ref={metricsExpandRef} aria-label="展开指标卡片" aria-expanded="false" aria-controls="fabric-home-metric-cards" onClick={() => expandMetrics()}><img src={`${assetRoot}metrics-chevron.svg`} alt="" /></button>
        </div>
        <div className="fabric-home-metrics-toolbar" aria-hidden={metricsCollapsed} inert={metricsCollapsed ? "" : undefined}><h2 className="fabric-home-metrics-title">智慧任务统计模块</h2><Tooltip trigger={['hover', 'focus']} title="收起指标卡片"><button type="button" className="fabric-home-metrics-collapse" id="fabric-home-collapse-metrics" aria-label="收起指标卡片" aria-expanded={!metricsCollapsed} aria-controls="fabric-home-metric-cards" onClick={collapseMetrics}><img src={`${assetRoot}metrics-chevron.svg`} alt="" /></button></Tooltip></div>
        </div>
        <div className="fabric-home-stats-reveal" aria-hidden={metricsCollapsed} inert={metricsCollapsed ? "" : undefined}><div className="fabric-home-stats-clip">
        <div className={`fabric-home-stats${compactCards ? " is-compact-grid" : ""}`} id="fabric-home-metric-cards">
          {compactCards ? homeCapabilities.map((cap, index) => <TaskCardFrame key={cap.id}><CompactStat cap={cap} stats={networkTasks.metrics[cap.id]} selected={activeHomeCapabilityId === cap.id} onClick={() => selectHomeCapability(cap.id, {
                  toggle: true
                })} beamDuration={7.6 + index * .8} /></TaskCardFrame>) : <>
          <TaskCardFrame primary><button type="button" aria-pressed={activeHomeCapabilityId === primary.id} id={`fabric-home-metric-${primary.id}`} className={`fabric-home-stat ${primary.homeMetric?.segments ? "fabric-home-fault" : "fabric-home-inspection"} is-primary${primary.id === "fault" ? " is-fault-governance" : ""}${primary.homeMetric ? " is-reference-metric" : ""}${waitingStates.length ? " has-waiting-states" : ""}${activeHomeCapabilityId === primary.id ? " is-selected" : ""}`} onClick={() => selectHomeCapability(primary.id, {
                    toggle: true
                  })} aria-label={primary.homeMetric ? `${primary.label}，${primary.homeMetric.label}${primary.homeMetric.value}${primary.homeMetric.unit || ""}${primary.homeMetric.segments ? "，" + primary.homeMetric.segments.map(s => s.label + s.value).join("，") : ""}` : `${primary.label}，总任务数${inspectionTotal}，${inspectionDescription}，切换业务范围`}>
            <h3><CapabilityIcon glyph={primary.glyph} iconSrc={primary.iconSrc} />{primary.label}</h3>
            {primary.homeMetric?.segments ? <ProjectFaultMetric metric={primary.homeMetric} /> : primary.homeMetric ? <div className="fabric-home-inspection-detail"><div className="fabric-home-inspection-total"><strong>{primary.homeMetric.value}<small>{primary.homeMetric.unit}</small></strong><span>{primary.homeMetric.label}</span></div><div className="fabric-home-inspection-distribution"><img className="fabric-home-reference-bar" src={primary.homeMetric.artwork} alt="" /><ul aria-label={`${primary.label}任务状态`}>{primary.homeMetric.legend.map((label, index) => <li key={label}><i style={{
                              background: ["#24bb8e", "#006dff", "#ffb047", "#fa6064"][index]
                            }} /><span>{label}</span></li>)}</ul></div></div> : <div className="fabric-home-inspection-detail"><div className="fabric-home-inspection-total"><strong><LiveMetricValue value={inspectionTotal} minDigits={2} /></strong><span>总任务数</span></div><div className="fabric-home-inspection-distribution"><div className="fabric-home-inspection-track"><div className="fabric-home-inspection-bar" role="img" aria-label={`任务分布：${inspectionDescription}`}>{inspectionStates.filter(status => status.value > 0).map(status => <span key={status.id} className={status.id} title={`${status.label} ${status.value}`} style={{
                              flex: status.value
                            }} />)}</div></div><ul aria-label={`${primary.label}任务状态`}>{inspectionStates.map(status => <li key={status.id}><i className={status.id} /><span>{status.label}</span><b><LiveMetricValue value={status.value} /></b></li>)}</ul></div></div>}
            <HomeCardBeam duration={6.8} />
          </button></TaskCardFrame>
          {homeCapabilities.slice(1).map((cap, index) => <TaskCardFrame key={cap.id}><Stat id={cap.id} glyph={cap.glyph} iconSrc={cap.iconSrc} title={cap.label} primary={cap.pairMetric ? networkTasks.metrics[cap.id][cap.pairMetric.primary] : networkTasks.metrics[cap.id].processing + networkTasks.metrics[cap.id].verification} secondary={networkTasks.metrics[cap.id][cap.pairMetric?.secondary || "completed"]} note={cap.pairMetric?.note || "未完成 / 已完成"} selected={activeHomeCapabilityId === cap.id} onClick={() => selectHomeCapability(cap.id, {
                    toggle: true
                  })} beamDuration={7.6 + index * .8} /></TaskCardFrame>)}
          </>}
        </div>
        </div></div>
      </section>
      <section className="fabric-home-attention" ref={attentionRef} tabIndex={0} aria-labelledby="fabric-home-attention-heading" onScroll={attentionScroll.onScroll} onKeyDown={attentionScroll.onKeyDown} onTouchStart={attentionScroll.onTouchStart} onTouchMove={attentionScroll.onTouchMove} onPointerDown={attentionScroll.onPointerDown}>
        <div className="fabric-home-attention-header">
        <div className="fabric-home-section-title"><h2 id="fabric-home-attention-heading">待您关注</h2><button ref={moreRef} type="button" className="fabric-home-attention-more" aria-haspopup="dialog" onClick={() => onOpenSkill?.("attention")}>更多</button></div>
        <div className="fabric-home-tabs" role="tablist" aria-label="关注事件状态" style={{
            "--active-tab": activeTab,
            "--attention-tab-count": tabs.length
          }}>
          <span className="fabric-home-tabs-indicator" aria-hidden="true" />
          {tabs.map((tab, index) => <button type="button" key={tab.label} role="tab" id={`fabric-home-tab-${index}`} aria-controls="fabric-home-events" aria-selected={activeTab === index} tabIndex={activeTab === index ? 0 : -1} className={activeTab === index ? "is-active" : ""} onClick={() => selectAttentionTab(index)} onKeyDown={event => navigateHorizontalTabs(event, selectAttentionTab)}>
            {tab.label}<b className={tab.filter || ""}>{tabCount(tab)}</b>{attentionBeam === index && <OrangePurpleBeam className="fabric-home-tab-beam" duration={4.8} strength={.84} />}
          </button>)}
        </div>
        </div>
        <div className="fabric-home-events" id="fabric-home-events" ref={eventsRef} role="tabpanel" aria-labelledby={`fabric-home-tab-${activeTab}`}>
          {!filtered.length && <div className="cockpit-empty-state">{config.designReference ? "暂无数据" : "当前范围内暂无待关注事件"}</div>}
          {filtered.map(event => <button className={`fabric-home-event${event.status === "manual" ? " is-priority" : ""}${focusedEventId === event.id ? " is-map-focused" : ""}`} type="button" key={event.id} data-event-id={event.id} data-task-id={event.taskIds?.[0] || event.id} data-center-id={event.centerId || "all"} data-event-status={event.status} onMouseEnter={() => onFocusEvent?.(event)} onMouseLeave={() => onBlurEvent?.(event)} onFocus={() => onFocusEvent?.(event)} onBlur={() => onBlurEvent?.(event)} onClick={() => openAttentionEvent(event)}>
            <AttentionEventHeading event={event} isDark={isDark} />
            <p className="fabric-home-event-body">{event.location && <><span className="fabric-home-location"><img src={`${isDark ? assetRoot : lightAssetRoot}pin.svg`} alt="" />{event.location}</span>{"  "}</>}{typeof event.cardDescription === "string" && event.cardDescription.trim() ? event.cardDescription : event.detail}</p>
          </button>)}
        </div>
      </section>
    </div>
    <ChatComposer onOpen={onOpenAgent} />
    {attentionDrawerOpen && experienceRoute.view === 'home' && <AttentionEventsDrawer events={events} tabs={tabs} initialTab={activeTab} onClose={onCloseAttentionDrawer} returnFocusRef={moreRef} onOpen={event => {
      onCloseAttentionDrawer();
      openAttentionEvent(event, moreRef.current);
    }} />}
    <Modal title={selectedAttentionEvent?.title || "关注事件"} open={!!selectedAttentionEvent && experienceRoute.view === 'home'} onCancel={closeAttentionEvent} afterClose={() => {
      summaryReturnFocus.current?.focus({
        preventScroll: true
      });
      summaryReturnFocus.current = null;
    }} footer={null} width={560}>
      {selectedAttentionEvent && <div className="adn-home-event-detail"><p>{selectedAttentionEvent.detail}</p><dl><div><dt>关联对象</dt><dd>{selectedAttentionEvent.location}</dd></div><div><dt>事件状态</dt><dd>{eventStates[selectedAttentionEvent.status].label}</dd></div></dl><h3>关联任务（{selectedAttentionEvent.taskIds.length}）</h3>{selectedAttentionEvent.taskIds.length ? <div className="adn-home-related-tasks">{selectedAttentionEvent.taskIds.map(id => {
            const task = taskLedger.find(t => t.id === id);
            return <Button type="link" key={id} disabled={!task} onClick={() => {
              closeAttentionEvent();
              openNetworkTask(id);
            }}>{task?.title || "关联任务已不可用"}</Button>;
          })}</div> : <p>暂无关联任务</p>}</div>}
    </Modal>
  </div>;
}
function TaskCardFrame({
  primary = false,
  children
}) {
  return <div className={"fabric-home-card-frame" + (primary ? " is-primary" : "")}>{children}</div>;
}
function CapabilityIcon({
  glyph,
  iconSrc
}) {
  const {
    isDark
  } = useApp();
  if (iconSrc) return <img src={iconSrc} alt="" />;
  return !isDark && glyph === 'fault' ? <NativeIcon src={lightAssetRoot + 'fault.svg'} tone="capability" /> : <img src={`${assetRoot}${glyph}.svg`} alt="" />;
}
function AttentionEventHeading({event,isDark}) {
  const state=eventStates[event.status];
  const asset=isDark?state.dark:state.light;
  const source=asset&&(!asset.startsWith('./')?'./assets/uploads/'+asset:asset);
  return <div className="fabric-home-event-head" style={{'--event-status-color':'var(--'+state.tone+')'}}>
    {!source?<Icon name="circle-x" size="1rem" className="fabric-home-event-state-glyph"/>
      :<NativeIcon src={source} tone="event-status"/>}
    <b title={event.title}>{event.title}</b>
    {event.badgeLabel&&<span className="fabric-home-event-review-state">{event.badgeLabel}</span>}
  </div>;
}
function NativeIcon({
  src,
  tone
}) {
  return <span className={'fabric-home-native-icon ' + tone} style={{
    '--home-icon-source': `url("${src}")`
  }} aria-hidden="true" />;
}
function HomeCardBeam({
  duration
}) {
  return <OrangePurpleBeam className="fabric-home-border-beam" duration={duration + 1.8} />;
}

// Formatting only: keep the approved summary byte-for-byte, with no HTML input.
function summaryParts(text, highlights = []) {
  const parts = [];
  let cursor = 0;
  while (cursor < text.length) {
    const match = highlights.map(rule => ({
      ...rule,
      index: text.indexOf(rule.text, cursor)
    })).filter(rule => rule.index >= 0).sort((a, b) => a.index - b.index || b.text.length - a.text.length)[0];
    if (!match) {
      parts.push({
        text: text.slice(cursor)
      });
      break;
    }
    if (match.index > cursor) parts.push({
      text: text.slice(cursor, match.index)
    });
    parts.push({
      text: text.slice(match.index, match.index + match.text.length),
      tone: match.tone
    });
    cursor = match.index + match.text.length;
  }
  return parts;
}
function SummaryCopy({
  text,
  highlights = []
}) {
  return summaryParts(text, highlights).map((part, index) => part.tone === "gradient" ? <span key={index} className="fabric-home-summary-sheen">{part.text.split(/(\d+)/).map((run, key) => /^\d+$/.test(run) ? <b key={key}>{run}</b> : run)}</span> : part.tone === "strong" ? <b key={index}>{part.text}</b> : part.text);
}
function ProjectFaultMetric({
  metric
}) {
  const [activeStatus, setActiveStatus] = useState(null);
  const description = metric.segments.map(status => `${status.label}${status.value}`).join("，");
  const clear = id => setActiveStatus(current => current === id ? null : current);
  return <div className="fabric-home-fault-detail"><div className="fabric-home-fault-total"><strong>{metric.value}</strong><span>{metric.label}</span></div><div className={"fabric-home-fault-distribution" + (activeStatus ? " has-active-status" : "")} onMouseLeave={() => setActiveStatus(null)}><div className="fabric-home-fault-track"><div className="fabric-home-fault-bar" role="img" aria-label={`故障处置状态分布：${description}`}>{metric.segments.filter(status => status.value > 0).map(status => <span key={status.id} data-fault-status={status.id} className={status.id + (activeStatus === status.id ? " is-active" : "")} title={`${status.label} ${status.value}`} style={{
            flex: status.value,
            backgroundColor: `var(--home-status-${status.id})`
          }} onMouseEnter={() => setActiveStatus(status.id)} onMouseLeave={() => clear(status.id)} />)}</div></div><ul aria-label="故障处置状态统计">{metric.segments.map(status => <li key={status.id} data-fault-status={status.id} className={activeStatus === status.id ? "is-active" : undefined} onMouseEnter={() => setActiveStatus(status.id)} onMouseLeave={() => clear(status.id)}><i style={{
            background: `var(--home-status-${status.id})`
          }} aria-hidden="true" /><span>{status.label}</span><b>{status.value}</b></li>)}</ul></div></div>;
}
function CompactStat({
  cap,
  stats,
  ...props
}) {
  // Existing explicit fields keep their meaning; an unconfigured compact card
  // uses the reference's running/total pair, never unfinished/completed guesses.
  const snapshot = !cap.pairMetric && cap.homeMetric;
  const pair = cap.pairMetric || {
    primary: "analyzing",
    secondary: "total",
    note: "进行中 / 总任务"
  };
  return <Stat {...props} id={cap.id} glyph={cap.glyph} iconSrc={cap.iconSrc} title={cap.label} compact primary={snapshot ? snapshot.value : stats[pair.primary]} secondary={snapshot ? undefined : stats[pair.secondary]} unit={snapshot?.unit} note={snapshot ? snapshot.label : pair.note} />;
}
function Stat({
  id,
  glyph,
  iconSrc,
  title,
  primary,
  secondary,
  unit,
  note,
  alert,
  selected,
  onClick,
  beamDuration,
  compact = false
}) {
  const paired = secondary !== undefined;
  const vertical = (paired ? `${primary}/${secondary}` : `${primary}${unit || ""}`).length > 8;
  return <button type="button" id={`fabric-home-metric-${id}`} className={`fabric-home-stat${compact ? " is-compact" : ""}${vertical ? " is-vertical" : ""}${selected ? " is-selected" : ""}`} onClick={onClick} aria-pressed={!!selected} aria-label={`${title}，${note}，${primary}${paired ? " / " + secondary : unit || ""}，切换业务范围`}>
    <h3 title={title}><CapabilityIcon glyph={glyph} iconSrc={iconSrc} />{title}</h3>
    <div className="fabric-home-stat-detail"><strong><span className={alert ? "is-alert" : ""}><LiveMetricValue value={primary} /></span>{paired ? <><i>/</i><LiveMetricValue value={secondary} /></> : unit && <small>{unit}</small>}</strong><p>{note}{alert && <Tooltip trigger={['hover', 'focus']} title="告警数量 / 合规数量"><img src={`${assetRoot}info.svg`} alt="告警数量 / 合规数量" tabIndex={0} /></Tooltip>}</p></div>
    <HomeCardBeam duration={beamDuration} />
  </button>;
}

// Animate task changes in the list's own coordinates, never the sidebar's moving frame.
function useAttentionEventMotion({
  listRef,
  scrollRef,
  events,
  activeTab,
  metricsCollapsed
}) {
  const motion = useRef({
    snapshot: null,
    quietUntil: 0,
    animations: new Set()
  });
  const sequence = JSON.stringify(events.map(event => event.id));
  const cancelMotion = () => {
    for (const animation of motion.current.animations) animation.cancel();
    motion.current.animations.clear();
  };
  useEffect(() => {
    const list = listRef.current,
      scroller = scrollRef.current;
    if (!list || !scroller) return;
    const markReading = () => {
      motion.current.quietUntil = performance.now() + 300;
      cancelMotion();
    };
    const markKey = event => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) markReading();
    };
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onPreference = () => {
      if (preference.matches) cancelMotion();
    };
    scroller.addEventListener("scroll", markReading, {
      passive: true
    });
    scroller.addEventListener("wheel", markReading, {
      passive: true
    });
    scroller.addEventListener("touchstart", markReading, {
      passive: true
    });
    scroller.addEventListener("keydown", markKey);
    preference.addEventListener("change", onPreference);
    return () => {
      scroller.removeEventListener("scroll", markReading);
      scroller.removeEventListener("wheel", markReading);
      scroller.removeEventListener("touchstart", markReading);
      scroller.removeEventListener("keydown", markKey);
      preference.removeEventListener("change", onPreference);
      cancelMotion();
    };
  }, [listRef, scrollRef]);
  useLayoutEffect(() => {
    const list = listRef.current,
      scroller = scrollRef.current;
    if (!list || !scroller) return;
    const current = motion.current,
      previous = current.snapshot,
      now = performance.now();
    const nodes = Array.from(list.children).filter(node => node.dataset.taskId);
    const scrollTop = scroller.scrollTop - list.offsetTop,
      height = scroller.clientHeight;
    const positions = new Map(nodes.map(node => [node.dataset.taskId, {
      top: node.offsetTop,
      height: node.offsetHeight
    }]));
    current.snapshot = {
      sequence,
      activeTab,
      metricsCollapsed,
      positions,
      scrollTop,
      width: list.clientWidth,
      height
    };
    cancelMotion();
    if (!previous) return;
    if (previous.activeTab !== activeTab || previous.metricsCollapsed !== metricsCollapsed) {
      current.quietUntil = now + 650;
      return;
    }
    if (previous.sequence === sequence || now < current.quietUntil || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // No large compensation after reading scrolls, viewport changes or multi-row reorderings.
    if (Math.abs(previous.scrollTop - scrollTop) > 1 || previous.width !== list.clientWidth) return;
    const visible = (position, scrollTop, height) => position.top + position.height > scrollTop && position.top < scrollTop + height;
    const animate = (node, keyframes, duration) => {
      if (typeof node.animate !== "function") return;
      const animation = node.animate(keyframes, {
        duration,
        easing: "cubic-bezier(.2,.6,.3,1)",
        fill: "none"
      });
      current.animations.add(animation);
      animation.onfinish = () => current.animations.delete(animation);
      animation.oncancel = () => current.animations.delete(animation);
    };
    for (const node of nodes) {
      const position = positions.get(node.dataset.taskId),
        before = previous.positions.get(node.dataset.taskId);
      if (!visible(position, scrollTop, height)) continue;
      if (!before) {
        animate(node, [{
          opacity: 0,
          transform: "translateY(2px)"
        }, {
          opacity: 1,
          transform: "translateY(0)"
        }], 300);
        continue;
      }
      const distance = before.top - position.top;
      const removedAbove = distance>0 && [...previous.positions].some(([id,pos])=>!positions.has(id)&&pos.top<before.top);
      const singleShift = removedAbove && distance<=before.height+24;
      if (Math.abs(distance) < 1 || (!singleShift && (Math.abs(distance) > Math.min(180, height * .5) || !visible(before, previous.scrollTop, previous.height)))) continue;
      animate(node, [{
        transform: `translateY(${distance}px)`
      }, {
        transform: "translateY(0)"
      }], singleShift ? 360 : 220);
    }
  }, [sequence, activeTab, metricsCollapsed, listRef, scrollRef]);
}
