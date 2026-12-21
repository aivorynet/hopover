// Static server (app/dist at /, packaging/trailer at /trailer/) + headless Edge + a minimal CDP client.
// Node 22, no dependency. Same pattern as gates/realapp/cdp.mjs.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { tmpdir } from 'node:os';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const ROOT = resolve(import.meta.dirname, '..', '..', '..');
const DIST = join(ROOT, 'app', 'dist');
const TRAILER = join(ROOT, 'packaging', 'trailer');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.json': 'application/json', '.wasm': 'application/wasm' };

export function serve() {
  const srv = createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    // /?clock=2026-12-10: the app sees this day (Home shows "5 days late" no matter when we render)
    const clock = /[?&]clock=(\d{4}-\d{2}-\d{2})/.exec(req.url)?.[1];
    if (clock && (url === '/' || url === '/index.html')) {
      const fix = `<script>(()=>{const D=Date,b=new D('${clock}T10:00:00').getTime(),s=performance.now();class F extends D{constructor(...a){a.length?super(...a):super(b+performance.now()-s)}static now(){return b+performance.now()-s}}window.Date=F})()</script>`;
      res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' });
      res.end(readFileSync(join(DIST, 'index.html'), 'utf8').replace('<head>', '<head>' + fix));
      return;
    }
    let base = DIST, rel = url;
    if (url.startsWith('/trailer/')) { base = TRAILER; rel = url.slice('/trailer'.length); }
    else if (url.startsWith('/brand/')) { base = join(ROOT, 'assets', 'brand'); rel = url.slice('/brand'.length); }
    let file = normalize(join(base, rel));
    if (!file.startsWith(base)) { res.writeHead(403).end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(readFileSync(file));
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r({ srv, port: srv.address().port })));
}

function edgePath() {
  const c = [join(process.env['ProgramFiles(x86)'] ?? '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'), join(process.env.ProgramFiles ?? '', 'Microsoft', 'Edge', 'Application', 'msedge.exe')];
  const p = c.find((x) => existsSync(x));
  if (!p) throw new Error('msedge.exe not found');
  return p;
}

export class Browser {
  constructor() { this.id = 0; this.pending = new Map(); this.handlers = []; this.errors = []; }
  async start(width, height) {
    this.profile = mkdtempSync(join(tmpdir(), 'jai-trailer-'));
    const port = 9300 + Math.floor(Math.random() * 500);
    this.proc = spawn(edgePath(), ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--lang=en-US', '--force-device-scale-factor=1', '--font-render-hinting=none', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
      `--remote-debugging-port=${port}`, `--user-data-dir=${this.profile}`, `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
    let target;
    for (let i = 0; i < 80 && !target; i++) {
      await sleep(250);
      try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* not up */ }
    }
    if (!target) throw new Error('no CDP target');
    this.ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = () => rej(new Error('ws error')); });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) { const p = this.pending.get(m.id); this.pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); }
      else if (m.method) {
        if (m.method === 'Runtime.exceptionThrown') this.errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
        if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') this.errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
        for (const h of this.handlers) h(m);
      }
    };
    await this.send('Page.enable'); await this.send('Runtime.enable');
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  }
  send(method, params = {}, ms = 60000) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      const to = setTimeout(() => { this.pending.delete(id); rej(new Error('CDP timeout ' + method)); }, ms);
      this.pending.set(id, { res: (v) => { clearTimeout(to); res(v); }, rej: (e) => { clearTimeout(to); rej(e); } });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async ev(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
    return r.result.value;
  }
  async goto(url) {
    const loaded = new Promise((r) => { const h = (m) => { if (m.method === 'Page.loadEventFired') { this.handlers = this.handlers.filter((x) => x !== h); r(); } }; this.handlers.push(h); });
    await this.send('Page.navigate', { url });
    await loaded;
  }
  async waitFor(expr, ms = 20000) {
    const end = Date.now() + ms;
    while (Date.now() < end) { try { if (await this.ev(expr)) return; } catch { /* retry */ } await sleep(100); }
    throw new Error('timeout: ' + expr);
  }
  // A headless frame now and then never arrives; ask again (the page state does not change in between).
  async shot(format = 'png', quality = 95) {
    for (let i = 0; ; i++) {
      try {
        const r = await this.send('Page.captureScreenshot', { format, quality: format === 'jpeg' ? quality : undefined, optimizeForSpeed: true }, 10000);
        return Buffer.from(r.data, 'base64');
      } catch (e) {
        if (i >= 4) throw e;
        this.retries = (this.retries ?? 0) + 1;
        await this.send('Page.bringToFront').catch(() => {});
        await sleep(300);
      }
    }
  }
  async close() {
    try { await this.send('Browser.close'); } catch { /* gone */ }
    await sleep(300);
    try { this.proc.kill(); } catch { /* gone */ }
    try { rmSync(this.profile, { recursive: true, force: true }); } catch { /* locked */ }
  }
}
