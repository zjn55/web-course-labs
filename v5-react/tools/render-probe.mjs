// 渲染观测探针：用 CDP 驱动无头 Chrome 打开 dev server，
// 真打字、真点击，收集 console 输出并截图。仅用于 W14 实验取证，不参与构建。
// 用法：node tools/render-probe.mjs <baseUrl> <scenario> <outDir> <label>
import { writeFileSync } from 'node:fs';

const [baseUrl, scenario, outDir, label] = process.argv.slice(2);
const CDP = `http://127.0.0.1:${process.env.CDP_PORT ?? 9222}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function newTarget(url) {
  const res = await fetch(`${CDP}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  return res.json();
}

class Session {
  constructor(wsUrl) {
    this.id = 0;
    this.pending = new Map();
    this.console = [];
    this.ws = new WebSocket(wsUrl);
    this.ready = new Promise((resolve) => {
      this.ws.onopen = () => resolve();
    });
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
        return;
      }
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params.args
          .map((a) => (a.value !== undefined ? String(a.value) : a.description ?? a.type))
          .join(' ');
        this.console.push({ type: msg.params.type, text, ts: msg.params.timestamp });
      }
    };
  }
  send(method, params = {}) {
    return new Promise((resolve) => {
      this.id += 1;
      const id = this.id;
      this.pending.set(id, resolve);
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    return r.result?.result?.value;
  }
  async shot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(file, Buffer.from(r.result.data, 'base64'));
  }
  async goto(url) {
    await this.send('Page.navigate', { url });
    await sleep(1200);
  }
  async type(text, perChar = 90) {
    for (const ch of text) {
      await this.send('Input.insertText', { text: ch });
      await sleep(perChar);
    }
  }
  close() {
    this.ws.close();
  }
}

const target = await newTarget('about:blank');
const s = new Session(target.webSocketDebuggerUrl);
await s.ready;
await s.send('Page.enable');
await s.send('Runtime.enable');
await s.send('Emulation.setDeviceMetricsOverride', {
  width: 1280,
  height: 800,
  deviceScaleFactor: 1,
  mobile: false,
});

const SEED = [
  { id: 1, text: '任务A：写完实验报告', completed: false },
  { id: 2, text: '任务B：跑通 useTodos', completed: true },
  { id: 3, text: '任务C：观察重渲染', completed: false },
];

async function seed(pathname) {
  await s.goto(`${baseUrl}${pathname}`);
  await s.eval(`localStorage.clear();
    localStorage.setItem('todo-ts-v3', ${JSON.stringify(JSON.stringify(SEED))});`);
  await s.goto(`${baseUrl}${pathname}`);
}

const out = {};
const lines = () => s.console.map((c) => c.text);

if (scenario === 'typing') {
  // 优化前/后对比：固定 3 条数据，在输入框打 4 个字，数 TodoItem 渲染了多少次
  await seed('/todos');
  await s.eval(`document.getElementById('new-todo').focus()`);
  await sleep(200);
  await s.shot(`${outDir}/${label}-00-seeded.png`);

  const mark = s.console.length;
  await s.type('abcd', 120);
  await sleep(600);
  const typingLogs = s.console.slice(mark).map((c) => c.text);

  out.typingRenderCount = typingLogs.length;
  out.typingLogs = typingLogs;
  out.initialRenderCount = s.console.slice(0, mark).length;
  out.initialLogs = s.console.slice(0, mark).map((c) => c.text);
  await s.shot(`${outDir}/${label}-01-after-typing.png`);

  // 再点一次勾选，看单条交互的渲染范围
  const mark2 = s.console.length;
  await s.eval(`document.querySelectorAll('.todo-item .toggle')[1].click()`);
  await sleep(400);
  out.toggleLogs = s.console.slice(mark2).map((c) => c.text);
  await s.shot(`${outDir}/${label}-02-after-toggle.png`);
}

if (scenario === 'task1') {
  // 两页各加一条，证明状态互不干扰
  await s.goto(`${baseUrl}/todos`);
  await s.eval(`localStorage.clear()`);
  await s.goto(`${baseUrl}/todos`);

  await s.eval(`document.getElementById('new-todo').focus()`);
  await s.type('任务A-写在待办页', 60);
  await s.eval(`document.getElementById('add-btn').click()`);
  await sleep(500);
  await s.shot(`${outDir}/01-todopage-add-A.png`);

  await s.goto(`${baseUrl}/archive`);
  await s.eval(`document.getElementById('new-todo').focus()`);
  await s.type('任务B-写在归档页', 60);
  await s.eval(`document.getElementById('add-btn').click()`);
  await sleep(500);
  await s.shot(`${outDir}/02-archivepage-add-B.png`);

  out.archiveTexts = await s.eval(
    `Array.from(document.querySelectorAll('.todo-item .todo-text')).map(e=>e.textContent)`,
  );
  out.archiveStats = await s.eval(`document.querySelector('.stats')?.textContent?.trim()`);

  await s.goto(`${baseUrl}/todos`);
  out.todoTexts = await s.eval(
    `Array.from(document.querySelectorAll('.todo-item .todo-text')).map(e=>e.textContent)`,
  );
  out.todoStats = await s.eval(`document.querySelector('.stats')?.textContent?.trim()`);
  await s.shot(`${outDir}/03-back-to-todopage.png`);

  // 刷新归档页，验证纯内存页刷新即清空
  await s.goto(`${baseUrl}/archive`);
  out.archiveAfterReload = await s.eval(
    `Array.from(document.querySelectorAll('.todo-item .todo-text')).map(e=>e.textContent)`,
  );
  await s.shot(`${outDir}/04-archive-after-reload.png`);
}

if (scenario === 'twice') {
  // 连点两次同一条的勾选：正确的函数式更新应该"翻两次回到原状"
  await seed('/todos');
  const read = () =>
    s.eval(
      `Array.from(document.querySelectorAll('.todo-item')).map(el => ({
         text: el.querySelector('.todo-text').textContent,
         checked: el.querySelector('input').checked,
       }))`,
    );
  out.before = await read();
  await s.eval(`document.querySelectorAll('.todo-item .toggle')[1].click()`);
  await sleep(250);
  out.afterFirst = await read();
  await s.eval(`document.querySelectorAll('.todo-item .toggle')[1].click()`);
  await sleep(250);
  out.afterSecond = await read();
  await s.shot(`${outDir}/${label}-twice.png`);
}

out.allConsole = lines();
writeFileSync(`${outDir}/${label}-result.json`, JSON.stringify(out, null, 2), 'utf8');
console.log(JSON.stringify({ ...out, allConsole: undefined }, null, 2));
s.close();
