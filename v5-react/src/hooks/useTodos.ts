import { useCallback, useEffect, useRef, useState } from 'react';
import type { Todo } from '../todo';
import { createTodo, deleteTodo, fetchTodos, updateTodo } from '../api/todos';
import { describeRequestError, isAbortError } from '../api/client';

// useTodos（V5.0）—— 从"本地假数据"换成"真发请求"，所以它现在要管四件事：
// ① 三态：loading / error / data，请求是过程，界面必须能表达"正在等"和"失败了"；
// ② 生命周期：依赖变化或卸载时取消旧请求（AbortController），并用 disposed / aborted 挡住过期结果；
// ③ 幂等与防重复：提交时用 inFlight 挡住重复点击，PUT 提交"目标状态"而不是"取反"；
// ④ 重试：reloadKey 只是"触发机制"，它一变依赖数组就变，Effect 重跑一次 = 重新发请求。

export interface UseTodosResult {
  todos: Todo[];
  loading: boolean;
  error: string | null;
  submitting: boolean;
  submitError: string | null;
  addTodo: (text: string) => Promise<boolean>;
  toggleTodo: (id: number) => Promise<void>;
  removeTodo: (id: number) => Promise<void>;
  clearCompleted: () => Promise<void>;
  reload: () => void;
}

export function useTodos(): UseTodosResult {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // 重试计数器：它只负责"让依赖变一下"，重试逻辑本身还是下面那个 Effect
  const [reloadKey, setReloadKey] = useState<number>(0);
  // 同一时刻只允许一个写操作在飞：state 是异步的，连点时 submitting 还是旧值，必须用 ref 挡
  const inFlight = useRef<boolean>(false);
  // 写回调里要读"最新"的 todos，但不能把它写进依赖数组（否则每次渲染都换新函数，memo 失效），
  // 所以用一个 ref 跟住最新值 —— 这是下面几个 useCallback([]) 能成立的前提
  const todosRef = useRef<Todo[]>(todos);
  useEffect(() => {
    todosRef.current = todos;
  }, [todos]);

  // 挂载拉取：不依赖任何"数据"，只依赖 reloadKey（重试按钮改它）
  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchTodos({ signal: controller.signal });
        // 双保险：Effect 已失效（依赖变化 / 卸载）就直接丢掉这次结果 —— 这就是防竞态
        if (!disposed && !controller.signal.aborted) {
          setTodos(data);
        }
      } catch (err: unknown) {
        if (disposed) {
          return;
        }
        // 主动取消不是"请求失败"，不该给用户报错
        if (isAbortError(err)) {
          return;
        }
        setError(describeRequestError(err));
      } finally {
        // finally 一定执行；要跳过的是"已经失效的那次状态更新"，不是 finally 本身
        if (!disposed && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      disposed = true;
      controller.abort();
    };
  }, [reloadKey]);

  const reload = useCallback((): void => {
    setReloadKey((key) => key + 1);
  }, []);

  // POST 新建：成功后把服务端返回的那一条追加进来（不重拉整个列表，省一次请求）
  const addTodo = useCallback(async (text: string): Promise<boolean> => {
    const trimmed = text.trim();
    if (trimmed === '') {
      return false;
    }
    if (inFlight.current) {
      return false;
    }
    inFlight.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await createTodo(trimmed);
      setTodos((prev) => [...prev, created]);
      return true;
    } catch (err: unknown) {
      if (!isAbortError(err)) {
        setSubmitError(describeRequestError(err));
      }
      return false;
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }, []);

  // PUT 切换：提交目标状态（!todo.completed），请求可重发、结果一致
  const toggleTodo = useCallback(async (id: number): Promise<void> => {
    if (inFlight.current) {
      return;
    }
    const target = todosRef.current.find((todo) => todo.id === id);
    if (target === undefined) {
      return;
    }
    inFlight.current = true;
    setSubmitError(null);
    try {
      const updated = await updateTodo(id, !target.completed);
      setTodos((prev) => prev.map((todo) => (todo.id === id ? updated : todo)));
    } catch (err: unknown) {
      if (!isAbortError(err)) {
        setSubmitError(describeRequestError(err));
      }
    } finally {
      inFlight.current = false;
    }
  }, []);

  // DELETE 删除：204 无响应体，成功后本地摘掉这一条
  const removeTodo = useCallback(async (id: number): Promise<void> => {
    if (inFlight.current) {
      return;
    }
    inFlight.current = true;
    setSubmitError(null);
    try {
      await deleteTodo(id);
      setTodos((prev) => prev.filter((todo) => todo.id !== id));
    } catch (err: unknown) {
      if (!isAbortError(err)) {
        setSubmitError(describeRequestError(err));
      }
    } finally {
      inFlight.current = false;
    }
  }, []);

  // 清除已完成：一条 DELETE 一个请求，逐个发完再统一刷新，避免"删一半"的假成功
  const clearCompleted = useCallback(async (): Promise<void> => {
    const completed = todosRef.current.filter((todo) => todo.completed);
    if (completed.length === 0 || inFlight.current) {
      return;
    }
    inFlight.current = true;
    setSubmitError(null);
    try {
      for (const todo of completed) {
        await deleteTodo(todo.id);
      }
      setTodos((prev) => prev.filter((todo) => !todo.completed));
    } catch (err: unknown) {
      if (!isAbortError(err)) {
        setSubmitError(describeRequestError(err));
      }
      setReloadKey((key) => key + 1);
    } finally {
      inFlight.current = false;
    }
  }, []);

  return {
    todos,
    loading,
    error,
    submitting,
    submitError,
    addTodo,
    toggleTodo,
    removeTodo,
    clearCompleted,
    reload,
  };
}
