/* eslint-disable no-console */
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Todo } from '../todo';
import '../style.css';

// 修复版对照页：同样的 'todos' 键、同样的种子数据，
// 区别只在两处——读取改成惰性初始化（进 useState），写入收成唯一的一个 Effect
const KEY = 'todos';

const LEGAL_SEED = '[{"id":1,"text":"测试任务","completed":false}]';
const ILLEGAL_SEED = '[{"id":1,"text":"测试任务",';

// 安全读取：坏 JSON、非数组、元素结构不对，一律退化为空数组，绝不抛出
function loadTodos(): Todo[] {
  const raw = localStorage.getItem(KEY);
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
  const result: Todo[] = [];
  for (const item of parsed) {
    if (typeof item !== 'object' || item === null) {
      continue;
    }
    const { id, text, completed } = item as Record<string, unknown>;
    if (typeof id === 'number' && typeof text === 'string' && typeof completed === 'boolean') {
      result.push({ id, text, completed });
    }
  }
  return result;
}

function FixedTodoApp() {
  const [todos, setTodos] = useState<Todo[]>(() => loadTodos());
  const [logs] = useState<string[]>(() => [`惰性初始化读取：拿到 ${loadTodos().length} 条`]);
  const [, setVersion] = useState(0);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(todos));
    setVersion((value) => value + 1);
  }, [todos]);

  return (
    <main className="app">
      <h1>
        修复版 TodoApp <small>任务三验证</small>
      </h1>
      <section className="composer">
        <button id="seed-legal" type="button" onClick={() => seed(LEGAL_SEED)}>
          写入合法种子
        </button>
        <button id="seed-illegal" type="button" onClick={() => seed(ILLEGAL_SEED)}>
          写入非法 JSON
        </button>
        <button id="seed-clear" type="button" onClick={() => seed(null)}>
          清空存储并重载
        </button>
        <button id="clear-list" type="button" onClick={() => setTodos([])}>
          清空列表
        </button>
      </section>

      <p className="stats">当前 localStorage.todos = {String(localStorage.getItem(KEY))}</p>
      <ul className="todo-list">
        {todos.map((todo) => (
          <li className="todo-item" key={todo.id}>
            <span className="todo-text">{todo.text}</span>
          </li>
        ))}
      </ul>
      <p className="stats">页面列表长度：{todos.length} 条</p>
      <p className="stats">初始化日志：</p>
      <ol className="todo-list">
        {logs.map((line) => (
          <li className="todo-item" key={line}>
            <span className="todo-text">{line}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}

function seed(value: string | null): void {
  if (value === null) {
    localStorage.removeItem(KEY);
  } else {
    localStorage.setItem(KEY, value);
  }
  location.reload();
}

const root = document.getElementById('root');
if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <FixedTodoApp />
    </StrictMode>,
  );
}
