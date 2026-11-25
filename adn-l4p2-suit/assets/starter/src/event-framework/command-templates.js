export const templateCatalog=[
 {id:'user-metric',commandId:'data',title:'查询用户指标',category:'查用户',segments:['查询 ',{key:'user',label:'用户',required:true},' ',{key:'time',label:'时间',value:'今天'},' 的 ',{key:'metric',label:'指标',value:'丢包率',options:['丢包率','信号强度','时延','吞吐量']}]},
 {id:'device-anomaly',commandId:'data',title:'查询设备指标异常原因',category:'查网络',segments:['查询 ',{key:'device',label:'设备',required:true},' ',{key:'time',label:'时间',value:'今天'},' 的 ',{key:'metric',label:'异常指标',value:'高信道利用率'},' 原因']},
 {id:'device-count',commandId:'data',title:'查询指标超阈值设备数',category:'查资源',segments:['查询 ',{key:'region',label:'区域',required:true},' 中 ',{key:'metric',label:'指标',value:'CPU利用率'},' 超过 ',{key:'threshold',label:'阈值',value:'80%'},' 的设备数量']},
 {id:'device-average',commandId:'data',title:'查询设备平均指标',category:'查网络',segments:['查询 ',{key:'device',label:'设备',required:true},' ',{key:'time',label:'时间',value:'今天'},' 的平均 ',{key:'metric',label:'指标',value:'时延'}]},
 {id:'user-trend',commandId:'data',title:'查询用户指标趋势',category:'查用户',segments:['查询 ',{key:'user',label:'用户',required:true},' 的 ',{key:'metric',label:'指标',value:'信号强度'},' 趋势']},
 {id:'peak-users',commandId:'data',title:'查询峰值指标用户列表',category:'查用户',segments:['查询 ',{key:'time',label:'时间',value:'今天'},' ',{key:'metric',label:'指标',value:'时延'},' 最高的用户列表']},
 {id:'application',commandId:'data',title:'查询应用运行指标',category:'查应用',segments:['查询 ',{key:'application',label:'应用',required:true},' ',{key:'time',label:'时间',value:'今天'},' 的运行指标']},
 {id:'knowledge',commandId:'knowledge',title:'查询配置方法',category:'配置知识',segments:['如何配置 ',{key:'feature',label:'功能',required:true},'？设备型号为 ',{key:'model',label:'型号',required:true}]},
 {id:'fault',commandId:'fault',title:'排查网络故障',category:'故障排查',segments:['排查 ',{key:'region',label:'区域',required:true},' 的 ',{key:'issue',label:'故障现象',required:true},'，发生时间 ',{key:'time',label:'时间',value:'今天'}]},
 {id:'assessment',commandId:'assessment',title:'评估网络运行状况',category:'运行评估',segments:['评估 ',{key:'region',label:'区域',required:true},' 在 ',{key:'time',label:'时间',value:'今天'},' 的网络运行状况']}
];
export const templateValues=t=>Object.fromEntries(t.segments.filter(p=>typeof p!=='string').map(p=>[p.key,p.options?.length?(p.value||p.options[0]):'']));
export const templateText=(t,values,preview=false)=>t.segments.map(p=>typeof p==='string'?p:values[p.key]|| (preview?'['+(p.placeholder||p.value||p.label)+']':'')).join('');
export const templateComplete=(t,values)=>t.segments.every(p=>typeof p==='string'||!p.required||!!values[p.key]?.trim());
