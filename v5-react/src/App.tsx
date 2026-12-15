import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import TodoPage from './pages/TodoPage';
import ArchivePage from './pages/ArchivePage';
import NotFoundPage from './pages/NotFoundPage';

// 导航高亮：NavLink 会把 isActive 交给我们，激活时补一个 is-active
const navClass = ({ isActive }: { isActive: boolean }): string =>
  isActive ? 'nav-link is-active' : 'nav-link';

// 部署到 GitHub Pages 的子路径（/web-course-labs/）时，路由前缀必须跟着变，
// 否则 /todos 会被算成站点根路径。BASE_URL 由 Vite 的 base 决定：开发是 '/'，生产按 VITE_BASE。
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '');

// App：只做两件事 —— 套一层 BrowserRouter，把路径映射到页面。
export default function App() {
  return (
    <BrowserRouter basename={BASENAME}>
      <header className="topbar">
        <span className="brand">待办清单 · V5.0</span>
        <nav className="nav">
          <NavLink to="/" end className={navClass}>
            首页
          </NavLink>
          <NavLink to="/todos" className={navClass}>
            待办清单
          </NavLink>
          <NavLink to="/archive" className={navClass}>
            归档
          </NavLink>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/todos" element={<TodoPage />} />
        <Route path="/archive" element={<ArchivePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
