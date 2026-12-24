try {
const fs=require('fs'),path=require('path'),vm=require('vm');
const {loadConfig}=require('./load-config.cjs');
const root=path.resolve(__dirname,'..'),rawConfig=loadConfig(path.join(root,'business.config.json'));
const {resolveHomeScope}=require('../src/home-scope.js'),config=resolveHomeScope(rawConfig);
const {navigationIcons}=require('../src/views/left-rail/navigation-icons.js');
for(const [item,variants] of Object.entries(navigationIcons)){
  for(const theme of ['light','dark']){
    const asset=variants[theme];
    const entry=asset&&fs.statSync(path.join(root,asset),{throwIfNoEntry:false});
    if(!entry?.isFile()||entry.size===0)throw Error('Missing navigation icon: '+item+' ('+theme+') '+asset);
  }
}
const ict=require('./ict-check.cjs');ict.bindTokens(root);
const errors=require('./validate-config.cjs').validate(config);if(errors.length)throw Error(errors.join('\n'));
require('./examples/data-center-legacy.cjs').upgradeBundledExamples(rawConfig);
for(const [field,asset] of [
  ['brand.logo',config.brand.logo],
  ['agent.welcomeLogo',config.agent.welcomeLogo],
  ...(!config.agent.welcomeLogo||['./assets/uploads/pixso-ai-welcome/brand.svg','./assets/uploads/pixso-ai-welcome/brand-light.svg'].includes(config.agent.welcomeLogo)?[
    ['Aico welcome logo','./assets/uploads/pixso-ai-welcome/brand.svg'],
    ['Aico welcome logo.light','./assets/uploads/pixso-ai-welcome/brand-light.svg'],
  ]:[]),
  ['map.background',config.map.background],
  ...['fault.svg','event-manual.svg','event-review.svg','event-processing.svg','pin.svg'].map(name=>['Light sidebar icon','./assets/uploads/pixso-home-light/'+name]),
  ...config.capabilities.map(cap=>['capabilities.iconSrc',cap.iconSrc]),
  ...config.capabilities.map(cap=>['capabilities.homeMetric.artwork',cap.homeMetric?.artwork]),
  ...config.summaryMetrics.map(metric=>['summaryMetrics.artwork',metric.artwork]),
  ...config.summaryMetrics.map(metric=>['summaryMetrics.artworkDark',metric.artworkDark]),
  ...(rawConfig.homeScopeProfiles||[]).flatMap(profile=>profile.summaryMetrics.flatMap(metric=>[['homeScopeProfiles.'+profile.id+'.artwork',metric.artwork],['homeScopeProfiles.'+profile.id+'.artworkDark',metric.artworkDark]])),
  ...['eventDetails','exampleEventDetails'].flatMap(field=>Object.values(rawConfig[field]||{}).flatMap(detail=>detail.artifacts.map(artifact=>[field+'.artifacts.iconSrc',artifact.iconSrc]))),
]){
  if(!asset)continue;
  const entry=fs.statSync(path.join(root,asset),{throwIfNoEntry:false});
  if(!entry?.isFile())throw Error(`${field} must point to an existing file: ${asset}`);
}
fs.writeFileSync(path.join(root,'src/business-config.js'),'// Generated from business.config.json. Edit the JSON, then rebuild.\nimport {resolveHomeScope} from "./home-scope.js";\nconst rawConfig = '+JSON.stringify(rawConfig)+';\nexport default resolveHomeScope(rawConfig);\n');
const Babel=require(path.join(root,'assets/library/babel.min.js')),modules=new Map(),styles=new Set();
const externals={react:'React','react-dom':'ReactDOM','react-dom/client':'ReactDOM',antd:'antd',dayjs:'dayjs','react/jsx-runtime':'ReactJsxRuntime'};
function visit(id){if(id.endsWith('.css')){styles.add(id);return;}if(modules.has(id))return;
 const source=fs.readFileSync(path.join(root,id),'utf8'),code=id.endsWith('.cjs')?source:Babel.transform(source,{filename:id,presets:[['react',{runtime:'classic'}]],plugins:['transform-modules-commonjs'],sourceType:'module',comments:true}).code;new vm.Script('(function(require,module,exports){'+code+'\n})',{filename:id});modules.set(id,{code,deps:{}});
 for(const match of code.matchAll(/\brequire\(["']([^"']+)["']\)/g)){const spec=match[1];if(spec.startsWith('.')){const dep=path.posix.normalize(path.posix.join(path.posix.dirname(id),spec));modules.get(id).deps[spec]=dep;visit(dep);}else if(spec==='border-beam'||spec==='generative-loaders'||spec==='generative-loaders/styles.css'){const dep=spec==='border-beam'?'assets/library/border-beam/index.cjs':spec==='generative-loaders'?'assets/library/generative-loaders/index.cjs':'assets/library/generative-loaders/styles.css';modules.get(id).deps[spec]=dep;visit(dep);}else if(!externals[spec])throw Error('Unsupported dependency '+spec+' in '+id);}}
visit('app.jsx');
const ictReport=ict.check(root,[...modules.keys()],[...styles]);
// The ICT stylesheet normally resolves ../font/ from assets/style/. Inline CSS
// resolves URLs from the preview document, including inside its srcdoc frame.
function inlineThemeSheet(name){
 const sheet=fs.readFileSync(path.join(root,'assets/style',name+'.css'),'utf8');
 return sheet.replace(/url\((['"]?)\.\.\/font\/([^'")]+)\1\)/g,(match,quote,font)=>{
  const asset=path.posix.join('assets/font',font);
  if(!fs.existsSync(path.join(root,asset)))throw Error('Missing ICT font: '+asset);
  return "url('./"+asset+"')";
 });
}
const css=['base','light','theme','dark','ant'].map(inlineThemeSheet).join('\n')+'\n'+[...styles].map(id=>'/* '+id+' */\n'+fs.readFileSync(path.join(root,id),'utf8')).join('\n');
// Keep the complete offline library on disk, but ship only literal icon names used by
// this project's modules/config. Computed icon names can opt into --all-icons.
const iconLibrary=JSON.parse(fs.readFileSync(path.join(root,'assets/library/lucide-icon-nodes.json'),'utf8'));
const iconNames=new Set(['circle-help','circle-question-mark']);
for(const id of modules.keys()){
 if(id.startsWith('assets/map-data/'))continue;
 const source=fs.readFileSync(path.join(root,id),'utf8');
 if(!source.includes('<Icon')&&!source.includes('<Ic')&&id!=='src/business-config.js')continue;
 for(const match of source.matchAll(/["'`]([a-zA-Z][a-zA-Z0-9-]*)["'`]/g)){
  const name=match[1].replace(/([a-z0-9])([A-Z])/g,'$1-$2').toLowerCase();
  if(iconLibrary[name])iconNames.add(name);
 }
}
const includedIcons=process.argv.includes('--all-icons')?iconLibrary:Object.fromEntries([...iconNames].filter(name=>iconLibrary[name]).map(name=>[name,iconLibrary[name]]));
const lucide=JSON.stringify(includedIcons);
const bundle='const ReactJsxRuntime={Fragment:React.Fragment,jsx:(type,props,key)=>React.createElement(type,key===undefined?props:{...props,key}),jsxs:(type,props,key)=>React.createElement(type,key===undefined?props:{...props,key})};const LUCIDE='+lucide+';\n(function(){const modules={},cache={};const external={'+Object.entries(externals).map(([k,v])=>JSON.stringify(k)+':'+v).join(',')+'};\n'+[...modules].map(([id,m])=>'modules['+JSON.stringify(id)+']={deps:'+JSON.stringify(m.deps)+',run:function(require,module,exports){\n'+m.code+'\n}};').join('\n')+'\nfunction load(id){if(Object.hasOwn(external,id))return external[id];if(id.endsWith(".css"))return {};if(cache[id])return cache[id].exports;const record=modules[id];if(!record)throw Error("Missing module "+id);const module={exports:{}};cache[id]=module;record.run(spec=>load(record.deps[spec]||spec),module,module.exports);return module.exports;}const App=load("app.jsx").default;ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));})();';new vm.Script(bundle);
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const appHtml='<!doctype html><html lang="zh-CN" class="'+(config.appearance?.theme==='dark'?'dark':'')+'"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(config.agent.title)+'</title>'+['react.production.min.js','react-dom.production.min.js','dayjs.min.js','antd.min.js'].map(f=>'<script src="./assets/library/'+f+'"></script>').join('')+'<style>'+css+'</style></head><body><div id="root"></div><script>'+bundle.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
const html=require('./preview-page.cjs').renderPreviewPage({appHtml,title:config.agent.title});
fs.writeFileSync(path.join(root,'index.page.html'),html.replace(/\r\n?/g,'\n'));
const verified=!process.argv.includes('--no-verify')?require('./verify-build.cjs').verify(root):null;
fs.writeFileSync(path.join(root,'build-report.json'),JSON.stringify({ict:ictReport,verified:verified?{rootName:verified.rootName,antdVersion:verified.antdVersion}:null,modules:[...modules.keys()],styles:[...styles],title:config.agent.title,icons:Object.keys(includedIcons).length,availableIcons:Object.keys(iconLibrary).length},null,2));
if(ictReport.warnings?.length)for(const w of ictReport.warnings)console.log('WARN  '+w);
console.log('Built '+modules.size+' modules / '+styles.size+' styles → index.page.html');
console.log('RESULT: OK | index.page.html '+(verified?'verified (<'+verified.rootName+'/>, antd '+verified.antdVersion+')':'built'));

} catch(error) { console.error('RESULT: FAIL | '+error.message); process.exitCode=1; }
