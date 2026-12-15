import type { TodoStats } from '../api/stats';

// StatsPanel —— 统计区域的"三态展示"，单独抽出来两个原因：
// ① 让 TodoPage 只负责拼装，不负责每种状态的文案（复杂度也降下来了）；
// ② 明确这一块只吃自己的三态，与任务列表互不影响：stats 失败时这里变红，列表照旧。
export interface StatsPanelProps {
  stats: TodoStats | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export default function StatsPanel({ stats, loading, error, onRetry }: StatsPanelProps) {
  if (loading) {
    return (
      <section id="stats-panel" className="stats-panel">
        <span className="muted">统计加载中…</span>
      </section>
    );
  }

  if (error !== null) {
    return (
      <section id="stats-panel" className="stats-panel">
        <span id="stats-error" className="error-inline">
          统计区加载失败：{error}
          <button id="stats-retry" type="button" className="retry" onClick={onRetry}>
            重试
          </button>
        </span>
      </section>
    );
  }

  if (stats === null) {
    return <section id="stats-panel" className="stats-panel" />;
  }

  return (
    <section id="stats-panel" className="stats-panel">
      <span id="stats">
        共 {stats.total} 条 / 未完成 {stats.active} 条 / 已完成 {stats.completed} 条
        <small className="muted">（来自 /api/stats）</small>
      </span>
    </section>
  );
}
