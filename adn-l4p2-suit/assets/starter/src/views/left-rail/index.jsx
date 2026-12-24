import config from "../../business-config.js";
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context.jsx';
import { isTargetLui } from '../../lib/preview-search.js';
import { navigationIcons } from './navigation-icons.js';
import './index.css';
const icon = name => './assets/uploads/navigation/linear/' + name + '.svg';
const navigationIcon = (name, dark) => navigationIcons[name][dark ? 'dark' : 'light'];
export default function LeftRail() {
  const {
    revealAgent,
    startNewConversation,
    goCockpit,
    openEvent,
    openNetworkTask,
    tasks,
    luiRequests,
    requestReceipts,
    attentionEvents,
    toast,
    experienceRoute,
    isDark
  } = useApp();
  // 展开只由点击触发；不要把 hover 绑定到此状态，以免经过导航时打断当前任务。
  const [expanded, setExpanded] = useState(false);
  const root = useRef(null),
    trigger = useRef(null);
  const targetLui = isTargetLui();
  const inSession = ['event', 'command', 'request'].includes(experienceRoute.view);
  const close = () => setExpanded(false);
  useEffect(() => {
    const outside = e => {
      if (!root.current?.contains(e.target)) close();
    };
    const escape = e => {
      if (e.key === 'Escape' && expanded) {
        close();
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [expanded]);
  const showReport = () => toast('请先打开业务任务，查看已有结果。');
  const navigate = action => {
    action();
    close();
  };
  const seenRequests = new Set();
  const requestItems = [...(luiRequests || []), ...(tasks || []).filter(item => item.type === 'user-request' || Object.hasOwn(requestReceipts || {}, item.id))]
    .filter(item => {
      if (seenRequests.has(item.id)) return false;
      seenRequests.add(item.id);
      return true;
    })
    .map(item => ({
      id: item.id,
      kind: 'request',
      title: item.title || item.prompt || '新对话'
    }));
  const eventItems = (attentionEvents || []).map(item => ({
    id: item.id,
    kind: 'event',
    title: item.title
  }));
  const historyItems = [...requestItems, ...eventItems].slice(0, 8);
  const items = targetLui ? [{
    icon: 'home',
    label: '首页',
    aria: '健康看板',
    active: experienceRoute.view === 'home',
    action: goCockpit
  }, {
    icon: 'chat',
    label: '新建对话',
    aria: '新建对话',
    action: startNewConversation
  }, {
    icon: 'resource',
    label: config.labels.resource,
    aria: '查看' + config.labels.resource,
    action: () => toast(config.labels.resource + '入口尚未接入业务系统。')
  }, {
    icon: 'management',
    label: '运维管理',
    aria: '运维管理',
    action: () => toast('运维管理入口尚未接入业务系统。')
  }, {
    icon: 'task',
    label: config.labels.report || '任务报告',
    aria: '查看' + (config.labels.report || '任务报告'),
    action: showReport
  }, {
    icon: 'history',
    label: '历史记录',
    aria: '历史记录',
    active: inSession,
    action: () => setExpanded(true)
  }] : [{
    icon: 'home',
    label: '首页',
    aria: '健康看板',
    active: experienceRoute.view === 'home' || inSession,
    action: goCockpit
  }, {
    icon: 'resource',
    label: config.labels.resource,
    aria: '查看' + config.labels.resource,
    action: () => toast(config.labels.resource + '入口尚未接入业务系统。')
  }, {
    icon: 'management',
    label: '运维管理',
    aria: '运维管理',
    action: () => toast('运维管理入口尚未接入业务系统。')
  }, {
    icon: 'task',
    label: config.labels.report || '任务报告',
    aria: '查看' + (config.labels.report || '任务报告'),
    action: showReport
  }];
  return <aside ref={root} className={'rail shell-rail floating-navigation' + (expanded ? ' is-expanded' : '')} aria-label="主导航">
    <button className="shell-assistant-button" aria-label={`智能体 ${config.agent.welcomeName}`} title={`智能体 ${config.agent.welcomeName}`} onClick={() => navigate(revealAgent)}><img src={icon('assistant')} width="24" height="24" alt="" /><span className="floating-nav-label floating-nav-title">{config.agent.title}</span></button>
    <nav className="shell-rail-items" aria-label="功能导航">{items.map(item => <button key={item.icon} className={'shell-rail-item' + (item.active ? ' active' : '')} id={item.icon === 'chat' ? 'agentNav' : undefined} data-navigation={item.icon} aria-label={item.aria} title={!expanded ? item.label : undefined} aria-current={item.active ? 'page' : undefined} aria-expanded={item.icon === 'resource' || item.icon === 'history' ? expanded : undefined} onClick={() => {
        if ((item.icon === 'resource' || item.icon === 'history') && !expanded) {
          setExpanded(true);
        } else if (item.icon === 'history') {
          setExpanded(true);
        } else navigate(item.action);
      }}><span className="shell-linear-icon" aria-hidden="true" style={{
          "--navigation-icon": `url("${navigationIcon(item.icon, isDark)}")`
        }} /><span className="floating-nav-label">{item.label}</span></button>)}</nav>
    {targetLui && expanded && historyItems.length > 0 && <div className="floating-nav-history" role="list" aria-label="历史会话记录">{historyItems.map(item => {
      const current = item.kind === 'request' ? experienceRoute.view === 'request' && experienceRoute.taskId === item.id : experienceRoute.view === 'event' && experienceRoute.eventId === item.id;
      const openItem = item.kind === 'request' ? () => openNetworkTask(item.id) : () => openEvent(item.id);
      return <button key={`${item.kind}-${item.id}`} type="button" role="listitem" className={'floating-nav-history-item' + (current ? ' is-current' : '')} title={item.title} onClick={() => navigate(openItem)}>{item.title}</button>;
    })}</div>}
    <button ref={trigger} className="floating-nav-toggle shell-rail-item" type="button" aria-label={expanded ? '收起侧边导航' : '展开侧边导航'} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><span className="shell-linear-icon" aria-hidden="true" style={{
        "--navigation-icon": `url("${icon('collapse')}")`
      }} /><span className="floating-nav-label">收起导航</span></button>
  </aside>;
}
