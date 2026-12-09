import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from './context.jsx';
import { Icon } from '../assets/shared/icon.jsx';
export default function TaskDetail() {
  const {
    selectedTaskId,
    setSelectedTaskId,
    tasks,
    config
  } = useApp();
  const task = tasks.find(t => t.id === selectedTaskId),
    closeRef = useRef(null),
    panel = useRef(null);
  useEffect(() => {
    if (!task) return;
    const origin = document.activeElement;
    closeRef.current?.focus({
      preventScroll: true
    });
    const key = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedTaskId(null);
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      origin?.isConnected && origin.focus({
        preventScroll: true
      });
    };
  }, [selectedTaskId]);
  if (!task) return null;
  return createPortal(<div className="business-detail-overlay" onPointerDown={e => {
    if (e.target === e.currentTarget) setSelectedTaskId(null);
  }}><section className="business-task-detail" ref={panel} role="dialog" aria-modal="true" aria-labelledby="business-task-title"><header><h2 id="business-task-title">{task.title}</h2><button ref={closeRef} type="button" aria-label="关闭任务详情" onClick={() => setSelectedTaskId(null)}><Icon name="x" /></button></header><span className="business-task-phase">{config.statusLabels[task.status] || task.status}</span><p>{task.detail || task.phase}</p><dl><div><dt>执行范围</dt><dd>{task.scope || config.labels.allObjects}</dd></div><div><dt>所属能力</dt><dd>{config.capabilities.find(c => c.id === task.category)?.label}</dd></div><div><dt>执行进度</dt><dd>{task.progress}% · {task.phase}</dd></div><div><dt>更新时间</dt><dd>{new Date(task.updatedAt).toLocaleString('zh-CN', {
              timeZone: config.runtime.timezone || 'Asia/Shanghai'
            })}</dd></div></dl>{task.result && <pre>{JSON.stringify(task.result, null, 2)}</pre>}</section></div>, document.body);
}
