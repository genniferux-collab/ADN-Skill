import config from "../../business-config.js";
import { Input, Tooltip } from "antd";
import { Icon } from "../../../assets/shared/icon.jsx";
import { NativeSelect } from '../../components/form-controls/select.jsx';
import { useEffect, useRef, useState } from "react";
import { useApp } from "../../context.jsx";
import Ic from "../../components/icon-el/index.jsx";
import "./shell.css";
export default function TopBar() {
  const {
    isDark,
    toggleDark,
    goCockpit,
    toggleAgent,
    toast
  } = useApp();
  const [searchOpen, setSearchOpen] = useState(false),
    [query, setQuery] = useState("");
  const searchRef = useRef(null);
  useEffect(() => {
    const close = e => {
      if (!searchRef.current?.contains(e.target)) setSearchOpen(false);
    };
    const escape = e => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const help = () => toast("点击业务对象查看资源和关联任务；从技能统计或待关注事项进入任务详情。");
  const closeMenu = e => e.currentTarget.closest("details")?.removeAttribute("open");
  // 菜单和搜索结果复用同一组动作，避免入口不同导致导航状态不一致。
  const items = [{
    name: "健康看板",
    action: goCockpit
  }, {
    name: config.labels.resource,
    action: goCockpit
  }, {
    name: config.agent.welcomeName,
    action: toggleAgent
  }];
  const matches = items.filter(item => item.name.toLowerCase().includes(query.toLowerCase()));
  const navigate = item => {
    item.action();
    setSearchOpen(false);
    setQuery("");
  };
  return <header className="top shell-top">
    <div className="left">
      <details className="shell-main-menu"><Tooltip trigger={['hover', 'focus']} title="导航菜单"><summary aria-label="打开导航菜单"><img src="./assets/uploads/shell-menu.svg" width="20" height="20" alt="" /></summary></Tooltip>
        <nav className="shell-menu-panel" aria-label="导航菜单">{items.map(item => <button key={item.name} onClick={e => {
            item.action();
            closeMenu(e);
          }}>{item.name}</button>)}

        </nav>
      </details>
      <span className="shell-brand">{config.brand.logo ? <img src={!isDark && config.brand.logo === "./assets/uploads/shell-brand.svg" ? "./assets/uploads/shell-brand-light.svg" : config.brand.logo} width="136" height="24" alt={config.brand.name} /> : <strong>{config.brand.name}</strong>}</span>
    </div>
    <div className="right">
      <label className="shell-mode"><NativeSelect aria-label="驾驶模式" defaultValue="auto"><option value="auto">智驾模式</option></NativeSelect><Ic icon="chevron-down" /></label>
      <div className="shell-search-anchor" ref={searchRef}>
        <Tooltip trigger={['hover', 'focus']} title="搜索"><button className="shell-top-icon" aria-label="搜索导航" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)}><img src={isDark ? "./assets/uploads/shell-search.svg" : "./assets/uploads/shell-search-light.svg"} width="20" height="20" alt="" /></button></Tooltip>
        {searchOpen && <div className="shell-menu-panel shell-search-panel" role="dialog" aria-label="搜索导航菜单"><Input autoFocus className="shell-search-field" aria-label="搜索导航项" placeholder="搜索导航" style={{
            width: '100%'
          }} value={query} onChange={e => setQuery(e.target.value)} allowClear suffix={<Icon name="search" size="0.875rem" />} onPressEnter={event => {
            if (!event.nativeEvent.isComposing && matches[0]) navigate(matches[0]);
          }} />{matches.map(item => <button key={item.name} onClick={() => navigate(item)}>{item.name}</button>)}{!matches.length && <span className="shell-menu-caption">未找到匹配导航</span>}</div>}
      </div>
      <Tooltip trigger={['hover', 'focus']} title="帮助"><button className="shell-top-icon" aria-label="帮助" onClick={help}><img src={isDark ? "./assets/uploads/shell-help.svg" : "./assets/uploads/shell-help-light.svg"} width="20" height="20" alt="" /></button></Tooltip>
      <Tooltip trigger={['hover', 'focus']} title="切换主题"><button className="shell-top-icon" aria-label="切换主题" onClick={toggleDark}><img src={isDark ? "./assets/uploads/shell-sun.svg" : "./assets/uploads/shell-moon-light.svg"} width="20" height="20" alt="" /></button></Tooltip>
      <span className="shell-account"><img src={isDark ? "./assets/uploads/shell-user.svg" : "./assets/uploads/shell-user-light.svg"} width="20" height="20" alt="" /><span>{config.brand.account || "Admin"}</span></span>
    </div>
  </header>;
}
