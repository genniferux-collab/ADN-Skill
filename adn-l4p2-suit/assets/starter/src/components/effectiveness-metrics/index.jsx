import {Tooltip} from "antd";
import {useApp} from '../../context.jsx';
import {metricFor} from '../../model.js';
import {DistributionChart,RingLegend,TrendChart,CategoryChart} from './charts.jsx';
import OrangePurpleBeam from "../orange-purple-beam/index.jsx";
import './index.css';

const referenceMetrics = {
  distribution: { label: '人工/AI辅助生成工作流', value: '95/100' },
  trend: { label: '近期检查合规率', value: '90', unit: '%' },
};

function MetricChart({metric, config, tasks, isDark}) {
  if(metric.artwork){
    const artwork=isDark&&metric.artworkDark?metric.artworkDark:metric.artwork;
    if(config.appearance?.summaryLayout!=='design-reference'&&metric.visual==='trend')return <img className="effectiveness-trend" src={artwork} alt={metric.help||metric.label}/>;
    if(metric.visual==='distribution'&&metric.legend)return <div className="effectiveness-ring-chart">
      <img src={artwork} alt={metric.help||metric.label}/><RingLegend items={metric.legend}/>
    </div>;
    return <div className={'effectiveness-reference-chart '+metric.visual}>
    <img src={artwork} alt={metric.help||metric.label}/>
    {metric.legend&&<ul>{metric.legend.map((item,index)=><li key={item.label}><i style={{background:item.color}}/>{item.label}{item.value!==undefined&&<b>{item.value}</b>}</li>)}</ul>}
  </div>;
  }
  const reference = referenceMetrics[metric.visual];
  if (!reference && metric.visual!=='bar') return null;

  // The fixed SVGs belong to the original network snapshot, including its labels and values.
  const useReferenceArtwork = !!reference && !metric.chart && !metric.source &&
    config.id === 'network-operations' && config.runtime.demo === true &&
    config.map.useSourceArtwork === true && metric.label === reference.label &&
    String(metric.value) === reference.value && metric.unit === reference.unit;

  if (useReferenceArtwork) {
    return <img className={'effectiveness-' + metric.visual}
      src={'./assets/uploads/pixso-home-map/' + metric.visual + (isDark ? '' : '-light') + '.svg'} alt={metric.help}/>;
  }

  const chart = metric.chart || { label: metric.label };
  if(metric.visual==='bar')return <CategoryChart chart={chart}/>;
  return metric.visual === 'distribution'
    ? <DistributionChart chart={chart} config={config} tasks={tasks}/>
    : <TrendChart chart={chart}/>;
}

export default function EffectivenessMetrics({panelRef}){
  const {config:baseConfig,homeViewConfig,activeHomeCapabilityId,homeTasks:networkTasks,isDark}=useApp(),config=homeViewConfig||baseConfig,metrics=config.summaryMetrics;
  const referenceLayout=config.appearance?.summaryLayout==='design-reference',faultLayout=config.appearance?.summaryLayout==='fault-reference';
  const leadingTrend=!referenceLayout&&!faultLayout&&metrics[0]?.visual==='trend';
  const selectedLabel=baseConfig.homeCardIds?.length>1
    ? baseConfig.capabilities.find(cap=>cap.id===activeHomeCapabilityId)?.label
    : null;
  const renderMetric=(m,n)=><div key={n} className={'effectiveness-metric '+(m.visual==='distribution'?'effectiveness-workflow':m.visual==='trend'?'effectiveness-compliance':m.visual==='bar'?'effectiveness-category':'')}>
    <div className="effectiveness-metric-copy"><strong>{metricFor(config,m,networkTasks.tasks)}{m.unit&&<span>{m.unit}</span>}</strong><span>{m.label}{m.help&&<Tooltip trigger={['hover','focus']} title={m.help}><img src="./assets/uploads/pixso-home-map/metric-info.svg" alt={m.help} tabIndex={0}/></Tooltip>}</span></div>
    <MetricChart metric={m} isDark={isDark} config={config} tasks={networkTasks.tasks.filter(task=>!m.source?.category||task.category===m.source.category)}/>
  </div>;
  return <section className={'effectiveness-metrics'+(referenceLayout?' is-design-reference':'')+(faultLayout?' is-fault-reference':'')+(leadingTrend?' has-leading-trend':'')} ref={panelRef} aria-labelledby="effectiveness-title" tabIndex={0}>
    <div className="effectiveness-heading"><h2 id="effectiveness-title">{config.labels.summaryTitle || '数据总览'}</h2>{baseConfig.homeCardIds?.length>1&&<span className="effectiveness-scope" aria-live="polite">{selectedLabel}</span>}</div>
    <div className="effectiveness-metrics-grid">{referenceLayout?metrics.map(renderMetric):[metrics.slice(0,2),metrics.slice(2,4)].map((group,i)=><React.Fragment key={i}>
      {i>0&&<span className="effectiveness-group-divider"/>}
      <div className="effectiveness-metric-group">{group.map(renderMetric)}</div>
    </React.Fragment>)}</div>
    <OrangePurpleBeam className="effectiveness-border-beam" duration={10.8} strength={.78}/>
  </section>;
}
