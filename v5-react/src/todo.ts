// todo.ts —— V3.0 逻辑层：V2 的纯逻辑原样迁入，不掺 DOM
// 三条红线：不用 any、不用非空断言 !、不用 as 硬转

export interface Todo {
  id: number;
  text: string;
  completed: boolean;
}

export type Filter = 'all' | 'active' | 'completed';

// 脏数据入口之一：dataset.id / localStorage 取出来永远是 string
// 规则：先 Number() 转换，再 Number.isSafeInteger 校验，坏值一律挡在门外
export function parseId(raw: string | undefined): number | null {
  if (raw === undefined || raw.trim() === '') {
    return null;
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

// 正常添加：null/undefined/纯空格/空字符串一律不入库；id 取现有最大 id + 1
export function addTodo(todos: Todo[], text: string): void {
  if (text == null) {
    return;
  }
  const trimmed = text.trim();
  if (trimmed === '') {
    return;
  }
  const maxId = todos.reduce((acc, t) => (t.id > acc ? t.id : acc), 0);
  todos.push({ id: maxId + 1, text: trimmed, completed: false });
}

// 切换完成状态：找不到对应 id 时安静返回，不抛错、不改数据
export function toggleTodo(todos: Todo[], id: number): void {
  const target = todos.find((t) => t.id === id);
  if (target === undefined) {
    return;
  }
  target.completed = !target.completed;
}

// 删除：同样按 id 定位，找不到就当没这回事
export function removeTodo(todos: Todo[], id: number): void {
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) {
    return;
  }
  todos.splice(index, 1);
}

// 清除已完成：原地改写数组，保持引用不变
export function clearCompleted(todos: Todo[]): void {
  for (let i = todos.length - 1; i >= 0; i -= 1) {
    if (todos[i].completed) {
      todos.splice(i, 1);
    }
  }
}

// 视图筛选：返回新数组，不改动原数据
export function filterTodos(todos: Todo[], filter: Filter): Todo[] {
  if (filter === 'active') {
    return todos.filter((t) => !t.completed);
  }
  if (filter === 'completed') {
    return todos.filter((t) => t.completed);
  }
  return todos.slice();
}

export interface TodoCounts {
  total: number;
  active: number;
  completed: number;
}

export function countTodos(todos: Todo[]): TodoCounts {
  let active = 0;
  for (const todo of todos) {
    if (!todo.completed) {
      active += 1;
    }
  }
  return { total: todos.length, active, completed: todos.length - active };
}
