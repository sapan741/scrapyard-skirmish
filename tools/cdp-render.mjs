// Minimal Chrome DevTools Protocol helper for rendering SVG fragments to transparent PNGs.
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const DEFAULT_CHROME = process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : '/usr/bin/google-chrome';

export async function openRenderer() {
  const userDataDir = fs.mkdtempSync('/tmp/cdp-render-');
  const chrome = spawn(process.env.CHROME || DEFAULT_CHROME, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome startup timeout')), 15000);
    let buf = '';
    const onData = (d) => {
      buf += d.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    };
    chrome.stderr.on('data', onData);
    chrome.stdout.on('data', onData);
    chrome.on('exit', (c) => { clearTimeout(timer); reject(new Error(`Chrome exited ${c}: ${buf}`)); });
  });

  const port = new URL(wsUrl).port;
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));

  let seq = 1;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) reject(new Error(m.error.message));
      else resolve(m.result);
    }
  });
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    const id = seq++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await cdp('Page.enable');
  await cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });

  return {
    async renderSvg(svg, w, h, scale, outPath) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile: false });
      const html = `<html><body style="margin:0;background:transparent">${svg}</body></html>`;
      const frameTree = await cdp('Page.getFrameTree');
      await cdp('Page.setDocumentContent', { frameId: frameTree.frameTree.frame.id, html });
      await new Promise((r) => setTimeout(r, 15));
      const { data } = await cdp('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: 0, width: w, height: h, scale: 1 },
      });
      fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
    },
    async close() {
      ws.close();
      chrome.kill();
      await new Promise((r) => setTimeout(r, 200));
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) {}
    },
  };
}
