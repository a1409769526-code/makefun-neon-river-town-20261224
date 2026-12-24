// 极简 Chrome DevTools Protocol 客户端（Node 22 内置 WebSocket + fetch，无第三方依赖）
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch({ port = 9333, width = 1280, height = 720, profileDir = 'D:\\NeonRiverTown_kit\\chrome-test-profile', url = 'about:blank' } = {}) {
  fs.mkdirSync(profileDir, { recursive: true });
  const args = [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`,
    `--window-size=${width},${height}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1',
    '--disable-features=Translate,CalculateNativeWinOcclusion', url
  ];
  const proc = spawn(CHROME, args, { stdio: 'ignore', windowsHide: true });
  let targets = null;
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page && page.webSocketDebuggerUrl) { targets = list; break; }
    } catch (e) { /* not ready */ }
    await sleep(150);
  }
  if (!targets) { proc.kill(); throw new Error('Chrome CDP not ready'); }
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = (e) => reject(new Error('ws error')); });
  let seq = 0;
  const pending = new Map();
  const errors = [];
  const logs = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message)); else p.resolve(msg.result);
    } else if (msg.method) {
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        errors.push('EXCEPTION: ' + (d.exception && (d.exception.description || d.exception.value) || d.text));
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        const txt = msg.params.args.map((a) => a.value != null ? String(a.value) : (a.description || a.type)).join(' ');
        logs.push(msg.params.type + ': ' + txt);
        if (msg.params.type === 'error') errors.push('CONSOLE_ERROR: ' + txt);
      } else if (msg.method === 'Log.entryAdded') {
        const e = msg.params.entry;
        logs.push('log:' + e.level + ': ' + e.text);
        if (e.level === 'error') errors.push('LOG_ERROR: ' + e.text + ' ' + (e.url || ''));
      }
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  async function evaluate(expression, awaitPromise = true) {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error('evaluate failed: ' + (d.exception && (d.exception.description || d.exception.value) || d.text));
    }
    return r.result.value;
  }
  async function navigate(u) {
    await send('Page.navigate', { url: u });
    await sleep(1600);
  }
  async function key(code, keyName, vk, downMs = 60) {
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: keyName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(downMs);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  }
  async function keyDown(code, keyName, vk) {
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: keyName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  }
  async function keyUp(code, keyName, vk) {
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
  }
  async function screenshot(file) {
    const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }
  function close() { try { ws.close(); } catch (e) {} try { proc.kill(); } catch (e) {} }
  return { send, evaluate, navigate, key, keyDown, keyUp, screenshot, close, errors, logs, sleep };
}