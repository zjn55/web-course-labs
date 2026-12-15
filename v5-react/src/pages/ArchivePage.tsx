import { useState } from 'react';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';
import { useLocalTodos } from '../hooks/useLocalTodos';

// ArchivePage（W14 新建，最小演示页）：
// 和 TodoPage 曾经调同一个 useTodos，用来验证"逻辑复用 ≠ 状态共享"。
// V5.0 里 TodoPage 的 useTodos 已改成"走 /api/todos"，本页是纯内存演示页、不该连后端，
// 所以改用 useLocalTodos —— 同一套规则，一份内存实现。
export default function ArchivePage() {
  const { todos, addTodo, toggleTodo, removeTodo } = useLocalTodos();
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
