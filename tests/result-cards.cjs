// Local visual regression. Only the temporary project receives fixture data and action adapters.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { execFileSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

// Maintainers: node tests/result-cards.cjs [linked-preview-url] [screenshot-directory]
// Requires Node, playwright-core and Chrome. Set CHROME_PATH to use a Chromium executable.
const skill = path.resolve(__dirname, '..', 'adn-l4p2-suit');
const defaultConfig = path.join(skill, 'assets/starter/business.config.json');
const originalPreview = process.argv[2];
let out;
const { chromium } = require('playwright-core');
const inspection = 'dc-event-inspection';
const cases = [
  ['document', 'attention-demo-fault-state-review', '应用互访工作流 V1.0'],
  ['report', 'attention-demo-fault-state-running', '配置生成报告'],
  ['pending', 'attention-demo-fault-state-queued', '空口侧高干扰'],
  ['processing', 'attention-demo-fault-state-paused', '空口侧高干扰'],
  ['closed', 'dc-event-baseline', '空口侧高干扰'],
];
const evidence = [
  ['observation', '网络环境信息采集', '综合办公楼 5F 的 AP-1 射频1检测到平均干扰率85%，持续10分钟，影响8个接入用户。'],
  ['cause', '根因定位', '扫频结果和同频、邻居冲突检测排除了内部 AP 间信道冲突。干扰源为外部设备，冲突信道为44。'],
  ['recommendation', '优化方案推荐', '对可用信道的质量与冲突风险进行评估后，建议将 AP-1 射频1的信道由44调整为149。'],
];

function fixtureDetail(config, eventId, kind, title) {
  const record = config.attentionEvents.find(item => item.id === eventId);
  const alarm = !['report','document'].includes(kind);
  const sections = evidence.map(([id, label, value]) => ({
    id, title:label, kind:'ordinary', surface:'plain', summary:value,
    ...(alarm&&id==='observation'?{summaryEmphasis:'平均干扰率85%'}:{}),
    content:{type:'facts', fields:[{label:'观测记录',value}]},
  }));
  const result = {
    id:'final-result', title, kind:'ordinary', surface:'plain',
    artifactType:alarm?'alarm':kind,
    summary:alarm?'检测到AP-1平均干扰率85%，推荐将AP-1的射频1信道由44调整为149。':'核心区应用互访配置已生成，按两台交换机的差异整理申请。操作前请复核影响范围与业务依赖。',
    content:{type:'facts',fields:[{label:'核验范围',value:'嘉定DC · 核心区'}]},
  };
  if (!alarm) result.timestamp = '2026-06-23 13:56:32';
  if (kind === 'document') result.statusLabel = '待试运行';
  if (alarm) Object.assign(result,{
    dispositionStatus:kind,summaryEmphasis:'44调整为149',evidenceIds:sections.map(section=>section.id),
  });
  if (kind === 'report') result.actions = [{id:'download-fixture',label:'下载'}, {id:'send-fixture',label:'发送'}];
  if (kind === 'pending') result.actions = [{id:'confirm-fixture',label:'确认下发'}, {id:'ignore-fixture',label:'忽略'}];
  return {
    event:{id:record.id,title:record.title,prompt:record.title,responseTitle:record.status,summary:'已汇总当前记录。'},
    phase:'complete',completeBehavior:'collapsed',motion:{enabled:false},
    steps:[{id:'inspect',title:'核验记录',completed:true,artifactIds:[...sections.map(section=>section.id),result.id]}],
    finalArtifactId:result.id,artifacts:[...sections,result],
  };
}

async function generate(root, name, config) {
  const file = path.join(root, name+'.json');
  const target = path.join(root, name);
  await fs.writeFile(file,JSON.stringify(config));
  execFileSync(process.execPath,[path.join(skill,'scripts/create-project.cjs'),'--out',target,'--config',file,'--mode','linked'],{stdio:'pipe'});
  return target;
}

async function serveFixture(root) {
  const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp'};
  const server=http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    try {
      const data=await fs.readFile(file);
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);
    } catch {res.writeHead(404).end();}
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  return {server,url:'http://127.0.0.1:'+server.address().port+'/'};
}

async function openPreview(browser,url) {
  const page = await browser.newPage({viewport:{width:1976,height:1176},deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror', error=>errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.goto(url);
  await page.locator('#preview-size').selectOption('1920x1080');
  const border=page.locator('#app-preview');
  const frame=border.contentFrame();
  const home=frame.locator('#fabric-home-events button[data-event-id]');
  await home.first().waitFor();
  await frame.locator('body').evaluate(body=>body.ownerDocument.fonts.ready.then(()=>undefined));
  return {page,frame,border,home,errors};
}

async function enter(ui,id) {
  const trigger=ui.frame.locator('#fabric-home-events button[data-event-id="'+id+'"]');
  await trigger.click();
  const session=ui.frame.locator('.suite-event-session:not([hidden]) [data-active-event-id="'+id+'"]');
  const left=session.locator('.ck-lui');
  const card=left.locator('.ck-final-artifact');
  await card.waitFor();
  return {trigger,session,left,card};
}

async function back(detail) {
  const {trigger,left} = detail;
  await left.getByRole('button',{name:/^返回(首页)?$/}).click();
  await trigger.waitFor();
  assert.ok(await trigger.isVisible());
}

async function shot(locator,name) {
  await locator.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
}

async function readAppearance(card) {
  return card.evaluate(node=>['','::before','::after'].map(pseudo=>{
    const css=getComputedStyle(node,pseudo || null);
    return [css.backgroundColor,css.backgroundImage,css.borderColor,css.outline,css.boxShadow,css.opacity].join(' ');
  }).join(' | '));
}

async function locateResult(detail, id, title) {
  const {card,session}=detail;
  const canvas=session.locator('[data-canvas-artifact="'+id+'"]');
  const preview=card.getByRole('button',{name:'预览'+title,exact:true});
  const locate=card.locator('.ck-result-locate');
  await (await preview.count()?preview:locate).press('Enter');
  await canvas.and(session.locator('.is-highlight')).waitFor();
  await canvas.press('Space');
  await card.and(session.locator('.is-highlight')).waitFor();
  assert.ok((await card.innerText()).includes(title));
  return canvas;
}

async function actual(browser, url) {
  const ui=await openPreview(browser,url);
  try {
    assert.equal(await ui.home.first().getAttribute('data-event-id'),inspection,'The first actual attention event must be the periodic inspection');
    const detail=await enter(ui,inspection);
    const {card,session,left}=detail;
    assert.equal(await card.getAttribute('data-result-kind'),'report');
    assert.match(await card.innerText(),/周期检查报告/);
    assert.equal(await card.locator('[data-result-action]').count(),0);
    await ui.page.mouse.move(5,5);
    await shot(ui.border,'01-periodic-inspection');
    await shot(card,'02-periodic-report-card');
    await card.getByRole('button',{name:'预览周期检查报告'}).click();
    await session.locator('[data-canvas-artifact="inspection-summary"].is-highlight').waitFor();
    await ui.page.mouse.move(5,5);
    await shot(ui.border,'03-periodic-report-located');
    const report=session.locator('[data-canvas-artifact="inspection-summary"]');
    await report.press('Space');
    await card.and(session.locator('.is-highlight')).waitFor();
    assert.match(await report.innerText(),/76/);
    await report.getByRole('button',{name:/新开页签/}).click();
    await session.getByRole('tab',{name:'周期检查报告'}).waitFor();
    await session.getByRole('tab',{name:'周期检查报告'}).press('Delete');
    assert.equal(await session.getByRole('tab',{name:'全景画布'}).getAttribute('aria-selected'),'true');
    await left.locator('.ck-response-title').click();
    const step=left.locator('[data-lui-step="check"]');
    const heading=step.getByRole('button',{name:'执行基线检查',exact:true});
    if(await heading.getAttribute('aria-expanded')==='false') await heading.click();
    const chip=step.getByRole('button',{name:'不合规规则明细',exact:true});
    await chip.press('Enter');
    await session.locator('[data-canvas-artifact="inspection-findings"].is-highlight').waitFor();
    await back(detail);
    assert.equal(await ui.home.first().getAttribute('data-event-id'),inspection);
    assert.deepEqual(ui.errors,[]);
  } finally {await ui.page.close();}
}

async function missingActions(browser,url) {
  const ui=await openPreview(browser,url);
  try {
    for (const [kind,id] of cases.filter(item=>['pending','report'].includes(item[0]))) {
      const detail=await enter(ui,id);
      assert.equal(await detail.card.locator('[data-result-action]').count(),0,kind+' must omit actions without a real callback');
      await back(detail);
    }
    assert.deepEqual(ui.errors,[]);
  } finally {await ui.page.close();}
}

async function checkAlarmEmphasis(card) {
  const summary=card.locator('.ck-result-summary-emphasis');
  assert.equal(await summary.innerText(),'44调整为149');
  const gradient=await summary.evaluate(mark=>getComputedStyle(mark).backgroundImage);
  assert.match(gradient,/linear-gradient/);
  const evidenceMark=card.locator('.ck-result-metric-emphasis');
  assert.equal(await evidenceMark.innerText(),'平均干扰率85%');
  const colors=await evidenceMark.evaluate(mark=>[getComputedStyle(mark).color,getComputedStyle(mark.parentElement).color]);
  assert.notEqual(colors[0],colors[1]);
}

async function variants(browser,url) {
  const ui=await openPreview(browser,url);
  const results=[];
  try {
    for (const [kind,id,title] of cases) {
      const detail=await enter(ui,id);
      const {card,session}=detail;
      const alarm=!['report','document'].includes(kind);
      assert.equal(await card.getAttribute('data-result-kind'),alarm?'alarm':kind);
      if(alarm) assert.equal(await card.getAttribute('data-disposition'),kind);
      assert.match(await card.innerText(),new RegExp(title));
      const labels={pending:'待决策',processing:'处置中',closed:'已处置',document:'待试运行'};
      if(labels[kind]) assert.ok((await card.innerText()).includes(labels[kind]),kind+' status');
      assert.equal(await card.locator('.ck-preview').count(),kind==='report'?1:0);
      await ui.page.mouse.move(5,5);
      const normal=await readAppearance(card);
      await shot(card,kind+'-default');
      await card.hover();
      await shot(card,kind+'-hover');
      const hover=await readAppearance(card);
      assert.notEqual(hover,normal,kind+' should visibly react to hover');
      if(alarm) {
        const toggle=card.locator('.ck-result-toggle');
        assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        await toggle.press('Space');
        assert.equal(await toggle.getAttribute('aria-expanded'),'true');
        const links=card.locator('[data-result-evidence]');
        assert.equal(await links.count(),evidence.length);
        for(const [evidenceId,title] of evidence){
          const link=card.locator('[data-result-evidence="'+evidenceId+'"]');
          await link.press('Enter');
          const target=session.locator('[data-canvas-artifact="'+evidenceId+'"].is-highlight');
          await target.waitFor();
          assert.match(await target.innerText(),new RegExp(title));
        }
        await card.locator('.ck-result-evidence p').first().click();
        await ui.page.mouse.move(5,5);
        await checkAlarmEmphasis(card);
        await shot(card,kind+'-expanded');
        if(kind==='pending'){
          const theme=ui.frame.getByRole('button',{name:'切换主题',exact:true});
          await theme.click();
          await ui.frame.locator('html:not(.dark)').waitFor({state:'attached'});
          await checkAlarmEmphasis(card);
          await ui.page.mouse.move(5,5);
          await shot(card,'pending-expanded-light');
          await theme.click();
          await ui.frame.locator('html.dark').waitFor({state:'attached'});
        }
        await toggle.press('Enter');
        assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        assert.equal(await card.locator('[data-result-evidence]:visible').count(),0);
      }
      if(!alarm) assert.equal(await card.locator('.ck-result-summary-emphasis,.ck-result-metric-emphasis').count(),0);
      const actions=card.locator('[data-result-action]');
      const configured=kind==='report'?['download-fixture','send-fixture']:kind==='pending'?['confirm-fixture','ignore-fixture']:[];
      assert.equal(await actions.count(),configured.length);
      for(const actionId of configured) {
        const before=await session.locator('[data-canvas-artifact="final-result"].is-highlight').count();
        await card.locator('[data-result-action="'+actionId+'"]').press('Enter');
        const last=await ui.frame.locator('body').evaluate(node=>node.ownerDocument.defaultView.__qaResultActions.at(-1));
        assert.equal(last.actionId,actionId);
        assert.equal(last.artifactId,'final-result');
        assert.equal(last.eventId,id);
        assert.equal(await session.locator('[data-canvas-artifact="final-result"].is-highlight').count(),before);
      }
      await locateResult(detail,'final-result',title);
      await ui.page.mouse.move(5,5);
      await shot(card,kind+'-located');
      await back(detail);
      results.push({kind,eventId:id,actions:configured,evidence:alarm?evidence.length:0});
    }
    assert.deepEqual(ui.errors,[]);
  } finally {await ui.page.close();}
  return results;
}

async function visualOverview(browser) {
  const screenshotNames=[
    ['document-default','文档'],['report-default','报告'],
    ['pending-default','待决策'],['processing-default','处置中'],
    ['closed-default','已处置'],['pending-expanded','展开证据'],
  ];
  const blocks=await Promise.all(screenshotNames.map(async ([file,label])=>{
    const bytes=await fs.readFile(path.join(out,file+'.png'));
    return '<section><h2>'+label+'</h2><img alt="" src="data:image/png;base64,'+bytes.toString('base64')+'"></section>';
  }));
  const page=await browser.newPage({deviceScaleFactor:1,viewport:{width:1054,height:1000}});
  try {
    await page.setContent('<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#222;color:#fff;font:16px -apple-system,sans-serif}main{display:grid;grid-template-columns:repeat(2,1fr);gap:24px;padding:20px;width:1054px}h2{font-size:16px;margin:0 0 10px}img{display:block;width:100%;height:auto}</style><main>'+blocks.join('')+'</main>');
    await shot(page.locator('main'),'04-result-card-examples');
  } finally {await page.close();}
}

async function main() {
  out = process.argv[3] ? path.resolve(process.argv[3]) : await fs.mkdtemp(path.join(os.tmpdir(),'adn-result-card-screenshots-'));
  await fs.mkdir(out,{recursive:true});
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'adn-result-cards-'));
  let browser,server;
  try {
    const config=JSON.parse(await fs.readFile(defaultConfig,'utf8'));
    config.homeCardIds=['fault','inspection'];
    const local=await serveFixture(temp);
    server=local.server;
    if(!originalPreview) await generate(temp,'primary',config);
    const primary=originalPreview || local.url+'primary/index.page.html';
    const fixture=structuredClone(config);
    fixture.appearance.theme='dark';
    for(const [kind,id,title] of cases) fixture.exampleEventDetails[id]=fixtureDetail(fixture,id,kind,title);
    const project=await generate(temp,'fixture',fixture);
    const fixtureUrl=local.url+'fixture/index.page.html';
    browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})});
    await actual(browser,primary);
    await missingActions(browser,fixtureUrl);
    // Only test callbacks are local. They never perform a business operation or network write.
    await fs.appendFile(path.join(project,'src/adapters.js'), `
adapters.artifactActions = {};
for (const id of ['download-fixture','send-fixture','confirm-fixture','ignore-fixture']) {
  adapters.artifactActions[id] = ({eventId, artifact, actionId}) => {
    (window.__qaResultActions ||= []).push({eventId, artifactId:artifact.id, actionId});
  };
}
`);
    execFileSync(process.execPath,['scripts/build.cjs'],{cwd:project,stdio:'pipe'});
    const checks=await variants(browser,fixtureUrl);
    await visualOverview(browser);
    const result={screenshots:out,primary:originalPreview||'local linked data-center example',cases:checks,actualPeriodicReport:'passed',missingCallbacks:'passed',pageErrors:[]};
    await fs.writeFile(path.join(out,'results.json'),JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify(result,null,2));
  } finally {
    await browser?.close();
    if(server) await new Promise(resolve=>server.close(resolve));
    await fs.rm(temp,{recursive:true,force:true});
  }
}

main().catch(error=>{console.error(error);process.exitCode=1;});
