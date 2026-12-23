// Run from the maintenance checkout. No browser dependencies ship in the Skill.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {promisify} = require('node:util');
const exec = promisify(require('node:child_process').execFile);
const {serveFixture} = require('./preview-helper.cjs');
const skill = path.resolve(__dirname,'../adn-l4p2-suit');
const run = async (file,...args)=>{
  const {stdout} = await exec(process.execPath,[file,...args],{maxBuffer:8*1024*1024});
  if(file.endsWith('visual.cjs')) console.log(stdout);
  console.log('PASS',path.basename(file),stdout.split('\n').find(s=>/Screenshot directory|^\/|RESULT: OK/.test(s)) || '');
};
async function main(){
  for(const dep of ['playwright-core','sharp']) require.resolve(dep);
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'adn-quality-'));
  let server;
  try {
    await run(path.join(skill,'scripts/doctor.cjs'));
    await run(path.join(__dirname,'verify-doc-links.cjs'));
    await run(path.join(__dirname,'style-audit.cjs'));
    const dir = path.join(temp,'default');
    await run(path.join(skill,'scripts/create-project.cjs'),'--out',dir);
    await run(path.join(dir,'scripts/ict-check.cjs'),dir,'--strict-tokens');
    const local = await serveFixture(dir);
    server = local.server;
    const failed=[];
    for(const [file,...args] of [['live-event.cjs',local.url+'index.page.html'],['result-cards.cjs'],['quick-start.cjs'],['visual.cjs']]){
      try { await run(path.join(__dirname,file),...args); }
      catch(error){
        failed.push(file);
        console.error('FAIL',file,error.stderr || error.message,error.stdout || '');
      }
    }
    if(failed.length) throw Error('Failed suites: '+failed.join(', '));
  } finally {
    server?.close();
    fs.rmSync(temp,{recursive:true,force:true});
  }
}
main().catch(e=>{console.error(e.stderr || e.message,e.stdout || '');process.exitCode=1;});
