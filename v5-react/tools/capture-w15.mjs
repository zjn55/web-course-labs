// tools/capture-w15.mjs —— W15 取证脚本
// 用 Chrome DevTools Protocol 直接驱动无头 Chrome：导航、打字、连点、断网、截图，
// 顺便记下 /api 的真实请求与响应状态，作为报告里的运行证据（tools/evidence/）。
//
// 前提：mock/server.mjs 与 vite dev server 都在跑
//   npm run mock     → http://127.0.0.1:8787
//   npm run dev      → http://127.0.0.1:5175（/api 由 proxy 转发到 8787）
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const CHROME = process.env.CHROME ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP = process.env.APP_URL ?? 'http://localhost:5175';
const MOCK = process.env.MOCK_URL ?? 'http://127.0.0.1:8787';
const DEBUG_PORT = Number(process.env.CDP_PORT ?? 9333);
const OUT_DIR = path.resolve('tools/evidence');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(check, label, timeout = 20000, interval = 200) {
  const start = Date.now();
  for (;;) {
    if (await check()) return;
    if (Date.now() - start > timeout) throw new Error(`等待超时：${label}`);
    await sleep(interval);
  }
}

async function mockControl(patch) {
  await fetch(`${MOCK}/api/_control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

async function mockReset() {
  await fetch(`${MOCK}/api/_reset`, { method: 'POST' });
}

async function mockState() {
  const res = await fetch(`${MOCK}/api/_state`);
  return res.json();
}

// 极简 CDP 客户端
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.seq = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
        return;
      }
      for (const fn of this.handlers.get(msg.method) ?? []) fn(msg.params);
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

  on(method, fn) {
    const list = this.handlers.get(method) ?? [];
    list.push(fn);
    this.handlers.set(method, list);
  }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const userDataDir = path.join(os.tmpdir(), `w15-chrome-${Date.now()}`);
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1280,900',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  const apiLog = [];

  try {
    await waitFor(async () => {
      try {
        const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
        return res.ok;
      } catch {
        return false;
      }
    }, 'Chrome 调试端口');

    const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    const cdp = await Cdp.connect(page.webSocketDebuggerUrl);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false,
    });

    cdp.on('Network.responseReceived', (ev) => {
      if (/\/api\/(todos|stats)/.test(ev.response.url)) {
        apiLog.push({
          stage: 'response',
          url: ev.response.url.replace(APP, ''),
          status: ev.response.status,
          mimeType: ev.response.mimeType,
        });
      }
    });
    cdp.on('Network.requestWillBeSent', (ev) => {
      if (/\/api\/(todos|stats)/.test(ev.request.url)) {
        apiLog.push({ stage: 'request', method: ev.request.method, url: ev.request.url.replace(APP, '') });
      }
    });

    const shot = async (name) => {
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
      await writeFile(path.join(OUT_DIR, `${name}.png`), Buffer.from(data, 'base64'));
      console.log(`[shot] ${name}.png`);
    };

    const goto = async (url, wait = 1500) => {
      await cdp.send('Page.navigate', { url });
      await sleep(wait);
    };

    const evaluate = async (expression) => {
      const result = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(`页面脚本出错：${expression}`);
      return result.result.value;
    };

    // ① 列表来自 API
    await mockReset();
    await mockControl({ delay: 600, fail: null });
    apiLog.length = 0;
    await goto(`${APP}/todos`, 2500);
    await shot('w15-01-list-from-api');
    const firstListText = await evaluate(`document.getElementById('todo-list').innerText`);
    const statsText = await evaluate(`document.getElementById('stats-panel').innerText`);

    // ② 加载中（把接口拖慢到 3.5s，进来就拍）
    await mockControl({ delay: 3500 });
    await cdp.send('Page.navigate', { url: `${APP}/todos` });
    await sleep(700);
    await shot('w15-02-loading');
    await sleep(3500);

    // ③ HTTP 500：断在 !res.ok
    await mockControl({ delay: 400, fail: 'todos500' });
    await goto(`${APP}/todos`, 2200);
    await shot('w15-03-http500');

    // ④ 断网：fetch 在网络层就 reject（TypeError）
    //    注意不能"断网后再刷新页面"——那样连 HTML 都拿不到，看到的是 Chrome 的恐龙页。
    //    正确做法：页面先在联网状态加载好，再断网，然后靠客户端路由切走切回触发一次新请求。
    await mockControl({ delay: 400, fail: null });
    await goto(`${APP}/todos`, 1800);
    await cdp.send('Network.emulateNetworkConditions', {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await evaluate(`document.querySelector('a[href="/archive"]').click()`);
    await sleep(500);
    await evaluate(`document.querySelector('a[href="/todos"]').click()`);
    await sleep(1800);
    await shot('w15-04-offline');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });

    // ⑤ stats 500：统计区红、列表照常
    await mockControl({ delay: 400, fail: 'stats500' });
    await goto(`${APP}/todos`, 2400);
    await shot('w15-05-stats500-only');

    // ⑥ CRUD：输入并新增一条
    await mockControl({ delay: 400, fail: null });
    await goto(`${APP}/todos`, 2200);
    await evaluate(`document.getElementById('new-todo').focus()`);
    await cdp.send('Input.insertText', { text: '接口联调：新增一条任务' });
    await evaluate(`document.getElementById('add-btn').click()`);
    await sleep(1500);
    await shot('w15-06-crud-created');

    // ⑦ 连点两次「添加」：只应创建一条
    await evaluate(`document.getElementById('new-todo').focus()`);
    await cdp.send('Input.insertText', { text: '连点测试：只应有一条' });
    await evaluate(`const b=document.getElementById('add-btn'); b.click(); b.click();`);
    await sleep(1800);
    const afterDouble = await mockState();
    const doubleCount = afterDouble.todos.filter((t) => t.text === '连点测试：只应有一条').length;
    await shot('w15-07-double-click');

    // ⑧ 业务错误：HTTP 200 + { ok:false }（同名任务）
    await evaluate(`document.getElementById('new-todo').focus()`);
    await cdp.send('Input.insertText', { text: '跑一次 Lighthouse' });
    await evaluate(`document.getElementById('add-btn').click()`);
    await sleep(1200);
    await shot('w15-08-business-error');

    // ⑨ 直接访问 /todos（深链刷新，dev server 的 SPA 回退）
    await mockControl({ delay: 400, fail: null });
    await goto(`${APP}/todos`, 2200);
    await shot('w15-09-deeplink-todos');

    const finalState = await mockState();

    await writeFile(
      path.join(OUT_DIR, 'w15-evidence.json'),
      JSON.stringify(
        {
          app: APP,
          listText: firstListText,
          statsText,
          doubleClickCreated: doubleCount,
          todoCount: finalState.todos.length,
          todos: finalState.todos,
          apiLog,
        },
        null,
        2,
      ),
      'utf8',
    );
    console.log('[done] evidence written');
  } finally {
    chrome.kill();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

