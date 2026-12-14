import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from './icon.jsx';
import config from '../business-config.js';
import { Dropdown, Input, Select, Tabs } from 'antd';
import { templateCatalog, templateValues, templateText, templateComplete } from './command-templates.js';
import './command-templates.css';
function useIntentCaretGlow(region,input,enabled,draft) {
  const measure=useRef(null);

  useLayoutEffect(()=>{
    const surface=region.current;
    if(!enabled||!surface) return;
    const doc=surface.ownerDocument;
    const mirror=doc.createElement("div");
    mirror.setAttribute("aria-hidden","true");
    Object.assign(mirror.style,{position:"fixed",left:"-9999px",top:"0",visibility:"hidden",pointerEvents:"none"});
    doc.body.append(mirror);

    let frame=0;
    let fadeTimer=0;
    let lastValue=input.current?.value??"";
    let typing=false;
    function update() {
      const field=input.current;
      if(!field||doc.activeElement!==field) {
        clearTimeout(fadeTimer);
        typing=false;
        lastValue=field?.value??"";
        delete surface.dataset.caretGlow;
        return;
      }
      if(field.value!==lastValue) {
        lastValue=field.value;
        typing=Boolean(lastValue);
        clearTimeout(fadeTimer);
        if(typing) fadeTimer=setTimeout(()=>{
          typing=false;
          schedule();
        },260);
      }
      const selection=field.selectionDirection==="backward"?field.selectionStart:field.selectionEnd;
      const style=getComputedStyle(field);
      for(const property of ["font","lineHeight","letterSpacing","textIndent","whiteSpace","overflowWrap","wordBreak","tabSize","direction","textAlign"]) {
        mirror.style[property]=style[property];
      }
      mirror.style.width=field.clientWidth+"px";
      // The last zero-width character preserves an empty line after a newline.
      mirror.textContent=field.value+"\u200b";
      const caret=doc.createRange();
      caret.setStart(mirror.firstChild,selection);
      caret.collapse(true);
      const rect=caret.getBoundingClientRect();
      const origin=mirror.getBoundingClientRect();
      const x=field.offsetLeft+rect.left-origin.left-field.scrollLeft;
      const y=field.offsetTop+(rect.top+rect.bottom)/2-origin.top-field.scrollTop;
      const visible=y>=field.offsetTop&&y<=field.offsetTop+field.clientHeight;
      // Keep the fading focus beam at its origin as the typing halo moves.
      if(!field.value){
        surface.style.setProperty("--intent-focus-x",x+"px");
        surface.style.setProperty("--intent-focus-y",y+"px");
      }
      surface.style.setProperty("--intent-caret-x",x+"px");
      surface.style.setProperty("--intent-caret-y",y+"px");
      surface.dataset.caretGlow=visible?(field.value?(typing?"typing":"idle"):"focus"):"hidden";
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(update);
    }
    measure.current=schedule;
    const events=["focusin","focusout","input","scroll"];
    events.forEach(name=>surface.addEventListener(name,schedule,true));
    doc.addEventListener("selectionchange",schedule);
    const observer=new ResizeObserver(schedule);
    const box=surface.querySelector(".ck-composer-box");
    if(box) observer.observe(box);
    schedule();
    return ()=>{
      measure.current=null;
      clearTimeout(fadeTimer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      events.forEach(name=>surface.removeEventListener(name,schedule,true));
      doc.removeEventListener("selectionchange",schedule);
      mirror.remove();
      delete surface.dataset.caretGlow;
      surface.style.removeProperty("--intent-caret-x");
      surface.style.removeProperty("--intent-caret-y");
    };
  },[enabled,region,input]);

  useLayoutEffect(()=>{measure.current?.();},[draft]);
}

export default function Composer({
  inlineCommands = false,
  intentArea = config.intentArea ?? {},
  shortcuts = [],
  initialDraft,
  draftRequest,
  draftText,
  onDraftTextChange,
  active = true,
  compact = false,
  onController,
  onCommandSelect,
  onTextChange,
  getMenuContainer,
  inputId,
  onSubmit,
  onVoice,
  limit = 2000,
  disclaimer = '内容由AI生成，无法确保准确性和完整性，仅供参考。'
}) {
  const target = inlineCommands ? intentArea.target : undefined;
  const showThinking = target?.showDeepThinking ?? intentArea.showDeepThinking ?? inlineCommands;
  const placement = target?.commandPlacement ?? intentArea.commandPlacement ?? (inlineCommands ? 'inline' : 'above');
  const seed = initialDraft || {};
  const [deepThinking, setDeepThinking] = useState(!!seed.deepThinking);
  const [localText, setLocalText] = useState(() => String(seed.text || '').slice(0, limit));
  const text = draftText ?? localText,
    setText = onDraftTextChange ?? setLocalText;
  const [files, setFiles] = useState(() => seed.files || []),
    [dismiss, setDismiss] = useState(false),
    [selected, setSelected] = useState(0),
    [notice, setNotice] = useState(''),
    [recording, setRecording] = useState(false);
  const input = useRef(null),
    file = useRef(null),
    composing = useRef(false),
    root = useRef(null),
    submitLock = useRef(false);
  const [sending, setSending] = useState(false);
  const [parameterDrafts, setParameterDrafts] = useState(() => seed.parameterDrafts || {});
  const parameterWidth = (text, extra = 1.5) => `calc(${Array.from(text).reduce((n, c) => n + (/[^\x00-\xff]/.test(c) ? 1 : /[\[\]]/.test(c) ? 5 / 14 : .5), 0) * .875}rem + ${extra}rem)`;
  const [command, setCommand] = useState(() => seed.command || shortcuts.find(item => item.id === seed.commandId) || null),
    [template, setTemplate] = useState(() => seed.template || null),
    [values, setValues] = useState(() => seed.values || {}),
    [templatesOpen, setTemplatesOpen] = useState(() => !!seed.templatesOpen),
    [category, setCategory] = useState(() => seed.category || '全部');
  const available = command ? command.templates || templateCatalog.filter(t => command.id === 'all' || t.commandId === command.id) : [];
  const templates = available.length || Array.isArray(command?.templates) ? available : [{
    id: 'custom-prompt',
    title: command?.label || '指令模板',
    category: '全部',
    segments: [command?.prompt || '']
  }];
  const order = ['查网络', '查用户', '查应用', '查资源'];
  const categories = ['全部', ...[...new Set(templates.map(t => t.category).filter(c => c && c !== '全部'))].sort((a, b) => (order.includes(a) ? order.indexOf(a) : 99) - (order.includes(b) ? order.indexOf(b) : 99))];
  useIntentCaretGlow(root,input,inlineCommands && active && !compact && !template,text);
  const displayed = template ? templateText(template, values, true) : text;
  useEffect(() => {
    if (!templatesOpen || !active) return;
    const close = e => {
      if (e.type === 'keydown' && e.key === 'Escape') setTemplatesOpen(false);else if (e.type === 'pointerdown' && !root.current?.contains(e.target)) setTemplatesOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
    };
  }, [templatesOpen, active]);
  const clearCommand = () => {
    setText(template ? templateText(template, values) : text);
    setCommand(null);
    setTemplate(null);
    setTemplatesOpen(false);
    requestAnimationFrame(() => input.current?.focus());
  };
  const chooseTemplate = t => {
    setTemplate(t);
    setValues(templateValues(t));
    setParameterDrafts({});
    setTemplatesOpen(false);
    setDismiss(true);
    requestAnimationFrame(() => root.current?.querySelector('.ck-parameter-editor input')?.focus());
  };
  useLayoutEffect(() => {
    const el = input.current;
    if (!el || compact) return;
    const resize = () => {
      const style = getComputedStyle(el),
        min = parseFloat(style.minHeight),
        max = parseFloat(style.maxHeight);
      el.style.height = '0px';
      const height = Math.min(max, Math.max(min, el.scrollHeight));
      el.style.height = height + 'px';
      el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el.parentElement);
    document.fonts?.ready.then(resize);
    return () => observer.disconnect();
  }, [text, template, compact]);
  useEffect(() => {
    if (!draftRequest) return;
    setCommand(draftRequest.command || shortcuts.find(item => item.id === draftRequest.commandId) || null);
    setTemplate(draftRequest.template || null);
    setTemplatesOpen(!!draftRequest.templatesOpen);
    setValues(draftRequest.values || {});
    setParameterDrafts(draftRequest.parameterDrafts || {});
    setCategory(draftRequest.category || '全部');
    setText(String(draftRequest.text || '').slice(0, limit));
    if (draftRequest.files) setFiles(draftRequest.files);
    setDismiss(true);
    input.current?.focus({
      preventScroll: true
    });
  }, [draftRequest, limit]);
  useEffect(() => {
    onTextChange?.(template ? templateText(template, values) : text);
  }, [text, template, values, onTextChange]);
  const query = text.trimStart(),
    slash = !compact && placement !== 'none' && query.startsWith('/') && !dismiss,
    matches = shortcuts.filter(s => s.label.includes(query.slice(1))),
    canSend = !sending && !!displayed.trim() && displayed.length <= limit && (!template || templateComplete(template, values)) && !!onSubmit;
  const snapshot = () => ({
    deepThinking,
    text,
    files,
    command,
    template,
    values,
    parameterDrafts,
    templatesOpen,
    category
  });
  const choose = (s, {
    fallbackText,
    replaceText = false
  } = {}) => {
    const currentText = template ? templateText(template, values) : text;
    const next = {
      deepThinking,
      text: !replaceText && currentText.trim() && !currentText.trimStart().startsWith('/') ? currentText : fallbackText || s.prompt || '',
      files,
      command: s,
      template: null,
      values: {},
      parameterDrafts: {},
      templatesOpen: !Array.isArray(s.templates) || s.templates.length > 0,
      category: '全部'
    };
    if (onCommandSelect?.(s, next) === true) return;
    setCommand(s);
    setTemplate(null);
    setValues({});
    setParameterDrafts({});
    setCategory('全部');
    setTemplatesOpen(next.templatesOpen);
    setText(next.text);
    setDismiss(true);
  };
  useLayoutEffect(() => {
    onController?.({
      getDraft: snapshot,
      chooseCommand: choose,
      focus: () => (input.current || root.current?.querySelector('.ck-parameter-editor input'))?.focus({
        preventScroll: true
      })
    });
  });
  const send = async () => {
    if (!canSend || submitLock.current) return;
    submitLock.current = true;
    setSending(true);
    setNotice('');
    try {
      const result = await onSubmit({
        text: (template ? templateText(template, values) : text).trim(),
        files,
        commandId: command?.id,
        templateId: template?.id,
        parameters: template ? values : undefined
      });
      if (result === false) {
        setNotice('提交失败，草稿和附件已保留。');
        return false;
      }
      setText('');
      setFiles([]);
      setDismiss(false);
      setCommand(null);
      setTemplate(null);
      setTemplatesOpen(false);
      return true;
    } catch (error) {
      setNotice(error?.message || '提交失败，草稿和附件已保留。');
      return false;
    } finally {
      submitLock.current = false;
      setSending(false);
    }
  };
  const voice = async () => {
    if (!onVoice || recording) return;
    setRecording(true);
    try {
      const result = await onVoice();
      if (typeof result === 'string') {
        setTemplate(null);
        setText(result.slice(0, limit));
      }
      ;
    } catch {
      setNotice('语音输入未完成，请检查权限或稍后重试。');
    } finally {
      setRecording(false);
    }
  };
  const showCommands = !command && shortcuts.length > 0;
  const inlineMenu = showCommands && placement === 'inline';
  const toolbar = (showThinking || inlineMenu) && <div className="ck-inline-commands">
     {showThinking && <button type="button" aria-pressed={deepThinking} onClick={() => setDeepThinking(value => !value)}><span className="ck-thinking-prefix" aria-hidden="true" /><span className="ck-capsule-label">深度思考</span></button>}
     {inlineMenu && <Dropdown trigger={['click']} placement="topLeft" overlayClassName="ck-command-menu" getPopupContainer={getMenuContainer} menu={{
      items: shortcuts.map(item => ({
        key: item.id,
        label: item.label,
        icon: <Icon name={item.icon || 'command-document'} src={item.iconSrc} size={14} />
      })),
      onClick: ({
        key
      }) => choose(shortcuts.find(item => item.id === key))
    }}>
       <button type="button" aria-haspopup="menu"><span className="ck-command-prefix" aria-hidden="true" /><span className="ck-capsule-label">指令</span><span className="ck-command-chevron" aria-hidden="true" /></button>
     </Dropdown>}
    </div>;
  const upperCapsules = placement === 'above' && showCommands && <div className="ck-capsules" aria-label="快捷指令">{shortcuts.map(s => <button type="button" key={s.id} onClick={() => choose(s)}><Icon name={s.icon || 'command-document'} src={s.iconSrc} size={14} /><span className="ck-capsule-label">{s.label}</span></button>)}</div>;
  return <div className="ck-composer-wrap" data-intent-glow={inlineCommands && !compact || undefined} ref={root}>{upperCapsules}{files.length > 0 && <div className="ck-attachments">{files.map((f, i) => <span key={i}>{f.name}<button aria-label={'移除附件 ' + f.name} onClick={() => setFiles(files.filter((_, j) => i !== j))}>×</button></span>)}</div>}<div className="ck-composer-box">{command && templatesOpen && <section className="ck-template-panel" role="dialog" aria-label="提示词模板"><header><h2>模板</h2><button type="button" aria-label="关闭模板面板" onClick={() => setTemplatesOpen(false)}><span className="ck-template-close" aria-hidden="true" /></button></header><Tabs className="ck-template-categories" size="middle" tabBarGutter={32} activeKey={category} onChange={setCategory} items={categories.map(c => ({
          key: c,
          label: c,
          children: <div className="ck-template-list" aria-label="模板列表">{!templates.length && <p className="ck-empty-templates">暂无可用模板</p>}{templates.filter(t => c === '全部' || t.category === c).map(t => <button className="ck-template-item" type="button" key={t.id} onClick={() => chooseTemplate(t)} title={t.title}><Icon src={t.iconSrc || './assets/event-framework/welcome/template-item.svg'} size={16} /><span><strong>{t.title}</strong><small>{templateText(t, templateValues(t), true)}</small></span></button>)}</div>
        }))} /></section>}{slash && !templatesOpen && <div className="ck-prompts" role="listbox" aria-label="指令建议">{matches.map((s, i) => <button type="button" role="option" aria-selected={selected === i} key={s.id} onClick={() => choose(s)}>{s.label}</button>)}{!matches.length && <span>没有匹配指令</span>}</div>}<form aria-busy={sending} className={"ck-composer" + (command ? " has-command" : "")} onSubmit={e => {
        e.preventDefault();
        return send();
      }}>{command && <div className="ck-command-header"><div className="ck-command-label"><Icon name={command.icon || 'command-document'} src={command.iconSrc} size={14} /><span>{command.label}</span><button type="button" aria-label="清除所选指令" onClick={clearCommand}><Icon name="close" size={12} /></button></div><button className="ck-template-toggle" type="button" aria-expanded={templatesOpen} aria-label="模板开关" onClick={() => setTemplatesOpen(v => !v)}><span className="ck-template-toggle-icon" aria-hidden="true" />模板</button></div>}{template && !compact ? <div className="ck-parameter-editor" aria-label="参数化提示词" onKeyDown={e => {
          if (!e.target.closest('.ant-select') && e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}>{template.segments.map((p, i) => typeof p === 'string' ? p.trim() ? <span key={i}>{p.trim()}</span> : null : p.options ? <Select key={p.key} aria-label={p.label} size="small" suffixIcon={<span className="ck-parameter-arrow" aria-hidden="true" />} style={{
            width: parameterWidth(values[p.key] || p.label, 2.875)
          }} disabled={sending} value={values[p.key] || undefined} placeholder={p.label} options={p.options.map(v => ({
            value: v,
            label: v
          }))} getPopupContainer={trigger => trigger.closest('.ck-root')} onChange={v => setValues(old => ({
            ...old,
            [p.key]: v
          }))} /> : <Input disabled={sending} key={p.key} aria-label={p.label} aria-required={p.required || undefined} placeholder={'[' + (p.placeholder || p.value || p.label) + ']'} value={parameterDrafts[p.key] || ''} maxLength={limit} style={{
            width: parameterWidth(parameterDrafts[p.key] || '[' + (p.value || p.label) + ']')
          }} onChange={e => {
            setParameterDrafts(old => ({
              ...old,
              [p.key]: e.target.value
            }));
            setValues(old => ({
              ...old,
              [p.key]: e.target.value
            }));
          }} />)}</div> : <textarea id={inputId} disabled={sending} ref={input} aria-label="向 Aico 发送问题" placeholder={'输入问题或输入“/”触发提示词'} value={compact ? displayed : text} readOnly={compact} maxLength={limit} onCompositionStart={() => composing.current = true} onCompositionEnd={() => composing.current = false} onChange={e => {
          setText(e.target.value);
          setDismiss(false);
          setSelected(0);
        }} onKeyDown={e => {
          if (composing.current || e.nativeEvent.isComposing) return;
          if (slash && matches.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            setSelected(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
          } else if (e.key === 'Escape') {
            setDismiss(true);
          } else if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (slash && matches.length) choose(matches[selected] || matches[0]);else send();
          }
        }} />}<div className="ck-composer-bottom"><div className="ck-composer-counter-group">{toolbar}<span className="ck-character-count"><span>{displayed.length}/{limit}</span></span></div><div className="ck-composer-actions"><input ref={file} type="file" multiple hidden onChange={e => {
              setFiles(prev => [...prev, ...Array.from(e.target.files)]);
              e.target.value = '';
            }} /><button type="button" aria-label="上传附件" disabled={sending} onClick={() => file.current.click()}><Icon name="attachment" size={32} /></button><button type="button" aria-label="语音输入" aria-pressed={recording} disabled={recording} title="语音输入" onClick={voice}><Icon name="microphone" size={32} /></button><button type="submit" aria-label="发送问题" disabled={!canSend}><Icon name={canSend ? 'send-active' : 'send'} size={32} /></button></div></div></form></div><div className="ck-disclaimer">{disclaimer}<Icon name="info" size={12} /></div>{notice && <div className="ck-input-notice" role="status">{notice}</div>}</div>;
}
