// Maintenance only. Default mode never rewrites the reference images.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {launchBrowser,checkRenderedFonts} = require('./preview-helper.cjs');
const sharp = require('sharp');
const {serveFixture,openPreview,waitForLayout} = require('./preview-helper.cjs');
const presets = require('../adn-l4p2-suit/assets/scenarios/index.json');
const create = path.resolve(__dirname,'../adn-l4p2-suit/scripts/create-project.cjs');
const out = fs.mkdtempSync(path.join(os.tmpdir(),'adn-visual-'));
const base = path.join(__dirname,'visual-baseline');
const update = process.argv.includes('--update');
const failures = [];
const pending = new Map();
async function capture(ui,name){
  await ui.page.mouse.move(1,1);
  const home = ['home','home-dark','four','four-small'].includes(name);
  await waitForLayout(ui.frame.locator(home ? '.effectiveness-metrics:visible' : '.ck-canvas:visible').first());
  if(['home','home-dark','four-small'].includes(name))
    await checkRenderedFonts(ui.page,'.fabric-home-sidebar *');
  if(name==='attention-demo-fault-state-review')
    await checkRenderedFonts(ui.page,'.ck-lui *');
  const file=name+'.png';
  const shot=await ui.border.screenshot({animations:'disabled',caret:'hide',path:path.join(out,file)});
  const ref=path.join(base,file);
  const small=await sharp(shot).resize({width:640}).removeAlpha().png().toBuffer();
  if(update){pending.set(ref,small);return;}
  const rgb=buf=>sharp(buf).removeAlpha().raw().toBuffer();
  const a=await rgb(small),b=await rgb(ref);
  assert.equal(a.length,b.length,name+' size changed');
  let changed=0;
  for(let i=0;i<a.length;i+=3)
    if(Math.max(...[0,1,2].map(c=>Math.abs(a[i+c]-b[i+c])))>24) changed++;
  const ratio=changed*3/a.length;
  console.log(name,(100*ratio).toFixed(3)+'%');
  if(ratio>0.008){
    failures.push(name+' screenshot changed');
    const diff=Buffer.alloc(a.length);
    for(let i=0;i<a.length;i+=3){
      const hit=Math.max(...[0,1,2].map(c=>Math.abs(a[i+c]-b[i+c])))>24;
      const gray=Math.round(48+(a[i]+a[i+1]+a[i+2])*0.18);
      diff[i]=hit?255:gray;
      diff[i+1]=hit?0:gray;
      diff[i+2]=hit?68:gray;
    }
    const height=a.length/(640*3);
    const mask=await sharp(diff,{raw:{width:640,height,channels:3}}).png().toBuffer();
    // Baseline, actual, changed pixels. Keep original captures separate.
    await sharp({create:{width:1936,height,channels:3,background:'#ddd'}})
      .composite([ref,small,mask].map((input,i)=>({input,left:i*648,top:0})))
      .png().toFile(path.join(out,name+'-compare.png'));
  }
}
async function run(){
  console.log(out);
  const project=fs.mkdtempSync(path.join(os.tmpdir(),'adn-qa-'));
  let browser,server;
  try{
    const local=await serveFixture(project);
    server=local.server;
    browser=await launchBrowser();
    for(const [name,preset] of Object.entries({default:{cards:['fault']},...presets})){
      if(update && process.env.ADN_SCENARIO && name!==process.env.ADN_SCENARIO) continue;
      try {
        const dir=path.join(project,name);
        execFileSync(process.execPath,[create,'--out',dir,'--delivery','preview',...(name==='default'?[]:['--preset',name])]);
        assert.deepEqual(fs.readdirSync(dir).sort(),['assets','index.page.html']);
        const ui=await openPreview(browser,local.url+name+'/index.page.html');
        const {page,frame,home,errors}=ui;
        const cards=frame.locator('button.fabric-home-stat[id^="fabric-home-metric-"]');
        assert.equal(await cards.count(),preset.cards.length,name);
        if(name==='default'){
          await capture(ui,'home');
          await frame.getByRole('button',{name:'切换主题'}).click();
          await frame.locator('html.dark').waitFor({state:'attached'});
          await capture(ui,'home-dark');
          await frame.getByRole('button',{name:'切换主题'}).click();
        }
        if(name==='data-center-four'){
          await capture(ui,'four');
          const count=await home.count();
          const metrics=frame.locator('.effectiveness-metrics');
          const summary=await metrics.innerText();
          await frame.locator('#fabric-home-metric-inspection').click();
          assert.ok(await home.count()<count);
          assert.notEqual(await metrics.innerText(),summary);
          await frame.locator('.figma-map').click({position:{x:40,y:300}});
          await home.nth(count-1).waitFor({state:'attached'});
          assert.equal(await home.count(),count);
          assert.equal(await metrics.innerText(),summary);
          await page.locator('#preview-size').selectOption('1366x768');
          await capture(ui,'four-small');
        }
        const ids=name==='default'?['attention-demo-fault-running-0',...['paused','queued','review'].map(s=>'attention-demo-fault-state-'+s)]:preset.event?[preset.event]:[];
        for(const id of ids){
          await frame.locator('#fabric-home-events [data-event-id="'+id+'"]').click();
          const session=frame.locator('.suite-event-session:not([hidden]) [data-active-event-id="'+id+'"]');
          await session.locator('.ck-lui').waitFor();
          await session.locator('.ck-canvas').waitFor();
          if(name==='fault-management'){
            await session.locator('.ck-event[data-phase="complete"] .ck-final-artifact').waitFor({timeout:90000});
            assert.equal(await session.locator('.ck-final-artifact:visible').count(),1);
          }
          await capture(ui,id);
          await session.getByRole('button',{name:/^返回(首页)?$/}).click();
          await home.first().waitFor();
        }
        assert.deepEqual(errors,[]);
        await page.close();
        console.log('Functional checks passed',name);
      } catch(error) {
        if(update) throw error;
        failures.push(name+': '+error.message);
        console.error(name,error);
        for(const context of browser.contexts()) await context.close();
      }
    }
    assert.deepEqual(failures,[]);
    if(update){
      assert.ok(pending.size);
      fs.mkdirSync(base,{recursive:true});
      for(const [ref,image] of pending) fs.writeFileSync(ref,image);
    }
  }finally{
    await browser?.close();
    server?.close();
    fs.rmSync(project,{recursive:true,force:true});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
