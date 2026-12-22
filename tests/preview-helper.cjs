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

module.exports={serveFixture,openPreview};
