import { useCallback, useEffect, useState } from 'react';
import { fetchStats, type TodoStats } from '../api/stats';
import { describeRequestError, isAbortError } from '../api/client';

// useStats —— 统计区域自己的三态。
// 为什么不让 useTodos 顺手把统计也拉了：任务列表和统计是两个独立数据区域，
// 一个失败不该让另一个变空白，所以状态、请求、取消全部各管各的。
export interface UseStatsResult {
  stats: TodoStats | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useStats(): UseStatsResult {
  const [stats, setStats] = useState<TodoStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchStats({ signal: controller.signal });
        if (!disposed && !controller.signal.aborted) {
          setStats(data);
        }
      } catch (err: unknown) {
        if (disposed || isAbortError(err)) {
          return;
        }
        setError(describeRequestError(err));
      } finally {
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

  return { stats, loading, error, reload };
}
