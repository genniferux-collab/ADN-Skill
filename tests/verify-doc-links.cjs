// Usage: node tests/verify-doc-links.cjs [skill-directory]
const fs=require('node:fs'),path=require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..', 'adn-l4p2-suit'));
const files=[path.join(root,'SKILL.md')];
function walk(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,item.name);if(item.isDirectory())walk(file);else if(item.name.endsWith('.md'))files.push(file);}}
walk(path.join(root,'references'));
let checked=0,anchorsChecked=0;const missing=[],anchorCache=new Map();
function anchors(file){
 if(anchorCache.has(file))return anchorCache.get(file);
 const content=fs.readFileSync(file,'utf8').replace(/^\s*```[^\n]*\n[\s\S]*?^\s*```\s*$/gm,'');
 const ids=new Set(),counts=new Map();
 for(const match of content.matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)){
  const base=match[1].toLowerCase().replace(/<[^>]*>/g,'').replace(/[^\p{L}\p{N}\s_-]/gu,'').trim().replace(/\s+/g,'-');
  const count=counts.get(base)||0;counts.set(base,count+1);ids.add(base+(count?'-'+count:''));
 }
 anchorCache.set(file,ids);return ids;
}
for(const file of files){
 const markdown=fs.readFileSync(file,'utf8').replace(/^\s*```[^\n]*\n[\s\S]*?^\s*```\s*$/gm,'');
 for(const match of markdown.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){
  let target=match[1].trim().replace(/^<|>$/g,'').replace(/\s+"[^"]*"$/,'');
  if(/^(https?:|mailto:|codex:\/\/threads\/)/i.test(target))continue;
  const [resource,fragment]=target.split('#');
  target=decodeURIComponent(resource);
  checked++;
  const resolved=target?path.resolve(path.dirname(file),target):file;
  if(resolved!==root&&!resolved.startsWith(root+path.sep))missing.push(path.relative(root,file)+' -> outside package: '+target);
  else if(!fs.existsSync(resolved))missing.push(path.relative(root,file)+' -> '+target);
  else if(fragment&&resolved.endsWith('.md')){anchorsChecked++;if(!anchors(resolved).has(decodeURIComponent(fragment)))missing.push(path.relative(root,file)+' -> missing heading: '+target+'#'+fragment);}
 }
}
if(missing.length){console.error(missing.join('\n'));process.exitCode=1;}
else console.log(`All ${checked} local links and ${anchorsChecked} heading anchors resolve across ${files.length} documents.`);
