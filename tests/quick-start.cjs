const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawnSync}=require('node:child_process');
const {launchBrowser,serveFixture,openPreview}=require('./preview-helper.cjs');
const skill=path.resolve(__dirname,'../adn-l4p2-suit');
const cli=path.join(skill,'scripts/run.cjs');
function invoke(args,error){
  const r=spawnSync(process.execPath,args,{encoding:'utf8',timeout:30000});
  if(r.error) throw r.error;
  if(error){assert.notEqual(r.status,0);assert.match(r.stderr,error);}
  else assert.equal(r.status,0,r.stderr);
  return r.stdout;
}
async function test(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ADN 预览-'));
  let browser,local;
  try {
    const project=path.join(dir,'controller'), draft=path.join(dir,'draft.json');
    const config=path.join(project,'business.config.json');
    const generated=invoke([cli,'--scene','compliance','--out',project]);
    assert.equal(generated.match(/Built /g).length,1);
    invoke([cli,'--out',project],/非空/);
    invoke([cli,'--scene','unknown','--out',path.join(dir,'invalid')],/未知场景/);
    const template=[path.join(project,'scripts/upsert-case.cjs'),'--template','compliance','--out',draft];
    const before=fs.readFileSync(config,'utf8');
    invoke([...template,'--object','unknown'],/jiading/);
    assert.ok(!fs.existsSync(draft));
    invoke([...template,'--title','周期复核','--object','jiading']);
    invoke(template,/EEXIST|已存在/);
    const payload=JSON.parse(fs.readFileSync(draft));
    assert.equal(payload.event.title,'周期复核');
    assert.equal(payload.tasks[0].id,payload.event.taskIds[0]);
    const invalid=path.join(dir,'invalid.json');
    fs.writeFileSync(invalid,JSON.stringify({...payload,event:{...payload.event,objectId:'bad'}}));
    invoke([cli,'--project',project,'--case',invalid,'--target','demo'],/objectId=bad.*jiading/);
    assert.equal(fs.readFileSync(config,'utf8'),before);
    invoke([cli,'--project',project,'--case',draft,'--target','demo']);
    invoke([cli,'--project',project,'--set','appearance.theme=dark']);
    invoke([cli,'--scene','故障定界','--out',path.join(dir,'analyzer'),'--delivery','preview']);
    local=await serveFixture(dir);
    browser=await launchBrowser();
    const ui=await openPreview(browser,local.url+'controller/index.page.html');
    await ui.frame.locator('html.dark').waitFor({state:'attached'});
    await ui.frame.locator('#fabric-home-metric-inspection').waitFor();
    await ui.frame.locator('[data-event-id="'+payload.event.id+'"]').click();
    await ui.frame.locator('[data-active-event-id="'+payload.event.id+'"] .ck-lui').waitFor();
    assert.deepEqual(ui.errors,[]);
    const page=await browser.newPage();
    await page.goto(local.url+'analyzer/index.page.html');
    const frame=page.frameLocator('#app-preview');
    await frame.locator('[data-active-event-id="attention-demo-fault-running-0"] [data-canvas-artifact="fault-ifit-session"]').waitFor({timeout:10000});
    console.log('PASS controller, draft, validation, update and analyzer detail');
  } finally {
    await browser?.close();
    local?.server.close();
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
test().catch(e=>{console.error(e);process.exitCode=1});
