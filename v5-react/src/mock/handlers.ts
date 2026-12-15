import { delay, http, HttpResponse } from 'msw';
import type { Todo } from '../todo';
import { nextId, readControl, readTodos, writeTodos } from './db';

// mock/handlers.ts —— 生产构建里模拟后端的那套接口（契约与 mock/server.mjs 完全一致）
// GET    /api/todos       → Todo[]
// POST   /api/todos       → 201 Todo / 200 { ok:false, error }（业务失败）
// PUT    /api/todos/:id   → 200 Todo
// DELETE /api/todos/:id   → 204 无响应体
// GET    /api/stats       → { total, active, completed }

const API = '/api';

interface CreateBody {
  text?: unknown;
}

function statsOf(todos: Todo[]): { total: number; active: number; completed: number } {
  const active = todos.filter((todo) => !todo.completed).length;
  return { total: todos.length, active, completed: todos.length - active };
}

// 故障注入的三种形态，故意做成"三种不同层次的坏"：
// todos500 → HTTP 错误；badjson → 200 但不是 JSON（解析错误）；stats500 → 只坏统计区
function injected(target: 'todos' | 'stats'): { status: number; body: BodyInit; contentType: string } | null {
  const { fail } = readControl();
  if (fail === `${target}500`) {
    return { status: 500, body: '<h1>500 Internal Server Error</h1>', contentType: 'text/html' };
  }
  if (target === 'todos' && fail === 'badjson') {
    return { status: 200, body: 'this is not json', contentType: 'text/plain' };
  }
  return null;
}

export const handlers = [
  http.get(`${API}/todos`, async () => {
    await delay(readControl().delay);
    const broken = injected('todos');
    if (broken !== null) {
      return new HttpResponse(broken.body, {
        status: broken.status,
        headers: { 'Content-Type': broken.contentType },
      });
    }
    return HttpResponse.json(readTodos());
  }),

  http.post(`${API}/todos`, async ({ request }) => {
    await delay(readControl().delay);
    const body = (await request.json()) as CreateBody;
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text === '') {
      return HttpResponse.json({ ok: false, error: '任务内容为空' }, { status: 200 });
    }
    const todos = readTodos();
    if (todos.some((todo) => todo.text === text)) {
      // 业务响应错误：HTTP 200，但业务没做成 —— 不是 HTTP 标准，必须靠业务字段判断
      return HttpResponse.json({ ok: false, error: '同名任务已存在，未创建' }, { status: 200 });
    }
    const created: Todo = { id: nextId(todos), text, completed: false };
    writeTodos([...todos, created]);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put(`${API}/todos/:id`, async ({ params, request }) => {
    await delay(readControl().delay);
    const id = Number(params.id);
    const body = (await request.json()) as { completed?: unknown };
    const todos = readTodos();
    const target = todos.find((todo) => todo.id === id);
    if (target === undefined) {
      return HttpResponse.json({ error: 'not found' }, { status: 404 });
    }
    const completed = body.completed === true;
    const updated: Todo = { ...target, completed };
    writeTodos(todos.map((todo) => (todo.id === id ? updated : todo)));
    return HttpResponse.json(updated);
  }),

  http.delete(`${API}/todos/:id`, async ({ params }) => {
    await delay(readControl().delay);
    const id = Number(params.id);
    const todos = readTodos();
    if (!todos.some((todo) => todo.id === id)) {
      return HttpResponse.json({ error: 'not found' }, { status: 404 });
    }
    writeTodos(todos.filter((todo) => todo.id !== id));
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API}/stats`, async () => {
    await delay(readControl().delay + 200);
    const broken = injected('stats');
    if (broken !== null) {
      return new HttpResponse(broken.body, {
        status: broken.status,
        headers: { 'Content-Type': broken.contentType },
      });
    }
    return HttpResponse.json(statsOf(readTodos()));
  }),
];
