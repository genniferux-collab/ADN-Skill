// Browser regression: open a real homepage card and observe the published local example, without advancing its clock.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
// Usage: node tests/live-event.cjs <linked-preview-url> [screenshot-directory]
// Serve the generated single-fault data center demo with its assets before running.
let preview;
try {
  const url = new URL(process.argv[2]);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Expected an HTTP preview URL');
  }
  preview = url.href;
} catch {
  console.error('Usage: node tests/live-event.cjs <linked-preview-url> [screenshot-directory]');
  console.error('Pass the HTTP(S) URL of a generated single-fault data center demo.');
  process.exit(2);
}
const { chromium } = require('playwright-core');
let out;
const id='dc-event-live-waigaoqiao-bgp';
const oldId='attention-demo-fault-running-0';
const finalId='wgq-bgp-recovery-report';
const evidence=[
 ['wgq-bgp-alert','wgq-bgp-alert-record'],
 ['wgq-bgp-diagnose','wgq-bgp-diagnostics'],
 ['wgq-bgp-mitigate','wgq-bgp-change-record'],
];
const allSteps=[...evidence.map(([step])=>step),'wgq-bgp-verify'];

const card=(frame,eventId=id)=>frame.locator('#fabric-home-events button[data-event-id="'+eventId+'"]');
const view=(frame,eventId=id)=>frame.locator('.suite-event-session:not([hidden]) [data-active-event-id="'+eventId+'"]');
const canvas=(session,ref)=>session.locator('[data-canvas-artifact="'+ref+'"]');
const step=(session,ref)=>session.locator('[data-lui-step="'+ref+'"]');
const tab=(frame,label)=>frame.getByRole('tab',{name:new RegExp('^'+label)});
async function shot(page,name){
 await page.mouse.move(2,2);
 const app=page.locator('#app-preview');
 await app.contentFrame().locator('body').evaluate(async root=>{
   await root.ownerDocument.fonts.ready;
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 });
 const bytes=await page.screenshot({path:path.join(out,name+'.png'),clip:await app.boundingBox()});
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1920,1080]);
}
async function homeCounts(frame,running,completed){
 const tabs=(await frame.locator('[id^="fabric-home-tab-"]').allInnerTexts()).map(s=>s.replace(/\s/g,''));
 assert.deepEqual(tabs,['全部6','待您接管1','处置中'+running]);
 const metrics=(await frame.locator('.fabric-home-metrics').innerText()).replace(/\s/g,'');
 const summary=(await frame.locator('.fabric-home-intro').innerText()).replace(/\s/g,'');
 assert.match(metrics,/8总任务数/);
 assert.ok(metrics.includes('处置中'+running),metrics);
 assert.ok(metrics.includes('已处置'+completed),metrics);
 assert.ok(summary.includes('8个故障任务') && summary.includes(running+'个正在处置中') && summary.includes(completed+'个已处置'),summary);
 return {tabs,summary,metrics};
}
async function back(session){
 await session.locator('.ck-lui').getByRole('button',{name:/^返回(首页)?$/}).click();
 await session.waitFor({state:'hidden'});
}
async function verifyPending(session){
 assert.equal(await session.locator('.ck-event').getAttribute('data-phase'),'running');
 assert.equal(await session.locator('.ck-lui .ck-final-artifact:visible').count(),0);
 assert.equal(await canvas(session,finalId).locator('.ck-content-reveal:visible').count(),0);
 assert.equal(await canvas(session,finalId).getByRole('heading').count(),0);
}
async function paint(session){
 return session.evaluate(container=>{
   function bg(css){return css.backgroundColor;}
   const find=selector=>container.querySelector(selector);
   const style=selector=>getComputedStyle(find(selector));
   const color=selector=>style(selector).color;
   const card=find('.ck-final-artifact');
   return {
     panel:bg(style('.ck-lui')), response:bg(style('.ck-generated')), bubble:bg(style('.ck-user-message')),
     text:color('.ck-generated'),userText:color('.ck-user-message'),canvas:bg(style('.ck-canvas')),
     composer:bg(style('.ck-composer')),runningText:find('.ck-step.is-running .ck-motion-title')?color('.ck-step.is-running .ck-motion-title'):null,
     finalSurface:card?getComputedStyle(card).backgroundColor:null, finalText:card?color('.ck-final-artifact strong'):null,
   };
 });
}
async function swatch(labelLocator,drawer=false){
 return labelLocator.evaluate((label,inDrawer)=>{
   const scope=getComputedStyle(label),dot=inDrawer?getComputedStyle(label.querySelector('i')):getComputedStyle(label,'::before');
   const context=document.createElement('canvas').getContext('2d');
   function value(cssValue){
     if(!cssValue.trim())return null;
     context.clearRect(0,0,1,1);context.fillStyle=cssValue;context.fillRect(0,0,1,1);
     return [...context.getImageData(0,0,1,1).data].map(x=>x.toString(16).padStart(2,'0')).join('');
   }
   const keys=['--home-status-processing','--home-status-resolved','--adn-home-running','--adn-home-completed','--color-info-primary','--color-success','--success'];
   return {label:label.textContent,color:dot.backgroundColor,rgba:value(dot.backgroundColor),
     tokens:Object.fromEntries(keys.map(key=>[key,value(scope.getPropertyValue(key))]))};
 },drawer);
}
async function cardIcon(frame,status,theme){
 const icon=card(frame).locator('.fabric-home-event-head .event-status');
 await icon.waitFor({state:'visible'});
 const src=await icon.evaluate(el=>getComputedStyle(el).getPropertyValue('--home-icon-source'));
 const expected=status==='processing'?['event-processing.svg','robot.svg']:['step-done-light.svg','step-done.svg'];
 assert.ok(src.includes(expected[theme==='dark'?1:0]),src);
 return src;
}
async function drawerSwatch(frame){
 const title=await card(frame).locator('.fabric-home-event-head b').innerText();
 await frame.getByRole('button',{name:'更多',exact:true}).click();
 const drawer=frame.getByRole('dialog',{name:'待您关注事件'});
 const row=drawer.getByRole('button',{name:title,exact:true}).locator('xpath=ancestor::tr[1]');
 const result=await swatch(row.locator('.skill-task-state'),true);
 result.surface=await drawer.evaluate(panel=>{
   const mask=panel.closest('.skill-execution-overlay');
   const reference=panel.ownerDocument.createElement('div');
   reference.style.cssText='position:absolute;background:var(--scrim);box-shadow:var(--shadow-l-md)';
   mask.append(reference);
   const style=getComputedStyle(reference);
   const value={mask:getComputedStyle(mask).backgroundColor,shadow:getComputedStyle(panel).boxShadow,
     expectedMask:style.backgroundColor,expectedShadow:style.boxShadow};
   reference.remove();
   return value;
 });
 assert.equal(result.surface.mask,result.surface.expectedMask);
 assert.equal(result.surface.shadow,result.surface.expectedShadow);
 assert.notEqual(result.surface.shadow,'none');
 await drawer.getByRole('button',{name:/关闭/}).click();
 await drawer.waitFor({state:'hidden'});
 return result;
}
function checkSwatch(color,token,theme){
 assert.ok(color.tokens[token],token+' must resolve in this element scope');
 assert.equal(color.rgba,color.tokens[token],color.label+' uses '+token);
 if(theme==='light') assert.equal(color.rgba,token==='--adn-home-running'?'2070f3ff':'09aa71ff');
}
async function firstStages(frame){
 const session=view(frame);
 await card(frame).click();
 await step(session,allSteps[0]).and(session.locator('.is-running')).waitFor();
 await verifyPending(session);
 assert.match(await session.locator('.ck-user-message').innerText(),/BGP/);
 return session;
}
async function observeStages(frame){
 await frame.locator('body').evaluate((body,{id,finalId})=>{
   const samples=[];
   const observe=()=>{
     const root=body.querySelector('[data-active-event-id="'+id+'"] .ck-event');
     if(!root)return;
     const slot=root.querySelector('[data-canvas-artifact="'+finalId+'"]');
     const sample={phase:root.dataset.phase,step:root.querySelector('.ck-step.is-running')?.dataset.luiStep||null,
       reportEarly:root.dataset.phase!=='complete'&&!!(root.querySelector('.ck-final-artifact')||
         (slot?.querySelector('.ck-content-reveal')&&slot.closest('.ck-artifact-slot')?.hidden===false))};
     if(JSON.stringify(samples.at(-1))!==JSON.stringify(sample))samples.push(sample);
   };
   const observer=new MutationObserver(observe);
   observer.observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-phase','hidden']});
   body.ownerDocument.defaultView.__qaEventSamples=samples;
 },{id,finalId});
}
async function loadDetailFonts(frame){
 return frame.locator('body').evaluate(async root=>{
   const fonts=root.ownerDocument.fonts, out=[];
   for(const weight of [400,500,700]){
     const font=weight+' 16px "HarmonyOS Sans"', text='外高桥故障处置报告';
     const loaded=await fonts.load(font,text);
     out.push({weight,available:fonts.check(font,text),faces:loaded.map(face=>[face.family,face.weight,face.status])});
   }
   return out;
 });
}

// A separate real browser page delivers one timer early. The two ordinary journeys always use the native clock.
async function earlyWakeup(browser){
 const page=await browser.newPage();
 try{
   await page.goto(preview);
   const frame=page.locator('#app-preview').contentFrame();
   await card(frame).waitFor();
   await frame.locator('body').evaluate(body=>{
     const win=body.ownerDocument.defaultView, native=win.setTimeout.bind(win);
     const result=win.__qaEarlyWake={earlyByMs:null,retryMs:null};
     let exercised=false,inside=false;
     win.setTimeout=function(fn,delay,...args){
       if(inside&&fn?.name==='onTick')result.retryMs=delay;
       if(!exercised&&fn?.name==='onTick'&&delay>800){
         exercised=true;
         const due=win.performance.now()+delay;
         return native(()=>{
           result.earlyByMs=due-win.performance.now();
           inside=true;
           try{fn(...args);}finally{inside=false;}
         },delay-480);
       }
       return native(fn,delay,...args);
     };
   });
   await card(frame).click();
   const session=view(frame);
   await session.locator('.ck-event[data-phase="complete"]').waitFor({timeout:50000});
   await session.locator('.ck-final-artifact[data-lui-artifact="'+finalId+'"]').waitFor();
   const result=await frame.locator('body').evaluate(body=>body.ownerDocument.defaultView.__qaEarlyWake);
   assert.ok(result.earlyByMs>50&&result.retryMs>0,JSON.stringify(result));
   return result;
 }finally{await page.close();}
}

async function runTheme(browser,theme){
 const context=await browser.newContext({viewport:{width:1976,height:1176},deviceScaleFactor:1});
 const page=await context.newPage(),errors=[],failed=[],fontRequests=new Map();
 page.setDefaultTimeout(15000);
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>{
   const filename=new URL(response.url()).pathname;
   if(response.status()>=400)failed.push([response.status(),filename]);
   if(filename.endsWith('.woff2'))fontRequests.set(filename,{status:response.status(),type:response.headers()['content-type']});
 });
 try{
   await page.goto(preview);
   await page.locator('#preview-size').selectOption('1920x1080');
   const frame=page.locator('#app-preview').contentFrame();
   await card(frame).waitFor();
   if(theme==='dark'){
     await frame.getByRole('button',{name:'切换主题',exact:true}).click();
     await frame.locator('html.dark').waitFor({state:'attached'});
   }
   await page.waitForLoadState('networkidle');
   const original=await homeCounts(frame,3,2);
   const fonts=await loadDetailFonts(frame);
   assert.ok(fonts.every(item=>item.available&&item.faces.some(face=>face[0].replace(/['"]/g,'')==='HarmonyOS Sans'&&face[1]===String(item.weight)&&face[2]==='loaded')));
   assert.equal(await frame.locator('#fabric-home-events [data-event-id]').count(),6);
   assert.equal(await frame.locator('#fabric-home-events [data-event-id*="replay-"]').count(),0);
   assert.equal(await card(frame).getAttribute('data-event-status'),'processing');
   const initialCard=(await card(frame).innerText()).trim();
   const activeSwatch=await cardIcon(frame,'processing',theme);
   assert.match(initialCard,/BGP/);
   assert.doesNotMatch(initialCard,/回放|12 条业务前缀全部恢复/);
   // More than a full 3.2s generation + 2s verification turn passes on the untouched homepage.
   await page.waitForTimeout(6300);
   assert.equal(await card(frame).innerText(),initialCard);
   assert.equal(await frame.locator('[data-active-event-id="'+id+'"]').count(),0);
   assert.deepEqual(await homeCounts(frame,3,2),original);
   await shot(page,theme+'-home-before');
   const activeDrawerSwatch=await drawerSwatch(frame);
   await tab(frame,'处置中').click();
   assert.equal(await frame.locator('#fabric-home-events [data-event-id]').count(),3);
   await observeStages(frame);
   const session=await firstStages(frame), stages=[allSteps[0]];
   const response=await session.locator('.ck-response-title').innerText();
   assert.doesNotMatch(response,/处置完成|已完成思考/);
   let leftColors;
   if(theme==='light'){
     await step(session,allSteps[1]).and(session.locator('.is-running')).waitFor();
     await verifyPending(session);
     await canvas(session,evidence[0][1]).locator('.ck-content-reveal').waitFor();
     leftColors=await paint(session);
     await shot(page,'light-running');
     await session.locator('.ck-event[data-phase="complete"]').waitFor({timeout:30000});
   }else{
     // Leave immediately and wait for the business timeline to advance while its page is hidden.
     await back(session);
     const hidden=frame.locator('.suite-event-session[hidden] [data-active-event-id="'+id+'"]');
     await step(hidden,allSteps[1]).and(hidden.locator('.is-running')).waitFor({state:'attached',timeout:25000});
     await card(frame).click();
     await step(session,allSteps[1]).and(session.locator('.is-running')).waitFor();
     stages.push('returned-at-'+allSteps[1]);
     await verifyPending(session);
     await canvas(session,evidence[0][1]).locator('.ck-content-reveal').waitFor();
     leftColors=await paint(session);
     await shot(page,'dark-running');
     await back(session);
     // The running tab must update while we stay here. Reopening must not be needed to finish the task.
     await tab(frame,'处置中').filter({hasText:/2/}).waitFor({timeout:60000});
     assert.equal(await card(frame).count(),0);
     await tab(frame,'全部').click();
     assert.equal(await card(frame).getAttribute('data-event-status'),'closed');
     await card(frame).click();
     await session.locator('.ck-event[data-phase="complete"]').waitFor();
     stages.push('completed-on-homepage');
   }
   const final=session.locator('.ck-final-artifact[data-lui-artifact="'+finalId+'"][data-result-kind=report]');
   await final.waitFor();
   assert.match((await session.locator('.ck-response-title').innerText()).trim(),/^(任务规划与执行\s*)?(处置完成|已处置|已完成)$/);
   assert.equal(await session.locator('.ck-final-artifact:visible').count(),1);
   const completedColors=await paint(session);
   const samples=await frame.locator('body').evaluate(body=>body.ownerDocument.defaultView.__qaEventSamples);
   assert.deepEqual([...new Set(samples.map(s=>s.step).filter(Boolean))],allSteps,'All four business steps must genuinely execute in order');
   assert.ok(samples.every(s=>!s.reportEarly),'The final report must stay unavailable until closure');
   const report=canvas(session,finalId);
   const title=await report.getByRole('heading').innerText();
   await final.getByRole('button',{name:'预览'+title}).click();
   await session.getByRole('tab',{name:title,selected:true}).waitFor();
   await session.getByRole('tab',{name:title}).press('Delete');
   await final.locator('strong').first().click();
   await report.and(session.locator('.is-highlight')).waitFor();
   const finalContents=await report.locator('.ck-artifact-body').innerText();
   assert.match(finalContents,/Established/);
   assert.match(finalContents,/12\s*\/\s*12/);
   await shot(page,theme+'-report');
   await report.press('Space');
   await final.and(session.locator('.is-highlight')).waitFor();
   const button=session.locator('.ck-response-title');
   if(await button.getAttribute('aria-expanded')==='false') await button.click();
   for(const [owner,ref] of evidence){
     const row=step(session,owner),heading=row.locator('.ck-step-heading > button').first();
     if(await heading.getAttribute('aria-expanded')!=='true') await heading.click();
     const chip=row.locator('.ck-artifact-tag[data-lui-artifact="'+ref+'"]');
     await chip.press('Enter');
     await canvas(session,ref).and(session.locator('.is-highlight')).waitFor();
   }
   assert.equal(await session.locator('.ck-artifact-tag[data-lui-artifact="'+finalId+'"]').count(),0);
   assert.equal(await session.getByRole('button',{name:'重新生成'}).isEnabled(),false);
   await back(session);
   await tab(frame,'全部').click();
   const finished=await homeCounts(frame,2,3);
   assert.equal(await card(frame).getAttribute('data-event-status'),'closed');
   const doneSwatch=await cardIcon(frame,'closed',theme);
   await shot(page,theme+'-home-after');
   const doneDrawerSwatch=await drawerSwatch(frame);
   assert.equal(activeDrawerSwatch.label,'处置中'); checkSwatch(activeDrawerSwatch,'--adn-home-running',theme);
   assert.equal(doneDrawerSwatch.label,'已处置'); checkSwatch(doneDrawerSwatch,'--adn-home-completed',theme);
   const previous=view(frame,oldId);
   await card(frame,oldId).click();
   assert.equal(await previous.locator('.ck-event').getAttribute('data-phase'),'running');
   assert.match(await previous.innerText(),/46%/);
   assert.match(await canvas(previous,'fault-ifit-session').innerText(),/377619\/1510479/);
   await back(previous);
   await card(frame).click();
   await final.waitFor();
   assert.equal(await session.locator('.ck-event').getAttribute('data-phase'),'complete');
   await back(session);
   assert.deepEqual(await homeCounts(frame,2,3),finished);
   assert.deepEqual(errors,[]);
   assert.deepEqual(failed,[]);
   for(const file of ['Regular','Medium','Bold']){
     const key='/assets/font/HarmonyOS_SansSC/'+file+'.woff2';
     assert.equal(fontRequests.get(key)?.status,200,key+' HTTP response');
     assert.match(fontRequests.get(key).type,/font\/woff2/);
   }
   return {theme,original,finished,initialCard,finalContents,stages,samples,leftColors,completedColors,activeSwatch,doneSwatch,activeDrawerSwatch,doneDrawerSwatch,fonts,fontRequests:Object.fromEntries(fontRequests),errors,failed};
 }catch(error){
   const state=await page.locator('#app-preview').contentFrame().locator('body').evaluate(body=>({
     samples:body.ownerDocument.defaultView.__qaEventSamples||[],
     tabs:[...body.querySelectorAll('[id^="fabric-home-tab-"]')].map(tab=>tab.textContent),
   })).catch(()=>null);
   throw new Error(theme+' failed: '+error.message+'; last rendered state '+JSON.stringify(state),{cause:error});
 }finally{await context.close();}
}
(async()=>{
 if (process.argv[3]) {
   out = path.resolve(process.argv[3]);
   await fs.mkdir(out, {recursive: true});
 } else {
   out = await fs.mkdtemp(path.join(os.tmpdir(), 'adn-live-event-'));
 }
 console.log('Screenshot directory:', out);
 const browser = await chromium.launch({
   headless: true,
   ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'}),
 });
 try{
   const attempts=await Promise.allSettled([...['light','dark'].map(theme=>runTheme(browser,theme)),earlyWakeup(browser)]);
   const failures=attempts.filter(r=>r.status==='rejected').map(r=>r.reason);
   if(failures.length) throw new AggregateError(failures,failures.map(e=>e.message).join(' / '));
   const [light,dark]=attempts.map(r=>r.value);
   for(const key of ['panel','response','bubble','text','userText','canvas']){
     assert.notEqual(light.leftColors[key],dark.leftColors[key],key+' must respond to the actual theme');
   }
   for(const key of ['finalSurface','finalText'])assert.notEqual(light.completedColors[key],dark.completedColors[key],key+' must follow the visible theme');
   assert.notEqual(light.activeDrawerSwatch.surface.mask,dark.activeDrawerSwatch.surface.mask);
   const earlyTimer=attempts[2].value;
   const result={preview,light,dark,earlyTimer};
   await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2)+'\n');
   console.log(JSON.stringify(result,null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
