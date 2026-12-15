// api/stats.ts —— 统计接口单独一个模块：它和任务列表是"两个独立数据区域"
import { DataError, isRecord, requestJson, type RequestOptions } from './client';

export interface TodoStats {
  total: number;
  active: number;
  completed: number;
}

function toCount(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new DataError(`统计字段 ${field} 不是数字`);
  }
  return value;
}

// GET /api/stats
export async function fetchStats(options: RequestOptions = {}): Promise<TodoStats> {
  const data = await requestJson('/stats', { signal: options.signal });
  if (!isRecord(data)) {
    throw new DataError('统计数据不是对象');
  }
  return {
    total: toCount(data.total, 'total'),
    active: toCount(data.active, 'active'),
    completed: toCount(data.completed, 'completed'),
  };
}
