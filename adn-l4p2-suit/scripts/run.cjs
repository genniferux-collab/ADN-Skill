#!/usr/bin/env node
// Keep project creation and validation in the existing generator.
const path = require('node:path');
const fs = require('node:fs');
const {fork,execFileSync} = require('node:child_process');
const {parseArgs} = require('node:util');
const {presets, addPresetSceneToProject} = require('./scenarios.cjs');
const aliases = {
  '数通控制器合规检查':'configuration-check','数通分析器故障定界':'fault-isolation',
  compliance:'configuration-check', '合规检查':'configuration-check', '控制器':'configuration-check',
  '故障定界':'fault-isolation','分析器':'fault-isolation','故障治理':'fault-management',
  '配置生成':'configuration-create','基线挖掘':'baseline-mining','四卡':'data-center-four',
  '园区':'experience-optimize','园区体验优化':'experience-optimize'
};
const options = Object.fromEntries(['out','scene','config','assets','mode','delivery','project','case','target'].map(k=>[k,{type:'string'}]));
Object.assign(options,{set:{type:'string',multiple:true},'add-scene':{type:'string',multiple:true},serve:{type:'boolean'},append:{type:'boolean'},help:{type:'boolean'}});
function preview(dir){
  const child = fork(path.join(__dirname,'../assets/starter/scripts/preview.cjs'),[],{
    detached:true,stdio:['ignore','ignore','ignore','ipc'],env:{...process.env,ADN_PREVIEW_ROOT:dir}
  });
  child.once('error',err=>{console.error(err.message);process.exitCode=1;});
  child.once('exit',code=>{if(code){console.error('预览启动失败，请检查本机端口权限');process.exitCode=1;}});
  child.once('message',url=>{
    console.log('READY',url,'（30 分钟无请求自动关闭）');
    child.disconnect();
    child.unref();
  });
}
function main(){
  const {values:v}=parseArgs({options});
  if(v.help) return console.log('node scripts/run.cjs --out DIR [--scene NAME | --config FILE] [--assets DIR] [--mode home|linked|detail] [--delivery project|preview] [--serve]\n'+
    'node scripts/run.cjs --project DIR [--add-scene NAME ...] [--set key=value ...] [--case FILE --target demo|source [--append]] [--serve]\n'+
    ['default','compliance','fault-isolation',...Object.keys(presets)].join(', '));
  if(Boolean(v.project)===Boolean(v.out)) throw Error('新建用 --out 新目录；已有项目用 --project 原目录。');
  const dir=path.resolve(v.project||v.out);
  if(v.project){
    if(v.case && !v.target) throw Error('请用 --target demo 或 --target source 明确数据来源');
    if(fs.existsSync(dir)){
      const relative=path.relative(fs.realpathSync(path.join(__dirname,'..')),fs.realpathSync(dir));
      if(!path.isAbsolute(relative) && relative!=='..' && !relative.startsWith('..'+path.sep))
        throw Error('请指定 Skill 目录外的开发项目，禁止修改生成模板');
    }
    if(v.mode||v.scene||v.config||v.assets||v.delivery||(v.target&&!v.case)||(v.append&&!v.case)) throw Error('已有项目只接受 --add-scene、--set、--case（配合 --target）与 --serve');
    const call=(name,args=[])=>execFileSync(process.execPath,['scripts/'+name+'.cjs',...args],{cwd:dir,stdio:'inherit'});
    if(!fs.existsSync(path.join(dir,'business.config.json'))) throw Error('请选择含 business.config.json 的开发项目，精简预览不能编辑');
    if(v['add-scene']){
      for(const rawName of v['add-scene']){
        const sceneName=Object.hasOwn(aliases,rawName)?aliases[rawName]:rawName;
        if(!Object.hasOwn(presets,sceneName)) throw Error('未知预置场景：'+rawName+'，运行 --help 查看支持范围');
        const added=addPresetSceneToProject(dir,sceneName);
        console.log('Added scene:',sceneName,'cards='+added.homeCardIds.join(','),'event='+(added.eventId||'-'),'commands='+added.commandCount);
      }
    }
    if(v.set) call('patch-config',v.set.flatMap(x=>['--set',x]));
    if(v.case) call('upsert-case',['--case',path.resolve(v.case),...(v.target?['--target',v.target]:[]),...(v.append?[]:['--prepend'])]);
    call('build');
  } else {
    if(v.case||v.target||v.set||v['add-scene']) throw Error('修改配置或追加场景请使用 --project');
    if(v.scene&&v.config) throw Error('--scene 与 --config 不能同时指定');
    const args=['--out',dir];
    if(v.config){
      args.push('--config',path.resolve(v.config));
    } else {
      const scene=Object.hasOwn(aliases,v.scene)?aliases[v.scene]:v.scene||'default';
      if(scene==='fault-isolation'){
        args.push('--preset','fault-isolation');
        if(!v.mode) args.push('--mode','detail');
      } else if(scene!=='default'){
        if(!Object.hasOwn(presets,scene)) throw Error('未知场景，运行 --help 查看支持范围；自定义场景请用 --config');
        args.push('--preset',scene);
      }
    }
    if(v.assets) args.push('--assets',path.resolve(v.assets));
    for(const opt of ['mode','delivery']) if(v[opt]) args.push('--'+opt,v[opt]);
    require('./create-project.cjs').main(args);
  }
  if(!process.exitCode && v.serve) preview(dir);
}
try{main();}catch(e){console.error(e.message);process.exitCode=1;}
