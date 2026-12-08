import { useEffect, useMemo, useState } from 'react';
import type { Filter } from '../todo';
import { countTodos, filterTodos } from '../todo';
import { loadTodos, saveTodos } from '../storage';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';
import { useTheme } from '../components/ThemeContext';
import { useTodos } from '../hooks/useTodos';

const FILTERS: readonly { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '未完成' },
  { key: 'completed', label: '已完成' },
];

// TodoPage（W14）：增删改逻辑整块交给 useTodos，页面只剩"界面状态"——
// 输入框 text、筛选 filter、空输入提示。数据来源与持久化仍由本页决定：
// 惰性初始化从 localStorage 读一次（loadTodos 作为初始化函数传进去），
// 写入仍是本页唯一的那个 Effect。Hook 本身不管持久化。
export default function TodoPage() {
  const { todos, addTodo, toggleTodo, removeTodo, clearCompleted } = useTodos(loadTodos);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [showEmptyError, setShowEmptyError] = useState(false);
  const { theme, toggleTheme } = useTheme();

  // 全应用唯一的写入副作用：todos 一变就整体写一次
  useEffect(() => {
    saveTodos(todos);
  }, [todos]);

  const handleAdd = (): void => {
    if (!addTodo(text)) {
      setShowEmptyError(true);
      return;
    }
    setShowEmptyError(false);
    setText('');
  };

  // useMemo 只给"过滤结果"用：filterTodos 每次都新造一个数组，
  // 打字（text 变）时 todos / filter 都没变，没必要重算，更没必要换新引用。
  const visibleTodos = useMemo(() => filterTodos(todos, filter), [todos, filter]);
  // 计数是 O(n) 纯算术、不造新对象，没有必要缓存 —— 简单计算加 useMemo 只会多一层依赖维护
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
        <button id="clear-completed" type="button" className="clear" onClick={clearCompleted}>
          清除已完成
        </button>
      </section>

      <TodoList todos={visibleTodos} onToggle={toggleTodo} onDelete={removeTodo} />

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
