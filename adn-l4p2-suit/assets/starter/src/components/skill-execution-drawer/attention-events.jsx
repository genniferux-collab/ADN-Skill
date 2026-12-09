import {eventStates} from '../../attention-status.cjs';
import {useState} from 'react';
import {Button,Empty,Input} from 'antd';
import {Icon} from '../../../assets/shared/icon.jsx';
import DataTable from '../data-table/index.jsx';
import ExecutionDrawerShell from './drawer-shell.jsx';
import {dateText} from './index.jsx';
import {navigateHorizontalTabs} from '../../lib/horizontal-tabs.js';
import './table-layout.css';

export function matchesAttentionTab(event,tab){
 return tab.statuses?(tab.statuses.includes(event.rawStatus)||tab.statuses.includes(event.status)):!tab.filter||event.status===tab.filter;
}

export default function AttentionEventsDrawer({events,tabs,initialTab,onOpen,onClose,returnFocusRef}){
 const [selectedTab,setSelectedTab]=useState(initialTab),[draft,setDraft]=useState(''),[query,setQuery]=useState('');
 const [page,setPage]=useState(1),[pageSize,setPageSize]=useState(10);
 const needle=query.trim().toLowerCase();
 const rows=events.filter(event=>matchesAttentionTab(event,tabs[selectedTab])&&
  (!needle||[event.title,event.location].some(value=>value?.toLowerCase().includes(needle))));
 const pageCount=Math.max(1,Math.ceil(rows.length/pageSize));
 const selectTab=index=>{setSelectedTab(index);setPage(1);};
 const changeQuery=value=>{setQuery(value);setPage(1);};
 const clearQuery=()=>{setDraft('');changeQuery('');};
 const compare=key=>(a,b)=>String(a[key]||'').localeCompare(String(b[key]||''),'zh-CN');
 const columns=[
  {title:'事件名称',dataIndex:'title',key:'title',sorter:compare('title'),render:(value,event)=>
   <div className="skill-task-title-cell"><button type="button" className="skill-task-name attention-event-link" title={value} onClick={()=>onOpen(event)}>{value}</button></div>},
  {title:'关联范围',dataIndex:'location',key:'location',width:'12rem',sorter:compare('location')},
  {title:'事件状态',dataIndex:'status',key:'status',width:'9rem',render:(value,event)=>
   <span className="skill-task-state"><i style={{background:'var(--'+eventStates[value].tone+')'}} aria-hidden="true"/>{eventStates[value].label}</span>},
  {title:'更新时间',dataIndex:'updatedAt',key:'updatedAt',width:'10rem',sorter:(a,b)=>a.updatedAt-b.updatedAt,render:dateText},
  {title:'操作',key:'action',width:'4.5rem',render:(_,event)=>
   <button type="button" className="skill-task-action attention-event-link" aria-label={'查看事件：'+event.title} onClick={()=>onOpen(event)}><Icon name="eye" size="0.875rem"/></button>},
 ];
 return <ExecutionDrawerShell title="待您关注事件" titleId="attention-events-title" className="is-attention-events" onClose={onClose} returnFocusRef={returnFocusRef}>
  <div className="skill-attention-statusbar">
   <div className="skill-attention-status-filters" role="tablist" aria-label="关注事件状态筛选">
    {tabs.map((tab,index)=><button type="button" role="tab" id={`attention-drawer-tab-${index}`} key={tab.label}
     aria-controls="attention-drawer-events" aria-selected={selectedTab===index} tabIndex={selectedTab===index?0:-1}
     className={selectedTab===index?'selected':''} onClick={()=>selectTab(index)} onKeyDown={event=>navigateHorizontalTabs(event,selectTab)}>
      <i className={tab.filter||'all'} aria-hidden="true"/>{tab.label}<strong>{events.filter(event=>matchesAttentionTab(event,tab)).length}</strong>
    </button>)}
   </div>
  </div>
  <div className="attention-event-panel" id="attention-drawer-events" role="tabpanel" aria-labelledby={`attention-drawer-tab-${selectedTab}`}>
   <form className="skill-execution-search" onSubmit={event=>{event.preventDefault();changeQuery(draft);}}>
    <div className="skill-execution-tools">
     <Input className="skill-execution-query" aria-label="搜索关注事件" placeholder="搜索事件名称或关联范围" value={draft} allowClear
      suffix={<Icon name="search" size="0.875rem"/>} onChange={event=>{setDraft(event.target.value);if(!event.target.value)changeQuery('');}}/>
     <Button className="skill-execution-action" type="primary" htmlType="submit">搜索</Button>
    </div>
   </form>
   <div className="skill-execution-filterline">
    <span role="status">匹配 <b>{rows.length}</b> 条事件</span>
    {needle&&<button type="button" className="skill-clear" onClick={clearQuery}>清除搜索</button>}
   </div>
   <div className="skill-execution-table-wrap attention-event-table-wrap">
    <DataTable className="skill-execution-data-table" density="comfortable" rowKey="id" columns={columns} dataSource={rows} scroll={{x:780}}
     pagination={{current:Math.min(page,pageCount),pageSize,total:rows.length,onChange:(next,size)=>{setPage(next);setPageSize(size);}}}
     locale={{emptyText:<Empty description={needle?'没有匹配的事件':'当前范围内暂无待关注事件'}/>}}/>
   </div>
  </div>
 </ExecutionDrawerShell>;
}
