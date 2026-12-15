// mock/server.mjs —— 开发环境用的 Mock API（真 HTTP，跑在 8787，由 Vite proxy 转发 /api）
// 契约与 src/mock/handlers.ts 完全一致，区别只在于：这里是 Node 进程，生产静态托管里没有它。
//
// 额外给了三个"取证用"的接口，方便截图与验证（前端不会调用）：
//   POST /api/_control  {"fail":"todos500"|"stats500"|"badjson"|null,"delay":500}
//   POST /api/_reset    恢复初始 3 条数据
//   GET  /api/_state    当前数据
import { createServer } from 'node:http';

const PORT = 8787;

const SEEDS = [
  { id: 1, text: '把 useTodos 的假数据换成 /api/todos', completed: false },
  { id: 2, text: '补上三态、取消与重试', completed: false },
  { id: 3, text: '跑一次 Lighthouse', completed: true },
];

let todos = SEEDS.map((todo) => ({ ...todo }));
let control = { fail: null, delay: 600 };

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function send(res, status, body, contentType = 'application/json; charset=utf-8') {
  const payload = body === null ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(payload);
}

function stats() {
  const active = todos.filter((todo) => !todo.completed).length;
  return { total: todos.length, active, completed: todos.length - active };
}

function nextId() {
  return todos.reduce((acc, todo) => (todo.id > acc ? todo.id : acc), 0) + 1;
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw.trim() === '') {
    return {};
  }
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// 故障注入：模拟"三种不同层次的坏"，按目标区分是谁坏了
// todos500 / stats500 分开，才能演示"一个区域挂了另一个照常显示"
function broken(res, target) {
  if (control.fail === `${target}500`) {
    send(res, 500, '<h1>500 Internal Server Error</h1>', 'text/html; charset=utf-8');
    return true;
  }
  if (target === 'todos' && control.fail === 'badjson') {
    send(res, 200, 'this is not json', 'text/plain; charset=utf-8');
    return true;
  }
  return false;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const path = url.pathname;
  const method = req.method ?? 'GET';

  if (method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' });
    res.end();
    return;
  }

  // 取证用控制接口
  if (path === '/api/_control' && method === 'POST') {
    const body = (await readJson(req)) ?? {};
    control = {
      fail: typeof body.fail === 'string' ? body.fail : null,
      delay: typeof body.delay === 'number' ? body.delay : control.delay,
    };
    send(res, 200, { ok: true, control });
    return;
  }
  if (path === '/api/_reset' && method === 'POST') {
    todos = SEEDS.map((todo) => ({ ...todo }));
    control = { fail: null, delay: control.delay };
    send(res, 200, { ok: true, todos });
    return;
  }
  if (path === '/api/_state' && method === 'GET') {
    send(res, 200, { control, todos });
    return;
  }

  if (path === '/api/todos' && method === 'GET') {
    await sleep(control.delay);
    if (broken(res, 'todos')) return;
    send(res, 200, todos);
    return;
  }

  if (path === '/api/todos' && method === 'POST') {
    await sleep(control.delay);
    const body = (await readJson(req)) ?? {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text === '') {
      send(res, 200, { ok: false, error: '任务内容为空' });
      return;
    }
    if (todos.some((todo) => todo.text === text)) {
      // 业务响应错误：HTTP 200 但业务没做成
      send(res, 200, { ok: false, error: '同名任务已存在，未创建' });
      return;
    }
    const created = { id: nextId(), text, completed: false };
    todos = [...todos, created];
    send(res, 201, created);
    return;
  }

  const match = path.match(/^\/api\/todos\/(\d+)$/);
  if (match !== null && method === 'PUT') {
    await sleep(control.delay);
    const id = Number(match[1]);
    const body = (await readJson(req)) ?? {};
    const index = todos.findIndex((todo) => todo.id === id);
    if (index === -1) {
      send(res, 404, { error: 'not found' });
      return;
    }
    const updated = { ...todos[index], completed: body.completed === true };
    todos = todos.map((todo) => (todo.id === id ? updated : todo));
    send(res, 200, updated);
    return;
  }

  if (match !== null && method === 'DELETE') {
    await sleep(control.delay);
    const id = Number(match[1]);
    if (!todos.some((todo) => todo.id === id)) {
      send(res, 404, { error: 'not found' });
      return;
    }
    todos = todos.filter((todo) => todo.id !== id);
    send(res, 204, null);
    return;
  }

  if (path === '/api/stats' && method === 'GET') {
    await sleep(control.delay + 200);
    if (broken(res, 'stats')) return;
    send(res, 200, stats());
    return;
  }

  send(res, 404, { error: `no route ${method} ${path}` });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[mock-api] http://127.0.0.1:${PORT} 已启动（GET/POST /api/todos, PUT/DELETE /api/todos/:id, GET /api/stats）`);
});
