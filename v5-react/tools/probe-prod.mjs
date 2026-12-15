// tools/probe-prod.mjs —— 生产构建自检（npm run build + npm run preview 之后跑）
// 目的：确认静态产物里 MSW 真的在浏览器里拦住了 /api/*，列表能出来、能新增。
// 用法：node tools/probe-prod.mjs [url]
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const CHROME = process.env.CHROME ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP = process.argv[2] ?? process.env.APP_URL ?? 'http://localhost:4175';
const DEBUG_PORT = Number(process.env.CDP_PORT ?? 9344);
const OUT_DIR = path.resolve('tools/evidence');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.seq = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    return new Cdp(ws);
  }

  send(method, params = {}) {
    const id = (this.seq += 1);
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${path.join(os.tmpdir(), `w15-prod-${Date.now()}`)}`,
      '--no-first-run',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1280,900',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  try {
    for (let i = 0; i < 60; i += 1) {
      try {
        if ((await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`)).ok) break;
      } catch {
        // 还没起来
      }
      await sleep(200);
    }
    const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
    const cdp = await Cdp.connect(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false,
    });

    await cdp.send('Page.navigate', { url: `${APP}/todos` });
    await sleep(3500);

    const evaluate = async (expression) => {
      const res = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) throw new Error(`页面脚本出错：${expression}`);
      return res.result.value;
    };

    const listText = await evaluate(`document.getElementById('todo-list')?.innerText ?? '(没有列表)'`);
    const statsText = await evaluate(`document.getElementById('stats-panel')?.innerText ?? '(没有统计条)'`);
    const swControlled = await evaluate(`navigator.serviceWorker.controller !== null`);

    // 新增一条，验证 POST 也走 Mock
    await evaluate(`document.getElementById('new-todo').focus()`);
    await cdp.send('Input.insertText', { text: `生产自检 ${new Date().toISOString().slice(11, 19)}` });
    await evaluate(`document.getElementById('add-btn').click()`);
    await sleep(1500);
    const afterAdd = await evaluate(`document.getElementById('todo-list')?.innerText ?? '(没有列表)'`);
    const statsAfter = await evaluate(`document.getElementById('stats-panel')?.innerText ?? '(没有统计条)'`);

    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    await writeFile(path.join(OUT_DIR, 'w15-prod-preview.png'), Buffer.from(data, 'base64'));

    console.log(
      JSON.stringify({ app: APP, swControlled, listText, statsText, afterAdd, statsAfter }, null, 2),
    );
  } finally {
    chrome.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
