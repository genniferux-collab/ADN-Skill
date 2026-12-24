import { createContext, useContext, useState, useMemo, useEffect, useCallback, useRef, memo } from 'react';
import config from './business-config.js';
import { deriveSnapshot, deriveHomeSnapshot, assertTaskLedger, assertAttentionLedger, homeCapabilityIds, executionStateFor } from './model.js';
import { resolveHomeScope } from './home-scope.js';
import { adapters } from './adapters.js';
import { allowsExamplePlayback } from './author-demo.js';
import { startDemoExecution, nextExecutionTick, advanceDemoExecutions, demoExecutionLedgers } from './demo-execution.js';
import { initialRoute } from './event-experience.js';
import { businessShortcuts, sameDraftSeed } from './command-experience.js';
const Context = createContext(null);
export const useApp = () => useContext(Context);
const PromptContext = createContext(null),
  PromptActions = createContext(null);
export const usePrompt = () => useContext(PromptContext);
export const usePromptActions = () => useContext(PromptActions);
const fixedTime = config.runtime.now ? Date.parse(config.runtime.now) : null;
export function AppProvider({
  children
}) {
  const [promptText, setPromptText] = useState('');
  const draft = useMemo(() => ({
    promptText,
    setPromptText
  }), [promptText]);
  // Draft changes notify only the two composers; map, charts and task lists stay idle.
  return <PromptActions.Provider value={setPromptText}><PromptContext.Provider value={draft}><BusinessProvider>{children}</BusinessProvider></PromptContext.Provider></PromptActions.Provider>;
}
const BusinessProvider = memo(function BusinessProvider({
  children
}) {
  const setPromptText = usePromptActions();
  const [baseTasks, setTasks] = useState(config.tasks),
    [period, setPeriod] = useState(config.defaultPeriod),
    [clock, setClock] = useState(() => fixedTime ?? Date.now());
  const [baseEvents, setAttentionEvents] = useState(config.attentionEvents);
  const [demoExecutions, setDemoExecutions] = useState({});
  const includeExampleReplays = config.experience?.mode !== 'home' && allowsExamplePlayback(config, adapters);
  const {
    tasks,
    events: attentionEvents
  } = useMemo(() => includeExampleReplays ? demoExecutionLedgers(config, baseTasks, baseEvents, demoExecutions) : {
    tasks: baseTasks,
    events: baseEvents
  }, [baseTasks, baseEvents, demoExecutions, includeExampleReplays]);
  useEffect(() => {
    if (!includeExampleReplays) return;
    const due = nextExecutionTick(demoExecutions);
    if (!Number.isFinite(due)) return;
    let timer;
    function onTick() {
      if (!allowsExamplePlayback(config, adapters)) return;
      const now = performance.now();
      // A browser timer can fire before a fractional deadline. Keep ownership of its next wakeup.
      if (now < due) {
        timer = setTimeout(onTick, Math.ceil(due - now));
        return;
      }
      setDemoExecutions(current => advanceDemoExecutions(current, config.exampleEventDetails, now));
    }
    timer = setTimeout(onTick, Math.max(0, Math.ceil(due - performance.now())));
    return () => clearTimeout(timer);
  }, [demoExecutions, includeExampleReplays]);
  const [activeHomeCapabilityId, setActiveHomeCapabilityId] = useState(null);
  const [experienceRoute, setExperienceRoute] = useState(() => initialRoute(config));
  const [commandDrafts, setCommandDrafts] = useState({}),
    [requestReceipts, setRequestReceipts] = useState({}),
    [luiRequests, setLuiRequests] = useState([]);
  const [newConversationSequence, setNewConversationSequence] = useState(0);
  const [luiOpenRequest, setLuiOpenRequest] = useState(0);
  const [inlineGuideRoute, setInlineGuideRoute] = useState(null);
  const commandDraftsRef = useRef(commandDrafts),
    sentCommandDrafts = useRef(new Set());
  commandDraftsRef.current = commandDrafts;
  const selectHomeCapability = useCallback((id, {
    toggle = false
  } = {}) => {
    if (id === null || homeCapabilityIds(config).includes(id)) setActiveHomeCapabilityId(current => toggle && current === id ? null : id);
  }, []);
  const [isDark, setIsDark] = useState(config.appearance?.theme === 'dark'),
    [luiOpen, setLuiOpen] = useState(false),
    [luiInstantOpen, setLuiInstantOpen] = useState(false),
    [selectedTaskId, setSelectedTaskId] = useState(null),
    [submission, setSubmission] = useState(null),
    [submitting, setSubmitting] = useState(false),
    [submitError, setSubmitError] = useState(''),
    [toastText, setToastText] = useState(''),
    [toastVersion, setToastVersion] = useState(0);
  const timer = useRef(null),
    requestLock = useRef(false),
    requestSequence = useRef(0),
    draftSequence = useRef(0),
    refreshSequence = useRef(0),
    lastComposerFocus = useRef(null);
  const eventReturnFocus = useRef(null);
  const routeRef = useRef(experienceRoute),
    reloadTasksRef = useRef(null);
  routeRef.current = experienceRoute;
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (fixedTime !== null) return;
    const tick = setInterval(() => setClock(current => Math.max(current, Date.now())), 30000);
    return () => clearInterval(tick);
  }, []);
  useEffect(() => {
    for (const [key, value] of Object.entries(config.appearance?.tokens || {})) document.documentElement.style.setProperty(key, value);
  }, []);
  const toast = useCallback(text => {
    clearTimeout(timer.current);
    setToastText(text);
    setToastVersion(n => n + 1);
    timer.current = setTimeout(() => setToastText(''), 3200);
  }, []);
  const networkTasks = useMemo(() => deriveSnapshot(config, tasks, period, clock, attentionEvents), [tasks, period, clock, attentionEvents]);
  const homeCardTasks = useMemo(() => deriveHomeSnapshot(config, tasks, period, clock, attentionEvents, includeExampleReplays), [tasks, period, clock, attentionEvents, includeExampleReplays]);
  const homeViewConfig = useMemo(() => resolveHomeScope(config, activeHomeCapabilityId ? [activeHomeCapabilityId] : homeCapabilityIds(config)), [activeHomeCapabilityId]);
  const homeTasks = useMemo(() => deriveHomeSnapshot(homeViewConfig, tasks, period, clock, attentionEvents, includeExampleReplays), [homeViewConfig, tasks, period, clock, attentionEvents, includeExampleReplays]);
  const openAgentHome = useCallback(() => {
    lastComposerFocus.current = document.activeElement;
    setExperienceRoute(current => ({
      ...current,
      view: 'home'
    }));
    setSubmission(null);
    setSubmitError('');
    setLuiInstantOpen(false);
    setLuiOpen(true);
  }, []);
  const revealAgent = useCallback(() => {
    const route = routeRef.current;
    if (route.view !== 'home') {
      setLuiOpenRequest(value => value + 1);
    } else if (!luiOpen) {
      openAgentHome();
    }
  }, [luiOpen, openAgentHome]);
  const startNewConversation = useCallback(() => {
    lastComposerFocus.current = document.activeElement;
    setPromptText('');
    setNewConversationSequence(value => value + 1);
    setSubmission(null);
    setSubmitError('');
    const route = routeRef.current;
    const fromDetail = route.view !== 'home';
    if (fromDetail) {
      if (config.experience?.mode === 'detail') {
        setInlineGuideRoute(route);
        setLuiOpenRequest(value => value + 1);
        return;
      }
      setExperienceRoute(current => ({
        ...current,
        view: 'home'
      }));
      setSelectedTaskId(null);
    }
    setInlineGuideRoute(null);
    setLuiInstantOpen(fromDetail);
    setLuiOpen(true);
    requestAnimationFrame(() => document.getElementById('prompt')?.focus({
      preventScroll: true
    }));
  }, []);
  const goCockpit = useCallback(() => {
    const returning = routeRef.current.view !== 'home',
      entry = eventReturnFocus.current;
    setExperienceRoute(current => ({
      ...current,
      view: 'home'
    }));
    setLuiInstantOpen(false);
    setLuiOpen(false);
    setSelectedTaskId(null);
    setSubmission(null);
    eventReturnFocus.current = null;
    requestAnimationFrame(() => {
      const origin = entry?.element?.isConnected ? entry.element : entry?.eventId ? Array.from(document.querySelectorAll('[data-event-id]')).find(element => element.dataset.eventId === entry.eventId) : lastComposerFocus.current;
      if (origin?.isConnected && !origin.closest?.('[inert]')) origin.focus({
        preventScroll: true
      });else document.querySelector?.('.fabric-home-composer-entry')?.focus({
        preventScroll: true
      });
    });
    if (returning && (adapters.loadTasks || adapters.loadAttentionEvents)) reloadTasksRef.current?.();
  }, []);
  const openEvent = useCallback((id, returnFocus = document.activeElement) => {
    const event = attentionEvents?.find(item => item.id === id);
    if (config.experience?.mode === 'home' || !event) return false;
    if (routeRef.current.view === 'home' && includeExampleReplays && allowsExamplePlayback(config, adapters)) {
      const detail = config.exampleEventDetails?.[id];
      if (detail?.demoExecution === true) {
        const task = tasks.find(item => item.id === detail.executionResult?.taskId);
        if ((event.status === 'processing' || event.status === 'manual') && task && ['running', 'review'].includes(executionStateFor(config, task.status))) {
          const now = performance.now(),
            stamp = fixedTime ?? Date.now();
          if (fixedTime === null) setClock(current => Math.max(current, stamp));
          setDemoExecutions(current => startDemoExecution(current, detail, event, task, stamp, now));
        }
      }
    }
    eventReturnFocus.current = {
      element: returnFocus,
      eventId: id
    };
    setLuiOpen(false);
    setSelectedTaskId(null);
    setExperienceRoute({
      view: 'event',
      eventId: id,
      entry: 'attention'
    });
    return true;
  }, [attentionEvents, tasks, includeExampleReplays]);
  const openCommandDraft = useCallback((commandId, seed = {}) => {
    if (config.experience?.mode === 'home') return false;
    const command = businessShortcuts(config).find(item => item.id === commandId);
    if (!command) return false;
    const next = {
      ...seed,
      text: seed.text?.trim() && !seed.text.trimStart().startsWith('/') ? seed.text : command.prompt,
      files: seed.files || [],
      command: seed.command?.id === commandId ? seed.command : command,
      commandId
    };
    if (routeRef.current.view === 'home') eventReturnFocus.current = {
      element: document.activeElement
    };
    const drafts = commandDraftsRef.current,
      existing = Object.entries(drafts).find(([id, draft]) => !sentCommandDrafts.current.has(id) && sameDraftSeed(draft, next));
    let draftId = existing?.[0] || commandId;
    while (!existing && Object.hasOwn(drafts, draftId)) draftId = `${commandId}:${++draftSequence.current}`;
    if (!existing) {
      const previous = Object.entries(drafts).filter(([id, draft]) => draft.commandId === commandId && !sentCommandDrafts.current.has(id)).at(-1);
      const updated = {
        ...drafts,
        [draftId]: {
          ...next,
          draftId,
          previousDraftId: previous?.[0]
        }
      };
      commandDraftsRef.current = updated;
      setCommandDrafts(updated);
    }
    setLuiOpen(false);
    setSelectedTaskId(null);
    setSubmitError('');
    setExperienceRoute({
      view: 'command',
      commandId,
      draftId
    });
    return true;
  }, []);
  const resumeCommandDraft = useCallback(draftId => {
    const seed = commandDraftsRef.current[draftId];
    if (!seed) return false;
    setLuiOpen(false);
    setSelectedTaskId(null);
    setSubmitError('');
    setExperienceRoute({
      view: 'command',
      commandId: seed.commandId,
      draftId
    });
    return true;
  }, []);
  const openNetworkTask = useCallback(async id => {
    const task = luiRequests.find(t => t.id === id) || tasks.find(t => t.id === id);
    if (!task) return;
    try {
      if (adapters.onOpenTask && (await adapters.onOpenTask(task))) return;
    } catch {
      toast('打开业务任务失败，已保留当前任务摘要。');
    }
    if (config.experience?.mode !== 'home' && (task.type === 'user-request' || Object.hasOwn(requestReceipts, task.id))) {
      if (routeRef.current.view === 'home') eventReturnFocus.current = {
        element: document.activeElement
      };
      setLuiOpen(false);
      setSelectedTaskId(null);
      setExperienceRoute({
        view: 'request',
        taskId: task.id
      });
      return;
    }
    setSelectedTaskId(id);
  }, [luiRequests, tasks, requestReceipts, toast]);
  const submitPrompt = async (text, {
    commandId = null,
    templateId = null,
    parameters,
    attachments = [],
    clearDraft = true
  } = {}) => {
    if (!text.trim() || requestLock.current) return false;
    requestLock.current = true;
    setSubmitting(true);
    setSubmitError('');
    const origin = document.activeElement;
    const sourceRoute = routeRef.current;
    const command = config.commands.find(c => c.id === commandId),
      now = fixedTime ?? Date.now(),
      id = `request-${Date.now()}-${++requestSequence.current}`;
    const task = {
      id,
      category: command?.capabilityId || config.capabilities[0].id,
      objectId: null,
      title: text.trim().slice(0, 64),
      eventTitle: text.trim().slice(0, 64),
      detail: '请求已记录，等待业务系统接管。',
      type: 'user-request',
      typeLabel: command?.label || '用户请求',
      scope: config.labels.allObjects,
      status: 'queued',
      progress: 0,
      phase: '等待业务系统接管',
      prompt: text.trim(),
      updatedAt: now,
      result: null
    };
    try {
      let next = task;
      if (adapters.onSubmit) {
        const receipt = (await adapters.onSubmit({
          prompt: task.prompt,
          commandId,
          templateId,
          parameters,
          attachments,
          task
        }))?.task;
        if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt) || !Object.keys(receipt).some(key => Object.hasOwn(task, key))) {
          throw new Error('业务系统未返回有效的任务回执。');
        }
        next = {
          ...task,
          ...receipt
        };
      }
      assertTaskLedger(config, [next]);
      if (!Number.isFinite(new Date(next.updatedAt).getTime())) throw new Error('任务回执的更新时间无效。');
      // A load started before this write may still return a snapshot from before the submission.
      refreshSequence.current++;
      // Prompt submissions belong to LUI history, not cockpit task/event ledgers unless a backend adapter returns a cockpit task.
      setLuiRequests(current => [next, ...current.filter(item => item.id !== next.id)]);
      if (adapters.onSubmit) {
        setTasks(current => {
          const existing = current.find(item => item.id === next.id);
          if (existing?.updatedAt > next.updatedAt) return current;
          return [next, ...current.filter(item => item.id !== next.id)];
        });
      }
      if (fixedTime === null) setClock(current => Math.max(current, Date.now(), next.updatedAt));
      setSubmission({
        task: next,
        integrated: !!adapters.onSubmit
      });
      setRequestReceipts(current => ({
        ...current,
        [next.id]: {
          integrated: !!adapters.onSubmit,
          commandId,
          templateId,
          parameters,
          attachments: attachments.map(file => ({
            name: file.name,
            size: file.size,
            type: file.type
          }))
        }
      }));
      if (sourceRoute.view === 'command') sentCommandDrafts.current.add(sourceRoute.draftId || sourceRoute.commandId);
      if (config.experience?.mode !== 'home') {
        if (routeRef.current.view === 'home') eventReturnFocus.current = {
          element: origin
        };
        setLuiOpen(false);
        setSelectedTaskId(null);
        setExperienceRoute({
          view: 'request',
          taskId: next.id
        });
      }
      if (clearDraft) setPromptText('');
      toast(adapters.onSubmit ? '业务请求已提交' : '请求已记录，等待业务系统接管');
      return true;
    } catch (error) {
      setSubmitError(error?.message || '提交失败，请重试。');
      toast('提交失败，草稿和附件已保留。');
      return false;
    } finally {
      setSubmitting(false);
      requestLock.current = false;
    }
  };
  const reloadTasks = async () => {
    if (!adapters.loadTasks && !adapters.loadAttentionEvents) {
      toast('当前为固定业务快照；接入任务和事件数据源后可刷新。');
      return;
    }
    const seq = ++refreshSequence.current;
    try {
      const [next, nextEvents] = await Promise.all([adapters.loadTasks ? adapters.loadTasks() : tasks, adapters.loadAttentionEvents ? adapters.loadAttentionEvents() : attentionEvents]);
      if (seq !== refreshSequence.current) return;
      assertTaskLedger(config, next);
      if (adapters.loadAttentionEvents || nextEvents !== undefined) assertAttentionLedger(config, nextEvents, next);
      setTasks(next);
      setAttentionEvents(nextEvents);
      if (fixedTime === null) setClock(current => Math.max(current, Date.now()));
      toast('业务快照已更新');
    } catch {
      if (seq === refreshSequence.current) toast('数据刷新失败，保留上一次快照。');
    }
  };
  reloadTasksRef.current = reloadTasks;
  const value = {
    config,
    demoExecutions: includeExampleReplays ? demoExecutions : undefined,
    experienceRoute,
    experienceMode: config.experience?.mode || 'linked',
    openEvent,
    openCommandDraft,
    resumeCommandDraft,
    commandDrafts,
    requestReceipts,
    luiRequests,
    homeViewConfig,
    homeCardTasks,
    activeHomeCapabilityId,
    selectHomeCapability,
    tasks,
    setTasks,
    attentionEvents,
    setAttentionEvents,
    clock,
    period,
    setPeriod,
    networkTasks,
    homeTasks,
    isDark,
    toggleDark: () => setIsDark(v => !v),
    luiOpen,
    luiInstantOpen,
    setLuiOpen,
    openAgentHome,
    revealAgent,
    luiOpenRequest,
    inlineGuideRoute,
    startNewConversation,
    newConversationSequence,
    goCockpit,
    toggleAgent: () => luiOpen || experienceRoute.view !== 'home' ? goCockpit() : openAgentHome(),
    openNetworkTask,
    selectedTaskId,
    setSelectedTaskId,
    submission,
    submitting,
    submitError,
    submitPrompt,
    reloadTasks,
    toast,
    toastText,
    toastVersion,
    taskEntry: null,
    agentActive: luiOpen || experienceRoute.view !== 'home',
    luiView: experienceRoute.view,
    locate: () => {},
    focusLuiArtifact: () => {}
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
});
