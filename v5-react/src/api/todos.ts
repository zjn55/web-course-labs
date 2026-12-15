// api/todos.ts —— Todo 的 API 层：把 HTTP 请求封装成函数，组件只拿"成功的数据 / 失败的错"
import type { Todo } from '../todo';
import {
  BusinessError,
  DataError,
  isRecord,
  requestJson,
  type RequestOptions,
} from './client';

// 运行时逐项校验：id 正整数、text 非空字符串、completed 布尔
// 注意 Array.isArray 只查"是不是数组"这一层，里面的每一项还得自己查
function isTodo(value: unknown): value is Todo {
  if (!isRecord(value)) {
    return false;
  }
  const { id, text, completed } = value;
  return (
    typeof id === 'number' &&
    Number.isSafeInteger(id) &&
    id > 0 &&
    typeof text === 'string' &&
    text.trim() !== '' &&
    typeof completed === 'boolean'
  );
}

// GET /api/todos
export async function fetchTodos(options: RequestOptions = {}): Promise<Todo[]> {
  const data = await requestJson('/todos', { signal: options.signal });
  if (!Array.isArray(data)) {
    throw new DataError('返回数据不是数组');
  }
  const badIndex = data.findIndex((item) => !isTodo(item));
  if (badIndex !== -1) {
    throw new DataError(`第 ${badIndex + 1} 条数据不符合 Todo 结构`);
  }
  return data;
}

// POST /api/todos
// 成功：201 + 单个 Todo
// 业务失败：200 + { ok: false, error } —— 必须自己认出来，否则会被当成"新建成功"
export async function createTodo(text: string, options: RequestOptions = {}): Promise<Todo> {
  const data = await requestJson('/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal: options.signal,
  });

  if (isRecord(data) && data.ok === false) {
    const message = typeof data.error === 'string' ? data.error : '创建失败';
    throw new BusinessError(message);
  }
  if (!isTodo(data)) {
    throw new DataError('新建任务返回的数据不符合 Todo 结构');
  }
  return data;
}

// PUT /api/todos/:id —— 提交"目标状态"而不是"取反"，同一个请求重发多次结果不变（幂等）
export async function updateTodo(
  id: number,
  completed: boolean,
  options: RequestOptions = {},
): Promise<Todo> {
  const data = await requestJson(`/todos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed }),
    signal: options.signal,
  });
  if (!isTodo(data)) {
    throw new DataError('更新任务返回的数据不符合 Todo 结构');
  }
  return data;
}

// DELETE /api/todos/:id —— 成功是 204，没有响应体，不能去 json()
export async function deleteTodo(id: number, options: RequestOptions = {}): Promise<void> {
  await requestJson(`/todos/${id}`, { method: 'DELETE', signal: options.signal });
}
