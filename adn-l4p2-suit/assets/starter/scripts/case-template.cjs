const {randomUUID}=require('node:crypto');
const templates={
  'fault-isolation':['fault','故障定界','核对业务会话','分析异常范围','会话证据'],
  'fault-management':['fault','故障治理','核对告警','分析业务影响','告警记录'],
  compliance:['inspection','合规检查','确认检查范围','核对适用规则','检查范围'],
  'configuration-create':['generation','配置生成','明确配置需求','生成候选配置','需求清单'],
  'baseline-mining':['baseline','基线挖掘','核对设备范围','分析配置共性','设备范围']
};
function resolveCapability(c,opts){
  const name=opts.template==='configuration-check'?'compliance':opts.template;
  if(Object.hasOwn(templates,name)){
    const [defaultCat,label,first,current,artifact]=templates[name];
    const category=opts.capability||defaultCat;
    const cap=c.capabilities.find(x=>x.id===category);
    if(!cap) throw Error('模板需要能力 '+category+'，现有能力：'+c.capabilities.map(x=>x.id).join('、'));
    return {cap,category,label,first,current,artifact};
  }
  const byName=name==='generic'?null:c.capabilities.find(x=>x.id===name);
  if(name!=='generic'&&!byName) throw Error('可用模板：'+[...Object.keys(templates),'generic',...c.capabilities.map(x=>x.id)].join('、'));
  const targetId=opts.capability||byName?.id||(Array.isArray(c.homeCardIds)&&c.homeCardIds[0])||c.capabilities[0]?.id;
  const cap=c.capabilities.find(x=>x.id===targetId);
  if(!cap) throw Error('--capability 可选：'+c.capabilities.map(x=>x.id).join('、'));
  return {cap,category:cap.id,label:cap.label,first:'确认任务范围',current:'执行'+cap.label+'分析',artifact:'任务依据'};
}
function makeTemplate(c,opts){
  const {cap,category,label,first,current,artifact}=resolveCapability(c,opts);
  const sample=c.tasks.find(t=>t.category===category && t.objectId && (!opts.object||t.objectId===opts.object));
  const obj=opts.object?c.objects.find(x=>x.id===opts.object):c.objects.find(x=>x.id===sample?.objectId)||c.objects[0];
  if(!obj) throw Error('--object 可选：'+c.objects.map(x=>x.id).join('、'));
  const id='case-'+randomUUID(), taskId=id+'-task', ref=id+'-evidence';
  const title=opts.title||obj.name+label;
  const text='正在'+current+'，请补充本次任务的范围和依据。完成核对后再确认分析结果与后续操作。';
  const updatedAt=c.tasks.reduce((n,t)=>Math.max(n,t.updatedAt),0)||Date.now();
  const scope=sample?.scope||obj.name;
  const task={id:taskId,category,objectId:obj.id,title,type:sample?.type||category,typeLabel:cap.label,
    scope,status:'running',progress:0,phase:first,prompt:title,detail:text,updatedAt,result:{}};
  return {
    event:{id,title,detail:text,cardDescription:text,location:scope,objectId:obj.id,taskIds:[taskId],
      capabilityIds:[category],status:'processing',rawStatus:'running',updatedAt},
    tasks:[task],
    detail:{event:{id,title,prompt:title,responseTitle:'处置中'},phase:'running',activeIndex:0,motion:{enabled:false},
      steps:[{id:'scope',title:first,artifactIds:[ref],runningText:'待补充核对依据'},{id:'analysis',title:current}],
      artifacts:[{id:ref,title:artifact,kind:'ordinary',surface:'plain',loadingStage:'content',
        content:{type:'text',text:'待填写：'+scope+'的'+artifact}}]}
  };
}
module.exports={makeTemplate};
