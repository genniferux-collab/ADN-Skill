import './src/views/stage/index.css';
import './src/views/top-bar/index.css';
import './src/views/cockpit/index.css';
import './src/views/lui-panel/index.css';
import './src/views/stage/desktop.css';
import './src/views/cockpit/responsive.css';
import './src/views/stage/typography.css';
import './src/components/form-controls/index.css';
import './src/standalone.css';
import { previewSearch } from './src/lib/preview-search.js';
import './src/views/cockpit/light-theme.css';
import { ConfigProvider, Empty } from 'antd';
import zhCN from './assets/shared/antd-zh.js';
import { AppProvider, useApp } from './src/context.jsx';
import TopBar from './src/views/top-bar/index.jsx';
import LeftRail from './src/views/left-rail/index.jsx';
import Cockpit from './src/views/cockpit/index.jsx';
import AgentPanel from './src/agent-panel.jsx';
import TaskDetail from './src/task-detail.jsx';
import AppFeedback from './src/components/app-feedback/index.jsx';
import EventDetailPage from './src/event-detail.jsx';
import RequestDetailPage from './src/request-detail.jsx';
export function SuiteViews() {
  const {
    experienceRoute
  } = useApp();
  const home = experienceRoute.view === 'home';
  return <div className="stage-viewport"><div className="stage-root pc-layout" id="stage" data-lui-preview={new URLSearchParams(previewSearch()).get('lui')}><TopBar /><LeftRail /><div className="suite-home-surface" data-hidden={!home} aria-hidden={!home} inert={!home ? '' : undefined}><Cockpit /><AgentPanel /></div><div className="suite-detail-surface" data-hidden={home} aria-hidden={home} inert={home ? '' : undefined}><EventDetailPage /><RequestDetailPage /></div><TaskDetail /><AppFeedback /></div></div>;
}
export default function App() {
  return <AppProvider><ConfigProvider locale={zhCN} wave={{
      disabled: true
    }} renderEmpty={() => <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />}><SuiteViews /></ConfigProvider></AppProvider>;
}
