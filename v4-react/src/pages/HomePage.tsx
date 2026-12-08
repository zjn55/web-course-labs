import { Link } from 'react-router-dom';
import { useTheme } from '../components/ThemeContext';

// HomePage：站内入口页。不改任何 Todo 业务，只负责“导流”到 /todos
export default function HomePage() {
  // 顺带消费主题：从 /todos 切回首页时，这里读到的仍是同一份 Context 值
  const { theme } = useTheme();

  return (
    <main className="app">
      <h1>
        待办清单 <small>V4.0</small>
      </h1>

      <p className="lead">
        这是路由入口页。Todo 的增删改逻辑已收进 useTodos，页面只负责界面。
        首页只做一件事：把你送到 <code>/todos</code>。
      </p>

      <ul className="feature-list">
        <li>React 19 + TypeScript + Vite 构建</li>
        <li>todo.ts 纯函数逻辑层，storage.ts 做 unknown 入口校验</li>
        <li>ThemeProvider 提供 light / dark，localStorage 持久化</li>
        <li>React Router 四个路由（含 /archive），path="*" 兜底</li>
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
