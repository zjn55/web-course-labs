import { useCallback, useState } from 'react';
import type { Todo } from '../todo';

// useTodos：把"增删改"这套状态逻辑收成一处，三个页面各调一次，规则只写一份。
// 注意它复用的是"逻辑"，不是"状态"：每次调用都会在自己的组件位置建一份独立 state。
// 本 Hook 不负责持久化（localStorage 由调用方页面自己决定要不要写）。
//
// W14 性能优化：三个操作函数全部用 useCallback 固定引用。
// 原因：它们会被当 props 传给 TodoList → TodoItem，如果每次渲染都是新函数，
// React.memo 比到的 onToggle / onDelete 永远是"变了"，memo 直接失效。

export interface UseTodosResult {
  todos: Todo[];
  addTodo: (text: string) => boolean;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
  clearCompleted: () => void;
}

// init 传函数：交给 useState 做惰性初始化，只在首次挂载时执行一次，
// 这样 TodoPage 可以把 loadTodos 直接传进来，而不用在每次渲染时都读一遍 localStorage
export function useTodos(init: () => Todo[] = () => []): UseTodosResult {
  const [todos, setTodos] = useState<Todo[]>(init);

  // 依赖数组为什么能是 []：函数体里只用到 prev（由 React 从最新 state 传入）
  // 和 setTodos（引用天然稳定），没有读取 props / state / 闭包里的其它变量。
  // 一旦把 todos 直接读进闭包，就必须把它写进依赖数组，否则拿到的是旧值。
  const addTodo = useCallback((text: string): boolean => {
    const trimmed = text.trim();
    if (trimmed === '') {
      return false;
    }
    setTodos((prev) => {
      const maxId = prev.reduce((acc, todo) => (todo.id > acc ? todo.id : acc), 0);
      return [...prev, { id: maxId + 1, text: trimmed, completed: false }];
    });
    return true;
  }, []);

  // 改状态一律用"函数式更新 + 只替换命中的那一条"：
  // 没被碰到的 todo 对象引用保持不变，React.memo 才有可能跳过它们的渲染。
  // （旧写法 commit() 每次都把整个数组深拷一遍，所有引用都变了，memo 一定失效。）
  const toggleTodo = useCallback((id: number): void => {
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo)),
    );
  }, []);

  const removeTodo = useCallback((id: number): void => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
  }, []);

  const clearCompleted = useCallback((): void => {
    setTodos((prev) => prev.filter((todo) => !todo.completed));
  }, []);

  return { todos, addTodo, toggleTodo, removeTodo, clearCompleted };
}
