const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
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
  page.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('/favicon.ico')) errors.push(r.url())});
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

// The preview may keep requesting assets after the visible layout is ready.
async function waitForLayout(target) {
  await target.waitFor({state:'visible',timeout:15000});
  await target.evaluate(async el=>{
    const doc=el.ownerDocument, win=doc.defaultView;
    await doc.fonts.ready;
    await Promise.all([...doc.images].filter(img=>img.loading!=='lazy' && img.getClientRects().length && img.currentSrc)
      .map(img=>img.decode().catch(()=>{if(!img.naturalWidth) throw Error('Image unavailable: '+img.currentSrc)})));
    let last='',stable=0;
    for(let i=0;i<120;i++){
      await new Promise(resolve=>win.requestAnimationFrame(resolve));
      const r=el.getBoundingClientRect();
      const key=[win.innerWidth,win.innerHeight,r.x,r.y,r.width,r.height,el.scrollHeight].join(',');
      stable=last===key && r.width && r.height ? stable+1 : 0;
      if(stable>=3)return;
      last=key;
    }
    throw Error('Preview layout did not settle: '+last);
  },null,{timeout:15000});
}

async function launchBrowser(){
  const {chromium}=require('playwright-core');
  const browser=await chromium.launch({
    headless:true,
    args:['--disable-lcd-text'],
    ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),
  });
  const version=browser.version();
  console.log('QA browser',version,process.platform,process.arch,'--disable-lcd-text');
  if(process.env.ADN_CHROME_VERSION && version!==process.env.ADN_CHROME_VERSION){
    await browser.close();
    throw Error('Chrome '+version+' does not match ADN_CHROME_VERSION='+process.env.ADN_CHROME_VERSION);
  }
  return browser;
}

// Check glyphs actually painted in the preview, not just registered font faces.
async function checkRenderedFonts(page,selector){
  const session=await page.context().newCDPSession(page);
  const send=(method,params)=>session.send(method,params);
  try{
    await send('DOM.enable');
    await send('CSS.enable');
    const {root}=await send('DOM.getDocument',{depth:1});
    const {nodeId}=await send('DOM.querySelector',{nodeId:root.nodeId,selector:'#app-preview'});
    const {node}=await send('DOM.describeNode',{nodeId,depth:1});
    const {nodeIds}=await send('DOM.querySelectorAll',{nodeId:node.contentDocument.nodeId,selector});
    const used=new Map();
    for(const id of nodeIds.slice(0,160)){
      const {fonts}=await send('CSS.getPlatformFontsForNode',{nodeId:id});
      for(const font of fonts){
        if(!font.glyphCount) continue;
        const key=font.postScriptName || font.familyName;
        if(!font.isCustomFont || !/^HarmonyOS[ _-]*Sans/i.test(key))
          throw Error(selector+' uses fallback '+key+' ('+font.glyphCount+' glyphs)');
        used.set(key,(used.get(key)||0)+font.glyphCount);
      }
    }
    if(!used.size) throw Error('No rendered text found in '+selector);
    console.log('Rendered fonts',selector,Object.fromEntries(used));
  }finally{await session.detach();}
}

module.exports={serveFixture,openPreview,waitForLayout,launchBrowser,checkRenderedFonts};
