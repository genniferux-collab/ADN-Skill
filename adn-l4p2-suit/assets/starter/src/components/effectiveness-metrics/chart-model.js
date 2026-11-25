export {distributionData} from '../../model.js';

export function trendGeometry(chart){
  const series=chart.series||[],comparison=chart.comparisonSeries||[],all=[...series,...comparison];
  if(!all.length)return {points:[],comparisonPoints:[],change:null,anomalyPoints:[],anomalySegments:[]};
  const min=Math.min(...all),max=Math.max(...all),span=max-min;
  const project=values=>values.map((value,index)=>({x:values.length===1?50.5:2+index/(values.length-1)*97,y:span?56-(value-min)/span*31:40.5}));
  const previous=series.at(-2),last=series.at(-1);
  const change=series.length<2||previous===0&&last!==0?null:previous===0?0:(last-previous)/Math.abs(previous)*100;
  const points=project(series),anomalyIndices=new Set(chart.anomalyIndices);
  const anomalyPoints=points.flatMap((point,index)=>anomalyIndices.has(index)?[{...point,index}]:[]);
  // Mark the segment entering each flagged sample. Sample zero has only an outgoing segment.
  const segmentStarts=new Set(anomalyPoints.map(({index})=>Math.max(0,index-1)));
  const anomalySegments=points.length>1?[...segmentStarts].map(index=>points.slice(index,index+2)):[];
  return {points,comparisonPoints:project(comparison),change,anomalyPoints,anomalySegments};
}
