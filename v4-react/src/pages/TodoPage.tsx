import { useEffect, useState } from 'react';
import type { Filter, Todo } from '../todo';
import { addTodo, clearCompleted, countTodos, filterTodos, removeTodo, toggleTodo } from '../todo';
import { loadTodos, saveTodos } from '../storage';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';
import { useTheme } from '../components/ThemeContext';

const FILTERS: readonly { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '未完成' },
  { key: 'completed', label: '已完成' },
];

// TodoPage：由 W12 的 TodoApp 原样接管状态逻辑，业务代码一行没重写。
// 页面级 state（todos / text / filter / 空输入提示）放在这里，
// 离开 /todos 时组件卸载，回来时靠惰性初始化从 localStorage 恢复。
export default function TodoPage() {
  const [todos, setTodos] = useState<Todo[]>(() => loadTodos());
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [showEmptyError, setShowEmptyError] = useState(false);
  const { theme, toggleTheme } = useTheme();

  // 全应用唯一的写入副作用：todos 一变就整体写一次，其他地方一律不再调 saveTodos
  useEffect(() => {
    saveTodos(todos);
  }, [todos]);

  const commit = (mutator: (draft: Todo[]) => void): void => {
    const draft = todos.map((todo) => ({ ...todo }));
    mutator(draft);
    setTodos(draft);
  };

  const handleAdd = (): void => {
    const draft = todos.map((todo) => ({ ...todo }));
    addTodo(draft, text);
    if (draft.length === todos.length) {
      setShowEmptyError(true);
      return;
    }
    setShowEmptyError(false);
    setText('');
    setTodos(draft);
  };

  const handleToggle = (id: number): void => {
    commit((draft) => {
      toggleTodo(draft, id);
    });
  };

  const handleDelete = (id: number): void => {
    commit((draft) => {
      removeTodo(draft, id);
    });
  };

  const handleClearCompleted = (): void => {
    commit((draft) => {
      clearCompleted(draft);
    });
  };

  const visibleTodos = filterTodos(todos, filter);
  const counts = countTodos(todos);

  return (
    <main className="app">
      <h1>
        待办清单 <small>V4.0 RC</small>
        <button id="theme-btn" type="button" className="theme-btn" onClick={toggleTheme}>
          {theme === 'light' ? '切换深色' : '切换浅色'}
        </button>
      </h1>

      <TodoForm value={text} onChange={setText} onSubmit={handleAdd} />

      {showEmptyError && (
        <p id="error-tip" className="error-tip">
          内容不能为空，也不能全是空格。
        </p>
      )}

      <section className="toolbar">
        <div id="filters" className="filters">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={key === filter ? 'filter is-active' : 'filter'}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <button id="clear-completed" type="button" className="clear" onClick={handleClearCompleted}>
          清除已完成
        </button>
      </section>

      <TodoList todos={visibleTodos} onToggle={handleToggle} onDelete={handleDelete} />

      {visibleTodos.length === 0 && (
        <p id="empty-tip" className="empty-tip">
          这里还空着，先添加一条吧。
        </p>
      )}

      <footer className="stats">
        <span id="stats">
          共 {counts.total} 条 / 未完成 {counts.active} 条 / 已完成 {counts.completed} 条
        </span>
      </footer>
    </main>
  );
}
