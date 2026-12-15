import { Link } from 'react-router-dom';
import { useTheme } from '../components/ThemeContext';

// HomePage：站内入口页。不改任何 Todo 业务，只负责“导流”到 /todos
export default function HomePage() {
  // 顺带消费主题：从 /todos 切回首页时，这里读到的仍是同一份 Context 值
  const { theme } = useTheme();

  return (
    <main className="app">
      <h1>
        待办清单 <small>V5.0</small>
      </h1>

      <p className="lead">
        这一版不再用本地假数据：任务来自 <code>/api/todos</code>，统计来自 <code>/api/stats</code>，
        每个请求都有自己的三态、取消与重试。
      </p>

      <ul className="feature-list">
        <li>Fetch + Promise：两次 await（响应头 → body），response.ok 与四类错误分流</li>
        <li>请求生命周期：loading / error / data，AbortController 取消、reloadKey 重试</li>
        <li>CRUD：GET / POST / PUT / DELETE，提交中锁按钮防重复，PUT 提交目标状态保幂等</li>
        <li>两个独立 Hook：todos 与 stats 各管各的三态，一个挂了不整页空白</li>
        <li>部署：Vite build 产物 + MSW 模拟后端 + SPA History Fallback</li>
      </ul>

      <p className="lead">
        当前主题：<strong>{theme === 'dark' ? '深色 dark' : '浅色 light'}</strong>
        （从 /todos 切换后再回到本页，这里会跟着变）
      </p>

      <p>
        <Link className="cta" to="/todos">
          进入待办清单 →
        </Link>
      </p>
    </main>
  );
}
