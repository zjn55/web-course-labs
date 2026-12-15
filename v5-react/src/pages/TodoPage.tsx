import { useCallback, useMemo, useState } from 'react';
import type { Filter } from '../todo';
import { filterTodos } from '../todo';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';
import StatsPanel from '../components/StatsPanel';
import { useTheme } from '../components/ThemeContext';
import { useTodos } from '../hooks/useTodos';
import { useStats } from '../hooks/useStats';

const FILTERS: readonly { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '未完成' },
  { key: 'completed', label: '已完成' },
];

// TodoPage（V5.0）：数据不再来自 localStorage，而是 /api/todos + /api/stats 两个接口。
// 页面自己只留界面状态（输入框、筛选、空输入提示），
// 请求过程（loading / error / 取消 / 重试 / 防重复）全部交给两个 Hook 管。
// 关键：两个区域各用一套三态 —— stats 挂了只让统计条变红，任务列表照常显示。
export default function TodoPage() {
  const { todos, loading, error, submitting, submitError, addTodo, toggleTodo, removeTodo, clearCompleted, reload } =
    useTodos();
  const { stats, loading: statsLoading, error: statsError, reload: reloadStats } = useStats();

  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [showEmptyError, setShowEmptyError] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const handleAdd = async (): Promise<void> => {
    if (text.trim() === '') {
      setShowEmptyError(true);
      return;
    }
    setShowEmptyError(false);
    const ok = await addTodo(text);
    if (ok) {
      setText('');
    }
    // 写操作成功后把统计重拉一次：统计是另一个接口，不会因为本地数组变了就自己更新
    reloadStats();
  };

  // 包一层：先提交写操作，成功后再刷新统计。
  // 用 useCallback 固定引用，否则 TodoList → TodoItem 的 memo 会因为"回调每次都变"而失效。
  const handleToggle = useCallback(
    (id: number): void => {
      void toggleTodo(id).then(() => {
        reloadStats();
      });
    },
    [toggleTodo, reloadStats],
  );

  const handleDelete = useCallback(
    (id: number): void => {
      void removeTodo(id).then(() => {
        reloadStats();
      });
    },
    [removeTodo, reloadStats],
  );

  // 只是过滤展示，不碰数据源；todos / filter 不变就不重算
  const visibleTodos = useMemo(() => filterTodos(todos, filter), [todos, filter]);

  return (
    <main className="app">
      <h1>
        待办清单 <small>V5.0</small>
        <button id="theme-btn" type="button" className="theme-btn" onClick={toggleTheme}>
          {theme === 'light' ? '切换深色' : '切换浅色'}
        </button>
      </h1>

      <StatsPanel stats={stats} loading={statsLoading} error={statsError} onRetry={reloadStats} />

      <TodoForm
        value={text}
        onChange={setText}
        onSubmit={() => {
          void handleAdd();
        }}
        disabled={submitting}
      />

      {showEmptyError && (
        <p id="error-tip" className="error-tip">
          内容不能为空，也不能全是空格。
        </p>
      )}

      {submitError !== null && (
        <p id="submit-error" className="error-tip">
          提交失败：{submitError}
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
        <button
          id="clear-completed"
          type="button"
          className="clear"
          onClick={() => {
            void clearCompleted().then(() => {
              reloadStats();
            });
          }}
        >
          清除已完成
        </button>
      </section>

      {loading && (
        <p id="loading-tip" className="loading-tip">
          正在从 /api/todos 加载任务…
        </p>
      )}

      {!loading && error !== null && (
        <div id="list-error" className="error-box">
          <p className="error-tip">任务列表加载失败：{error}</p>
          <button id="list-retry" type="button" className="retry" onClick={reload}>
            重试
          </button>
        </div>
      )}

      {!loading && error === null && (
        <>
          <TodoList todos={visibleTodos} onToggle={handleToggle} onDelete={handleDelete} />
          {visibleTodos.length === 0 && (
            <p id="empty-tip" className="empty-tip">
              这里还空着，先添加一条吧。
            </p>
          )}
        </>
      )}
    </main>
  );
}
