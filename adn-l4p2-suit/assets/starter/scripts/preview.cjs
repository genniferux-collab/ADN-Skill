const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { createGzip } = require('node:zlib');
const { pipeline } = require('node:stream');

const managed = process.send && process.env.ADN_PREVIEW_ROOT;
const root = fs.realpathSync(managed || path.join(__dirname, '..'));
const assetRoot = path.join(root, 'assets') + path.sep;
const previewPage = 'index.page.html';
const oldPreviewPaths = new Set(['', 'index.html', 'site-preview.html']);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

async function serve(request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let file;
  let info;
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const resource = decodeURIComponent(url.pathname).slice(1);
    if (oldPreviewPaths.has(resource)) {
      response.writeHead(302, { Location: '/' + previewPage + url.search }).end();
      return;
    }
    const requested = path.resolve(root, resource);
    const isPage = resource === previewPage;
    if (!isPage && !requested.startsWith(assetRoot)) {
      response.writeHead(404).end();
      return;
    }
    file = await fs.promises.realpath(requested);
    if (isPage ? file !== requested : !file.startsWith(assetRoot)) {
      response.writeHead(404).end();
      return;
    }
    info = await fs.promises.stat(file);
    if (!info.isFile()) {
      response.writeHead(404).end();
      return;
    }
  } catch {
    response.writeHead(404).end();
    return;
  }

  // Revalidate on every visit: source edits appear immediately, unchanged fonts,
  // libraries and images do not need to be transferred again.
  const etag = `W/"${info.size.toString(16)}-${info.mtimeMs.toString(16)}-${info.ctimeMs.toString(16)}"`;
  const extension = path.extname(file).toLowerCase();
  const compressible = ['.html', '.js', '.css', '.json', '.svg'].includes(extension);
  const headers = {
    'Content-Type': mime[extension] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
    ETag: etag,
    ...(compressible ? { Vary: 'Accept-Encoding' } : {}),
  };
  if ((request.headers['if-none-match'] || '').split(/,\s*/).includes(etag)) {
    response.writeHead(304, headers).end();
    return;
  }
  const gzip = compressible && (request.headers['accept-encoding'] || '').split(',').some(value => {
    const [encoding, ...parameters] = value.trim().toLowerCase().split(';');
    const quality = parameters.find(parameter => parameter.trim().startsWith('q='));
    return encoding.trim() === 'gzip' && (!quality || Number(quality.trim().slice(2)) > 0);
  });
  response.writeHead(200, {
    ...headers,
    ...(gzip ? { 'Content-Encoding': 'gzip' } : { 'Content-Length': info.size }),
  });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  const stream = fs.createReadStream(file);
  const streams = gzip ? [stream, createGzip({ level: 1 }), response] : [stream, response];
  pipeline(...streams, error => { if (error) response.destroy(); });
}

function start(args) {
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node scripts/preview.cjs [--port <port>]');
    return;
  }
  const port = args.length === 0 ? 0 : Number(args[1]);
  if ((args.length && (args.length !== 2 || args[0] !== '--port' || !/^\d+$/.test(args[1]))) ||
      !Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('Use --port with a number from 0 to 65535');
  }
  if (!fs.existsSync(path.join(root, previewPage))) {
    throw new Error('Build the cockpit first with node scripts/build.cjs');
  }
  const server = http.createServer(serve);
  server.on('error', error => {
    console.error('Could not start local preview:', error.message);
    process.exitCode = 1;
  });
  if (managed) {
    const idle = setTimeout(()=>server.close(), 30 * 60 * 1000);
    idle.unref();
    server.on('request',()=>idle.refresh());
  }
  server.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${server.address().port}/${previewPage}`;
    if (managed) process.send(url);
    else console.log('Open '+url);
  });
}

try {
  start(process.argv.slice(2));
} catch (error) {
  console.error('Could not start local preview:', error.message);
  process.exitCode = 1;
}
