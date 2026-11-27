// Lean ICT-coder build checks, adapted from its build.mjs. No extra packages.
const fs=require('node:fs'),path=require('node:path');
const banned=new Set(['Layout','Grid','Row','Col','Flex','Space','Card','Skeleton','Masonry','Popconfirm','Watermark','Typography','List','Listy','QRCode','Tour','Statistic','FloatButton','Mentions','Descriptions','Affix','Avatar','Transfer','Result','Upload','Alert','AutoComplete','Splitter','Image','Calendar','Form']);
function bindTokens(root){
 const file=path.join(root,'assets/style/theme.css'),registry=JSON.parse(fs.readFileSync(path.join(root,'assets/style/adn-tokens.json'))),marker='/* ADN component token bindings */';
 const current=fs.readFileSync(file,'utf8').split(marker)[0].trimEnd();
 const css=Object.entries(registry.tokens).map(([name,token])=>{
  if(!/^--adn-home-[a-z-]+$/.test(name)||!['color','length','font-weight','shadow'].includes(token.type)||typeof token.value!=='string'||/[;{}<>]/.test(token.value))throw Error('Invalid ADN token: '+name);
  return `  ${name}: ${token.value};`;
 }).join('\n');
 const next=current+'\n\n'+marker+'\n:root {\n'+css+'\n}\n';
 if(next!==fs.readFileSync(file,'utf8'))fs.writeFileSync(file,next);
 return registry.tokens;
}
function check(root,modules,styles){
 const defined=new Set(),errors=[];
 const css=[...['base','light','theme','dark','ant'].map(n=>'assets/style/'+n+'.css'),...styles].map(file=>[file,fs.readFileSync(path.join(root,file),'utf8')]);
 for(const [,text]of css)for(const m of text.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g))defined.add(m[1]);
 for(const file of modules){const text=fs.readFileSync(path.join(root,file),'utf8');for(const m of text.matchAll(/['"](--[a-zA-Z0-9-]+)['"]\s*:|setProperty\(['"](--[a-zA-Z0-9-]+)['"]/g))defined.add(m[1]||m[2]);}
 for(const [file,text]of css){
  // @font-face descriptors require literal weights, even when the component uses a token.
  if(/@font-face\s*\{[^}]*font-weight\s*:\s*var\(/i.test(text))errors.push(file+': invalid variable in @font-face weight');
  if(file.startsWith('assets/style/'))continue;
  if(!file.startsWith('assets/style/')&&/^\s*(?::root|\.dark)\s*\{/m.test(text))errors.push(file+': unscoped theme rule');
  for(const m of text.matchAll(/var\((--[a-zA-Z0-9-]+)/g))if(!defined.has(m[1]))errors.push(file+': unknown token '+m[1]);
 }
 for(const file of modules){
  if(!/\.(jsx|js)$/.test(file))continue;
  const text=fs.readFileSync(path.join(root,file),'utf8');
  if(/from\s*['"]@ant-design\/icons['"]/.test(text))errors.push(file+': use bundled Lucide or user-provided assets');
  for(const m of text.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]antd['"]/g))for(const name of m[1].split(',').map(x=>x.trim()))if(banned.has(name))errors.push(file+': banned antd component '+name);
  if(/darkAlgorithm|antd\.Form\b|<Form[\s.>]/.test(text))errors.push(file+': unsupported form or theme path');
 }
 if(errors.length)throw Error('ICT checks failed:\n'+[...new Set(errors)].join('\n'));
 return {engine:'ict-coder lean checks + Node precompiled JSX',tokens:defined.size,modules:modules.length,styles:styles.length};
}
module.exports={bindTokens,check};
