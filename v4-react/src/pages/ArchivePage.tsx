import { useState } from 'react';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';
import { useTodos } from '../hooks/useTodos';

// ArchivePage（W14 新建，最小演示页）：
// 和 TodoPage 调同一个 useTodos，但两页各自持有一份独立 state —— 用来验证
// "逻辑复用 ≠ 状态共享"。本页纯内存：不读 localStorage、不做归档流程、刷新即清空。
export default function ArchivePage() {
  const { todos, addTodo, toggleTodo, removeTodo } = useTodos();
  const [text, setText] = useState('');

  const handleAdd = (): void => {
    if (!addTodo(text)) {
      return;
    }
    setText('');
  };

  return (
    <main className="app">
      <h1>
        归档任务 <small>纯内存演示页</small>
      </h1>

      <p className="lead">
        本页与「待办清单」调用的是同一个 <code>useTodos</code>，但两页的状态互不相通：
        在这里添加的任务只属于本页，在 TodoPage 那边看不到；刷新本页也会清空（本页不做持久化）。
      </p>

      <TodoForm value={text} onChange={setText} onSubmit={handleAdd} />

      <TodoList todos={todos} onToggle={toggleTodo} onDelete={removeTodo} />

      {todos.length === 0 && <p className="empty-tip">本页还没有任务，先加一条试试。</p>}

      <footer className="stats">共 {todos.length} 条 · 仅存于本页内存</footer>
    </main>
  );
}
