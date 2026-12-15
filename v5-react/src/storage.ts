// storage.ts —— V3.0 改造后：unknown 入口 + 类型守卫，脏数据在边界处被过滤
import type { Todo } from './todo';

export const STORAGE_KEY = 'todo-ts-v3';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null;
}

// 单个条目归一化：结构不对、text 为空、id 不是正整数、completed 不是布尔，全部原地拒绝
function toTodo(value: unknown): Todo | null {
  if (!isRecord(value)) {
    return null;
  }
  const { id, text, completed } = value;
  if (typeof text !== 'string' || text.trim() === '') {
    return null;
  }
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
    return null;
  }
  if (typeof completed !== 'boolean') {
    return null;
  }
  return { id, text: text.trim(), completed };
}

// 纯函数：JSON 坏掉、不是数组、元素不合法，都退化为空数组 / 被过滤，绝不抛出
export function parseTodos(raw: string | null): Todo[] {
  if (raw === null) {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) {
    return [];
  }
  const todos: Todo[] = [];
  for (const item of parsed) {
    const todo = toTodo(item);
    if (todo !== null) {
      todos.push(todo);
    }
  }
  return todos;
}

export function loadTodos(): Todo[] {
  return parseTodos(localStorage.getItem(STORAGE_KEY));
}

export function saveTodos(todos: Todo[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}
