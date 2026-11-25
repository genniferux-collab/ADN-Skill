function validateCharts(config){
  const errors=[],metrics=Array.isArray(config.summaryMetrics)?config.summaryMetrics:[],need=(condition,message)=>{if(!condition)errors.push(message);};
  if(config.appearance?.preserveSource!==false){
    if(config.appearance?.summaryLayout==='design-reference'){
      need(metrics[0]?.visual==='trend'&&!!metrics[0]?.artwork,'设计稿第 1 项保留原趋势图');
      need(metrics[1]?.visual==='distribution'&&!!metrics[1]?.artwork,'设计稿第 2 项保留原环形图');
      need(metrics[2]?.visual==='bar'&&!!metrics[2]?.artwork,'设计稿第 3 项保留原分类条形图');
    }else if(config.appearance?.summaryLayout==='fault-reference'){
      need(metrics[1]?.visual==='distribution','故障参考布局第 2 项保留台账环形图');
      need(metrics[2]?.visual==='distribution'&&metrics[2]?.chart?.palette==='handling','故障参考布局第 3 项使用人工/自动处置环形图');
      need(metrics[3]?.visual==='bar'&&Array.isArray(metrics[3]?.chart?.segments),'故障参考布局第 4 项使用故障分类条形图');
    }else{
      need(metrics[1]?.visual==='distribution','保留原视觉时，第 2 项总览必须嵌入 distribution 环形图');
      need(metrics[2]?.visual==='trend','保留原视觉时，第 3 项总览必须嵌入 trend 趋势图');
    }
  }
  for(const metric of metrics){
    if(!metric?.chart)continue;
    const chart=metric.chart;
    need(typeof chart.label==='string'&&chart.label.trim().length>0,'图表必须提供 chart.label 说明口径');
    if(chart.demo!==undefined)need(typeof chart.demo==='boolean','图表 chart.demo 必须为布尔值');
    if(metric.visual==='distribution'){
      if(chart.palette!==undefined)need(['status','handling','equipment'].includes(chart.palette),'环形图 palette 仅支持 status / handling / equipment');
      if(chart.showValues!==undefined)need(typeof chart.showValues==='boolean','环形图 chart.showValues 必须为布尔值');
      need(chart.anomalyIndices===undefined,'环形图不支持 anomalyIndices');
      const segments=chart.segments;
      need(Array.isArray(segments)&&segments.length<=3,'环形图 segments 必须是数组，原图位支持至多 3 项');
      if(chart.palette==='handling')need(Array.isArray(segments)&&segments.length<=2,'人工/自动环形图支持至多 2 项');
      if(chart.palette==='equipment'){
        const labels=['交换机','防火墙','其他'];
        const isComplete=segments?.length===labels.length&&labels.every((label,index)=>{
          const segment=segments[index];
          return segment?.label===label&&segment.groups===undefined&&Number.isSafeInteger(segment.value)&&segment.value>=0;
        });
        need(!metric.source&&Number.isSafeInteger(metric.value)&&metric.value>=0,'检查设备类型占比需要静态非负整数的累计检查设备数');
        need(Array.isArray(segments)&&(segments.length===0||(isComplete&&segments.reduce((sum,segment)=>sum+segment.value,0)===metric.value)),
          '检查设备类型占比须为空数组，或按交换机 / 防火墙 / 其他提供同口径的数量，合计须等于累计检查设备数');
      }
      const groups=new Set();
      for(const segment of Array.isArray(segments)?segments:[]){
        need(typeof segment?.label==='string'&&segment.label.trim().length>0,'环形图每项需要 label');
        if(segment?.groups!==undefined){
          need(segment.value===undefined,'环形图分项不能同时提供 value 与 groups');
          need(Array.isArray(segment.groups)&&segment.groups.length>0,'环形图 groups 必须是非空数组');
          for(const group of Array.isArray(segment.groups)?segment.groups:[]){
            need(['review','processing','completed'].includes(group),'环形图分项引用未知状态组');
            need(!groups.has(group),'环形图状态组不能重复计入多个分项');groups.add(group);
          }
        }else need(Number.isFinite(segment?.value)&&segment.value>=0,'环形图分项 value 必须为非负数');
      }
    }else if(metric.visual==='trend'){
      need(Array.isArray(chart.series)&&chart.series.every(Number.isFinite),'趋势图 series 必须为有限数字数组，可为空');
      if(chart.comparisonSeries!==undefined)need(Array.isArray(chart.comparisonSeries)&&chart.comparisonSeries.every(Number.isFinite)&&chart.comparisonSeries.length===chart.series?.length,'趋势图 comparisonSeries 必须为与 series 等长的有限数字数组');
      const {anomalyIndices}=chart;
      if(anomalyIndices!==undefined){
        need(Array.isArray(anomalyIndices)&&Array.isArray(chart.series)&&
          [...anomalyIndices].every(index=>Number.isInteger(index)&&index>=0&&index<chart.series.length)&&
          new Set(anomalyIndices).size===anomalyIndices.length,'趋势图 anomalyIndices 必须是主序列内不重复的零基整数索引数组');
      }
    }else if(metric.visual==='bar'){
      need(Array.isArray(chart.segments)&&chart.segments.length<=4,'故障分类条形图支持至多 4 个分项');
      const labels=new Set();
      for(const segment of Array.isArray(chart.segments)?chart.segments:[]){
        need(typeof segment?.label==='string'&&segment.label.trim().length>0&&!labels.has(segment.label),'故障分类分项需有不重复的 label');labels.add(segment?.label);
        need(Number.isFinite(segment?.value)&&segment.value>=0&&segment.groups===undefined,'故障分类分项 value 必须为非负数字快照');
      }
    }else need(false,'chart 必须配合 visual: distribution / trend / bar 使用');
  }
  return errors;
}
module.exports={validateCharts};
