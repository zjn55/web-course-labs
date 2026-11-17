import { useEffect, useState } from 'react';
import type { Filter, Todo } from '../todo';
import { addTodo, clearCompleted, countTodos, filterTodos, removeTodo, toggleTodo } from '../todo';
import { loadTodos, saveTodos } from '../storage';
import TodoForm from './TodoForm';
import TodoList from './TodoList';
import { useTheme } from './ThemeContext';

const FILTERS: readonly { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '未完成' },
  { key: 'completed', label: '已完成' },
];

// TodoApp 是唯一持有业务 state 的组件：todos / 输入框文字 / 筛选条件 / 空输入提示
// 其余三个组件都是"哑组件"，只接收 props、只回调事件
export default function TodoApp() {
  // 惰性初始化：首帧直接从 localStorage 读一次，后面 reload 不会再把数据读回来覆盖 state
  const [todos, setTodos] = useState<Todo[]>(() => loadTodos());
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [showEmptyError, setShowEmptyError] = useState(false);
  const { theme, toggleTheme } = useTheme();

  // 全应用唯一的写入副作用：todos 一变就整体写一次，其他地方一律不再调 saveTodos
  useEffect(() => {
    saveTodos(todos);
  }, [todos]);

  // 所有增删改的统一入口：先浅拷贝出一份草稿，交给 todo.ts 里的纯函数改写，
  // 再把这个"新数组引用"交给 setTodos —— 不原地改 state，React 才能识别到变化并重渲染
  const commit = (mutator: (draft: Todo[]) => void): void => {
    const draft = todos.map((todo) => ({ ...todo }));
    mutator(draft);
    setTodos(draft);
  };

  // 添加：长度没变说明被业务规则拦下了（空串/纯空格），此时只提示、不清空输入框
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
        待办清单 <small>V4.0</small>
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
