/* eslint-disable no-console */
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Todo } from '../todo';
import '../style.css';

// 第 12 周任务三的"靶子代码"复现页：两个 Effect 的结构与作业模板一字不差，
// 额外只做了三件验证用的事：① 页面内显示日志；② 显示当前 localStorage 值；③ 提供种子数据按钮
const KEY = 'todos';

const LEGAL_SEED = '[{"id":1,"text":"测试任务","completed":false}]';
const ILLEGAL_SEED = '[{"id":1,"text":"测试任务",';

function FlawedTodoApp() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  const push = (line: string): void => {
    setLogs((prev) => [...prev, line]);
  };

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    push(`读取 Effect 执行：saved = ${String(saved)}`);
    if (saved) setTodos(JSON.parse(saved));
  }, []);

  useEffect(() => {
    push(`写入 Effect 执行：本次写入 ${todos.length} 条`);
    localStorage.setItem(KEY, JSON.stringify(todos));
  }, [todos]);

  return (
    <main className="app">
      <h1>
        靶子版 TodoApp <small>任务三验证</small>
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
      <p className="stats">执行日志（从上到下按时间顺序）：</p>
      <ol className="todo-list">
        {logs.map((line, index) => (
          <li className="todo-item" key={`${index}-${line}`}>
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
      <FlawedTodoApp />
    </StrictMode>,
  );
}
