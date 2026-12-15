import { useCallback, useState } from 'react';
import type { Todo } from '../todo';

// useLocalTodos —— W14 那份"纯前端内存版"的增删改逻辑，原样保留下来。
// 为什么留着：V5.0 把 useTodos 换成了"从 /api/todos 拉数据"的版本，
// 而 ArchivePage 是 W14 用来验证"逻辑复用 ≠ 状态共享"的纯内存演示页，
// 它本来就不该连后端。所以逻辑拆成两份：一份走网络（useTodos），一份走内存（本文件）。

export interface UseLocalTodosResult {
  todos: Todo[];
  addTodo: (text: string) => boolean;
  toggleTodo: (id: number) => void;
  removeTodo: (id: number) => void;
  clearCompleted: () => void;
}

export function useLocalTodos(init: () => Todo[] = () => []): UseLocalTodosResult {
  const [todos, setTodos] = useState<Todo[]>(init);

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
