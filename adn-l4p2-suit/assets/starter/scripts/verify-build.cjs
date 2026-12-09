#!/usr/bin/env node
// verify-build.cjs — 零依赖无头验证 index.page.html 构建产物（无需启动浏览器）。
// 借鉴 ict-coder/scripts/verify-build.mjs：在 Node DOM Stub 中加载本地 UMD 库，
// 从 preview-payload 提取预编译 bundle 并执行，断言 ReactDOM.createRoot().render(<App />) 正常执行一次。
//
// Usage: node scripts/verify-build.cjs [--dir <project-dir>]

const fs = require('node:fs');
const path = require('node:path');

function fail(reason) {
  console.error(`RESULT: FAIL | ${reason}`);
  process.exit(1);
}

function resolveDir(argv) {
  const idx = argv.findIndex(a => a === '--dir' || a === '-d');
  if (idx !== -1) {
    const val = argv[idx + 1];
    if (!val || val.startsWith('-')) fail('Missing value for --dir');
    return path.resolve(val);
  }
  const positional = argv.find(a => !a.startsWith('-'));
  if (positional) return path.resolve(positional);
  return path.resolve(__dirname, '..');
}

function createBrowserStub() {
  let stubDocument;
  function stubElement(tag = 'DIV') {
    const el = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      style: { setProperty() {}, getPropertyValue() { return ''; }, removeProperty() {} },
      sheet: { insertRule() {}, cssRules: [] },
      setAttribute() {},
      getAttribute() { return null; },
      removeAttribute() {},
      appendChild(child) { return child; },
      removeChild(child) { return child; },
      remove() {},
      insertBefore(child) { return child; },
      insertAdjacentElement(_pos, child) { return child; },
      append(...children) { return children[children.length - 1]; },
      prepend() {},
      replaceChild(child) { return child; },
      cloneNode() { return stubElement(tag); },
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() { return true; },
      classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
      dataset: {},
      attachShadow() { return stubElement(); },
      shadowRoot: null,
      querySelector() { return null; },
      querySelectorAll() { return []; },
      getElementsByTagName() { return []; },
      getElementsByClassName() { return []; },
      matches() { return false; },
      closest() { return null; },
      contains() { return false; },
      hasAttribute() { return false; },
      getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 1920, height: 1080, x: 0, y: 0 }; },
      scrollIntoView() {},
      focus() {},
      blur() {},
      click() {},
      childNodes: [],
      children: [],
      firstChild: null,
      lastChild: null,
      parentNode: null,
      parentElement: null,
      nextSibling: null,
      previousSibling: null,
      offsetWidth: 1920,
      offsetHeight: 1080,
      clientWidth: 1920,
      clientHeight: 1080,
      textContent: '',
      innerHTML: '',
      ownerDocument: null,
    };
    el.ownerDocument = stubDocument;
    return el;
  }

  stubDocument = {
    nodeType: 9,
    createElement: stubElement,
    createElementNS: (_ns, tag) => stubElement(tag),
    createTextNode: () => ({ nodeType: 3, textContent: '' }),
    createDocumentFragment: () => stubElement('#fragment'),
    createComment: () => ({ nodeType: 8, textContent: '' }),
    getElementById: id => {
      const el = stubElement('DIV');
      el.id = id;
      return el;
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementsByTagName: () => [],
    getElementsByClassName: () => [],
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return true; },
    documentElement: stubElement('HTML'),
    head: stubElement('HEAD'),
    body: stubElement('BODY'),
    contains: () => false,
    importNode: node => node,
    adoptNode: node => node,
    implementation: { hasFeature: () => true, createHTMLDocument: () => stubDocument },
    visibilityState: 'visible',
    hidden: false,
    currentScript: null,
    fonts: { check: () => true, ready: Promise.resolve() },
  };

  const raf = cb => setTimeout(() => cb(Date.now()), 0);
  const storage = new Map();
  const makeStorage = () => ({
    getItem: k => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k),
    clear: () => storage.clear(),
  });

  const stubWindow = {
    document: stubDocument,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return true; },
    navigator: { userAgent: 'node', platform: process.platform, language: 'zh-CN', languages: ['zh-CN'], vendor: '' },
    location: { href: 'http://127.0.0.1/index.page.html', protocol: 'http:', host: '127.0.0.1', hostname: '127.0.0.1', origin: 'http://127.0.0.1', pathname: '/index.page.html', search: '', hash: '' },
    history: { pushState() {}, replaceState() {}, go() {}, back() {}, forward() {} },
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    getComputedStyle: () => ({ getPropertyValue: () => '', removeProperty() {}, setProperty() {}, fontSize: '16px' }),
    matchMedia: () => ({ matches: false, media: '', addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } }),
    requestAnimationFrame: raf,
    cancelAnimationFrame: id => clearTimeout(id),
    requestIdleCallback: raf,
    cancelIdleCallback: id => clearTimeout(id),
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    Event: class { constructor(t) { this.type = t; } },
    MessageChannel: class { constructor() { this.port1 = {}; this.port2 = {}; } },
    URL,
    URLSearchParams,
    devicePixelRatio: 1,
    innerWidth: 1920,
    innerHeight: 1080,
    opener: null,
    closed: false,
  };
  stubWindow.self = stubWindow;
  stubWindow.top = stubWindow;
  stubWindow.parent = stubWindow;
  stubWindow.window = stubWindow;
  return { stubWindow, stubDocument };
}

function loadUmd(code, stubWindow, stubDocument, sandboxRequire, globalTarget) {
  const module = { exports: {} };
  const fn = new Function(
    'module', 'exports', 'require', 'window', 'document', 'self', 'navigator', 'location', 'history',
    'matchMedia', 'requestAnimationFrame', 'MutationObserver', 'ResizeObserver', 'getComputedStyle',
    'CustomEvent', 'Event', 'MessageChannel', 'devicePixelRatio',
    code
  );
  fn.call(
    globalTarget || globalThis,
    module, module.exports,
    sandboxRequire || (() => { throw new Error('unexpected require'); }),
    stubWindow, stubDocument, stubWindow, stubWindow.navigator, stubWindow.location, stubWindow.history,
    stubWindow.matchMedia, stubWindow.requestAnimationFrame, stubWindow.MutationObserver, stubWindow.ResizeObserver,
    stubWindow.getComputedStyle, stubWindow.CustomEvent, stubWindow.Event, stubWindow.MessageChannel, stubWindow.devicePixelRatio
  );
  return module.exports;
}

function extractAppBundle(html) {
  const payloadMatch = html.match(/<script\s+id=["']preview-payload["'][^>]*>([\s\S]*?)<\/script>/i);
  const appHtml = payloadMatch ? JSON.parse(payloadMatch[1]) : html;
  const scripts = [...appHtml.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .map(m => m[1].trim())
    .filter(Boolean);
  if (!scripts.length) {
    throw new Error('index.page.html 中未找到内联应用脚本');
  }
  return { appHtml, bundle: scripts[scripts.length - 1] };
}

function verify(projectDir) {
  const root = path.resolve(projectDir);
  const htmlPath = path.join(root, 'index.page.html');
  if (!fs.statSync(htmlPath, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`找不到构建产物：${htmlPath}`);
  }
  const lib = name => path.join(root, 'assets', 'library', name);
  const { stubWindow, stubDocument } = createBrowserStub();

  const React = loadUmd(fs.readFileSync(lib('react.production.min.js'), 'utf8'), stubWindow, stubDocument);
  const ReactDOM = loadUmd(fs.readFileSync(lib('react-dom.production.min.js'), 'utf8'), stubWindow, stubDocument, name => {
    if (name === 'react') return React;
    throw new Error(`unexpected require: ${name}`);
  });
  const dayjs = loadUmd(fs.readFileSync(lib('dayjs.min.js'), 'utf8'), stubWindow, stubDocument);
  let antd = loadUmd(
    fs.readFileSync(lib('antd.min.js'), 'utf8'),
    stubWindow,
    stubDocument,
    name => {
      if (name === 'react') return React;
      if (name === 'react-dom') return ReactDOM;
      if (name === 'dayjs') return dayjs;
      throw new Error(`unexpected require: ${name}`);
    },
    stubWindow
  );
  const antdOk = a => Boolean(a && typeof a.version === 'string' && a.Button && a.ConfigProvider);
  if (!antdOk(antd) && antdOk(stubWindow.antd)) antd = stubWindow.antd;
  if (!antdOk(antd)) throw new Error('antd UMD 加载失败');

  const html = fs.readFileSync(htmlPath, 'utf8');
  const { bundle } = extractAppBundle(html);

  let renderedElement = null;
  let renderCount = 0;
  const realCreateRoot = ReactDOM.createRoot;
  ReactDOM.createRoot = () => ({
    render: el => {
      renderedElement = el;
      renderCount += 1;
    },
  });

  try {
    const run = new Function(
      'React', 'ReactDOM', 'antd', 'dayjs', 'document', 'window', 'self', 'navigator', 'location',
      'localStorage', 'sessionStorage', 'matchMedia', 'getComputedStyle', 'ResizeObserver', 'MutationObserver',
      bundle
    );
    run(
      React, ReactDOM, antd, dayjs, stubDocument, stubWindow, stubWindow, stubWindow.navigator, stubWindow.location,
      stubWindow.localStorage, stubWindow.sessionStorage, stubWindow.matchMedia, stubWindow.getComputedStyle,
      stubWindow.ResizeObserver, stubWindow.MutationObserver
    );
  } finally {
    ReactDOM.createRoot = realCreateRoot;
  }

  if (!renderedElement || renderCount !== 1) {
    throw new Error(`预期 ReactDOM.createRoot().render() 恰好执行 1 次，实际执行 ${renderCount} 次`);
  }
  const type = renderedElement.type;
  const rootName = typeof type === 'function' ? (type.name || '(anonymous)') : String(type);
  if (typeof type !== 'function') {
    throw new Error(`根组件不是有效函数组件：${rootName}`);
  }
  return { antdVersion: antd.version, rootName, htmlPath };
}

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log('Usage: node verify-build.cjs [--dir <project-dir>]');
    return;
  }
  const dir = resolveDir(argv);
  const res = verify(dir);
  console.log(`PASS  antd ${res.antdVersion} loaded`);
  console.log(`PASS  ReactDOM.createRoot().render() called once with <${res.rootName}/>`);
  console.log(`RESULT: OK | ${path.basename(res.htmlPath)} verified (${dir})`);
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    fail(err.message || String(err));
  }
}

module.exports = { verify, main };
