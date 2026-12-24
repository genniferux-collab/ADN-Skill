const {isAttentionStatus}=require('../src/attention-status.cjs');
const fs=require('fs'),path=require('path');
const {validateExperience}=require('../src/event-experience.js');

function isAssetPath(value) {
 const prefix='./assets/';
 if(typeof value!=='string'||!value.startsWith(prefix)||/[\\?#\u0000-\u001f]/.test(value))return false;
 return value===value.trimEnd()&&value.slice(prefix.length).split('/').every(part=>part.trim()!==''&&part!=='..');
}

function isTimeZone(value) {
 if(typeof value!=='string'||value.trim()==='')return false;
 try {
  new Intl.DateTimeFormat('zh-CN',{timeZone:value});
  return true;
 } catch {
  return false;
 }
}

function validate(c, opts = {}){const errors=[],need=(ok,msg)=>{if(!ok)errors.push(msg)},array=(value,name)=>{need(Array.isArray(value),name+' 必须是数组');return Array.isArray(value)?value:[];},nonempty=(v)=>typeof v==='string'&&v.trim().length>0;
 need(c&&typeof c==='object','配置必须是对象');if(!c||typeof c!=='object')return errors;
 for(const [name,area] of [['intentArea',c.intentArea],['intentArea.target',c.intentArea?.target]]){
  if(area===undefined)continue;
  if(!area||typeof area!=='object'||Array.isArray(area)){errors.push(name+' 必须为对象');continue;}
  if(area.showDeepThinking!==undefined)need(typeof area.showDeepThinking==='boolean',name+'.showDeepThinking 必须为布尔值');
  if(area.commandPlacement!==undefined)need(['none','inline','above'].includes(area.commandPlacement),name+'.commandPlacement 仅支持 none / inline / above');
 }
 if(c.intentArea?.homeEntry!==undefined)need(['inline','panel'].includes(c.intentArea.homeEntry),'intentArea.homeEntry 仅支持 inline / panel');
 errors.push(...validateExperience(c));
 need(c.version===1,'version 必须为 1');need(nonempty(c.id),'id 不能为空');need(nonempty(c.brand?.name),'brand.name 不能为空');need(nonempty(c.agent?.title)&&nonempty(c.agent?.greeting),'agent.title / greeting 不能为空');need(nonempty(c.agent?.welcomeName)&&nonempty(c.agent?.welcomeDescription),'欢迎页名称和说明不能为空');need(nonempty(c.labels?.object)&&nonempty(c.labels?.allObjects)&&nonempty(c.labels?.objectView),'labels 缺少业务对象或视图名称');
 if(c.labels?.summaryTitle!==undefined)need(nonempty(c.labels.summaryTitle),'labels.summaryTitle 必须为非空文本');
 if(c.agent?.summaryHighlights!==undefined){
  const highlights=array(c.agent.summaryHighlights,'agent.summaryHighlights');
  need(nonempty(c.agent.summary),'摘要强调需要已有 agent.summary');
  need(highlights.every(rule=>rule&&nonempty(rule.text)&&typeof c.agent.summary==='string'&&c.agent.summary.includes(rule.text)&&['gradient','strong'].includes(rule.tone)),'summaryHighlights 仅接受原文中的 text 和 gradient / strong 样式');
  need(new Set(highlights.map(rule=>rule?.text)).size===highlights.length,'summaryHighlights 不重复配置相同文本');
 }
 const caps=array(c.capabilities,'capabilities'),objects=array(c.objects,'objects'),tasks=array(c.tasks,'tasks'),periods=array(c.periods,'periods');need(caps.length>=1&&caps.length<=6,'capabilities 支持 1–6 项');need(periods.length>0,'至少提供一个时间范围');
 const unique=(list,field,label)=>{const values=list.map(x=>x?.[field]);need(values.every(nonempty),label+' 必须有非空 '+field);need(new Set(values).size===values.length,label+' 的 '+field+' 不能重复');return new Set(values);};
 const capIds=unique(caps,'id','能力'),objIds=unique(objects,'id','对象');if(c.homeCardIds!==undefined)need(Array.isArray(c.homeCardIds)&&c.homeCardIds.length>=1&&c.homeCardIds.every(id=>capIds.has(id))&&new Set(c.homeCardIds).size===c.homeCardIds.length,'homeCardIds 必须为非空、不重复的已有能力 ID');unique(tasks,'id','任务');unique(periods,'label','时间范围');
 for(const cap of caps){need(nonempty(cap.label),'能力 label 不能为空');if(cap.iconSrc!==undefined){need(isAssetPath(cap.iconSrc),'能力 iconSrc 必须指向 ./assets/ 内的素材：'+cap.id);if(cap.glyph!==undefined)need(['inspection','generation','fault'].includes(cap.glyph),'能力 glyph 请选择 inspection / generation / fault');}else{need(['inspection','generation','fault'].includes(cap.glyph),'能力 glyph 请选择 inspection / generation / fault（或提供 iconSrc 指向 ./assets/ 内素材）');}}
 need(periods.some(p=>p.label===c.defaultPeriod),'defaultPeriod 必须引用已有时间范围');for(const p of periods)need(Number.isFinite(p.hours)&&p.hours>0,'时间范围 hours 必须为正数');
 need(Number.isFinite(c.map?.width)&&c.map.width>0&&Number.isFinite(c.map?.height)&&c.map.height>0,'map.width / height 必须为正数');
 for(const obj of objects){need(nonempty(obj.name),'对象 name 不能为空');need(Number.isFinite(obj.x)&&Number.isFinite(obj.y),'对象坐标必须为有限数字');need(obj.x>=0&&obj.x<=c.map?.width&&obj.y>=0&&obj.y<=c.map?.height,'对象坐标超出底图范围：'+obj.id);const resources=array(obj.resources,obj.id+'.resources');unique(resources,'id','资源');for(const r of resources)need(nonempty(r.label)&&Number.isFinite(r.count)&&r.count>=0,'资源需要名称与非负数量');need(Number.isFinite(obj.alarms)&&obj.alarms>=0,'对象 alarms 必须为非负数');}
 const statuses=new Map();for(const group of ['review','processing','completed'])for(const status of array(c.stateGroups?.[group],'stateGroups.'+group)){need(!statuses.has(status),'状态不能重复属于多个分组：'+status);statuses.set(status,group);need(nonempty(c.statusLabels?.[status]),'缺少状态显示名称：'+status);}need(statuses.get('queued')==='processing','queued 必须映射到 processing，供新请求使用');
 const choices=set=>Array.from(set).slice(0,10).join('、');
 for(const t of tasks){if(t.attention!==undefined)need(typeof t.attention==='boolean','任务 attention 必须为布尔值');need(capIds.has(t.category),'任务引用未知能力，category 可用 '+choices(capIds)+'；任务：'+t.id);need(t.objectId==null||objIds.has(t.objectId),'任务引用未知对象，objectId 可用 '+choices(objIds)+'；任务：'+t.id);need(t.status==='cancelled'||statuses.has(t.status),'任务状态未映射：'+t.id);need(nonempty(t.title)&&nonempty(t.type),'任务需要 title / type：'+t.id);need(Number.isFinite(t.updatedAt),'任务 updatedAt 必须为毫秒时间戳：'+t.id);need(Number.isFinite(t.progress)&&t.progress>=0&&t.progress<=100,'任务 progress 必须为 0–100：'+t.id);}
 const referenceLayout=c.appearance?.summaryLayout==='design-reference';
 if(c.appearance?.summaryLayout!==undefined)need(['design-reference','fault-reference'].includes(c.appearance.summaryLayout),'appearance.summaryLayout 仅支持 design-reference / fault-reference，省略时使用原四项布局');
 if(c.agent?.summary!==undefined)need(nonempty(c.agent.summary),'agent.summary 必须是非空原文');
 const artworkFields=[];
 for(const cap of caps){
  if(cap.homeMetric){
   const m=cap.homeMetric;
   need(nonempty(m.label)&&(Number.isFinite(m.value)||nonempty(m.value)),'homeMetric 需要指标名称和数值');
   if(m.segments){
    const segments=array(m.segments,'homeMetric.segments');
    need(c.runtime?.demo===true&&nonempty(c.taskCardReference?.sourceProject),'分段快照需要显式演示标识及项目来源');
    need(!m.artwork&&segments.length>0&&segments.every(s=>s&&['resolved','processing','automatic','manual','failed'].includes(s.id)&&nonempty(s.label)&&Number.isInteger(s.value)&&s.value>=0),'分段需要状态角色、名称和非负整数，不混用静态图');
    need(new Set(segments.map(s=>s?.id)).size===segments.length,'分段状态不能重复');
    need(Number.isFinite(m.value)&&segments.reduce((sum,s)=>sum+(s?.value||0),0)===m.value,'主卡总数必须等于分项合计');
   }else{
    need(Array.isArray(m.legend)&&m.legend.length>0&&m.legend.every(nonempty),'homeMetric.legend 需要原稿状态名称');
    artworkFields.push(['homeMetric.artwork',m.artwork]);
   }
  }
  if(cap.pairMetric){const p=cap.pairMetric,keys=['total','verification','analyzing','processing','queued','paused','completed','pending'];need(keys.includes(p.primary)&&keys.includes(p.secondary)&&nonempty(p.note),'pairMetric 需要有效统计字段及原项目配对说明');}
 }
 if(c.attentionTabs!==undefined){const tabs=array(c.attentionTabs,'attentionTabs');need(tabs.length>=2&&tabs.length<=4,'attentionTabs 支持 2–4 项');for(const tab of tabs){need(nonempty(tab.label),'关注页签 label 不能为空');if(tab.snapshotCount!==undefined)need(c.runtime?.demo===true&&nonempty(c.designReference?.url)&&Number.isInteger(tab.snapshotCount)&&tab.snapshotCount>=0,'snapshotCount 仅接受有设计来源的非负整数演示快照');need(Array.isArray(tab.statuses)&&tab.statuses.length>0&&tab.statuses.every(s=>statuses.has(s)||isAttentionStatus(s)),'关注页签 statuses 必须引用已映射状态');}}
 const homeIds=new Set(c.homeCardIds||caps.slice(0,1).map(cap=>cap.id));
 if(c.attentionEvents!==undefined){
  const events=array(c.attentionEvents,'attentionEvents'),taskIds=new Set(tasks.map(task=>task.id));unique(events,'id','关注事件');
  for(const event of events){
   if(!event||typeof event!=='object'||Array.isArray(event)){need(false,'关注事件必须是对象');continue;}
   need(nonempty(event.title)&&typeof event.detail==='string','关注事件需要原文标题和描述');
   if(event.cardDescription!==undefined)need(nonempty(event.cardDescription),'关注事件 cardDescription 必须为非空文本');
   need(isAttentionStatus(event.status)&&Number.isFinite(event.updatedAt),'关注事件状态或时间无效');
   if(event.badgeLabel!==undefined)need(typeof event.badgeLabel==='string','关注事件 badgeLabel 必须为文本');
   need(Array.isArray(event.capabilityIds)&&event.capabilityIds.length>0&&event.capabilityIds.every(id=>capIds.has(id)),'关注事件 '+event.id+' 的 capabilityIds 应选自：'+choices(capIds));
   need(Array.isArray(event.taskIds)&&new Set(event.taskIds).size===event.taskIds.length&&event.taskIds.every(id=>taskIds.has(id)),'关注事件 '+event.id+' 的 taskIds 必须引用已有且不重复的任务，请核对 tasks[].id 或随案例新增 tasks');
   need(event.objectId==null||objIds.has(event.objectId),'关注事件 '+event.id+' 的 objectId='+event.objectId+' 无效，可用：'+choices(objIds));
   if(Array.isArray(event.taskIds)&&Array.isArray(event.capabilityIds))need(event.taskIds.every(id=>event.capabilityIds.includes(tasks.find(task=>task.id===id)?.category)),'事件关联任务必须属于其声明的业务能力');
  }
 }
 const metrics=array(c.summaryMetrics,'summaryMetrics');need(metrics.length===(referenceLayout?3:4),referenceLayout?'设计稿总览布局需要 3 项 summaryMetrics':'原版总览布局需要 4 项 summaryMetrics');
 for(const [index,metric] of metrics.entries()){
  if(!metric||typeof metric!=='object'||Array.isArray(metric)){
   need(false,`summaryMetrics[${index}] 必须是指标对象`);
   continue;
  }
  const {source}=metric;
  need(nonempty(metric.label),'总览指标 label 不能为空');
  if(metric.relatedCapabilityIds!==undefined)need(Array.isArray(metric.relatedCapabilityIds)&&metric.relatedCapabilityIds.length>0&&metric.relatedCapabilityIds.every(id=>homeIds.has(id)),'成效关联能力必须属于首页业务范围');
  if(metric.visual)need(['trend','distribution','bar'].includes(metric.visual),'指标 visual 仅支持 trend/distribution/bar');
  if(metric.artworkDark){need(!!metric.artwork,"artworkDark 需要同时提供 artwork");artworkFields.push(["summaryMetrics.artworkDark",metric.artworkDark]);}
  if(metric.artwork){artworkFields.push(['summaryMetrics.artwork',metric.artwork]);need(!metric.source&&!metric.chart,'设计稿图表素材只能与原快照值配对，更新业务数据时请提供 chart');}
  if(metric.legend!==undefined){need(Array.isArray(metric.legend),'指标 legend 必须为数组');for(const item of Array.isArray(metric.legend)?metric.legend:[])need(nonempty(item.label)&&/^#[0-9a-f]{6}$/i.test(item.color)&&(item.value===undefined||Number.isFinite(item.value)),'指标图例需要名称、十六进制颜色及可选数字');}
  if(!source){
   need(Number.isFinite(metric.value)||nonempty(metric.value),`summaryMetrics[${index}].value 必须是有限数字或非空文本`);
   continue;
  }
  if(source.category){
   need(capIds.has(source.category),'指标 source 引用了未知能力');
   need(homeIds.has(source.category),'指标来源必须属于首页展示的能力');
   need(homeIds.size===1||(metric.relatedCapabilityIds?.length===1&&metric.relatedCapabilityIds[0]===source.category),'多能力首页的单能力指标需显式声明与 source.category 一致的 relatedCapabilityIds');
  }
  if(source.kind==='distributionTotal'){
   need(metric.visual==='distribution',`summaryMetrics[${index}].source.kind 为 distributionTotal 时必须使用 distribution 图表`);
   need(Object.keys(source).every(key=>key==='kind'||key==='category'),`summaryMetrics[${index}].source 的 distributionTotal 只接受 kind / category，请在环形图分项中定义统计范围`);
   continue;
  }
  need(['taskCount','completionRate'].includes(source.kind),'未知指标 source.kind');
  if(source.group)need(['review','processing','completed'].includes(source.group),'指标 group 无效');
  need(source.kind!=='completionRate'||!source.group,'completionRate 不使用 group；请按 category 选择完成率范围');
  if(source.executionState!==undefined){
   need(source.kind==='taskCount','executionState 仅用于 taskCount');
   need(['running','queued','paused'].includes(source.executionState),'指标 executionState 仅支持 running / queued / paused');
   need(source.group===undefined||source.group==='processing','executionState 仅可与 processing 分组搭配');
  }
 }
 for(const [field,asset] of artworkFields)need(isAssetPath(asset),field+' 必须指向 ./assets/ 内的素材');
 if(artworkFields.length)need(c.runtime?.demo===true&&nonempty(c.designReference?.url),'设计稿图表快照需要 runtime.demo: true 和 designReference.url 来源');
 const commands=array(c.commands,'commands'),commandIds=unique(commands,'id','指令');need(commands.length>0,'至少提供一个指令');for(const cmd of commands){need(nonempty(cmd.label)&&nonempty(cmd.prompt),'指令需要 label/prompt');need(['change','check','document'].includes(cmd.kind),'指令 kind 用于选择原版图标：change/check/document');if(cmd.capabilityId)need(capIds.has(cmd.capabilityId),'指令引用未知能力');}
 if(!opts.skipCommandScopeCheck&&commands.some(cmd=>cmd.capabilityId)){need(commands.some(cmd=>!cmd.capabilityId||homeIds.has(cmd.capabilityId)),'当前首页能力（'+choices(homeIds)+'）缺少匹配的业务指令，请同步更新 commands 或使用 scripts/commands.cjs 按场景生成');}
 const scenarios=array(c.scenarios,'scenarios');need(scenarios.length>0,'至少需要一个推荐场景');for(const s of scenarios){need(['scenario-query','scenario-mining','scenario-rule','scenario-check'].includes(s.icon),'推荐场景 icon 必须引用已包含的场景素材');need(nonempty(s.title)&&nonempty(s.prompt),'推荐场景缺少标题或提示词');if(s.commandId)need(commandIds.has(s.commandId),'推荐场景引用未知指令');}const templates=array(c.templates,'templates');unique(templates,'id','模板');for(const t of templates){need(['template-rule','template-device','template-change','template-query','template-set'].includes(t.icon),'模板 icon 必须引用已包含的模板素材');need(nonempty(t.id)&&nonempty(t.label)&&nonempty(t.prompt)&&nonempty(t.category),'模板缺少必要字段');if(t.commandId)need(commandIds.has(t.commandId),'模板 '+t.id+' 引用未知指令：'+t.commandId);}
 if(c.map?.useSourceArtwork){need(c.map.width===1354.487061&&c.map.height===1000.278442&&c.map.background==='./assets/uploads/pixso-home-map/map-geography.svg','原矢量图模式必须保留原底图尺寸和素材；换底图请设 useSourceArtwork 为 false');const source=[['xisanqi','西三旗',946.19165,426.261047],['jiading','嘉定',1012.19067,672.260315],['waigaoqiao','外高桥',1103.75854,688.433411]];need(objects.length===3&&source.every(([id,name,x,y])=>objects.some(o=>o.id===id&&o.name===name&&o.x===x&&o.y===y)),'对象名称/位置改变后必须将 map.useSourceArtwork 设为 false，避免原矢量文字与新业务不一致');}
 for(const edge of c.map?.edges||[])need(objIds.has(edge.from)&&objIds.has(edge.to),'地图关系引用未知对象');
 if(c.map?.topologyArtwork!==undefined){
  need(c.map.topologyArtwork==='pixso-light-3-83086','map.topologyArtwork 仅支持当前浅色正常支行稿 pixso-light-3-83086');
  need(!c.map.useSourceArtwork&&!(c.map.edges||[]).length,'当前浅色支行稿不与旧 useSourceArtwork 或自定义 edges 叠加');
  need(c.map.width===1354.487061&&c.map.height===1000.278442&&c.map.background==='./assets/uploads/pixso-home-map/map-geography.svg','当前浅色支行稿限定随包底图与逻辑尺寸；换地图请移除 topologyArtwork');
  const anchors=[['xisanqi','西三旗',946.19165,426.261047],['jiading','嘉定',1012.19067,672.260315],['waigaoqiao','外高桥',1103.75854,688.433411]];
  need(objects.length===3&&anchors.every(([id,name,x,y])=>objects.some(o=>o.id===id&&o.name===name&&o.x===x&&o.y===y)),'当前浅色支行稿限定三个既有数据中心锚点；更换业务对象请移除 topologyArtwork');
 }
 need(c.runtime&&typeof c.runtime.demo==='boolean','runtime.demo 必须显式声明');need(!c.runtime?.autoAdvance,'此模板不支持伪造自动推进；autoAdvance 请设 false');if(c.runtime?.now)need(Number.isFinite(Date.parse(c.runtime.now)),'runtime.now 不是有效时间');
 if(c.runtime?.timezone!==undefined)need(isTimeZone(c.runtime.timezone),'runtime.timezone 必须是有效时区，例如 Asia/Shanghai');
 need(isAssetPath(c.map?.background),'map.background 必须指定 ./assets/ 内的底图文件，请使用正斜杠');
 for(const [field,asset] of [['brand.logo',c.brand?.logo],['agent.welcomeLogo',c.agent?.welcomeLogo]]){
  if(asset!=null&&asset!=='')need(isAssetPath(asset),`${field} 必须指向 ./assets/ 内的文件，请使用正斜杠`);
 }
 const tokenContract=JSON.parse(fs.readFileSync(path.join(__dirname,'../assets/style/adn-tokens.json'))).tokens;
 for(const [key,value] of Object.entries(c.appearance?.tokens||{})){
  const type=tokenContract[key]?.type||(['--brand-30','--brand-40','--brand-50','--focus-ring','--primary'].includes(key)?'color':null);
  need(!!type,'不支持的外观变量：'+key);
  const length=typeof value==='string'&&/^(?:0|[0-9]+(?:\.[0-9]+)?(?:px|rem))$/.test(value);
  need(type==='color'?typeof value==='string'&&/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value):type==='font-weight'?['400','500','700'].includes(value):type==='length'&&length&&parseFloat(value)*(value.endsWith('rem')?16:1)<=(['--adn-home-map-control-height','--adn-home-event-height'].includes(key)?128:64),'外观变量类型或范围无效：'+key);
 }
 if(c.appearance?.theme!==undefined)need(['light','dark'].includes(c.appearance.theme),'appearance.theme 只能为 light 或 dark');
 errors.push(...require('./validate-charts.cjs').validateCharts(c));
 if(!errors.length&&Array.isArray(c.homeScopeProfiles)){
  try{
   const {resolveHomeScope}=require('../src/home-scope.js');
   for(const id of c.homeCardIds||c.capabilities.slice(0,1).map(cap=>cap.id))resolveHomeScope(c,[id]);
   for(const profile of c.homeScopeProfiles){
    const scoped={...resolveHomeScope(c,profile.capabilityIds),homeScopeProfiles:undefined};
    errors.push(...validate(scoped,{skipCommandScopeCheck:true}).map(message=>'业务范围 '+profile.id+'：'+message));
   }
  }catch(error){errors.push(error.message);}
 }
 return errors;
}
const {loadConfig}=require('./load-config.cjs');
module.exports={validate,loadConfig};
if(require.main===module){try{const file=process.argv[2]||path.join(__dirname,'../business.config.json'),errors=validate(require('../src/home-scope.js').resolveHomeScope(loadConfig(file)));if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('配置有效');}catch(e){console.error(e.message);process.exitCode=1;}}
