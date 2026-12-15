import type { Todo } from '../todo';

// mock/db.ts —— Mock API 的"数据库"（浏览器版，给生产静态托管用）
// 存在 localStorage 里只是为了刷新后数据还在，好演示；真正的后端当然不会这么干。
const DB_KEY = 'todo-v5-mock-db';
const CONTROL_KEY = 'todo-v5-mock-control';

export const SEED_TODOS: readonly Todo[] = [
  { id: 1, text: '把 useTodos 的假数据换成 /api/todos', completed: false },
  { id: 2, text: '补上三态、取消与重试', completed: false },
  { id: 3, text: '跑一次 Lighthouse', completed: true },
];

export function readTodos(): Todo[] {
  const raw = localStorage.getItem(DB_KEY);
  if (raw === null) {
    return SEED_TODOS.map((todo) => ({ ...todo }));
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Todo[]) : [];
  } catch {
    return [];
  }
}

export function writeTodos(todos: Todo[]): void {
  localStorage.setItem(DB_KEY, JSON.stringify(todos));
}

export function nextId(todos: Todo[]): number {
  return todos.reduce((acc, todo) => (todo.id > acc ? todo.id : acc), 0) + 1;
}

export interface MockControl {
  fail: string | null;
  delay: number;
}

// 故障注入：?fail=todos500 走 URL 参数（方便截图取证），否则看 localStorage
function parseStored(raw: string | null): Record<string, unknown> {
  if (raw === null) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return {};
    }
    return parsed as Record<string, unknown>;
  } catch {
    // 控制参数坏了就当没有
    return {};
  }
}

export function readControl(): MockControl {
  const fromUrl = new URLSearchParams(window.location.search).get('fail');
  const stored = parseStored(localStorage.getItem(CONTROL_KEY));
  const delay = typeof stored.delay === 'number' ? stored.delay : 500;
  const storedFail = typeof stored.fail === 'string' ? stored.fail : null;
  return { fail: fromUrl ?? storedFail, delay };
}

export function setControl(next: Partial<MockControl>): void {
  const current = readControl();
  localStorage.setItem(CONTROL_KEY, JSON.stringify({ ...current, ...next }));
}
